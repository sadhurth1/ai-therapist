import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/user";

declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

export const auth = async (req: Request, res: Response, next: NextFunction) => {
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

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET_KEY || "your-secret-key"
    ) as any;
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: "User not found!" });
    }

    req.user = user;
    next();
  } catch (err) {
    //console.log("erroe?")
    return res
      .status(401)
      .json({ message: "Invalid authentication token!!!", err });
  }
};
