"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = exports.AppError = void 0;
const logger_1 = require("../utils/logger");
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
const errorHandler = (err, req, res, next) => {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            status: err.status,
            message: err.message,
        });
    }
    // Handle Mongoose validation errors
    if (err.name === "ValidationError") {
        const validationErrors = Object.values(err.errors).map((error) => ({
            field: error.path,
            message: error.message,
            value: error.value,
        }));
        return res.status(400).json({
            status: "error",
            message: "Validation failed",
            errors: validationErrors,
        });
    }
    // Handle Mongoose cast errors
    if (err.name === "CastError") {
        const castError = err;
        return res.status(400).json({
            status: "error",
            message: `Invalid ${castError.path}: ${castError.message}`,
            field: castError.path,
            value: castError.value,
        });
    }
    //log unexpected errors
    logger_1.logger.error("Unexpected error: ", err);
    console.log(err);
    //send generic error for unexpected error
    return res.status(500).json({
        status: "error",
        message: "Something went wrong",
    });
};
exports.errorHandler = errorHandler;
