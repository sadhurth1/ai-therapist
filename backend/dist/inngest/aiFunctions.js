"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.functions = exports.generateActivityRecommendations = exports.analyzeTherapySession = exports.processChatMessage = void 0;
const logger_1 = require("../utils/logger");
const index_1 = require("./index");
const genai_1 = require("@google/genai");
const genAI = new genai_1.GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});
exports.processChatMessage = index_1.inngest.createFunction({
    id: "process-chat-message", //unique identifier within the inngest system
}, { event: "therapy/session.manage" }, async ({ event, step }) => {
    try {
        const { message, history, memory = {
            userProfile: {
                emotionalState: [],
                riskLevel: 0,
                preferences: {},
            },
            sessionContext: {
                converstaionThemes: [],
                currentTechnique: [],
            },
        }, goals = [], systemPrompt, } = event.data;
        logger_1.logger.info("Processing chat message: ", {
            message,
            historyLength: history?.length,
        });
        //analyse the message using gemini
        const analysis = await step.run("analyze-message", async () => {
            try {
                const prompt = `Analyze this therapy message and provide insights. Return ONLY a valid JSON object with no markdown formatting or additional text.
          Message: ${message}
          Context: ${JSON.stringify({ memory, goals })}
          
          Required JSON structure:
          {
            "emotionalState": "string",
            "themes": ["string"],
            "riskLevel": number,
            "recommendedApproach": "string",
            "progressIndicators": ["string"]
          }`;
                const response = genAI.models.generateContent({
                    model: "gemini-2.0-flash",
                    contents: "Explain how AI works in a few words",
                });
                const text = (await response).text;
                logger_1.logger.info("Received analysis from GEMINI: ", { text });
                const cleanText = text?.replace(/```json\n|n```/g, "").trim();
                const parsedAnalysis = JSON.parse(cleanText || "{}");
                logger_1.logger.info("Successfully parsed analysis: ", parsedAnalysis);
                return parsedAnalysis;
            }
            catch (err) {
                logger_1.logger.info("Error in message analysis: ", { err, message });
                return {
                    emotionalState: "neutral",
                    themes: [],
                    riskLevel: 0,
                    recommendedApproach: "supportive",
                    progressIndicators: [],
                };
            }
        });
        const updatedMemory = await step.run("update-memory", async () => {
            if (analysis.emotionalState) {
                memory.userProfile.emotionalState.push(analysis.emotionalState);
            }
            if (analysis.themes) {
                memory.sessionContext.converstaionThemes.push(...analysis.themes);
            }
            if (analysis.riskLevel) {
                memory.userProfile.riskLevel = analysis.riskLevel;
            }
            return memory;
        });
        if (analysis.riskLevel > 4) {
            await step.run("trigger-risk-alert", async () => {
                logger_1.logger.warn("High risk level detected in chat message", {
                    message,
                    riskLevel: analysis.riskLevel,
                });
            });
        }
        //generate therapuatic response
        const response = await step.run("generate-response", async () => {
            try {
                const prompt = `${systemPrompt}

          Based on the following context, generate a therapeutic response:
          Message: ${message}
          Analsis: $${JSON.stringify(analysis)}
          Memory: ${JSON.stringify(memory)}
          Goals: ${JSON.stringify(goals)}

          Provide a response that:
          1. Addresses the immediate emotional needs
          2. Uses appropriate therapeutic response
          3. Shows empathy and understanding
          4. Maintains professional boundaries
          5. Considers safety and well-being`;
                const response = await genAI.models.generateContent({
                    model: "gemini-2.0-flash",
                    contents: prompt,
                });
                const results = response.text;
                const responseText = results?.trim();
                logger_1.logger.info("Generated response: ", { responseText });
                return responseText;
            }
            catch (err) {
                logger_1.logger.error("Error in generating response: ", { err, message });
                return "I'm here to support you. Could you tell me more about what's on your mind?";
            }
        });
        return {
            response,
            analysis,
            updatedMemory,
        };
    }
    catch (err) {
        logger_1.logger.error("Error in chat processing message: ", {
            err,
            message: event.data.message,
        });
        return {
            response: "I'm  here to support you. Could you tell me more about what's on your mind?",
            analysis: {
                emotionalState: "neutral",
                themes: [],
                riskLevel: 0,
                recommendedApproach: "supportive",
                progressIndicators: [],
            },
            updatedMemory: event.data.memory,
        };
    }
});
//function to analyse therapy session content
exports.analyzeTherapySession = index_1.inngest.createFunction({
    id: "analyze-therapy-session",
}, {
    event: "therapy/session.created",
}, async ({ event, step }) => {
    try {
        const sessionContent = await step.run("get-session-content", async () => {
            return event.data.notes || event.data.transcript;
        });
        //analyse the session using gemini
        const analysis = await step.run("analyze-with-gemini", async () => {
            const prompt = `Analyze this therapy session and provide insights:
        Session Content: ${sessionContent}
        
        Please provide:
        1. Key themes and topics discussed
        2. Emotional state analysis
        3. Potential areas of concern
        4. Recommendations for follow-up
        5. Progress indicators

        Format the response as a JSON object.`;
            const response = await genAI.models.generateContent({
                model: "gemini-2.0-flash",
                contents: prompt,
            });
            const results = response.text;
            const responseText = results?.trim();
            return JSON.parse(responseText || "{}");
        });
        //store the analysis
        await step.run("store-analysis", async () => {
            logger_1.logger.info("Session analysis stored succesfully");
            return analysis;
        });
        if (analysis.areasOfConcern?.length > 0) {
            await step.run("trigger-ceoncern-alert", async () => {
                logger_1.logger.warn("Concerning indicators detected in session analysis", {
                    sessionId: event.data.sessionId,
                    concerns: analysis.areasOfConcern,
                });
            });
        }
        return {
            message: "Session analysis Completed",
            analysis,
        };
    }
    catch (error) {
        logger_1.logger.error("Error in therapy session analysis: ", error);
        throw error;
    }
});
//funciton to generate personalized activity recommendations
exports.generateActivityRecommendations = index_1.inngest.createFunction({
    id: "generate-activity-recommendations",
}, {
    event: "mood/updated"
}, async ({ event, step }) => { });
exports.functions = [exports.processChatMessage, exports.analyzeTherapySession];
