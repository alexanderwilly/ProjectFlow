import express, { Request, Response } from "express";
import bodyParser from "body-parser";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { supabaseClient } from "../db/supabase.js";
import AuthService from "../services/auth_service.js";
import UserService from "../services/user_service.js";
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
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(bodyParser.json());
app.use(cookieParser());

const authService = new AuthService(supabaseClient);
const userService = new UserService(supabaseClient);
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
// User Directory & Admin Routes
// ==============================================================================

/**
 * GET /api/users (and /api/admin/users)
 * Returns all users in the system with their calculated workload metrics.
 */
const handleGetUsers = async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const users = await userService.getAllUsersWithWorkload();

    return res.status(200).json({
      message: "Users retrieved successfully",
      data: users,
    });
  } catch (error: any) {
    return res.status(500).json({
      message: error.message || "Failed to retrieve user directory",
    });
  }
};

app.get("/api/users", requireAuth, handleGetUsers);
app.get("/api/admin/users", requireAuth, handleGetUsers);

/**
 * POST /api/users (and /api/admin/users)
 * Provisions a new user in Supabase Auth and updates public.users with their skill level.
 */
const handleCreateUser = async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const { full_name, email, skill_level, password } = req.body;

    const newUser = await userService.createUser({
      full_name,
      email,
      skill_level,
      password,
    });

    return res.status(201).json({
      message: `User "${newUser.full_name}" created successfully`,
      data: newUser,
    });
  } catch (error: any) {
    return res.status(400).json({
      message: error.message || "Failed to create user",
    });
  }
};

app.post("/api/users", requireAuth, handleCreateUser);
app.post("/api/admin/users", requireAuth, handleCreateUser);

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
 * Creates a new project and auto-enrolls the creator as project leader.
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
      message: `Project "${newProject.name}" created successfully`,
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
 * Checks whether the project exists and if the user is authorized to enter.
 */
app.get("/api/projects/:projectId/access", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const access = await projectService.checkProjectAccess(userId, projectId);

    if (!access.projectExists) {
      return res.status(404).json({
        message: "Project does not exist",
        data: access,
      });
    }

    if (!access.hasAccess) {
      return res.status(403).json({
        message: "Access denied. You are not authorized to view this project.",
        data: access,
      });
    }

    return res.status(200).json({
      message: "Access granted",
      data: access,
    });
  } catch (error: any) {
    return res.status(500).json({
      message: error.message || "Failed to verify project access",
    });
  }
});

/**
 * GET /api/projects/:projectId
 * Returns project details if authorized.
 */
app.get("/api/projects/:projectId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const project = await projectService.getProjectById(userId, projectId);

    return res.status(200).json({
      message: "Project details retrieved successfully",
      data: project,
    });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to retrieve project details",
    });
  }
});

/**
 * GET /api/projects/:projectId/dashboard
 * Consolidated dashboard endpoint: returns project header, KPIs, jobs overview,
 * hierarchical progress table, role-scoped validator notifications, and team members.
 */
app.get("/api/projects/:projectId/dashboard", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const dashboardData = await projectService.getProjectDashboard(userId, projectId);

    return res.status(200).json({
      message: "Project dashboard retrieved successfully",
      data: dashboardData,
    });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to retrieve project dashboard data",
    });
  }
});

/**
 * PATCH /api/projects/:projectId
 * Updates project details (name, end_date) - Project Leader only.
 */
app.patch("/api/projects/:projectId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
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
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to update project",
    });
  }
});

/**
 * GET /api/projects/:projectId/jobs
 * Retrieves all jobs in a project enriched with PIC, progress, remaining hours,
 * project leader status, and enrolled members.
 */
app.get("/api/projects/:projectId/jobs", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const data = await projectService.getProjectJobs(userId, projectId);

    return res.status(200).json({
      message: "Project jobs retrieved successfully",
      data,
    });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to retrieve project jobs",
    });
  }
});

/**
 * POST /api/projects/:projectId/jobs
 * Creates a new job in a project - Project Leader only.
 */
app.post("/api/projects/:projectId/jobs", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const { job_code, title, pic_uid, type, minimal_job_level, estimated_hours, start_date, end_date } = req.body;

    const newJob = await projectService.createJob(userId, projectId, {
      job_code,
      title,
      pic_uid,
      type,
      minimal_job_level,
      estimated_hours,
      start_date,
      end_date,
    });

    return res.status(201).json({
      message: `Job "${newJob.job_code}: ${newJob.title}" created successfully`,
      data: newJob,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to create job",
    });
  }
});

/**
 * GET /api/projects/:projectId/jobs/:jobId
 * Retrieves detailed job information including deliverables, tasks, PIC profile,
 * progress, remaining hours, and enrolled members.
 * Returns 403 if unauthorized or if project/job not found.
 */
app.get("/api/projects/:projectId/jobs/:jobId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const jobId = req.params.jobId as string;

    const jobDetail = await projectService.getJobDetail(userId, projectId, jobId);

    return res.status(200).json({
      message: "Job details fetched successfully",
      data: jobDetail,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to fetch job details",
    });
  }
});

/**
 * GET /api/projects/:projectId/members
 * Retrieves all enrolled members for a project.
 */
app.get("/api/projects/:projectId/members", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const members = await projectService.getProjectMembers(userId, projectId);

    return res.status(200).json({
      message: "Project members retrieved successfully",
      data: members,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to retrieve project members",
    });
  }
});

/**
 * PATCH /api/projects/:projectId/jobs/:jobId
 * Updates job details (title, pic_uid, type, minimal_job_level, estimated_hours) - Project Leader only.
 */
app.patch("/api/projects/:projectId/jobs/:jobId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const jobId = req.params.jobId as string;
    const { title, pic_uid, type, minimal_job_level, estimated_hours } = req.body;

    const updatedJob = await projectService.updateJob(userId, projectId, jobId, {
      title,
      pic_uid,
      type,
      minimal_job_level: Number(minimal_job_level),
      estimated_hours: Number(estimated_hours),
    });

    return res.status(200).json({
      message: `Job "${updatedJob.job_code}" updated successfully`,
      data: updatedJob,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to update job",
    });
  }
});

/**
 * GET /api/projects/:projectId/team
 * Retrieves complete team workload details and metrics for a project.
 */
app.get("/api/projects/:projectId/team", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const teamData = await projectService.getProjectTeam(userId, projectId);

    return res.status(200).json({
      message: "Project team retrieved successfully",
      data: teamData,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to retrieve project team",
    });
  }
});

/**
 * POST /api/projects/:projectId/members
 * Invites and enrolls a new member into a project - Project Leader only.
 */
app.post("/api/projects/:projectId/members", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const { user_id, role } = req.body;

    const newEnrollment = await projectService.inviteProjectMember(userId, projectId, user_id, role);

    return res.status(201).json({
      message: "Team member enrolled successfully",
      data: newEnrollment,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to enroll team member",
    });
  }
});

// Run Server
app.listen(PORT, () => {
  console.log(`ProjectFlow Backend running on port ${PORT}`);
});
