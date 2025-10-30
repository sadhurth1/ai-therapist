"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllChatSessions = exports.getChatHistory = exports.getChatSession = exports.getSessionHistory = exports.sendMessage = exports.createChatSession = void 0;
const uuid_1 = require("uuid");
const logger_1 = require("../utils/logger");
const index_1 = require("../inngest/index");
const user_1 = require("../models/user");
const mongoose_1 = require("mongoose");
const chat_1 = require("../models/chat");
//import { GoogleGenerativeAI } from "@google/generative-ai";
const genai_1 = require("@google/genai");
//initialising gemini api
const genAI = new genai_1.GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY || "",
});
const createChatSession = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({
                message: "Unauthorized",
            });
        }
        const userId = new mongoose_1.Types.ObjectId(req.user.id);
        const user = await user_1.User.findById(userId);
        if (!user) {
            return res.status(401).json({ message: "User not found" });
        }
        //generateunique session Id
        const sessionId = (0, uuid_1.v4)();
        const session = new chat_1.ChatSession({
            sessionId,
            userId,
            startTime: new Date(),
            status: "active",
            messages: [],
        });
        await session.save();
        res.status(201).json({
            message: "Chat session created successfully",
            sessionId: session.sessionId,
        });
    }
    catch (error) {
        logger_1.logger.error("Error creating chat session: ", error);
        res.status(500).json({
            message: "error creating chat session",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
};
exports.createChatSession = createChatSession;
//send a message to the chat session
const sendMessage = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { message } = req.body;
        const userId = new mongoose_1.Types.ObjectId(req.user.id);
        logger_1.logger.info("Processing message: ", { sessionId, message });
        const session = await chat_1.ChatSession.findOne({ sessionId, userId });
        if (!session) {
            logger_1.logger.warn("Session not found: ", { sessionId });
            return res.status(401).json({ message: "Session not found" });
        }
        if (session.userId.toString() !== userId.toString()) {
            logger_1.logger.warn("Unauthorized access attempt: ", { sessionId, userId });
            return res.status(403).json({ message: "Unauthorised" });
        }
        //create inngest event for message processing
        const event = {
            name: "therapy/session.message",
            data: {
                message,
                history: session.messages,
                memory: {
                    userProfile: {
                        emotionalState: [],
                        riskLevel: 0,
                        preferences: {},
                    },
                    sessionContext: {
                        conversationThemes: [],
                        currentTechnique: null,
                    },
                },
                goals: [],
                systemPrompt: "You are a compassionate AI therapist. Provide supportive, empathetic responses that help users process their emotions and develop healthy coping strategies.",
            },
        };
        logger_1.logger.info("Sending message to Inngest: ", { event });
        await index_1.inngest.send(event);
        const analysisPrompt = `Analyze this therapy message and provide insights. Return ONLY a valid JSON object with no markdown formatting or additional text.
    Message: ${message}
    Context: ${JSON.stringify({
            memory: event.data.memory,
            goals: event.data.goals,
        })}
    Required JSON structure:
    {
        "emotionalState":"string",
        "themes":["string"],
        "riskLevel":number,
        "recommendedApproach":"string",
        "progressIndicators":["string"]
        }`;
        const response = await genAI.models.generateContent({
            model: "gemini-2.0-flash",
            contents: analysisPrompt,
        });
        const analysis_res = response.text;
        let analysis;
        try {
            analysis = JSON.parse(analysis_res || "{}");
        }
        catch (parseError) {
            logger_1.logger.error("Failed to parse analysis response:", parseError);
            analysis = {
                emotionalState: "neutral",
                themes: [],
                riskLevel: 0,
                recommendedApproach: "supportive listening",
                progressIndicators: [],
            };
        }
        logger_1.logger.info("Message analysis: ", analysis);
        const responsePrompt = `${event.data.systemPrompt}
    Based on the following context, generate a therapeutic response:
    Message: ${message}
    Analysis: ${JSON.stringify(analysis)}
    Memory:${JSON.stringify(event.data.memory)}
    Goals: ${JSON.stringify(event.data.goals)}
    
    Provide a response that
    1. Address the immediate emotional needs
    2. Uses appropriate therapeutic techniques
    3. Shows empathy and understanding
    4. Maintains professional boundaries
    5. Considers safety and well-being`;
        let response_;
        try {
            const responseResult = await genAI.models.generateContent({
                model: "gemini-2.0-flash",
                contents: responsePrompt,
            });
            response_ = responseResult.text;
            logger_1.logger.info("Generated response: ", response_);
        }
        catch (aiError) {
            logger_1.logger.error("Failed to generate AI response:", aiError);
            response_ =
                "I apologize, but I'm having trouble connecting right now. Please try again in a moment.";
        }
        // Add user message to session
        session.messages.push({
            role: "user",
            content: message,
            timestamp: new Date(),
        });
        // Add assistant response to session
        session.messages.push({
            role: "assistant",
            content: response_ || "No response generated",
            timestamp: new Date(),
            metadata: {
                analysis,
                progress: {
                    emotionalState: analysis.emotionalState,
                    riskLevel: analysis.riskLevel,
                },
            },
        });
        //Save the updated session
        await session.save();
        logger_1.logger.info("Session updated successfully: ", { sessionId });
        res.json({
            response: response_,
            message: response_,
            analysis,
            metadata: {
                progress: {
                    emotionalState: analysis.emotionalState,
                    riskLevel: analysis.riskLevel,
                },
            },
        });
    }
    catch (error) {
        logger_1.logger.error("error in sendmessages: ", error);
        res.status(500).json({
            message: "Error processing message",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
};
exports.sendMessage = sendMessage;
//export chat session history
const getSessionHistory = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const userId = new mongoose_1.Types.ObjectId(req.user.id);
        const session = (await chat_1.ChatSession.findOne({
            sessionId,
            userId,
        }).exec());
        if (!session) {
            return res.status(404).json({ message: "Session not found" });
        }
        if (session.userId.toString() !== userId.toString()) {
            return res.status(403).json({ message: "Unauthorized" });
        }
        res.json({
            messages: session.messages,
            startTime: session.startTime,
            status: session.status,
        });
    }
    catch (error) {
        logger_1.logger.error("Error fetching session history", error);
        res.status(500).json({ message: "error fetching session history" });
    }
};
exports.getSessionHistory = getSessionHistory;
const getChatSession = async (req, res) => {
    try {
        const { sessionId } = req.params;
        logger_1.logger.info(`Getting chat session: ${sessionId}`);
        const chatSession = await chat_1.ChatSession.findOne({ sessionId });
        if (!chatSession) {
            logger_1.logger.warn(`Chat session not found: ${sessionId}`);
            return res.status(404).json({ error: "Chat session noy found" });
        }
        logger_1.logger.info(`Found chat session: ${sessionId}`);
        res.json(chatSession);
    }
    catch (error) {
        logger_1.logger.error("Failed to get chat session: ", error);
        res.status(500).json({ error: "Failed to get chat session: " });
    }
};
exports.getChatSession = getChatSession;
const getChatHistory = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const userId = new mongoose_1.Types.ObjectId(req.user.id);
        const session = await chat_1.ChatSession.findOne({ sessionId });
        if (!session) {
            return res.status(404).json({ message: "Session not found" });
        }
        if (session.userId.toString() !== userId.toString()) {
            return res.status(403).json({ message: "Unauthorized" });
        }
        res.json(session.messages);
    }
    catch (error) {
        logger_1.logger.info("Error fetching chat history: ", error);
        res.status(500).json({ message: "Error fetching chat history" });
    }
};
exports.getChatHistory = getChatHistory;
const getAllChatSessions = async (req, res) => {
    try {
        const userId = new mongoose_1.Types.ObjectId(req.user.id);
        const sessions = await chat_1.ChatSession.find({ userId })
            .sort({ updatedAt: -1 })
            .limit(50);
        const formattedSessions = sessions.map((session) => ({
            sessionId: session.sessionId,
            messages: session.messages,
            createdAt: session.startTime,
            updatedAt: session.updatedAt || session.startTime,
        }));
        res.json(formattedSessions);
    }
    catch (error) {
        logger_1.logger.error("Error fetching all chat sessions: ", error);
        res.status(500).json({ message: "Error fetching chat sessions" });
    }
};
exports.getAllChatSessions = getAllChatSessions;
