"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logout = exports.login = exports.register = void 0;
const session_1 = require("../models/session");
const user_1 = require("../models/user");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
//register a new user
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res
                .status(400)
                .json({ message: "Name, email, and password are required. " });
        }
        const existingUser = await user_1.User.findOne({ email });
        if (existingUser) {
            return res
                .status(409)
                .json({ message: "Email already registered(already in use" });
        }
        //hash password
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        const user = new user_1.User({ name, email, password: hashedPassword });
        await user.save();
        //Respons
        res.status(201).json({
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
            },
            message: "User registered successfully.",
        });
    }
    catch (error) {
        res.status(500).json({ message: "Serve error", error });
    }
};
exports.register = register;
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res
                .status(400)
                .json({ message: "Email and password are required!" });
        }
        //find user
        const user = await user_1.User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        //verify password
        const isPasswordValid = await bcrypt_1.default.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        //generate JWT Tokn
        const token = jsonwebtoken_1.default.sign({ userId: user._id }, process.env.JWT_SECRET_KEY || "your-secret-key", { expiresIn: "24h" });
        //create session
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);
        const session = new session_1.Session({
            userId: user._id,
            token,
            expiresAt,
            deviceInfo: req.headers["user-agent"],
        });
        await session.save();
        res.json({
            user: { _id: user._id, name: user.name, email: user.email },
            token,
            message: "Login Successful!",
        });
    }
    catch (err) {
        res.status(500).json({ message: "Serve error", err });
    }
};
exports.login = login;
const logout = async (req, res) => {
    try {
        const token = req.header("Authorization")?.replace("Bearer", "");
        if (token) {
            await session_1.Session.deleteOne({ token });
        }
    }
    catch (err) {
        res.status(500).json({ message: "Serve error", err });
    }
};
exports.logout = logout;
