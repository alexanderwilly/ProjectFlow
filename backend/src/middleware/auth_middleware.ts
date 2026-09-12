import { Request, Response, NextFunction } from "express";
import { supabaseClient } from "../db/supabase.js";
import AuthService, { AuthUser } from "../services/auth_service.js";

const authService = new AuthService(supabaseClient);

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<any> {
  try {
    const token = req.cookies?.access_token;

    if (!token) {
      return res.status(401).json({
        message: "Authentication required. No session token provided.",
      });
    }

    const user = await authService.getUserFromToken(token);
    req.user = user;
    next();
  } catch (error: any) {
    return res.status(401).json({
      message: error.message || "Invalid or expired session token.",
    });
  }
}

export default requireAuth;
