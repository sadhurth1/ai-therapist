import { Request, Response, NextFunction } from "express";
import { Activity, IActivity } from "../models/Activity";
import { logger } from "../utils/logger";

//log a new activity
export const logActivity = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { type, name, description, duration, difficulty, feedback } =
      req.body;
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    // Convert duration string to number if it contains text like "30 minutes"
    let durationNumber = duration;
    if (typeof duration === "string") {
      // Extract number from strings like "30 minutes", "45 mins", etc.
      const match = duration.match(/(\d+)/);
      if (match) {
        durationNumber = parseInt(match[1], 10);
      } else {
        return res.status(400).json({
          status: "error",
          message:
            "Invalid duration format. Please provide a number or string like '30 minutes'",
        });
      }
    }

    // Normalize activity type to lowercase to match enum values
    const normalizedType = type?.toLowerCase();

    const activity = new Activity({
      userId,
      type: normalizedType,
      name,
      description,
      duration: durationNumber,
      difficulty,
      feedback,
      timestamp: new Date(),
    });

    await activity.save();
    logger.info(`Activity saved for user {userId}`);

    /* await sendActivityCompletionEvent({
      userId,
      id: activity._id,
      type,
      name,
      description,
      duration,
      difficulty,
      feedback,
      timestamp: activity.timestamp,
    });*/
    res.status(201).json({ success: true, data: activity });
  } catch (err) {
    next(err); // error handler middleware
  }
};
