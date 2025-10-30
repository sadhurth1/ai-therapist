"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const chat_1 = require("../controllers/chat");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
router.use(auth_1.auth);
// GET all sessions
router.get("/sessions", chat_1.getAllChatSessions);
// POST create new session
router.post("/sessions", chat_1.createChatSession);
// GET specific session
router.get("/sessions/:sessionId", chat_1.getChatSession);
// POST send message to session
router.post("/sessions/:sessionId/messages", chat_1.sendMessage);
// GET chat history for session
router.get("/sessions/:sessionId/history", chat_1.getChatHistory);
exports.default = router;
