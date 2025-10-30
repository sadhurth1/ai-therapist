import express from "express";
import {
  createChatSession,
  getChatSession,
  sendMessage,
  getChatHistory,
  getAllChatSessions,
} from "../controllers/chat";

import { auth } from "../middleware/auth";

const router = express.Router();
router.use(auth);

// GET all sessions
router.get("/sessions", getAllChatSessions);
// POST create new session
router.post("/sessions", createChatSession);

// GET specific session
router.get("/sessions/:sessionId", getChatSession);
// POST send message to session
router.post("/sessions/:sessionId/messages", sendMessage);
// GET chat history for session
router.get("/sessions/:sessionId/history", getChatHistory);

export default router;
