import { Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { logger } from "../utils/logger";
import { inngest } from "../inngest/index";
import { User } from "../models/user";
import { InngestEvent } from "../types/inngest";
import { Types } from "mongoose";
import { ChatSession, IChatSession } from "../models/chat";
import { types } from "util";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import path from "path";

dotenv.config({path: path.resolve(__dirname, "../../../.env")});

//initialising gemini api
const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY || ""  ,
);
//console.log("Gemini Key Loaded:", process.env.GEMINI_API_KEY ? "✅ Yes" : "❌ No");

export const createChatSession = async (req: Request, res: Response) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }
    const userId = new Types.ObjectId(req.user.id);
    const user = await User.findById(userId);

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    //generateunique session Id
    const sessionId = uuidv4();
    const session = new ChatSession({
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
  } catch (error) {
    logger.error("Error creating chat session: ", error);
    res.status(500).json({
      message: "error creating chat session",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

//send a message to the chat session
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { message } = req.body;
    const userId = new Types.ObjectId(req.user.id);

    logger.info("Processing message: ", { sessionId, message });
    const session = await ChatSession.findOne({ sessionId, userId });

    if (!session) {
      logger.warn("Session not found: ", { sessionId });
      return res.status(401).json({ message: "Session not found" });
    }
    if (session.userId.toString() !== userId.toString()) {
      logger.warn("Unauthorized access attempt: ", { sessionId, userId });
      return res.status(403).json({ message: "Unauthorised" });
    }
    //create inngest event for message processing
    const event: InngestEvent = {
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
        systemPrompt:
          "You are a compassionate AI therapist. Provide supportive, empathetic responses that help users process their emotions and develop healthy coping strategies.",
      },
    };
    logger.info("Sending message to Inngest: ", { event });

    await inngest.send(event);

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

    /*const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: analysisPrompt,
    });*//*
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const response = await model.generateContent(analysisPrompt);
    const analysis_res = response.response.text();
    //const analysis_res = response.text;
    let analysis;
    try {
      analysis = JSON.parse(analysis_res || "{}");
    } catch (parseError) {
      logger.error("Failed to parse analysis response:", parseError);
      analysis = {
        emotionalState: "neutral",
        themes: [],
        riskLevel: 0,
        recommendedApproach: "supportive listening",
        progressIndicators: [],
      };
    }*/
   const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
   const analysisResult = await model.generateContent(analysisPrompt);
    const analysisText = analysisResult.response.text().trim();
    const cleanAnalysisText = analysisText
      .replace(/```json\n|\n```/g, "")
      .trim();
    const analysis = JSON.parse(cleanAnalysisText);

    logger.info("Message analysis: ", analysis);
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
/*
    let response_;
    try {
      /*const responseResult = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: responsePrompt,
      });

      response_ = responseResult.text;
      logger.info("Generated response: ", response_);
    } catch (aiError) {
      logger.error("Failed to generate AI response:", aiError);
      response_ =
        "I apologize, but I'm having trouble connecting right now. Please try again in a moment.";
    }*/
   const responseResult = await model.generateContent(responsePrompt);
    const response = responseResult.response.text().trim();

    logger.info("Generated response:", response);

    // Add user message to session
    session.messages.push({
      role: "user",
      content: message,
      timestamp: new Date(),
    });

    // Add assistant response to session
    session.messages.push({
      role: "assistant",
      content: response || "No response generated",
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
    logger.info("Session updated successfully: ", { sessionId });

    res.json({
      //response: response,
      response,
      message: response,
      analysis,
      metadata: {
        progress: {
          emotionalState: analysis.emotionalState,
          riskLevel: analysis.riskLevel,
        },
      },
    });
  } catch (error) {
    logger.error("error in sendmessages: ", error);
    res.status(500).json({
      message: "Error processing message",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

//export chat session history
export const getSessionHistory = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const userId = new Types.ObjectId(req.user.id);

    const session = (await ChatSession.findOne({
      sessionId,
      userId,
    }).exec()) as IChatSession | null;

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
  } catch (error) {
    logger.error("Error fetching session history", error);
    res.status(500).json({ message: "error fetching session history" });
  }
};

export const getChatSession = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    logger.info(`Getting chat session: ${sessionId}`);
    const chatSession = await ChatSession.findOne({ sessionId });
    if (!chatSession) {
      logger.warn(`Chat session not found: ${sessionId}`);
      return res.status(404).json({ error: "Chat session noy found" });
    }
    logger.info(`Found chat session: ${sessionId}`);
    res.json(chatSession);
  } catch (error) {
    logger.error("Failed to get chat session: ", error);
    res.status(500).json({ error: "Failed to get chat session: " });
  }
};

export const getChatHistory = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const userId = new Types.ObjectId(req.user.id);

    const session = await ChatSession.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }
    if (session.userId.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    res.json(session.messages);
  } catch (error) {
    logger.info("Error fetching chat history: ", error);
    res.status(500).json({ message: "Error fetching chat history" });
  }
};

export const getAllChatSessions = async (req: Request, res: Response) => {
  try {
    const userId = new Types.ObjectId(req.user.id);

    const sessions = await ChatSession.find({ userId })
      .sort({ updatedAt: -1 })
      .limit(50);

    const formattedSessions = sessions.map((session) => ({
      sessionId: session.sessionId,
      messages: session.messages,
      createdAt: session.startTime,
      updatedAt: session.updatedAt || session.startTime,
    }));

    res.json(formattedSessions);
  } catch (error) {
    logger.error("Error fetching all chat sessions: ", error);
    res.status(500).json({ message: "Error fetching chat sessions" });
  }
};