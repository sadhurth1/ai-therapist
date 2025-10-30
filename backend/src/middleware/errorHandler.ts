import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";
import { NullExpression } from "mongoose";

export class AppError extends Error {
  statusCode: number;
  status: string;
  isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
  }

  // Handle Mongoose validation errors
  if (err.name === "ValidationError") {
    const validationErrors = Object.values((err as any).errors).map(
      (error: any) => ({
        field: error.path,
        message: error.message,
        value: error.value,
      })
    );

    return res.status(400).json({
      status: "error",
      message: "Validation failed",
      errors: validationErrors,
    });
  }

  // Handle Mongoose cast errors
  if (err.name === "CastError") {
    const castError = err as any;
    return res.status(400).json({
      status: "error",
      message: `Invalid ${castError.path}: ${castError.message}`,
      field: castError.path,
      value: castError.value,
    });
  }

  //log unexpected errors
  logger.error("Unexpected error: ", err);
  console.log(err);

  //send generic error for unexpected error
  return res.status(500).json({
    status: "error",
    message: "Something went wrong",
  });
};
