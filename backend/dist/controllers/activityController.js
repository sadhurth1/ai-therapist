"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logActivity = void 0;
const Activity_1 = require("../models/Activity");
const logger_1 = require("../utils/logger");
//log a new activity
const logActivity = async (req, res, next) => {
    try {
        const { type, name, description, duration, difficulty, feedback } = req.body;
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
            }
            else {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid duration format. Please provide a number or string like '30 minutes'",
                });
            }
        }
        // Normalize activity type to lowercase to match enum values
        const normalizedType = type?.toLowerCase();
        const activity = new Activity_1.Activity({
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
        logger_1.logger.info(`Activity saved for user {userId}`);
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
    }
    catch (err) {
        next(err); // error handler middleware
    }
};
exports.logActivity = logActivity;
