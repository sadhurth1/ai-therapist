"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.auth = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const user_1 = require("../models/user");
const auth = async (req, res, next) => {
    try {
        const authHeader = req.header("Authorization");
        if (!authHeader) {
            return res.status(401).json({ message: "Authentication required!" });
        }
        // Handle both "Bearer token" and "token" formats
        const token = authHeader.startsWith("Bearer ")
            ? authHeader.replace("Bearer ", "")
            : authHeader;
        if (!token) {
            return res.status(401).json({ message: "Authentication required!" });
        }
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET_KEY || "your-secret-key");
        const user = await user_1.User.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({ message: "User not found!" });
        }
        req.user = user;
        next();
    }
    catch (err) {
        //console.log("erroe?")
        return res
            .status(401)
            .json({ message: "Invalid authentication token!!!", err });
    }
};
exports.auth = auth;
