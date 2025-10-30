import express from "express";
import { Request, Response } from "express";
import { serve } from "inngest/express";
import { inngest } from "./inngest";
import { functions as inngestFunctions } from "./inngest/function";
import { logger } from "./utils/logger";
import { connectDB } from "./utils/db";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { errorHandler } from "./middleware/errorHandler";
import chatRouter from "./routes/chat";
import moodRouter from "./routes/mood";
import activityRouter from "./routes/activity"


dotenv.config();

//middleware

const app = express();

app.use(cors());
app.use(helmet()); //secure express apps by setting http requests
app.use(morgan("dev")); //http request logger middleware for node.js

const PORT = 3001;

app.use(express.json());

app.use(
  "/api/inngest",
  serve({ client: inngest, functions: inngestFunctions })
);

//routes
app.use("/auth", authRoutes);
app.use("/chat", chatRouter);
app.use("/api/mood", moodRouter);
app.use("/api/activity", activityRouter);

//error handler
app.use(errorHandler);

app.get("/", (req: Request, res: Response) => {
  res.send("Hello 123123 Oct 6 6  !");
});

app.get("/api/chat", (req: Request, res: Response) => {
  res.send("Hi How may i help your majesty? currently reading QJJ");
});

const startServer = async () => {
  try {
    //connnect to database
    await connectDB();
    const PORT = process.env.PORT || 3001;
    app.listen(PORT, () => {
      logger.info(`server is running on port ${PORT}`);
      logger.info(
        `Inngest endpoint available at http://localhost:${PORT}/api/inngest`
      );
    });
  } catch (error) {
    logger.error("Failed to start server: ", error);
    process.exit(1);
  }
};

startServer();
