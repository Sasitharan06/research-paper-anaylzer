import crypto from "crypto";
import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";
import { db, User } from "./database";

// JWT Secret Key (not strictly needed for decoding the firebase token, but kept for legacy fallback if any)
const JWT_SECRET = process.env.JWT_SECRET || "ai-research-paper-assistant-super-token-key-2026";

export function hashPassword(password: string): string {
  const salt = "academic_excellence_salt_2026_!";
  const hash = crypto.createHmac("sha256", salt);
  hash.update(password);
  return hash.digest("hex");
}

export function generateToken(user: { id: string; email: string; name: string }): string {
  return jwt.sign(
    { userId: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    name: string;
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
     res.status(401).json({ error: "Access denied. Authentication token is missing." });
     return;
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
     res.status(401).json({ error: "Access denied. Token malformed." });
     return;
  }

  try {
    // We decode the incoming JWT. Firebase generates an RS256 token containing user_id.
    // If it's the old custom JWT, it throws an error in decode if not standard, but we fallback.
    const decoded = jwt.decode(token) as any;
    if (!decoded) {
      throw new Error("Invalid token format");
    }
    
    // Check if it's a firebase token (has user_id) or our old custom one (has userId)
    const userId = decoded.user_id || decoded.userId;
    const email = decoded.email || "";
    const name = decoded.name || decoded.displayName || "Research Member";
    
    req.user = { userId, email, name };
    next();
  } catch (err) {
     res.status(401).json({ error: "Session expired or invalid token. Please log in again." });
  }
}

