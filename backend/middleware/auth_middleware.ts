import { Request, Response, NextFunction } from "express";
import { db } from "../db/mysql.ts";
import AuthService, { AuthUser } from "../services/auth_service.ts";

const authService = new AuthService(db);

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
    // 503 = the database didn't answer; the session may still be fine.
    return res.status(error.statusCode === 503 ? 503 : 401).json({
      message: error.message || "Invalid or expired session token.",
    });
  }
}

/**
 * Restricts a route to users who lead at least one project. There is no global
 * admin flag in the schema, so project leadership is the closest thing to an
 * elevated role: either owning a project or holding a "leader" enrollment.
 *
 * Must run after requireAuth, which populates req.user.
 */
export async function requireProjectLeader(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<any> {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const { count: ownedCount, error: ownedError } = await db
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("project_leader_uid", userId);

    if (ownedError) throw new Error(ownedError.message);

    if ((ownedCount ?? 0) > 0) {
      return next();
    }

    const { count: enrolledCount, error: enrolledError } = await db
      .from("project_enrollments")
      .select("project_id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("role", "leader");

    if (enrolledError) throw new Error(enrolledError.message);

    if ((enrolledCount ?? 0) > 0) {
      return next();
    }

    return res.status(403).json({
      message: "Only project leaders can perform this action.",
    });
  } catch (error: any) {
    return res.status(500).json({
      message: error.message || "Failed to verify project leader permissions.",
    });
  }
}

/**
 * Restricts a route to users with is_admin = true.
 * Must run after requireAuth, which populates req.user.
 */
export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<any> {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    if (!user.is_admin) {
      return res.status(403).json({
        message: "Access denied. Admin privileges required.",
      });
    }

    return next();
  } catch (error: any) {
    return res.status(500).json({
      message: error.message || "Failed to verify admin permissions.",
    });
  }
}

export default requireAuth;
