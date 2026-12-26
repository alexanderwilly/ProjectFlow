import express, { Request, Response } from "express";
import bodyParser from "body-parser";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { db } from "./db/mysql.ts";
import AuthService, { SESSION_TTL_MS } from "./services/auth_service.ts";
import UserService, { USER_TEMPLATE_PATH } from "./services/user_service.ts";
import EvidenceService, { ALLOWED_MIME_TYPES, MAX_FILE_BYTES } from "./services/evidence_service.ts";
import { storage, StorageError } from "./services/storage.ts";
import ProjectService from "./services/project_service.ts";
import { requireAuth, requireProjectLeader, requireAdmin, AuthenticatedRequest } from "./middleware/auth_middleware.ts";

const app = express();
const PORT = process.env.PORT || 8000;

// Production is flagged explicitly (APP_ENV), independent of NODE_ENV.
const IS_PRODUCTION = process.env.APP_ENV === "production";

const ALLOWED_ORIGINS = (process.env.FRONTEND_ORIGIN || "http://localhost:3000,http://127.0.0.1:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Security & Parsing Middleware
app.use(helmet());
app.use(
  cors({
    origin: ALLOWED_ORIGINS,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(bodyParser.json());
app.use(cookieParser());

const authService = new AuthService(db);
const userService = new UserService(db);
const projectService = new ProjectService(db);
const evidenceService = new EvidenceService(db);

// ==============================================================================
// Authentication Routes
// ==============================================================================

/**
 * POST /api/auth/login
 * Checks email + password and sets an HTTP-only session cookie.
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
      secure: IS_PRODUCTION,
      sameSite: "lax",
      maxAge: SESSION_TTL_MS, // SESSION_TTL_HOURS, 7 days by default
    });

    return res.status(200).json({
      message: "Login successful",
      data: user,
    });
  } catch (error: any) {
    console.error("Login failed:", error?.message);
    if (error.statusCode === 503) {
      return res.status(503).json({ message: error.message });
    }
    return res.status(401).json({
      message: "Invalid email or password.",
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
    // 503 = the database didn't answer; the session may still be fine.
    return res.status(error.statusCode === 503 ? 503 : 401).json({
      message: error.message || "Invalid or expired session",
    });
  }
});

/**
 * POST /api/auth/logout
 * Clears the HTTP-only cookie and ends the server-side session.
 */
app.post("/api/auth/logout", async (req: Request, res: Response): Promise<any> => {
  try {
    const token = req.cookies?.access_token;

    if (token) {
      await authService.logout(token);
    }

    res.clearCookie("access_token", {
      httpOnly: true,
      secure: IS_PRODUCTION,
      sameSite: "lax",
    });

    return res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error: any) {
    // Always clear the cookie even if backend revocation failed
    res.clearCookie("access_token", {
      httpOnly: true,
      secure: IS_PRODUCTION,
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
app.get("/api/admin/users", requireAuth, requireAdmin, handleGetUsers);

/**
 * POST /api/users (and /api/admin/users)
 * Creates a user account (profile + password) with their skill level.
 */
const handleCreateUser = async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const { full_name, email, skill_level, password, is_admin } = req.body;

    const newUser = await userService.createUser({
      full_name,
      email,
      skill_level,
      password,
      is_admin,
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

app.post("/api/users", requireAuth, requireAdmin, handleCreateUser);
app.post("/api/admin/users", requireAuth, requireAdmin, handleCreateUser);

/**
 * POST /api/admin/users/bulk
 * Creates many users from spreadsheet rows parsed in the browser. Every field
 * is validated again here, per row, and a bad row is skipped rather than
 * failing the batch.
 */
const handleBulkCreateUsers = async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const { rows } = req.body;

    const result = await userService.createUsersBulk(rows);

    return res.status(200).json({
      message: `${result.created.length} user(s) created, ${result.skipped.length} skipped`,
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to import users",
    });
  }
};

app.post("/api/users/bulk", requireAuth, requireAdmin, handleBulkCreateUsers);
app.post("/api/admin/users/bulk", requireAuth, requireAdmin, handleBulkCreateUsers);

/**
 * GET /api/admin/users/template-url
 * Short-lived signed URL for the bulk-upload template. Storage is private,
 * so this is the only way to hand the file to a browser.
 */
const handleGetUserTemplateUrl = async (_req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const url = await evidenceService.createDownloadUrl(USER_TEMPLATE_PATH, 300);

    return res.status(200).json({
      message: "Template link created",
      data: { url, file_name: "template-users.xlsx" },
    });
  } catch (error: any) {
    return res.status(404).json({
      message:
        "The user template has not been published yet. Run scripts/publish-user-template-local.mjs to copy templates/template-users.xlsx into local storage.",
    });
  }
};

app.get("/api/users/template-url", requireAuth, requireAdmin, handleGetUserTemplateUrl);
app.get("/api/admin/users/template-url", requireAuth, requireAdmin, handleGetUserTemplateUrl);

/**
 * PATCH /api/admin/users/:userId
 * Edit name, email, skill level, administrator access, and reset the password.
 */
const handleUpdateUser = async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const actorUserId = req.user!.id;
    const userId = req.params.userId as string;
    const { full_name, email, skill_level, password, is_admin } = req.body;

    const updated = await userService.updateUser(actorUserId, userId, {
      full_name,
      email,
      skill_level,
      password,
      is_admin,
    });

    return res.status(200).json({
      message: `User "${updated.full_name}" updated successfully`,
      data: updated,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to update user",
    });
  }
};

app.patch("/api/users/:userId", requireAuth, requireAdmin, handleUpdateUser);
app.patch("/api/admin/users/:userId", requireAuth, requireAdmin, handleUpdateUser);

/**
 * DELETE /api/admin/users/:userId
 * Permanent. Refused while the user still holds live commitments — see
 * UserService.deleteUser for the exact conditions and why each one blocks.
 */
const handleDeleteUser = async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const actorUserId = req.user!.id;
    const userId = req.params.userId as string;

    const result = await userService.deleteUser(actorUserId, userId);

    return res.status(200).json({
      message: result.message,
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to delete user",
    });
  }
};

app.delete("/api/users/:userId", requireAuth, requireAdmin, handleDeleteUser);
app.delete("/api/admin/users/:userId", requireAuth, requireAdmin, handleDeleteUser);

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
 * Creates a new project and auto-enrolls its leader. Any signed-in user may
 * create one and leads it; administrators choose the leader instead.
 */
app.post("/api/projects", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const { name, start_date, end_date, project_leader_uid } = req.body;

    const newProject = await projectService.createProject(userId, {
      name,
      start_date,
      end_date,
      project_leader_uid,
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
 * GET /api/projects/:projectId/gantt
 * Returns Gantt chart data: Jobs, Deliverables, Tasks hierarchy,
 * dynamic timeline calendar days, and months.
 */
app.get("/api/projects/:projectId/gantt", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const ganttData = await projectService.getProjectGantt(userId, projectId);

    return res.status(200).json({
      message: "Project Gantt data retrieved successfully",
      data: ganttData,
    });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to retrieve Gantt chart data",
    });
  }
});

/**
 * PATCH /api/projects/:projectId
 * Updates project details (name, end_date, project_leader_uid, is_disabled) -
 * administrators and the project leader (checked in updateProject).
 */
app.patch("/api/projects/:projectId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const { name, end_date, project_leader_uid, reason, is_disabled } = req.body;

    const updated = await projectService.updateProject(userId, projectId, {
      name,
      end_date,
      project_leader_uid,
      reason,
      is_disabled,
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
 * DELETE /api/projects/:projectId
 * Deletes a project and all associated cascading resources - administrators
 * and the project leader (checked in deleteProject).
 */
app.delete("/api/projects/:projectId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const result = await projectService.deleteProject(userId, projectId);

    return res.status(200).json({
      message: "Project deleted successfully",
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to delete project",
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
    const { title, pic_uid, type, minimal_job_level, estimated_hours, start_date, end_date, reason } = req.body;

    const updatedJob = await projectService.updateJob(userId, projectId, jobId, {
      reason,
      title,
      pic_uid,
      type,
      minimal_job_level: Number(minimal_job_level),
      estimated_hours: Number(estimated_hours),
      start_date,
      end_date,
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
 * DELETE /api/projects/:projectId/jobs/:jobId
 * Deletes a job from a project - Project Leader only.
 */
app.delete("/api/projects/:projectId/jobs/:jobId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const jobId = req.params.jobId as string;

    const result = await projectService.deleteJob(userId, projectId, jobId);

    return res.status(200).json({
      message: `Job "${result.job_code}" deleted successfully`,
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to delete job",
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

// ==============================================================================
// Deliverable & Task Management Routes (Project Leader or Job PIC)
// ==============================================================================

/**
 * POST /api/projects/:projectId/jobs/:jobId/deliverables
 * Creates a new deliverable under a job.
 */
app.post("/api/projects/:projectId/jobs/:jobId/deliverables", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const jobId = req.params.jobId as string;
    const { deliverable_code, name, workload_weight, start_date, end_date } = req.body;

    const deliverable = await projectService.createDeliverable(userId, projectId, jobId, {
      deliverable_code,
      name,
      workload_weight,
      start_date,
      end_date,
    });

    return res.status(201).json({
      message: `Deliverable "${deliverable.deliverable_code}" created successfully`,
      data: deliverable,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to create deliverable",
    });
  }
});

/**
 * PATCH /api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId
 * Updates an existing deliverable.
 */
app.patch("/api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const jobId = req.params.jobId as string;
    const deliverableId = req.params.deliverableId as string;
    const { name, workload_weight, start_date, end_date, reason } = req.body;

    const updated = await projectService.updateDeliverable(userId, projectId, jobId, deliverableId, {
      reason,
      name,
      workload_weight,
      start_date,
      end_date,
    });

    return res.status(200).json({
      message: `Deliverable "${updated.deliverable_code}" updated successfully`,
      data: updated,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to update deliverable",
    });
  }
});

/**
 * DELETE /api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId
 * Deletes a deliverable and cascade deletes child tasks & validations.
 */
app.delete("/api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const jobId = req.params.jobId as string;
    const deliverableId = req.params.deliverableId as string;

    const result = await projectService.deleteDeliverable(userId, projectId, jobId, deliverableId);

    return res.status(200).json({
      message: result.message || "Deliverable deleted successfully",
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to delete deliverable",
    });
  }
});

/**
 * POST /api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId/tasks
 * Creates a new task under a deliverable.
 */
app.post("/api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId/tasks", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const jobId = req.params.jobId as string;
    const deliverableId = req.params.deliverableId as string;
    const { task_code, name, start_date, end_date, weight, assignee_uid } = req.body;

    const task = await projectService.createTask(userId, projectId, jobId, deliverableId, {
      task_code,
      name,
      start_date,
      end_date,
      weight,
      assignee_uid,
    });

    return res.status(201).json({
      message: `Task "${task.task_code}" created successfully`,
      data: task,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to create task",
    });
  }
});

/**
 * PATCH /api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId/tasks/:taskId
 * Updates an existing task.
 */
app.patch("/api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId/tasks/:taskId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const jobId = req.params.jobId as string;
    const deliverableId = req.params.deliverableId as string;
    const taskId = req.params.taskId as string;
    const { name, start_date, end_date, weight, assignee_uid, progress, status: taskStatus, reason } = req.body;

    const updatedTask = await projectService.updateTask(userId, projectId, jobId, deliverableId, taskId, {
      reason,
      name,
      start_date,
      end_date,
      weight,
      assignee_uid,
      progress,
      status: taskStatus,
    });

    return res.status(200).json({
      message: `Task "${updatedTask.task_code}" updated successfully`,
      data: updatedTask,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to update task",
    });
  }
});

/**
 * DELETE /api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId/tasks/:taskId
 * Deletes a task and its validations.
 */
app.delete("/api/projects/:projectId/jobs/:jobId/deliverables/:deliverableId/tasks/:taskId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const jobId = req.params.jobId as string;
    const deliverableId = req.params.deliverableId as string;
    const taskId = req.params.taskId as string;

    const result = await projectService.deleteTask(userId, projectId, jobId, deliverableId, taskId);

    return res.status(200).json({
      message: result.message || "Task deleted successfully",
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to delete task",
    });
  }
});

/**
 * GET /api/projects/:projectId/workspace/tasks
 * Retrieves the user's allocated tasks and subtasks within the project hierarchy.
 */
app.get("/api/projects/:projectId/workspace/tasks", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const data = await projectService.getWorkspaceTasks(userId, projectId);

    return res.status(200).json({
      message: "Workspace tasks fetched successfully",
      data,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to fetch workspace tasks",
    });
  }
});

/**
 * POST /api/projects/:projectId/tasks/:taskId/subtasks
 * Creates a new subtask under a task.
 */
app.post("/api/projects/:projectId/tasks/:taskId/subtasks", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const taskId = req.params.taskId as string;
    const { name } = req.body;

    const newSubtask = await projectService.createSubtask(userId, projectId, taskId, name);

    return res.status(201).json({
      message: "Subtask created successfully",
      data: newSubtask,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to create subtask",
    });
  }
});

/**
 * PATCH /api/projects/:projectId/tasks/:taskId/subtasks/:subtaskId
 * Updates a subtask (rename or toggle completion).
 */
app.patch("/api/projects/:projectId/tasks/:taskId/subtasks/:subtaskId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const taskId = req.params.taskId as string;
    const subtaskId = req.params.subtaskId as string;
    const { name, is_completed } = req.body;

    const updatedSubtask = await projectService.updateSubtask(userId, projectId, taskId, subtaskId, {
      name,
      is_completed,
    });

    return res.status(200).json({
      message: "Subtask updated successfully",
      data: updatedSubtask,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to update subtask",
    });
  }
});

/**
 * DELETE /api/projects/:projectId/tasks/:taskId/subtasks/:subtaskId
 * Deletes a subtask.
 */
app.delete("/api/projects/:projectId/tasks/:taskId/subtasks/:subtaskId", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const taskId = req.params.taskId as string;
    const subtaskId = req.params.subtaskId as string;

    const result = await projectService.deleteSubtask(userId, projectId, taskId, subtaskId);

    return res.status(200).json({
      message: result.message || "Subtask deleted successfully",
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to delete subtask",
    });
  }
});

/**
 * POST /api/projects/:projectId/tasks/:taskId/claims
 * Submits a work progress claim for a task.
 */
app.post("/api/projects/:projectId/tasks/:taskId/claims", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const taskId = req.params.taskId as string;
    const { durationMinutes, description, claimed_progress, progress, proof_link, claim_no, attachments } = req.body;

    const result = await projectService.submitTaskClaim(userId, projectId, taskId, {
      durationMinutes,
      description,
      claimed_progress: claimed_progress !== undefined ? claimed_progress : progress,
      proof_link,
      claim_no,
      attachments,
    });

    return res.status(201).json({
      message: result.message || "Claim submitted successfully",
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to submit claim",
    });
  }
});

/**
 * GET /api/projects/:projectId/workspace/claims
 * Returns all claims submitted by the authenticated user for this project.
 */
app.get("/api/projects/:projectId/workspace/claims", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const data = await projectService.getWorkspaceClaims(userId, projectId);
    return res.status(200).json({ data });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to fetch workspace claims",
    });
  }
});

/**
 * GET /api/projects/:projectId/workspace/validations
 * Returns all validation records for tasks assigned to the authenticated user for this project.
 */
app.get("/api/projects/:projectId/workspace/validations", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const data = await projectService.getWorkspaceValidations(userId, projectId);
    return res.status(200).json({ data });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to fetch workspace validations",
    });
  }
});

// ==============================================================================
// Project Logs Routes (Daily Work, Validator, Assignment History)
// ==============================================================================

/**
 * GET /api/projects/:projectId/logs/daily-work
 * Returns project-wide stream of all daily work claims.
 */
app.get("/api/projects/:projectId/logs/daily-work", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const data = await projectService.getDailyWorkLogs(userId, projectId);
    return res.status(200).json({ data });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to fetch daily work logs",
    });
  }
});

/**
 * GET /api/projects/:projectId/logs/validator
 * Returns project-wide stream of all validation logs.
 */
app.get("/api/projects/:projectId/logs/validator", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const data = await projectService.getValidatorLogs(userId, projectId);
    return res.status(200).json({ data });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to fetch validator logs",
    });
  }
});

/**
 * GET /api/projects/:projectId/logs/change
 * Returns the project change log: job, deliverable and task create/update/delete
 * entries plus PIC and task-assignee allocations.
 */
app.get("/api/projects/:projectId/logs/change", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const data = await projectService.getChangeLogs(userId, projectId);
    return res.status(200).json({ data });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to fetch change logs",
    });
  }
});

// ==============================================================================
// Project Validation Management Routes
// ==============================================================================

/**
 * GET /api/projects/:projectId/validations
 * Returns complete project validations partitioned into myValidations and allValidations.
 */
app.get("/api/projects/:projectId/validations", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;

    const data = await projectService.getProjectValidationList(userId, projectId);
    return res.status(200).json({ data });
  } catch (error: any) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: error.message || "Failed to fetch project validations",
    });
  }
});

/**
 * POST /api/projects/:projectId/validations/:validationId/decision
 * Submits approval or rejection decision for a task validation.
 */
/**
 * POST /api/projects/:projectId/tasks/:taskId/claims/upload-url
 * Step 1 of attaching evidence to a claim: authorises the upload, reserves the
 * claim number, and returns signed URLs the browser uploads to directly. File
 * bytes never pass through this API.
 */
app.post("/api/projects/:projectId/tasks/:taskId/claims/upload-url", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const taskId = req.params.taskId as string;
    const { files } = req.body;

    const result = await projectService.prepareClaimUpload(userId, projectId, taskId, files);

    return res.status(200).json({
      message: "Upload authorised",
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to prepare the upload",
    });
  }
});

/**
 * POST /api/projects/:projectId/validations/:validationId/upload-url
 * Same as above for validator-note evidence. No number is reserved: the
 * validation row already carries its validation_no.
 */
app.post("/api/projects/:projectId/validations/:validationId/upload-url", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const validationId = req.params.validationId as string;
    const { files } = req.body;

    const result = await projectService.prepareValidationUpload(userId, projectId, validationId, files);

    return res.status(200).json({
      message: "Upload authorised",
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to prepare the upload",
    });
  }
});

/**
 * GET /api/projects/:projectId/attachments/:attachmentId/url
 * Short-lived signed read URL. Storage is private, so this is the only way
 * to open evidence.
 */
app.get("/api/projects/:projectId/attachments/:attachmentId/url", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const attachmentId = req.params.attachmentId as string;

    const result = await projectService.getAttachmentDownloadUrl(userId, projectId, attachmentId);

    return res.status(200).json({
      message: "Attachment link created",
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to open this attachment",
    });
  }
});

app.post("/api/projects/:projectId/validations/:validationId/decision", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const userId = req.user!.id;
    const projectId = req.params.projectId as string;
    const validationId = req.params.validationId as string;
    const { decision, revised_progress, reason, attachments } = req.body;

    const result = await projectService.submitValidationDecision(userId, projectId, validationId, {
      decision,
      revised_progress,
      reason,
      attachments,
    });

    return res.status(200).json({
      message: result.message,
      data: result,
    });
  } catch (error: any) {
    const status = error.statusCode || 400;
    return res.status(status).json({
      message: error.message || "Failed to submit validation decision",
    });
  }
});

// ==============================================================================
// File Storage Routes (local disk; replaces Supabase Storage signed URLs)
// ==============================================================================

/**
 * PUT /api/files/upload?token=...
 * Target of the signed upload URLs handed out by the upload-url routes. The
 * token is the authorisation: it names the one object path it may write and
 * expires, exactly like a Supabase signed upload URL.
 */
app.put(
  "/api/files/upload",
  express.raw({ type: () => true, limit: MAX_FILE_BYTES }),
  async (req: Request, res: Response): Promise<any> => {
    try {
      const path = await storage.putFromToken(
        String(req.query.token || ""),
        req.body,
        String(req.headers["content-type"] || ""),
        ALLOWED_MIME_TYPES,
        MAX_FILE_BYTES
      );
      return res.status(200).json({ message: "Uploaded", data: { path } });
    } catch (error: any) {
      const status = error instanceof StorageError ? error.statusCode : 500;
      return res.status(status).json({ message: error.message || "Failed to store the file." });
    }
  }
);

/**
 * GET /api/files/download?token=...
 * Target of the signed read URLs. Streams the file inline (images and PDFs
 * open in the browser) under its original file name.
 */
app.get("/api/files/download", async (req: Request, res: Response): Promise<any> => {
  try {
    const file = await storage.openFromToken(String(req.query.token || ""));
    res.setHeader("Content-Type", file.contentType);
    res.setHeader("Content-Length", String(file.size));
    res.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(file.fileName)}`);
    res.setHeader("Cache-Control", "private, no-store");
    file.stream.on("error", () => res.destroy());
    file.stream.pipe(res);
  } catch (error: any) {
    const status = error instanceof StorageError ? error.statusCode : 500;
    return res.status(status).json({ message: error.message || "Failed to read the file." });
  }
});

// Upload bodies over MAX_FILE_BYTES are rejected by express.raw before the handler.
app.use((error: any, _req: Request, res: Response, next: any) => {
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ message: "The uploaded file is too large." });
  }
  return next(error);
});

// Run Server
app.listen(PORT, () => {
  console.log(`ProjectFlow Backend running on port ${PORT}`);
});

