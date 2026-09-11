import express, { Request, Response } from "express";
import bodyParser from "body-parser";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { supabaseClient } from "../db/supabase.js";
import AuthService from "../services/auth_service.js";
import ProjectService from "../services/project_service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth_middleware.js";

const app = express();
const PORT = process.env.PORT || 8000;

// Security & Parsing Middleware
app.use(helmet());
app.use(
  cors({
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(bodyParser.json());
app.use(cookieParser());

const authService = new AuthService(supabaseClient);
const projectService = new ProjectService(supabaseClient);

// ==============================================================================
// Authentication Routes
// ==============================================================================

/**
 * POST /api/auth/login
 * Authenticates user with Supabase and sets an HTTP-only JWT cookie.
 */
app.post("/api/auth/login", async (req: Request, res: Response): Promise<any> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please enter both email and password.",
      });
    }

    const { accessToken, user } = await authService.authenticateUser(
      email,
      password
    );

    // Set secure HTTP-only cookie
    res.cookie("access_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(200).json({
      message: "Login successful",
      data: user,
    });
  } catch (error: any) {
    return res.status(401).json({
      message: error.message || "Authentication failed",
    });
  }
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user based on the HTTP-only cookie.
 */
app.get("/api/auth/me", async (req: Request, res: Response): Promise<any> => {
  try {
    const token = req.cookies?.access_token;

    if (!token) {
      return res.status(401).json({
        message: "No authentication token provided.",
      });
    }

    const user = await authService.getUserFromToken(token);

    return res.status(200).json({
      message: "Session valid",
      data: user,
    });
  } catch (error: any) {
    return res.status(401).json({
      message: error.message || "Invalid or expired session",
    });
  }
});

/**
 * POST /api/auth/logout
 * Clears the HTTP-only cookie and revokes the Supabase session.
 */
app.post("/api/auth/logout", async (req: Request, res: Response): Promise<any> => {
  try {
    const token = req.cookies?.access_token;

    if (token) {
      await authService.logout(token);
    }

    res.clearCookie("access_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error: any) {
    // Always clear the cookie even if backend revocation failed
    res.clearCookie("access_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({
      message: "Logged out successfully",
    });
  }
});

// ==============================================================================
// Project Routes
// ==============================================================================

/**
 * GET /api/projects
 * Returns all projects assigned to the authenticated user (as leader or enrolled member).
 */
app.get("/api/projects", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projects = await projectService.getAssignedProjects(userId);

    return res.status(200).json({
      message: "Projects retrieved successfully",
      data: projects,
    });
  } catch (error: any) {
    return res.status(500).json({
      message: error.message || "Failed to retrieve projects",
    });
  }
});

/**
 * POST /api/projects
 * Creates a new project with the authenticated user as project leader and enrolls them as leader.
 */
app.post("/api/projects", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const { name, start_date, end_date } = req.body;

    const newProject = await projectService.createProject(userId, {
      name,
      start_date,
      end_date,
    });

    return res.status(201).json({
      message: "Project created successfully",
      data: newProject,
    });
  } catch (error: any) {
    return res.status(400).json({
      message: error.message || "Failed to create project",
    });
  }
});

/**
 * GET /api/projects/:projectId/access
 * Checks whether the authenticated user has authorization to access the specified project.
 * Returns 200 if authorized, 403 if unauthorized, 404 if project does not exist.
 */
app.get(
  "/api/projects/:projectId/access",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<any> => {
    try {
      const userId = req.user!.id;
      const projectId = req.params.projectId as string;

      if (!projectId) {
        return res.status(400).json({
          message: "Project ID is required.",
        });
      }

      const accessResult = await projectService.checkProjectAccess(
        userId,
        projectId
      );

      if (!accessResult.projectExists) {
        return res.status(404).json({
          message: "Project not found.",
          exists: false,
          authorized: false,
        });
      }

      if (!accessResult.hasAccess) {
        return res.status(403).json({
          message: "Access denied. You are not enrolled in this project.",
          exists: true,
          authorized: false,
        });
      }

      return res.status(200).json({
        message: "Access granted.",
        exists: true,
        authorized: true,
        role: accessResult.role,
        data: accessResult.project,
      });
    } catch (error: any) {
      return res.status(500).json({
        message: error.message || "Failed to verify project access.",
      });
    }
  }
);

/**
 * GET /api/projects/:projectId/dashboard
 * Retrieves consolidated dashboard data for a project (KPIs, jobs, deliverables, tasks, team, validations).
 */
app.get(
  "/api/projects/:projectId/dashboard",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<any> => {
    try {
      const userId = req.user!.id;
      const projectId = req.params.projectId as string;

      if (!projectId) {
        return res.status(400).json({
          message: "Project ID is required.",
        });
      }

      const dashboardData = await projectService.getProjectDashboardData(
        userId,
        projectId
      );

      return res.status(200).json({
        message: "Project dashboard data retrieved successfully",
        data: dashboardData,
      });
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return res.status(statusCode).json({
        message: error.message || "Failed to retrieve project dashboard data",
      });
    }
  }
);

/**
 * PATCH /api/projects/:projectId
 * Updates project details (Project Leader only).
 */
app.patch(
  "/api/projects/:projectId",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<any> => {
    try {
      const userId = req.user!.id;
      const projectId = req.params.projectId as string;
      const { name, end_date } = req.body;

      const updated = await projectService.updateProject(userId, projectId, {
        name,
        end_date,
      });

      return res.status(200).json({
        message: "Project updated successfully",
        data: updated,
      });
    } catch (error: any) {
      const statusCode = error.statusCode || 400;
      return res.status(statusCode).json({
        message: error.message || "Failed to update project",
      });
    }
  }
);

// Run Server
app.listen(PORT, () => {
  console.log(`ProjectFlow Backend running on port ${PORT}`);
});
