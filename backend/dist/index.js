"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_2 = require("inngest/express");
const inngest_1 = require("./inngest");
const function_1 = require("./inngest/function");
const logger_1 = require("./utils/logger");
const db_1 = require("./utils/db");
const dotenv_1 = __importDefault(require("dotenv"));
const auth_1 = __importDefault(require("./routes/auth"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const errorHandler_1 = require("./middleware/errorHandler");
const chat_1 = __importDefault(require("./routes/chat"));
const mood_1 = __importDefault(require("./routes/mood"));
const activity_1 = __importDefault(require("./routes/activity"));
dotenv_1.default.config();
//middleware
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use((0, helmet_1.default)()); //secure express apps by setting http requests
app.use((0, morgan_1.default)("dev")); //http request logger middleware for node.js
const PORT = 3001;
app.use(express_1.default.json());
app.use("/api/inngest", (0, express_2.serve)({ client: inngest_1.inngest, functions: function_1.functions }));
//routes
app.use("/auth", auth_1.default);
app.use("/chat", chat_1.default);
app.use("/api/mood", mood_1.default);
app.use("/api/activity", activity_1.default);
//error handler
app.use(errorHandler_1.errorHandler);
app.get("/", (req, res) => {
    res.send("Hello 123123 Oct 6 6  !");
});
app.get("/api/chat", (req, res) => {
    res.send("Hi How may i help your majesty? currently reading QJJ");
});
const startServer = async () => {
    try {
        //connnect to database
        await (0, db_1.connectDB)();
        const PORT = process.env.PORT || 3001;
        app.listen(PORT, () => {
            logger_1.logger.info(`server is running on port ${PORT}`);
            logger_1.logger.info(`Inngest endpoint available at http://localhost:${PORT}/api/inngest`);
        });
    }
    catch (error) {
        logger_1.logger.error("Failed to start server: ", error);
        process.exit(1);
    }
};
startServer();
