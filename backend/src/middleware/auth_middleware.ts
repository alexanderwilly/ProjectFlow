import { Request, Response, NextFunction } from "express";
import { supabaseClient } from "../db/supabase.js";
import AuthService, { AuthUser } from "../services/auth_service.js";

const authService = new AuthService(supabaseClient);

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

/**
 * Express middleware to ensure the request is authenticated via HTTP-only cookie
 * or Authorization header. Attaches the resolved AuthUser to `req.user`.
 */
export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    let token = req.cookies?.access_token;

    if (!token && req.headers.authorization) {
      const parts = req.headers.authorization.split(" ");
      if (parts.length === 2 && parts[0].toLowerCase() === "bearer") {
        token = parts[1];
      }
    }

    if (!token) {
      return res.status(401).json({
        message: "Unauthorized: No authentication token provided.",
      });
    }

    const user = await authService.getUserFromToken(token);
    req.user = user;
    next();
  } catch (error: any) {
    return res.status(401).json({
      message: error.message || "Unauthorized: Invalid or expired session.",
    });
  }
};
