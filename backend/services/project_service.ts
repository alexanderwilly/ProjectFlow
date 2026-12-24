import { Db } from "../db/mysql.ts";
import EvidenceService, { AttachmentInput, AttachmentRecord, UploadRequestFile, UploadTarget } from "./evidence_service.ts";

export interface ProjectResponse {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  project_leader_uid?: string;
  project_leader_name: string;
  role?: string;
  is_disabled?: boolean;
  isOverdue?: boolean;
}

export interface CreateProjectInput {
  name: string;
  start_date: string;
  end_date: string;
  /** Used only when an administrator creates the project. */
  project_leader_uid?: string;
}

/**
 * Why a project (or something inside it) is frozen. Locks cascade downwards:
 * a lock at one level freezes every level beneath it, and is cleared by the
 * role one step above — admin -> project leader -> PIC -> assignee.
 */
export type LockReason =
  | "disabled"
  | "project_overdue"
  | "job_overdue"
  | "task_overdue";

export interface ProjectLock {
  isDisabled: boolean;
  isOverdue: boolean;
  isReadOnly: boolean;
  endDate: string | null;
  reason: LockReason | null;
}

export interface ProjectAccessResult {
  projectExists: boolean;
  hasAccess: boolean;
  isLeader?: boolean;
  role?: string;
  lock?: ProjectLock;
  project?: {
    id: string;
    name: string;
    start_date?: string;
    end_date?: string;
    project_leader_uid: string;
    is_disabled?: boolean;
  };
}

export interface ProjectDashboardHeader {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  project_leader_uid: string;
  project_leader_name: string;
  project_leader_email?: string;
  isProjectLeader: boolean;
  /** Whether this user may edit or delete the project (see canManageProject). */
  canEditProject: boolean;
  userRole?: string;
}

export interface ProjectDashboardKPI {
  totalJobs: number;
  totalDeliverables: number;
  taskStats: {
    total: number;
    completed: number;
    inProgress: number;
    toReview: number;
    toDo: number;
    overallPercentage: number;
  };
}

export interface ProjectDashboardJobOverview {
  id: string;
  job_code: string;
  title: string;
  pic_uid: string;
  picName: string;
  tasksCount: number;
  progress: number;
}

export interface ProjectDashboardProgressDeliverable {
  id: string;
  code: string;
  name: string;
  letter: string;
  percentComplete: number;
  weight: number;
  estWeightPercentage: number;
  weightPercentage: number;
  total: number;
}

export interface ProjectDashboardProgressJob {
  id: string;
  code: string;
  title: string;
  weight: number;
  estWeightPercentage: number;
  weightPercentage: number;
  deliverables: ProjectDashboardProgressDeliverable[];
}

export interface ProjectDashboardProgressTable {
  jobs: ProjectDashboardProgressJob[];
  totalProjectWeight: number;
  grandTotalPercentage: number;
}

export interface ProjectDashboardPendingValidation {
  id: string;
  job_code: string;
  deliverable_code: string;
  deliverable_name: string;
  task_code: string;
  task_name: string;
  assignee_name: string;
  submitted_at: string;
  status: string;
}

export interface ProjectDashboardValidatorNotification {
  canView: boolean;
  allPendingCount: number;
  pendingValidations: ProjectDashboardPendingValidation[];
}

export interface ProjectDashboardTeamMember {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isLeader: boolean;
  dateJoined: string;
  totalTasks: number;
  completedTasks: number;
  progressPercentage: number;
  workloadLevel: "low" | "moderate" | "high";
  workloadLabel: string;
}

export interface ProjectDashboardData {
  project: ProjectDashboardHeader;
  kpi: ProjectDashboardKPI;
  jobsOverview: ProjectDashboardJobOverview[];
  progressTable: ProjectDashboardProgressTable;
  validatorNotification: ProjectDashboardValidatorNotification;
  teamMembers: ProjectDashboardTeamMember[];
}

export interface ProjectEnrolledUser {
  id: string;
  full_name: string;
  email: string;
  skill_level: number;
  role?: string;
}

export interface TeamMemberWorkload {
  id: string;
  fullName: string;
  email: string;
  skillLevel: number;
  role: string;
  isLeader: boolean;
  dateJoined: string;
  totalTasks: number;
  completedTasks: number;
  openedTasks: number;
  overduedTasks: number;
  totalEstimatedHours: number;
  completedHours: number;
  remainingHours: number;
  progressPercentage: number;
  workloadLevel: "low" | "moderate" | "high";
  workloadLabel: string;
}

export interface ProjectTeamResponse {
  project: {
    id: string;
    name: string;
    isProjectLeader: boolean;
  };
  teamMembers: TeamMemberWorkload[];
}

export interface EnrichedProjectJob {
  id: string;
  project_id: string;
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
  start_date: string;
  end_date: string;
  startDate: string;
  endDate: string;
  created_at?: string;
  modified_at?: string;
  pic: ProjectEnrolledUser;
  progress: number;
  remainingHours: number;
  picMeetsMinLevel: boolean;
  deliverablesCount: number;
  tasksCount: number;
}

export interface ProjectJobsResponse {
  project: {
    id: string;
    name: string;
    start_date?: string;
    end_date?: string;
    isProjectLeader: boolean;
    lock?: ProjectLock;
  };
  jobs: EnrichedProjectJob[];
  enrolledMembers: ProjectEnrolledUser[];
}

/** Mirrors public.log_type_enum. */
export type LogType =
  | "job_created"
  | "job_updated"
  | "job_deleted"
  | "deliverable_created"
  | "deliverable_updated"
  | "deliverable_deleted"
  | "task_created"
  | "task_updated"
  | "task_deleted"
  | "pic_assigned"
  | "task_assigned";

export interface ChangeLogEntry {
  logId: string;
  transactionNumber: number;
  logType: LogType;
  changeLogText: string;
  reason: string | null;
  actorName: string;
  createdAt: string;
}

export interface CreateJobInput {
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
  start_date?: string;
  end_date?: string;
}

export interface UpdateJobInput {
  /** Required free-text justification; also applied to the PIC reallocation, if any. */
  reason?: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
  start_date?: string;
  end_date?: string;
}

export interface CreateDeliverableInput {
  deliverable_code: string;
  name: string;
  workload_weight: number;
  start_date?: string;
  end_date?: string;
}

export interface UpdateDeliverableInput {
  /** Required free-text justification. */
  reason?: string;
  name: string;
  workload_weight: number;
  start_date?: string;
  end_date?: string;
}

export interface CreateTaskInput {
  task_code: string;
  name: string;
  start_date: string;
  end_date: string;
  weight: number;
  assignee_uid: string;
}

export interface UpdateTaskInput {
  /** Required free-text justification; also applied to the assignee reallocation, if any. */
  reason?: string;
  name: string;
  start_date: string;
  end_date: string;
  weight: number;
  assignee_uid: string;
  progress?: number;
  status?: string;
}

export interface EnrichedDeliverableTask {
  id: string;
  deliverable_id: string;
  task_code: string;
  name: string;
  start_date: string;
  end_date: string;
  weight: number;
  progress: number;
  status: string;
  assignee_uid: string;
  created_at?: string;
  modified_at?: string;
  assignee: ProjectEnrolledUser;
}

export interface EnrichedJobDeliverable {
  id: string;
  job_id: string;
  deliverable_code: string;
  name: string;
  workload_weight: number;
  start_date?: string;
  end_date?: string;
  created_at?: string;
  modified_at?: string;
  tasks: EnrichedDeliverableTask[];
  totalWeight: number;
  totalProgress: number;
}

export interface WorkspaceSubtask {
  id: string;
  task_id: string;
  name: string;
  is_completed: boolean;
  created_at: string;
  modified_at: string;
}

export interface WorkspaceTask {
  id: string;
  deliverable_id: string;
  task_code: string;
  name: string;
  start_date: string;
  end_date: string;
  weight: number;
  progress: number;
  status: string;
  assignee_uid: string;
  created_at: string;
  modified_at: string;
  hasClaimToday: boolean;
  isOverdue?: boolean;
  subtasks: WorkspaceSubtask[];
}

export interface WorkspaceDeliverable {
  id: string;
  job_id: string;
  deliverable_code: string;
  name: string;
  created_at?: string;
  modified_at?: string;
  tasks: WorkspaceTask[];
}

export interface WorkspaceJob {
  id: string;
  project_id: string;
  job_code: string;
  title: string;
  type: "quantitative" | "qualitative";
  end_date?: string;
  isOverdue?: boolean;
  created_at?: string;
  modified_at?: string;
  deliverables: WorkspaceDeliverable[];
}

export interface UserWorkspaceData {
  projectName: string;
  currentUser: {
    id: string;
    full_name: string;
    email: string;
  };
  jobs: WorkspaceJob[];
  totalTasks: number;
  totalSubtasks: number;
  completedSubtasks: number;
  lock?: ProjectLock;
}

export interface JobDetailData {
  id: string;
  project_id: string;
  projectName: string;
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
  start_date: string;
  end_date: string;
  startDate: string;
  endDate: string;
  created_at?: string;
  modified_at?: string;
  pic: ProjectEnrolledUser;
  picMeetsMinLevel: boolean;
  remainingHours: number;
  jobProgress: number;
  isProjectLeader: boolean;
  isJobPic: boolean;
  canManageDeliverablesAndTasks: boolean;
  userRole?: string;
  deliverables: EnrichedJobDeliverable[];
  totalTasks: number;
  isOverdue?: boolean;
}

export interface JobDetailResponse {
  project: {
    id: string;
    name: string;
    start_date: string;
    end_date: string;
    project_leader_uid: string;
    isProjectLeader: boolean;
    lock?: ProjectLock;
  };
  job: JobDetailData;
  enrolledMembers: ProjectEnrolledUser[];
}

export interface GanttTaskItem {
  id: string;
  type: "task";
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  progress: number;
  status: string;
  assigneeId: string;
  assigneeName: string;
  deliverableId: string;
}

export interface GanttDeliverableItem {
  id: string;
  type: "deliverable";
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  progress: number;
  workloadWeight: number;
  jobId: string;
  tasks: GanttTaskItem[];
}

export interface GanttJobItem {
  id: string;
  type: "job";
  code: string;
  title: string;
  startDate: string;
  endDate: string;
  progress: number;
  workloadWeight: number;
  picId: string;
  picName: string;
  jobType: string;
  deliverables: GanttDeliverableItem[];
}

export interface TimelineDay {
  dateStr: string;
  dayNumber: number;
  dayName: string;
  isWeekend: boolean;
  isToday: boolean;
  isMonthEnd: boolean;
}

export interface TimelineMonth {
  monthKey: string;
  label: string;
  daysCount: number;
  startIndex: number;
}

export interface ProjectGanttData {
  projectId: string;
  projectName: string;
  jobs: GanttJobItem[];
  days: TimelineDay[];
  months: TimelineMonth[];
  minDateStr: string;
  maxDateStr: string;
  todayIndex: number;
}

/**
 * Progress of a group of tasks, weighted by each task's weight (1-10): a
 * weight-10 task counts ten times a weight-1 task. Every progress figure (project,
 * job, deliverable, member, Gantt) goes through here so the same tasks always
 * produce the same percentage. Falls back to a plain average when no task in
 * the group has a weight. Unrounded; callers round for display.
 */
export function weightedProgress(tasks: { progress?: number | null; weight?: number | null }[]): number {
  if (tasks.length === 0) return 0;
  const progressOf = (t: { progress?: number | null }) => (typeof t.progress === "number" ? t.progress : 0);
  const weightOf = (t: { weight?: number | null }) => (typeof t.weight === "number" && t.weight > 0 ? t.weight : 0);
  const totalWeight = tasks.reduce((sum, t) => sum + weightOf(t), 0);
  if (totalWeight === 0) {
    return tasks.reduce((sum, t) => sum + progressOf(t), 0) / tasks.length;
  }
  return tasks.reduce((sum, t) => sum + progressOf(t) * weightOf(t), 0) / totalWeight;
}

export class ProjectService {
  private db: Db;
  private evidence: EvidenceService;

  constructor(db: Db) {
    this.db = db;
    this.evidence = new EvidenceService(db);
  }

  /**
   * Fetch all projects where the user is either the project leader or an enrolled member,
   * or all projects in the database if the user is an admin.
   */
  async getAssignedProjects(userId: string): Promise<ProjectResponse[]> {
    // 1. Check if user is an admin
    const { data: userProfile } = await this.db
      .from("users")
      .select("is_admin")
      .eq("id", userId)
      .maybeSingle();

    const isAdmin = !!userProfile?.is_admin;

    // 2. Fetch all project enrollments for this user
    const { data: enrollments, error: enrollError } = await this.db
      .from("project_enrollments")
      .select("project_id, role")
      .eq("user_id", userId);

    if (enrollError) {
      console.warn("Failed to fetch project enrollments:", enrollError.message);
    }

    const enrolledProjectIds = (enrollments || []).map((e) => e.project_id);
    const roleMap = new Map<string, string>();
    (enrollments || []).forEach((e) => {
      if (e.project_id && e.role) {
        roleMap.set(e.project_id, e.role);
      }
    });

    // 3. Query projects:
    // If admin: query all projects
    // Else: query where user is leader OR project id is in enrolled list
    let query = this.db
      .from("projects")
      .select(`
        id,
        name,
        start_date,
        end_date,
        project_leader_uid,
        is_disabled,
        leader:users!projects_project_leader_uid_fkey (
          id,
          full_name,
          email
        )
      `);

    if (!isAdmin) {
      if (enrolledProjectIds.length > 0) {
        query = query.or(
          `project_leader_uid.eq.${userId},id.in.(${enrolledProjectIds.join(",")})`
        );
      } else {
        query = query.eq("project_leader_uid", userId);
      }
    }

    const { data: projects, error: projectsError } = await query.order(
      "start_date",
      { ascending: false }
    );

    if (projectsError) {
      throw new Error(projectsError.message || "Failed to fetch projects");
    }

    return (projects || []).map((p: any) => {
      const isLeader = p.project_leader_uid === userId;
      let userRole: string;
      if (isLeader) {
        userRole = "leader";
      } else if (roleMap.has(p.id)) {
        userRole = roleMap.get(p.id)!;
      } else if (isAdmin) {
        userRole = "admin";
      } else {
        userRole = "member";
      }
      const leaderData = Array.isArray(p.leader) ? p.leader[0] : p.leader;

      return {
        id: p.id,
        name: p.name,
        start_date: p.start_date,
        end_date: p.end_date,
        project_leader_uid: p.project_leader_uid,
        project_leader_name: leaderData?.full_name || "Unassigned",
        role: userRole,
        is_disabled: !!p.is_disabled,
        isOverdue: this.isPastDeadline(p.end_date),
      };
    });
  }

  /**
   * Whether the user may edit or delete the project: administrators and the
   * project's current leader. Compares project_leader_uid rather than
   * access.isLeader, which is also true for anyone enrolled with the "leader"
   * role and would hand these rights to more people than the one leader.
   */
  private async canManageProject(
    userId: string,
    project?: { project_leader_uid?: string | null } | null
  ): Promise<boolean> {
    if (project?.project_leader_uid === userId) return true;

    const { data: userProfile } = await this.db
      .from("users")
      .select("is_admin")
      .eq("id", userId)
      .maybeSingle();

    return !!userProfile?.is_admin;
  }

  /**
   * Create a new project and enroll its leader automatically. Administrators
   * choose the leader; anyone else always leads the project they create, so a
   * different project_leader_uid in their request is ignored.
   */
  async createProject(
    userId: string,
    input: CreateProjectInput
  ): Promise<ProjectResponse> {
    const name = input.name?.trim();
    const startDate = input.start_date;
    const endDate = input.end_date;

    const { data: creator } = await this.db
      .from("users")
      .select("is_admin")
      .eq("id", userId)
      .maybeSingle();
    const isAdmin = !!creator?.is_admin;
    const leaderUid = isAdmin ? input.project_leader_uid?.trim() : userId;

    if (!name) {
      throw new Error("Project name is required.");
    }

    if (!startDate) {
      throw new Error("Start date is required.");
    }

    if (!endDate) {
      throw new Error("End date is required.");
    }

    if (endDate < startDate) {
      throw new Error("End date must be on or after start date.");
    }

    if (!leaderUid) {
      throw new Error("Project leader is required.");
    }

    // Verify chosen leader exists and is not an admin
    const { data: leaderUser, error: leaderError } = await this.db
      .from("users")
      .select("id, full_name, is_admin")
      .eq("id", leaderUid)
      .maybeSingle();

    if (leaderError || !leaderUser) {
      throw new Error("Selected project leader does not exist.");
    }

    if (leaderUser.is_admin) {
      throw new Error("Administrators cannot be assigned as project leaders.");
    }

    // 1. Insert new project with assigned leader
    const { data: newProject, error: projectError } = await this.db
      .from("projects")
      .insert({
        name,
        start_date: startDate,
        end_date: endDate,
        project_leader_uid: leaderUid,
      })
      .select()
      .single();

    if (projectError || !newProject) {
      throw new Error(projectError?.message || "Failed to create project record.");
    }

    // 2. Automatically enroll the assigned user as leader
    const { error: enrollError } = await this.db
      .from("project_enrollments")
      .insert({
        project_id: newProject.id,
        user_id: leaderUid,
        role: "leader",
        date_joined: new Date().toISOString(),
      });

    if (enrollError) {
      console.warn("Failed to auto-enroll assigned project leader:", enrollError.message);
    }

    return {
      id: newProject.id,
      name: newProject.name,
      start_date: newProject.start_date,
      end_date: newProject.end_date,
      project_leader_uid: leaderUid,
      project_leader_name: leaderUser.full_name || "Unassigned",
      role: isAdmin ? "admin" : "leader",
    };
  }

  /**
   * Verify if a project exists and whether the user is authorized to access it.
   */
  /**
   * True once the deadline day has fully passed. The columns compared here are
   * DATE columns (returned as YYYY-MM-DD strings), so a plain string compare against today (UTC)
   * is exact and keeps the deadline day itself inclusive.
   */
  private isPastDeadline(endDate?: string | null): boolean {
    if (!endDate) return false;
    return endDate < new Date().toISOString().slice(0, 10);
  }

  private buildProjectLock(project: {
    end_date?: string | null;
    is_disabled?: boolean | null;
  }): ProjectLock {
    const isDisabled = !!project.is_disabled;
    const isOverdue = this.isPastDeadline(project.end_date);

    return {
      isDisabled,
      isOverdue,
      isReadOnly: isDisabled || isOverdue,
      endDate: project.end_date ?? null,
      reason: isDisabled ? "disabled" : isOverdue ? "project_overdue" : null,
    };
  }

  /**
   * Blocks every write inside a disabled or past-deadline project. Deliberately
   * NOT called by updateProject/deleteProject — those are the admin-only escape
   * hatches that clear the lock in the first place.
   */
  private assertProjectWritable(access: ProjectAccessResult): void {
    const lock = access.lock;
    if (!lock?.isReadOnly) return;

    const err: any = new Error(
      lock.isDisabled
        ? "This project is disabled. Ask the project leader or an administrator to re-enable it before making changes."
        : `This project passed its deadline (${lock.endDate}). Ask the project leader or an administrator to extend the project deadline before making changes.`
    );
    err.statusCode = 403;
    throw err;
  }

  /** Blocks writes under a job whose deadline has passed. */
  private assertJobWritable(job: { end_date?: string | null }): void {
    if (!this.isPastDeadline(job.end_date)) return;

    const err: any = new Error(
      `This job passed its deadline (${job.end_date}). Ask the project leader to extend the job deadline before making changes.`
    );
    err.statusCode = 403;
    throw err;
  }

  /**
   * Full downward cascade for a single task: the job above it must still be
   * open, and then the task itself. Used by the claim and subtask paths, which
   * reach a task directly without going through verifyJobManagerAccess.
   */
  private async assertTaskChainWritable(task: {
    deliverable_id?: string | null;
    end_date?: string | null;
  }): Promise<void> {
    if (task.deliverable_id) {
      const { data: deliverable } = await this.db
        .from("deliverables")
        .select("job:jobs (end_date)")
        .eq("id", task.deliverable_id)
        .maybeSingle();

      const job: any = (deliverable as any)?.job;
      const parentJob = Array.isArray(job) ? job[0] : job;
      if (parentJob) this.assertJobWritable(parentJob);
    }

    this.assertTaskWritable(task);
  }

  /** Blocks claim/subtask writes on a task whose deadline has passed. */
  private assertTaskWritable(task: { end_date?: string | null }): void {
    if (!this.isPastDeadline(task.end_date)) return;

    const err: any = new Error(
      `This task passed its deadline (${task.end_date}). Ask the job PIC to extend the task deadline before making changes.`
    );
    err.statusCode = 403;
    throw err;
  }

  async checkProjectAccess(
    userId: string,
    projectId: string
  ): Promise<ProjectAccessResult> {
    if (!projectId) {
      return { projectExists: false, hasAccess: false };
    }

    // 1. Query project
    const { data: project, error: projError } = await this.db
      .from("projects")
      .select("id, name, start_date, end_date, project_leader_uid, is_disabled")
      .eq("id", projectId)
      .maybeSingle();

    if (projError || !project) {
      return { projectExists: false, hasAccess: false };
    }

    const lock = this.buildProjectLock(project);

    // 2. Check if user is the project leader
    if (project.project_leader_uid === userId) {
      return {
        projectExists: true,
        hasAccess: true,
        isLeader: true,
        role: "leader",
        lock,
        project,
      };
    }

    // 3. Check if user is enrolled as a member
    const { data: enrollment, error: enrollError } = await this.db
      .from("project_enrollments")
      .select("role")
      .eq("project_id", projectId)
      .eq("user_id", userId)
      .maybeSingle();

    if (enrollment) {
      return {
        projectExists: true,
        hasAccess: true,
        isLeader: enrollment.role === "leader",
        role: enrollment.role || "member",
        lock,
        project,
      };
    }

    // 4. Check if user is an admin (grants read-only access)
    const { data: userProfile } = await this.db
      .from("users")
      .select("is_admin")
      .eq("id", userId)
      .maybeSingle();

    if (userProfile?.is_admin) {
      return {
        projectExists: true,
        hasAccess: true,
        isLeader: false,
        role: "admin",
        lock,
        project,
      };
    }

    return {
      projectExists: true,
      hasAccess: false,
      isLeader: false,
      lock,
      project,
    };
  }

  /**
   * Fetch project details by ID with authorization check.
   */
  async getProjectById(userId: string, projectId: string): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);

    if (!access.projectExists) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    if (!access.hasAccess) {
      const err: any = new Error("Access denied. You are not enrolled in this project.");
      err.statusCode = 403;
      throw err;
    }

    const { data: project, error: projError } = await this.db
      .from("projects")
      .select(`
        id,
        name,
        start_date,
        end_date,
        project_leader_uid,
        leader:users!projects_project_leader_uid_fkey (
          id,
          full_name,
          email
        )
      `)
      .eq("id", projectId)
      .single();

    if (projError || !project) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    const leaderData = Array.isArray(project.leader) ? project.leader[0] : project.leader;

    return {
      id: project.id,
      name: project.name,
      start_date: project.start_date,
      end_date: project.end_date,
      project_leader_uid: project.project_leader_uid,
      project_leader_name: leaderData?.full_name || "Unassigned",
      isProjectLeader: access.isLeader,
      role: access.role,
      is_disabled: !!access.project?.is_disabled,
      lock: access.lock,
    };
  }

  /**
   * Fetch complete consolidated project dashboard data:
   * - Project header & leader
   * - KPI metrics (total jobs, deliverables, task breakdown & overall progress)
   * - Jobs overview with individual progress
   * - Hierarchical project progress table (% weight target, actual, contribution)
   * - Validator notification (scoped by project leader or job PIC role)
   * - Enrolled team members & workload
   */
  async getProjectDashboard(userId: string, projectId: string): Promise<ProjectDashboardData> {
    const access = await this.checkProjectAccess(userId, projectId);

    if (!access.projectExists) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    if (!access.hasAccess) {
      const err: any = new Error("Access denied. You are not enrolled in this project.");
      err.statusCode = 403;
      throw err;
    }

    // 1. Fetch Project Details & Leader
    const { data: project, error: projError } = await this.db
      .from("projects")
      .select(`
        id,
        name,
        start_date,
        end_date,
        project_leader_uid,
        leader:users!projects_project_leader_uid_fkey (
          id,
          full_name,
          email
        )
      `)
      .eq("id", projectId)
      .single();

    if (projError || !project) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    const leaderData = Array.isArray(project.leader) ? project.leader[0] : project.leader;

    const projectHeader: ProjectDashboardHeader = {
      id: project.id,
      name: project.name,
      start_date: project.start_date,
      end_date: project.end_date,
      project_leader_uid: project.project_leader_uid,
      project_leader_name: leaderData?.full_name || "Unassigned",
      project_leader_email: leaderData?.email || "",
      isProjectLeader: !!access.isLeader,
      canEditProject: await this.canManageProject(userId, project),
      userRole: access.role,
    };

    // 2. Fetch Jobs
    const { data: rawJobs, error: jobsError } = await this.db
      .from("jobs")
      .select(`
        id,
        project_id,
        job_code,
        title,
        pic_uid,
        type,
        minimal_job_level,
        estimated_hours,
        start_date,
        end_date,
        pic:users (
          id,
          full_name,
          email
        )
      `)
      .eq("project_id", projectId)
      .order("job_code", { ascending: true });

    if (jobsError) {
      throw new Error(jobsError.message || "Failed to fetch project jobs.");
    }
    const jobs = rawJobs || [];

    // 3. Fetch Deliverables
    const jobIds = jobs.map((j) => j.id);
    let deliverables: any[] = [];
    if (jobIds.length > 0) {
      const { data: rawDeliverables, error: delivError } = await this.db
        .from("deliverables")
        .select(`
          id,
          job_id,
          deliverable_code,
          name,
          workload_weight,
          start_date,
          end_date
        `)
        .in("job_id", jobIds)
        .order("deliverable_code", { ascending: true });

      if (delivError) {
        throw new Error(delivError.message || "Failed to fetch deliverables.");
      }
      deliverables = rawDeliverables || [];
    }

    // 4. Fetch Tasks
    const deliverableIds = deliverables.map((d) => d.id);
    let tasks: any[] = [];
    if (deliverableIds.length > 0) {
      const { data: rawTasks, error: tasksError } = await this.db
        .from("tasks")
        .select(`
          id,
          deliverable_id,
          task_code,
          name,
          start_date,
          end_date,
          weight,
          progress,
          status,
          assignee_uid,
          assignee:users (
            id,
            full_name,
            email
          )
        `)
        .in("deliverable_id", deliverableIds)
        .order("task_code", { ascending: true });

      if (tasksError) {
        throw new Error(tasksError.message || "Failed to fetch tasks.");
      }
      tasks = rawTasks || [];
    }

    // 5. Fetch Validations
    const { data: rawValidations, error: valError } = await this.db
      .from("validations")
      .select(`
        id,
        project_id,
        task_id,
        status,
        validator_uid,
        revised_progress,
        reason,
        submitted_at,
        job_code,
        deliverable_code,
        deliverable_name,
        task_code,
        task_name,
        validator_name,
        assignee_name
      `)
      .eq("project_id", projectId)
      .order("submitted_at", { ascending: false });

    if (valError) {
      console.warn("Validations query warning:", valError.message);
    }
    const validations = rawValidations || [];

    // 6. Fetch Enrollments & Team Members
    const { data: rawEnrollments, error: enrollError } = await this.db
      .from("project_enrollments")
      .select(`
        project_id,
        user_id,
        role,
        date_joined,
        user:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .eq("project_id", projectId);

    if (enrollError) {
      console.warn("Enrollments query warning:", enrollError.message);
    }
    const enrollments = rawEnrollments || [];

    // --- Computations ---

    // KPI Metrics
    let completedCount = 0;
    let inProgressCount = 0;
    let toReviewCount = 0;
    let toDoCount = 0;
    for (const t of tasks) {
      const p = typeof t.progress === "number" ? t.progress : 0;
      if (t.status === "Completed" || p >= 100) {
        completedCount++;
      } else if (t.status === "Under Review" || t.status === "Pending Review") {
        toReviewCount++;
      } else if (t.status === "In Progress" || p > 0) {
        inProgressCount++;
      } else {
        toDoCount++;
      }
    }

    const overallPercentage = Math.round(weightedProgress(tasks));

    const kpi: ProjectDashboardKPI = {
      totalJobs: jobs.length,
      totalDeliverables: deliverables.length,
      taskStats: {
        total: tasks.length,
        completed: completedCount,
        inProgress: inProgressCount,
        toReview: toReviewCount,
        toDo: toDoCount,
        overallPercentage,
      },
    };

    // Jobs Overview
    const delivsByJob = new Map<string, string[]>();
    for (const d of deliverables) {
      if (!delivsByJob.has(d.job_id)) delivsByJob.set(d.job_id, []);
      delivsByJob.get(d.job_id)!.push(d.id);
    }

    const jobsOverview: ProjectDashboardJobOverview[] = jobs.map((job) => {
      const picUser = Array.isArray(job.pic) ? job.pic[0] : job.pic;
      const delivIds = new Set(delivsByJob.get(job.id) || []);
      const tasksInJob = tasks.filter((t) => delivIds.has(t.deliverable_id));

      const progress = Math.round(weightedProgress(tasksInJob));

      return {
        id: job.id,
        job_code: job.job_code,
        title: job.title,
        pic_uid: job.pic_uid,
        picName: picUser?.full_name || "Unassigned",
        tasksCount: tasksInJob.length,
        progress,
      };
    });

    // Overall Project Progress Table (Two-Pass)
    const deliverablesMap = new Map<string, any[]>();
    for (const d of deliverables) {
      if (!deliverablesMap.has(d.job_id)) deliverablesMap.set(d.job_id, []);
      deliverablesMap.get(d.job_id)!.push(d);
    }

    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    const tempJobs = jobs.map((job) => {
      const delivs = deliverablesMap.get(job.id) || [];
      const processedDelivs = delivs.map((d, index) => {
        const tasksInDeliv = tasks.filter((t) => t.deliverable_id === d.id);
        const taskWeightsSum = tasksInDeliv.reduce(
          (sum, t) => sum + (typeof t.weight === "number" ? t.weight : 0),
          0
        );
        const delivWeight = taskWeightsSum > 0 ? taskWeightsSum : (d.workload_weight || 0);
        const delivEstWeight = typeof d.workload_weight === "number" ? d.workload_weight : 0;

        const percentComplete = weightedProgress(tasksInDeliv);

        return {
          id: d.id,
          code: d.deliverable_code || `OUT${index + 1}`,
          name: d.name,
          letter: alphabet[index % alphabet.length] || `D${index + 1}`,
          percentComplete,
          weight: delivWeight,
          estWeightPercentage: delivEstWeight,
          weightPercentage: 0,
          total: 0,
        };
      });

      const jobWeight = processedDelivs.reduce((sum, d) => sum + d.weight, 0);
      const jobEstWeight = processedDelivs.reduce((sum, d) => sum + d.estWeightPercentage, 0);

      return {
        id: job.id,
        code: job.job_code,
        title: job.title,
        weight: jobWeight,
        estWeightPercentage: jobEstWeight,
        weightPercentage: 0,
        deliverables: processedDelivs,
      };
    });

    const totalProjectWeight = tempJobs.reduce((sum, j) => sum + j.weight, 0);

    let grandTotalPercentage = 0;
    const processedJobs: ProjectDashboardProgressJob[] = tempJobs.map((job) => {
      const jobWeightPercentage = totalProjectWeight > 0 ? (job.weight / totalProjectWeight) * 100 : 0;

      const delivs: ProjectDashboardProgressDeliverable[] = job.deliverables.map((d) => {
        const weightPercentage = totalProjectWeight > 0 ? (d.weight / totalProjectWeight) * 100 : 0;
        const total = (d.percentComplete * weightPercentage) / 100;
        grandTotalPercentage += total;

        return {
          ...d,
          weightPercentage,
          total,
        };
      });

      return {
        ...job,
        weightPercentage: jobWeightPercentage,
        deliverables: delivs,
      };
    });

    const progressTable: ProjectDashboardProgressTable = {
      jobs: processedJobs,
      totalProjectWeight,
      grandTotalPercentage,
    };

    // Validator Notification (Role Scoped)
    const isLeader = !!access.isLeader;
    const isJobPic = jobs.some((j) => j.pic_uid === userId);
    const canView = isLeader || isJobPic;

    let pendingList = validations.filter((v) => v.status === "pending");
    if (!isLeader) {
      pendingList = pendingList.filter((v) => v.validator_uid === userId);
    }

    const validatorNotification: ProjectDashboardValidatorNotification = {
      canView,
      allPendingCount: canView ? pendingList.length : 0,
      pendingValidations: canView
        ? pendingList.slice(0, 5).map((v) => ({
            id: v.id,
            job_code: v.job_code || "-",
            deliverable_code: v.deliverable_code || "-",
            deliverable_name: v.deliverable_name || "-",
            task_code: v.task_code || "-",
            task_name: v.task_name || "-",
            assignee_name: v.assignee_name || "Unassigned",
            submitted_at: v.submitted_at || "",
            status: v.status || "pending",
          }))
        : [],
    };

    // Team Members & Workload
    const teamMembers: ProjectDashboardTeamMember[] = enrollments.map((e) => {
      const userData = Array.isArray(e.user) ? e.user[0] : e.user;
      const memberId = e.user_id;
      const isLeaderMember = project.project_leader_uid === memberId;
      const memberRole = isLeaderMember ? "Project Lead" : (e.role === "leader" ? "Project Lead" : "Team Member");

      const memberTasks = tasks.filter((t) => t.assignee_uid === memberId);
      const totalMemberTasks = memberTasks.length;

      let memberCompletedCount = 0;
      for (const t of memberTasks) {
        const p = typeof t.progress === "number" ? t.progress : 0;
        if (t.status === "Completed" || p >= 100) {
          memberCompletedCount++;
        }
      }

      const progressPercentage = Math.round(weightedProgress(memberTasks));
      const remainingTasks = totalMemberTasks - memberCompletedCount;

      let workloadLevel: "low" | "moderate" | "high" = "low";
      let workloadLabel = "Low Load";
      if (remainingTasks >= 8) {
        workloadLevel = "high";
        workloadLabel = "High Load";
      } else if (remainingTasks >= 4) {
        workloadLevel = "moderate";
        workloadLabel = "Moderate Load";
      }

      return {
        id: memberId,
        fullName: userData?.full_name || "Team Member",
        email: userData?.email || "",
        role: memberRole,
        isLeader: isLeaderMember,
        dateJoined: e.date_joined || "-",
        totalTasks: totalMemberTasks,
        completedTasks: memberCompletedCount,
        progressPercentage,
        workloadLevel,
        workloadLabel,
      };
    });

    return {
      project: projectHeader,
      kpi,
      jobsOverview,
      progressTable,
      validatorNotification,
      teamMembers,
    };
  }

  /**
   * Update project details (name, end_date, project_leader_uid, is_disabled) -
   * administrators and the project leader.
   *
   * Deliberately exempt from assertProjectWritable: this is the only way to
   * clear a disabled or past-deadline lock, so it has to keep working while
   * the lock is in effect.
   */
  async updateProject(
    userId: string,
    projectId: string,
    input: {
      name?: string;
      end_date?: string;
      project_leader_uid?: string;
      reason?: string;
      is_disabled?: boolean;
    }
  ): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    if (!(await this.canManageProject(userId, access.project))) {
      const err: any = new Error("Only the project leader or an administrator can edit project details.");
      err.statusCode = 403;
      throw err;
    }

    const updates: Record<string, any> = {};

    if (input.name !== undefined) {
      if (!input.name || !input.name.trim()) {
        const err: any = new Error("Project name cannot be empty.");
        err.statusCode = 400;
        throw err;
      }
      updates.name = input.name.trim();
    }

    if (input.end_date !== undefined) {
      if (!input.end_date || !input.end_date.trim()) {
        const err: any = new Error("End date cannot be empty.");
        err.statusCode = 400;
        throw err;
      }

      const trimmedEndDate = input.end_date.trim();
      const startDate = access.project?.start_date;
      if (startDate && trimmedEndDate < startDate) {
        const err: any = new Error("End date must be on or after project start date.");
        err.statusCode = 400;
        throw err;
      }

      updates.end_date = trimmedEndDate;
    }

    if (input.is_disabled !== undefined) {
      updates.is_disabled = !!input.is_disabled;
    }

    // Changing project leader
    let newLeaderUid: string | null = null;
    if (input.project_leader_uid !== undefined && input.project_leader_uid.trim()) {
      const trimmedLeaderUid = input.project_leader_uid.trim();
      if (trimmedLeaderUid !== access.project?.project_leader_uid) {
        if (!input.reason || !input.reason.trim()) {
          const err: any = new Error("Please provide a reason for changing the project leader.");
          err.statusCode = 400;
          throw err;
        }

        // Verify new leader exists and is not an admin
        const { data: newLeaderUser, error: leaderErr } = await this.db
          .from("users")
          .select("id, full_name, is_admin")
          .eq("id", trimmedLeaderUid)
          .maybeSingle();

        if (leaderErr || !newLeaderUser) {
          const err: any = new Error("Selected project leader does not exist.");
          err.statusCode = 400;
          throw err;
        }

        if (newLeaderUser.is_admin) {
          const err: any = new Error("Administrators cannot be assigned as project leaders.");
          err.statusCode = 400;
          throw err;
        }

        updates.project_leader_uid = trimmedLeaderUid;
        newLeaderUid = trimmedLeaderUid;
      }
    }

    if (Object.keys(updates).length === 0) {
      const err: any = new Error("No fields provided to update.");
      err.statusCode = 400;
      throw err;
    }

    const { data: updated, error } = await this.db
      .from("projects")
      .update(updates)
      .eq("id", projectId)
      .select(`
        id,
        name,
        start_date,
        end_date,
        project_leader_uid,
        is_disabled
      `)
      .single();

    if (error || !updated) {
      throw new Error(error?.message || "Failed to update project.");
    }

    // If leader changed, update enrollments
    if (newLeaderUid) {
      const oldLeaderUid = access.project?.project_leader_uid;
      if (oldLeaderUid) {
        await this.db
          .from("project_enrollments")
          .update({ role: "member" })
          .eq("project_id", projectId)
          .eq("user_id", oldLeaderUid);
      }

      // project_enrollments is keyed by (project_id, user_id) and has no id
      // column; selecting "id" errored, the lookup came back empty, and the
      // fallback insert then failed on the duplicate key, leaving a returning
      // leader stuck as "member".
      const { data: existingEnrollment } = await this.db
        .from("project_enrollments")
        .select("user_id")
        .eq("project_id", projectId)
        .eq("user_id", newLeaderUid)
        .maybeSingle();

      if (existingEnrollment) {
        await this.db
          .from("project_enrollments")
          .update({ role: "leader" })
          .eq("project_id", projectId)
          .eq("user_id", newLeaderUid);
      } else {
        await this.db
          .from("project_enrollments")
          .insert({
            project_id: projectId,
            user_id: newLeaderUid,
            role: "leader",
            date_joined: new Date().toISOString(),
          });
      }
    }

    return updated;
  }

  /**
   * Delete a project and all associated cascading resources (jobs, deliverables,
   * tasks, validations, project enrollments) - administrators and the project leader.
   */
  async deleteProject(userId: string, projectId: string): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    if (!(await this.canManageProject(userId, access.project))) {
      const err: any = new Error("Access denied. Only the project leader or an administrator can delete this project.");
      err.statusCode = 403;
      throw err;
    }

    const { data: existingProject, error: findError } = await this.db
      .from("projects")
      .select("id, name")
      .eq("id", projectId)
      .maybeSingle();

    if (findError || !existingProject) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    // 1. Find all jobs in this project
    const { data: projectJobs } = await this.db
      .from("jobs")
      .select("id")
      .eq("project_id", projectId);

    const jobIds = (projectJobs || []).map((j: any) => j.id);

    // 2. Find deliverables under these jobs
    if (jobIds.length > 0) {
      const { data: deliverables } = await this.db
        .from("deliverables")
        .select("id")
        .in("job_id", jobIds);

      const deliverableIds = (deliverables || []).map((d: any) => d.id);

      // 3. Find tasks under these deliverables
      if (deliverableIds.length > 0) {
        const { data: childTasks } = await this.db
          .from("tasks")
          .select("id")
          .in("deliverable_id", deliverableIds);

        const taskIds = (childTasks || []).map((t: any) => t.id);

        // 4. Delete validations
        if (taskIds.length > 0) {
          await this.db
            .from("validations")
            .delete()
            .in("task_id", taskIds);

          // 5. Delete tasks
          await this.db
            .from("tasks")
            .delete()
            .in("id", taskIds);
        }

        // 6. Delete deliverables
        await this.db
          .from("deliverables")
          .delete()
          .in("id", deliverableIds);
      }

      // 7. Delete jobs
      await this.db
        .from("jobs")
        .delete()
        .eq("project_id", projectId);
    }

    // 8. Delete project enrollments
    await this.db
      .from("project_enrollments")
      .delete()
      .eq("project_id", projectId);

    // 9. Delete the project itself
    const { error: deleteError } = await this.db
      .from("projects")
      .delete()
      .eq("id", projectId);

    if (deleteError) {
      throw new Error(deleteError.message || "Failed to delete project.");
    }

    return {
      id: projectId,
      name: existingProject.name,
    };
  }

  /**
   * Fetch all jobs for a project with PIC profiles, progress, remaining hours,
   * project leader status, and enrolled members for assignment.
   */
  async getProjectJobs(userId: string, projectId: string): Promise<ProjectJobsResponse> {
    const access = await this.checkProjectAccess(userId, projectId);

    if (!access.projectExists) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    if (!access.hasAccess) {
      const err: any = new Error("Access denied. You are not enrolled in this project.");
      err.statusCode = 403;
      throw err;
    }

    // 1. Fetch project info
    const { data: project, error: projError } = await this.db
      .from("projects")
      .select("id, name, start_date, end_date, project_leader_uid")
      .eq("id", projectId)
      .single();

    if (projError || !project) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    // 2. Fetch jobs
    const { data: rawJobs, error: jobsError } = await this.db
      .from("jobs")
      .select(`
        id,
        project_id,
        job_code,
        title,
        pic_uid,
        type,
        minimal_job_level,
        estimated_hours,
        start_date,
        end_date,
        created_at,
        modified_at,
        pic:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .eq("project_id", projectId)
      .order("job_code", { ascending: true });

    if (jobsError) {
      throw new Error(jobsError.message || "Failed to fetch project jobs.");
    }
    const jobs = rawJobs || [];

    // 3. Fetch deliverables
    const jobIds = jobs.map((j) => j.id);
    let deliverables: any[] = [];
    if (jobIds.length > 0) {
      const { data: rawDelivs } = await this.db
        .from("deliverables")
        .select("id, job_id, deliverable_code, name, workload_weight, start_date, end_date")
        .in("job_id", jobIds);
      deliverables = rawDelivs || [];
    }

    // 4. Fetch tasks
    const deliverableIds = deliverables.map((d) => d.id);
    let tasks: any[] = [];
    if (deliverableIds.length > 0) {
      const { data: rawTasks } = await this.db
        .from("tasks")
        .select("id, deliverable_id, task_code, name, weight, progress, status, start_date, end_date, assignee_uid, assignee_name")
        .in("deliverable_id", deliverableIds);
      tasks = rawTasks || [];
    }

    // 5. Fetch enrolled members
    const { data: rawEnrollments } = await this.db
      .from("project_enrollments")
      .select(`
        user_id,
        role,
        user:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .eq("project_id", projectId);

    const enrolledMembers: ProjectEnrolledUser[] = (rawEnrollments || []).map((e: any) => {
      const u = Array.isArray(e.user) ? e.user[0] : e.user;
      return {
        id: e.user_id,
        full_name: u?.full_name || "Team Member",
        email: u?.email || "",
        skill_level: u?.skill_level || 1,
        role: e.role,
      };
    });

    // Map deliverables by job
    const delivsByJob = new Map<string, any[]>();
    for (const d of deliverables) {
      if (!delivsByJob.has(d.job_id)) delivsByJob.set(d.job_id, []);
      delivsByJob.get(d.job_id)!.push(d);
    }

    // Reference date for hours calculation
    const nowMs = Date.now();

    const enrichedJobs: EnrichedProjectJob[] = jobs.map((job: any) => {
      const picData = Array.isArray(job.pic) ? job.pic[0] : job.pic;
      const pic: ProjectEnrolledUser = {
        id: job.pic_uid,
        full_name: picData?.full_name || "Unassigned",
        email: picData?.email || "",
        skill_level: picData?.skill_level || 0,
      };

      const jobDelivs = delivsByJob.get(job.id) || [];
      const delivIds = new Set(jobDelivs.map((d) => d.id));
      const jobTasks = tasks.filter((t) => delivIds.has(t.deliverable_id));

      // Calculate progress
      const progress = Math.round(weightedProgress(jobTasks));

      // Dates fallback
      const startDate = job.start_date || (job.created_at ? job.created_at.split("T")[0] : project.start_date);
      const endDate = job.end_date || project.end_date;

      // Estimated & Remaining Hours
      const startMs = new Date(startDate).getTime();
      const endMs = new Date(endDate).getTime();
      const totalDays = isNaN(startMs) || isNaN(endMs) || endMs <= startMs
        ? 0
        : Math.max(0, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
      const estimatedHours = job.estimated_hours || (totalDays * 8 > 0 ? totalDays * 8 : 40);

      let remainingDays = 0;
      if (nowMs <= startMs) {
        remainingDays = totalDays;
      } else if (nowMs >= endMs) {
        remainingDays = 0;
      } else {
        remainingDays = Math.max(0, Math.round((endMs - nowMs) / (1000 * 60 * 60 * 24)));
      }
      const remainingHours = remainingDays * 8;

      const picMeetsMinLevel = pic.skill_level >= (job.minimal_job_level || 0);

      return {
        id: job.id,
        project_id: job.project_id,
        job_code: job.job_code,
        title: job.title,
        pic_uid: job.pic_uid,
        type: job.type || "quantitative",
        minimal_job_level: job.minimal_job_level || 1,
        estimated_hours: estimatedHours,
        start_date: startDate,
        end_date: endDate,
        startDate,
        endDate,
        created_at: job.created_at,
        modified_at: job.modified_at,
        pic,
        progress,
        remainingHours,
        picMeetsMinLevel,
        deliverablesCount: jobDelivs.length,
        tasksCount: jobTasks.length,
        isOverdue: this.isPastDeadline(endDate),
      };
    });

    return {
      project: {
        id: project.id,
        name: project.name,
        start_date: project.start_date,
        end_date: project.end_date,
        isProjectLeader: !!access.isLeader,
        lock: access.lock,
      },
      jobs: enrichedJobs,
      enrolledMembers,
    };
  }

  /**
   * Append one row to the project change log.
   *
   * Everything needed to render the line is baked into `text` at write time, so
   * the entry survives deletion of whatever it describes. Logging must never be
   * able to fail the operation it is recording, hence the swallowed error — a
   * lost log line is preferable to a job update that 500s after the row is
   * already written.
   */
  private async recordLog(params: {
    projectId: string;
    logType: LogType;
    text: string;
    actorUid: string;
    reason?: string | null;
  }): Promise<void> {
    try {
      const { data: actor } = await this.db
        .from("users")
        .select("full_name")
        .eq("id", params.actorUid)
        .maybeSingle();

      const { error } = await this.db.from("logs").insert({
        project_id: params.projectId,
        log_type: params.logType,
        change_log_text: params.text,
        reason: params.reason?.trim() || null,
        actor_uid: params.actorUid,
        actor_name: actor?.full_name || "Unknown User",
        created_at: new Date().toISOString(),
      });

      if (error) {
        console.error("Failed to record log:", error);
      }
    } catch (err) {
      console.error("Error in recordLog:", err);
    }
  }

  /**
   * "John Doe (Level 15)" — the level is inlined rather than kept as its own
   * column, so the log stays a plain sentence.
   */
  private async describeUser(uid: string | null | undefined): Promise<string> {
    if (!uid) return "Unassigned";
    const { data } = await this.db
      .from("users")
      .select("full_name, skill_level")
      .eq("id", uid)
      .maybeSingle();
    if (!data) return "Unknown User";
    return `${data.full_name} (Level ${data.skill_level ?? 1})`;
  }

  /** Job code for log text, e.g. "JOB1". Deliverable and task methods only carry a jobId. */
  private async getJobCode(jobId: string): Promise<string> {
    const { data } = await this.db
      .from("jobs")
      .select("job_code")
      .eq("id", jobId)
      .maybeSingle();
    return data?.job_code || "";
  }

  /** Name only, for the "(Previously: ...)" clause. */
  /**
   * Codes form the job/deliverable/task hierarchy shown everywhere
   * (JOB1/OUT1/TASK1), so each must be unique within its parent. The match is
   * case-insensitive (column collation), so "job1" collides with "JOB1".
   */
  private async assertCodeAvailable(params: {
    table: "jobs" | "deliverables" | "tasks";
    parentColumn: "project_id" | "job_id" | "deliverable_id";
    parentId: string;
    codeColumn: "job_code" | "deliverable_code" | "task_code";
    code: string;
    label: string;
    scope: string;
  }): Promise<void> {
    const { data: clash } = await this.db
      .from(params.table)
      .select("id")
      .eq(params.parentColumn, params.parentId)
      .eq(params.codeColumn, params.code)
      .limit(1);

    if (clash && clash.length > 0) {
      const err: any = new Error(`${params.label} "${params.code}" is already used in this ${params.scope}. Choose a different code.`);
      err.statusCode = 400;
      throw err;
    }
  }

  /** A task's dates must sit inside its job's timeline. */
  private assertTaskWithinJob(
    startDate: string,
    endDate: string,
    job: { start_date?: string | null; end_date?: string | null } | null | undefined
  ): void {
    if (job?.start_date && startDate < job.start_date) {
      const err: any = new Error(`Task start date cannot be before the job starts (${job.start_date}).`);
      err.statusCode = 400;
      throw err;
    }
    if (job?.end_date && endDate > job.end_date) {
      const err: any = new Error(`Task end date cannot be after the job ends (${job.end_date}).`);
      err.statusCode = 400;
      throw err;
    }
  }

  private async getUserName(uid: string | null | undefined): Promise<string | null> {
    if (!uid) return null;
    const { data } = await this.db
      .from("users")
      .select("full_name")
      .eq("id", uid)
      .maybeSingle();
    return data?.full_name || "Unknown User";
  }

  /**
   * Renders the changed fields of an edit as "Label: old → new; ...".
   * Returns null when nothing actually changed, which is the caller's signal to
   * skip the *_updated row entirely.
   */
  private describeChanges(
    fields: Array<{ label: string; before: any; after: any }>
  ): string | null {
    const fmt = (v: any) =>
      v === null || v === undefined || v === "" ? "(none)" : String(v);

    const changed = fields
      .filter((f) => {
        const a = f.before === null || f.before === undefined ? "" : String(f.before);
        const b = f.after === null || f.after === undefined ? "" : String(f.after);
        return a !== b;
      })
      .map((f) => `${f.label}: ${fmt(f.before)} → ${fmt(f.after)}`);

    return changed.length > 0 ? changed.join("; ") : null;
  }

  /** Rejects a blank reason on any edit. */
  private requireReason(reason: string | undefined | null): string {
    const trimmed = (reason || "").trim();
    if (!trimmed) {
      const err: any = new Error("A reason for this change is required.");
      err.statusCode = 400;
      throw err;
    }
    return trimmed;
  }

  /**
   * Everything a user must satisfy to be a job's Person in Charge:
   * they exist, they are not a global admin, they are enrolled in the project,
   * and their skill level meets the job's minimum.
   *
   * The level rule applies to PICs only — a PIC owns the job, so they have to
   * be qualified for it. Task assignees are deliberately NOT level-gated: a
   * member of any level may be given a task inside the job.
   */
  private async assertPicEligible(
    projectId: string,
    picUid: string,
    minimalJobLevel: number
  ): Promise<{ id: string; full_name: string; skill_level: number }> {
    const { data: pic, error: picError } = await this.db
      .from("users")
      .select("id, full_name, skill_level, is_admin")
      .eq("id", picUid)
      .maybeSingle();

    if (picError || !pic) {
      const err: any = new Error("Selected PIC does not exist.");
      err.statusCode = 400;
      throw err;
    }

    if (pic.is_admin) {
      const err: any = new Error("Administrators cannot be assigned as a job PIC.");
      err.statusCode = 400;
      throw err;
    }

    const { data: enrollment, error: enrollError } = await this.db
      .from("project_enrollments")
      .select("user_id")
      .eq("project_id", projectId)
      .eq("user_id", picUid)
      .maybeSingle();

    if (enrollError || !enrollment) {
      const err: any = new Error("Selected PIC is not enrolled in this project.");
      err.statusCode = 400;
      throw err;
    }

    const skillLevel = pic.skill_level ?? 1;
    if (skillLevel < minimalJobLevel) {
      const err: any = new Error(
        `${pic.full_name} is level ${skillLevel} and cannot be the PIC of a level ${minimalJobLevel} job. Choose someone at level ${minimalJobLevel} or above, or lower the minimal job level.`
      );
      err.statusCode = 400;
      throw err;
    }

    return { id: pic.id, full_name: pic.full_name, skill_level: skillLevel };
  }

  /**
   * Create a new job in a project - Project Leader only.
   */
  async createJob(
    userId: string,
    projectId: string,
    input: CreateJobInput
  ): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    if (!access.isLeader) {
      const err: any = new Error("Only the project leader can create new jobs.");
      err.statusCode = 403;
      throw err;
    }

    this.assertProjectWritable(access);

    const job_code = input.job_code?.trim();
    const title = input.title?.trim();
    const pic_uid = input.pic_uid?.trim();
    const type = input.type === "qualitative" ? "qualitative" : "quantitative";
    const minimal_job_level = Number(input.minimal_job_level) || 1;
    const estimated_hours = Number(input.estimated_hours) || 40;

    if (!job_code) {
      throw new Error("Job code is required.");
    }
    if (!title) {
      throw new Error("Job title is required.");
    }
    await this.assertCodeAvailable({
      table: "jobs", parentColumn: "project_id", parentId: projectId,
      codeColumn: "job_code", code: job_code, label: "Job code", scope: "project",
    });
    if (!pic_uid) {
      throw new Error("Person in charge (PIC) is required.");
    }
    if (!Number.isInteger(minimal_job_level) || minimal_job_level < 1 || minimal_job_level > 20) {
      throw new Error("Minimal job level must be a whole number between 1 and 20.");
    }
    if (estimated_hours <= 0) {
      throw new Error("Estimated hours must be greater than 0.");
    }
    if (!Number.isInteger(estimated_hours)) {
      throw new Error("Billable hours must be a whole number.");
    }

    await this.assertPicEligible(projectId, pic_uid, minimal_job_level);

    // Fetch project date bounds
    const { data: projectData } = await this.db
      .from("projects")
      .select("start_date, end_date")
      .eq("id", projectId)
      .maybeSingle();

    const todayStr = new Date().toISOString().split("T")[0];
    const startDate = input.start_date?.trim() || projectData?.start_date || todayStr;
    const endDate = input.end_date?.trim() || projectData?.end_date || startDate;

    if (endDate < startDate) {
      throw new Error("Job End Date must be on or after Start Date.");
    }
    if (projectData?.end_date && endDate > projectData.end_date) {
      throw new Error(`Job End Date cannot exceed overall project deadline (${projectData.end_date}).`);
    }

    const { data: newJob, error: jobError } = await this.db
      .from("jobs")
      .insert({
        project_id: projectId,
        job_code,
        title,
        pic_uid,
        type,
        minimal_job_level,
        estimated_hours,
        start_date: startDate,
        end_date: endDate,
        created_at: new Date().toISOString(),
        modified_at: new Date().toISOString(),
      })
      .select(`
        id,
        project_id,
        job_code,
        title,
        pic_uid,
        type,
        minimal_job_level,
        estimated_hours,
        start_date,
        end_date,
        created_at,
        modified_at,
        pic:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .single();

    if (jobError || !newJob) {
      throw new Error(jobError?.message || "Failed to create new job.");
    }

    // Creation first, then the assignment it implies — the reader sees the job
    // appear before it acquires a PIC.
    await this.recordLog({
      projectId,
      logType: "job_created",
      text: `Job ${newJob.job_code}: ${newJob.title} was created`,
      actorUid: userId,
    });

    if (newJob.pic_uid) {
      await this.recordLog({
        projectId,
        logType: "pic_assigned",
        text: `The new PIC of ${newJob.job_code}: ${newJob.title} is ${await this.describeUser(newJob.pic_uid)}`,
        actorUid: userId,
      });
    }

    return newJob;
  }

  /**
   * Fetch complete details for a single job in a project.
   * If the project or job does not exist, or the user is not enrolled,
   * returns 403 Forbidden with a generic security message.
   */
  async getJobDetail(
    userId: string,
    projectId: string,
    jobId: string
  ): Promise<JobDetailResponse> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    // 1. Fetch Project Details
    const { data: project, error: projError } = await this.db
      .from("projects")
      .select("id, name, start_date, end_date, project_leader_uid")
      .eq("id", projectId)
      .maybeSingle();

    if (projError || !project) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    // 2. Fetch Job Details & PIC
    const { data: job, error: jobError } = await this.db
      .from("jobs")
      .select(`
        id,
        project_id,
        job_code,
        title,
        pic_uid,
        type,
        minimal_job_level,
        estimated_hours,
        start_date,
        end_date,
        created_at,
        modified_at,
        pic:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .eq("id", jobId)
      .eq("project_id", projectId)
      .maybeSingle();

    if (jobError || !job) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    // 3. Fetch Deliverables
    const { data: rawDeliverables, error: delivError } = await this.db
      .from("deliverables")
      .select(`
        id,
        job_id,
        deliverable_code,
        name,
        workload_weight,
        start_date,
        end_date,
        created_at,
        modified_at
      `)
      .eq("job_id", jobId)
      .order("deliverable_code", { ascending: true });

    if (delivError) {
      throw new Error(delivError.message || "Failed to fetch deliverables.");
    }
    const deliverables = rawDeliverables || [];

    // 4. Fetch Tasks for all Deliverables
    const deliverableIds = deliverables.map((d) => d.id);
    let rawTasks: any[] = [];
    if (deliverableIds.length > 0) {
      const { data: tasks, error: tasksError } = await this.db
        .from("tasks")
        .select(`
          id,
          deliverable_id,
          task_code,
          name,
          start_date,
          end_date,
          weight,
          progress,
          status,
          assignee_uid,
          assignee_name,
          created_at,
          modified_at,
          assignee:users (
            id,
            full_name,
            email,
            skill_level
          )
        `)
        .in("deliverable_id", deliverableIds)
        .order("task_code", { ascending: true });

      if (tasksError) {
        throw new Error(tasksError.message || "Failed to fetch tasks.");
      }
      rawTasks = tasks || [];
    }

    // 5. Fetch Enrolled Members for the project (for assignment dropdowns)
    const { data: rawEnrollments, error: enrollError } = await this.db
      .from("project_enrollments")
      .select(`
        user_id,
        role,
        user:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .eq("project_id", projectId);

    if (enrollError) {
      throw new Error(enrollError.message || "Failed to fetch enrolled members.");
    }

    const enrolledMembers: ProjectEnrolledUser[] = (rawEnrollments || []).map((e: any) => {
      const u = Array.isArray(e.user) ? e.user[0] : e.user;
      return {
        id: e.user_id,
        full_name: u?.full_name || "Team Member",
        email: u?.email || "",
        skill_level: u?.skill_level || 1,
        role: e.role,
      };
    });

    // Group tasks by deliverable_id
    const tasksByDeliverable = new Map<string, EnrichedDeliverableTask[]>();
    for (const t of rawTasks) {
      const assigneeData = Array.isArray(t.assignee) ? t.assignee[0] : t.assignee;
      const enrichedTask: EnrichedDeliverableTask = {
        id: t.id,
        deliverable_id: t.deliverable_id,
        task_code: t.task_code,
        name: t.name,
        start_date: t.start_date,
        end_date: t.end_date,
        weight: Number(t.weight) || 0,
        progress: Number(t.progress) || 0,
        status: t.status || "Pending Start",
        assignee_uid: t.assignee_uid,
        created_at: t.created_at,
        modified_at: t.modified_at,
        assignee: assigneeData
          ? {
              id: assigneeData.id,
              full_name: assigneeData.full_name || "Unassigned",
              email: assigneeData.email || "",
              skill_level: assigneeData.skill_level || 0,
            }
          : {
              id: t.assignee_uid || "",
              // The account may have been deleted; the snapshot still names who
              // did the work, which matters most on completed tasks.
              full_name: t.assignee_name || "Unassigned",
              email: "",
              skill_level: 0,
            },
      };

      const list = tasksByDeliverable.get(t.deliverable_id) || [];
      list.push(enrichedTask);
      tasksByDeliverable.set(t.deliverable_id, list);
    }

    // Build enriched deliverables
    const allJobTasks: { progress: number; weight: number }[] = [];

    const enrichedDeliverables: EnrichedJobDeliverable[] = deliverables.map((d) => {
      const tasks = tasksByDeliverable.get(d.id) || [];
      allJobTasks.push(...tasks);

      const totalWeight = tasks.reduce((sum, t) => sum + (t.weight || 0), 0);
      const totalProgress = Math.round(weightedProgress(tasks));

      return {
        id: d.id,
        job_id: d.job_id,
        deliverable_code: d.deliverable_code,
        name: d.name,
        workload_weight: Number(d.workload_weight) || 0,
        start_date: d.start_date,
        end_date: d.end_date,
        created_at: d.created_at,
        modified_at: d.modified_at,
        tasks,
        totalWeight,
        totalProgress,
      };
    });

    const jobProgress = Math.round(weightedProgress(allJobTasks));

    // Timeline calculation
    const startDate = job.start_date || project.start_date;
    const endDate = job.end_date || project.end_date;

    const nowMs = Date.now();
    const startMs = new Date(startDate).getTime();
    const endMs = new Date(endDate).getTime();
    const totalDays = isNaN(startMs) || isNaN(endMs) || endMs <= startMs
      ? 0
      : Math.max(0, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
    const estimatedHours = job.estimated_hours || (totalDays * 8 > 0 ? totalDays * 8 : 40);

    let remainingDays = 0;
    if (nowMs <= startMs) {
      remainingDays = totalDays;
    } else if (nowMs >= endMs) {
      remainingDays = 0;
    } else {
      remainingDays = Math.max(0, Math.round((endMs - nowMs) / (1000 * 60 * 60 * 24)));
    }
    const remainingHours = remainingDays * 8;

    // PIC details
    const picData = Array.isArray(job.pic) ? job.pic[0] : job.pic;
    const pic: ProjectEnrolledUser = picData
      ? {
          id: picData.id,
          full_name: picData.full_name || "Unassigned",
          email: picData.email || "",
          skill_level: picData.skill_level || 0,
        }
      : {
          id: job.pic_uid,
          full_name: "Unassigned",
          email: "",
          skill_level: 0,
        };

    const picMeetsMinLevel = pic.skill_level >= (job.minimal_job_level || 0);

    // Permission checks
    const isProjectLeader = !!access.isLeader;
    const isJobPic = job.pic_uid === userId;
    const canManageDeliverablesAndTasks = isProjectLeader || isJobPic;

    const jobDetailData: JobDetailData = {
      id: job.id,
      project_id: job.project_id,
      projectName: project.name,
      job_code: job.job_code,
      title: job.title,
      pic_uid: job.pic_uid,
      type: job.type === "qualitative" ? "qualitative" : "quantitative",
      minimal_job_level: job.minimal_job_level || 1,
      estimated_hours: estimatedHours,
      start_date: startDate,
      end_date: endDate,
      startDate,
      endDate,
      created_at: job.created_at,
      modified_at: job.modified_at,
      pic,
      picMeetsMinLevel,
      remainingHours,
      jobProgress,
      isProjectLeader,
      isJobPic,
      canManageDeliverablesAndTasks,
      userRole: access.role,
      deliverables: enrichedDeliverables,
      totalTasks: allJobTasks.length,
      isOverdue: this.isPastDeadline(endDate),
    };

    return {
      project: {
        id: project.id,
        name: project.name,
        start_date: project.start_date,
        end_date: project.end_date,
        project_leader_uid: project.project_leader_uid,
        isProjectLeader,
        lock: access.lock,
      },
      job: jobDetailData,
      enrolledMembers,
    };
  }

  /**
   * Fetch all enrolled members for a project.
   * Access: Project members and leaders.
   */
  async getProjectMembers(
    userId: string,
    projectId: string
  ): Promise<ProjectEnrolledUser[]> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    const { data: rawEnrollments, error: enrollError } = await this.db
      .from("project_enrollments")
      .select(`
        user_id,
        role,
        user:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .eq("project_id", projectId);

    if (enrollError) {
      throw new Error(enrollError.message || "Failed to fetch enrolled members.");
    }

    return (rawEnrollments || []).map((e: any) => {
      const u = Array.isArray(e.user) ? e.user[0] : e.user;
      return {
        id: e.user_id,
        full_name: u?.full_name || "Team Member",
        email: u?.email || "",
        skill_level: u?.skill_level || 1,
        role: e.role,
      };
    });
  }

  /**
   * Update an existing job in a project.
   * Access: Project Leader only.
   */
  async updateJob(
    userId: string,
    projectId: string,
    jobId: string,
    data: UpdateJobInput
  ): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess || !access.isLeader) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    // No assertJobWritable here on purpose: editing the job is the leader's
    // path for extending an overdue job's deadline. The project-level lock
    // still applies.
    this.assertProjectWritable(access);

    // Verify job exists in this project
    const { data: existingJob, error: findError } = await this.db
      .from("jobs")
      // type and estimated_hours are selected purely so the change log can diff them.
      .select("id, job_code, pic_uid, title, type, minimal_job_level, estimated_hours, start_date, end_date")
      .eq("id", jobId)
      .eq("project_id", projectId)
      .maybeSingle();

    if (findError || !existingJob) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    const reason = this.requireReason(data.reason);

    // Fetch project bounds
    const { data: projectData } = await this.db
      .from("projects")
      .select("start_date, end_date")
      .eq("id", projectId)
      .maybeSingle();

    // Validation
    if (!data.title || !data.title.trim()) {
      const err: any = new Error("Job Title is required.");
      err.statusCode = 400;
      throw err;
    }

    if (!data.pic_uid) {
      const err: any = new Error("Person in Charge (PIC) is required.");
      err.statusCode = 400;
      throw err;
    }

    if (!data.type || (data.type !== "quantitative" && data.type !== "qualitative")) {
      const err: any = new Error("Job Type must be 'quantitative' or 'qualitative'.");
      err.statusCode = 400;
      throw err;
    }

    if (!Number.isInteger(Number(data.minimal_job_level)) || data.minimal_job_level < 1 || data.minimal_job_level > 20) {
      const err: any = new Error("Minimal Job Level must be a whole number between 1 and 20.");
      err.statusCode = 400;
      throw err;
    }

    if (!data.estimated_hours || data.estimated_hours <= 0) {
      const err: any = new Error("Estimated Hours must be greater than 0.");
      err.statusCode = 400;
      throw err;
    }

    if (!Number.isInteger(Number(data.estimated_hours))) {
      const err: any = new Error("Billable hours must be a whole number.");
      err.statusCode = 400;
      throw err;
    }

    await this.assertPicEligible(projectId, data.pic_uid, data.minimal_job_level);

    const updates: any = {
      title: data.title.trim(),
      pic_uid: data.pic_uid,
      type: data.type,
      minimal_job_level: data.minimal_job_level,
      estimated_hours: data.estimated_hours,
      modified_at: new Date().toISOString(),
    };

    if (data.start_date !== undefined && data.start_date.trim()) {
      updates.start_date = data.start_date.trim();
    }
    if (data.end_date !== undefined && data.end_date.trim()) {
      updates.end_date = data.end_date.trim();
    }

    const effectiveStartDate = updates.start_date || existingJob.start_date;
    const effectiveEndDate = updates.end_date || existingJob.end_date;

    if (effectiveStartDate && effectiveEndDate && effectiveEndDate < effectiveStartDate) {
      const err: any = new Error("Job End Date must be on or after Start Date.");
      err.statusCode = 400;
      throw err;
    }
    if (projectData?.end_date && effectiveEndDate && effectiveEndDate > projectData.end_date) {
      const err: any = new Error(`Job End Date cannot exceed overall project deadline (${projectData.end_date}).`);
      err.statusCode = 400;
      throw err;
    }

    // Update job in database
    const { data: updatedJob, error: updateError } = await this.db
      .from("jobs")
      .update(updates)
      .eq("id", jobId)
      .eq("project_id", projectId)
      .select(`
        id,
        project_id,
        job_code,
        title,
        pic_uid,
        type,
        minimal_job_level,
        estimated_hours,
        start_date,
        end_date,
        created_at,
        modified_at,
        pic:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .single();

    if (updateError || !updatedJob) {
      throw new Error(updateError?.message || "Failed to update job.");
    }

    const jobChanges = this.describeChanges([
      { label: "Title", before: existingJob.title, after: updatedJob.title },
      { label: "Type", before: existingJob.type, after: updatedJob.type },
      { label: "Minimal job level", before: existingJob.minimal_job_level, after: updatedJob.minimal_job_level },
      { label: "Estimated hours", before: existingJob.estimated_hours, after: updatedJob.estimated_hours },
      { label: "Start date", before: existingJob.start_date, after: updatedJob.start_date },
      { label: "End date", before: existingJob.end_date, after: updatedJob.end_date },
    ]);

    if (jobChanges) {
      await this.recordLog({
        projectId,
        logType: "job_updated",
        text: `Job ${updatedJob.job_code}: ${updatedJob.title} was updated (${jobChanges})`,
        actorUid: userId,
        reason,
      });
    }

    // The reallocation gets its own row, after the edit it arrived with, and
    // carries the same reason.
    if (existingJob.pic_uid !== data.pic_uid) {
      const previousName = await this.getUserName(existingJob.pic_uid);
      const suffix = previousName ? ` (Previously: ${previousName})` : "";
      await this.recordLog({
        projectId,
        logType: "pic_assigned",
        text: `The new PIC of ${updatedJob.job_code}: ${updatedJob.title} is ${await this.describeUser(data.pic_uid)}${suffix}`,
        actorUid: userId,
        reason,
      });
    }

    return updatedJob;
  }

  /**
   * Delete a job from a project.
   * Cascade deletes child deliverables, tasks, and validations.
   * Access: Project Leader only.
   */
  async deleteJob(
    userId: string,
    projectId: string,
    jobId: string
  ): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess || !access.isLeader) {
      const err: any = new Error("Access denied. Only the Project Leader can delete jobs.");
      err.statusCode = 403;
      throw err;
    }

    this.assertProjectWritable(access);

    // Verify job exists in this project
    const { data: existingJob, error: findError } = await this.db
      .from("jobs")
      .select("id, job_code, title, end_date")
      .eq("id", jobId)
      .eq("project_id", projectId)
      .maybeSingle();

    if (findError || !existingJob) {
      const err: any = new Error("Job not found in this project.");
      err.statusCode = 404;
      throw err;
    }

    this.assertJobWritable(existingJob);

    // 1. Find all deliverables under this job
    const { data: deliverables } = await this.db
      .from("deliverables")
      .select("id")
      .eq("job_id", jobId);

    const deliverableIds = (deliverables || []).map((d: any) => d.id);

    // 2. If deliverables exist, find child tasks
    if (deliverableIds.length > 0) {
      const { data: childTasks } = await this.db
        .from("tasks")
        .select("id")
        .in("deliverable_id", deliverableIds);

      const taskIds = (childTasks || []).map((t: any) => t.id);

      // 3. Delete validations linked to these tasks
      if (taskIds.length > 0) {
        await this.db
          .from("validations")
          .delete()
          .in("task_id", taskIds);

        // 4. Delete tasks
        await this.db
          .from("tasks")
          .delete()
          .in("id", taskIds);
      }

      // 5. Delete deliverables
      await this.db
        .from("deliverables")
        .delete()
        .eq("job_id", jobId);
    }

    // 6. Delete the job
    const { error: deleteError } = await this.db
      .from("jobs")
      .delete()
      .eq("id", jobId)
      .eq("project_id", projectId);

    if (deleteError) {
      throw new Error(deleteError.message || "Failed to delete job.");
    }

    await this.recordLog({
      projectId,
      logType: "job_deleted",
      text: `Job ${existingJob.job_code}: ${existingJob.title} was deleted, along with all of its deliverables and tasks`,
      actorUid: userId,
    });

    return {
      id: jobId,
      job_code: existingJob.job_code,
      title: existingJob.title,
    };
  }

  /**
   * Calculate total calendar days (inclusive) between two ISO date strings (e.g. YYYY-MM-DD)
   */
  private getTaskCalendarDays(startDateStr?: string, endDateStr?: string): number {
    if (!startDateStr || !endDateStr) return 1;
    const start = new Date(startDateStr).getTime();
    const end = new Date(endDateStr).getTime();
    if (isNaN(start) || isNaN(end) || end < start) return 1;
    const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(1, diffDays);
  }

  /**
   * Fetch complete team members and calculated workload metrics for a project.
   * Access: Project members and Project Leader.
   */
  async getProjectTeam(userId: string, projectId: string): Promise<ProjectTeamResponse> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    // 1. Fetch Project Details
    const { data: project, error: projError } = await this.db
      .from("projects")
      .select("id, name, project_leader_uid")
      .eq("id", projectId)
      .maybeSingle();

    if (projError || !project) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    // 2. Fetch Enrollments with User details
    const { data: rawEnrollments, error: enrollError } = await this.db
      .from("project_enrollments")
      .select(`
        user_id,
        role,
        date_joined,
        user:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .eq("project_id", projectId);

    if (enrollError) {
      throw new Error(enrollError.message || "Failed to fetch project enrollments.");
    }

    const enrollments = rawEnrollments || [];

    // 3. Fetch all tasks under this project
    const { data: rawJobs } = await this.db
      .from("jobs")
      .select("id")
      .eq("project_id", projectId);

    const jobIds = (rawJobs || []).map((j: any) => j.id);
    let deliverableIds: string[] = [];
    if (jobIds.length > 0) {
      const { data: rawDelivs } = await this.db
        .from("deliverables")
        .select("id")
        .in("job_id", jobIds);
      deliverableIds = (rawDelivs || []).map((d: any) => d.id);
    }

    let tasks: any[] = [];
    if (deliverableIds.length > 0) {
      const { data: rawTasks, error: tasksError } = await this.db
        .from("tasks")
        .select("id, deliverable_id, task_code, name, start_date, end_date, weight, progress, status, assignee_uid")
        .in("deliverable_id", deliverableIds);

      if (tasksError) {
        throw new Error(tasksError.message || "Failed to fetch project tasks.");
      }
      tasks = rawTasks || [];
    }

    const now = new Date().getTime();

    // 4. Aggregate metrics for each enrolled member
    const teamMembers: TeamMemberWorkload[] = enrollments.map((e: any) => {
      const userData = Array.isArray(e.user) ? e.user[0] : e.user;
      const memberId = e.user_id;
      const isLeader = project.project_leader_uid === memberId;
      const role = isLeader ? "Project Lead" : (e.role === "leader" ? "Project Lead" : "Team Member");

      const memberTasks = tasks.filter((t: any) => t.assignee_uid === memberId);

      let totalEstimatedHours = 0;
      let completedHours = 0;
      let completedTasks = 0;
      let openedTasks = 0;
      let overduedTasks = 0;

      for (const t of memberTasks) {
        const days = this.getTaskCalendarDays(t.start_date, t.end_date);
        const taskEstimatedHours = days * 8; // 8 working hours per calendar day
        const taskProgress = typeof t.progress === "number" ? t.progress : 0;
        const taskCompletedHours = taskEstimatedHours * (taskProgress / 100);

        totalEstimatedHours += taskEstimatedHours;
        completedHours += taskCompletedHours;

        if (t.status === "Completed" || taskProgress >= 100) {
          completedTasks += 1;
        } else {
          openedTasks += 1;
          if (t.end_date) {
            const taskEndTime = new Date(t.end_date).getTime();
            if (!isNaN(taskEndTime) && taskEndTime < now) {
              overduedTasks += 1;
            }
          }
        }
      }

      const remainingHours = Math.max(0, totalEstimatedHours - completedHours);
      // Hours above drive the workload level; the progress bar uses the same
      // weighted formula as every other progress figure.
      const progressPercentage = Math.round(weightedProgress(memberTasks));

      let workloadLevel: "low" | "moderate" | "high" = "low";
      let workloadLabel = "Low Load";

      if (remainingHours > 24) {
        workloadLevel = "high";
        workloadLabel = "High Load";
      } else if (remainingHours >= 8) {
        workloadLevel = "moderate";
        workloadLabel = "Moderate Load";
      } else {
        workloadLevel = "low";
        workloadLabel = "Low Load";
      }

      // Format dateJoined
      let dateJoinedStr = "-";
      if (e.date_joined) {
        try {
          const d = new Date(e.date_joined);
          dateJoinedStr = d.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
        } catch {
          dateJoinedStr = e.date_joined;
        }
      }

      return {
        id: memberId,
        fullName: userData?.full_name || "Team Member",
        email: userData?.email || "",
        skillLevel: userData?.skill_level || 1,
        role,
        isLeader,
        dateJoined: dateJoinedStr,
        totalTasks: memberTasks.length,
        completedTasks,
        openedTasks,
        overduedTasks,
        totalEstimatedHours: Math.round(totalEstimatedHours),
        completedHours: Math.round(completedHours),
        remainingHours: Math.round(remainingHours),
        progressPercentage,
        workloadLevel,
        workloadLabel,
      };
    });

    // Sort: Project Lead first, then alphabetical by full name
    teamMembers.sort((a, b) => {
      if (a.isLeader && !b.isLeader) return -1;
      if (!a.isLeader && b.isLeader) return 1;
      return a.fullName.localeCompare(b.fullName);
    });

    return {
      project: {
        id: project.id,
        name: project.name,
        isProjectLeader: !!access.isLeader,
      },
      teamMembers,
    };
  }

  /**
   * Invite a new member to a project - Project Leader only.
   */
  async inviteProjectMember(
    userId: string,
    projectId: string,
    memberUserId: string,
    role: string = "member"
  ): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess || !access.isLeader) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    this.assertProjectWritable(access);

    if (!memberUserId) {
      const err: any = new Error("User ID is required.");
      err.statusCode = 400;
      throw err;
    }

    // Verify user exists in users table
    const { data: user, error: userError } = await this.db
      .from("users")
      .select("id, full_name, email, is_admin")
      .eq("id", memberUserId)
      .maybeSingle();

    if (userError || !user) {
      const err: any = new Error("User not found.");
      err.statusCode = 404;
      throw err;
    }

    // Admins sit outside the project role model: they already have read access
    // to every project and must stay unenrollable, the same way they cannot be
    // made project leaders (see createProject / updateProject).
    if (user.is_admin) {
      const err: any = new Error("Administrators cannot be invited to a project.");
      err.statusCode = 400;
      throw err;
    }

    // Verify user is not already enrolled
    const { data: existingEnrollment } = await this.db
      .from("project_enrollments")
      .select("user_id")
      .eq("project_id", projectId)
      .eq("user_id", memberUserId)
      .maybeSingle();

    if (existingEnrollment) {
      const err: any = new Error("User is already a member of this project.");
      err.statusCode = 400;
      throw err;
    }

    const { data: newEnrollment, error: insertError } = await this.db
      .from("project_enrollments")
      .insert({
        project_id: projectId,
        user_id: memberUserId,
        role: role === "leader" ? "leader" : "member",
        date_joined: new Date().toISOString(),
      })
      .select(`
        user_id,
        project_id,
        role,
        date_joined,
        user:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .single();

    if (insertError || !newEnrollment) {
      throw new Error(insertError?.message || "Failed to enroll member in project.");
    }

    return newEnrollment;
  }

  /**
   * Helper: verify user is either Project Leader or Job PIC.
   * Throws 403 if unauthorized or project/job not found.
   */
  async verifyJobManagerAccess(
    userId: string,
    projectId: string,
    jobId: string
  ): Promise<{ isLeader: boolean; isPic: boolean }> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    this.assertProjectWritable(access);

    const { data: job, error: jobError } = await this.db
      .from("jobs")
      .select("id, project_id, pic_uid, end_date")
      .eq("id", jobId)
      .eq("project_id", projectId)
      .maybeSingle();

    if (jobError || !job) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    // An overdue job freezes everything under it, including the PIC's own
    // deliverable/task edits. Only updateJob (leader-only, gated separately)
    // can still run, because extending the job end_date is what clears this.
    this.assertJobWritable(job);

    const isLeader = !!access.isLeader;
    const isPic = job.pic_uid === userId;

    if (!isLeader && !isPic) {
      const err: any = new Error("Access denied or resource not found.");
      err.statusCode = 403;
      throw err;
    }

    return { isLeader, isPic };
  }

  /**
   * Create a new deliverable under a job.
   * Access: Project Leader or Job PIC.
   */
  async createDeliverable(
    userId: string,
    projectId: string,
    jobId: string,
    input: CreateDeliverableInput
  ): Promise<any> {
    await this.verifyJobManagerAccess(userId, projectId, jobId);

    const deliverable_code = input.deliverable_code?.trim();
    const name = input.name?.trim();
    const workload_weight = Number(input.workload_weight);

    if (!deliverable_code) {
      const err: any = new Error("Deliverable code is required.");
      err.statusCode = 400;
      throw err;
    }

    await this.assertCodeAvailable({
      table: "deliverables", parentColumn: "job_id", parentId: jobId,
      codeColumn: "deliverable_code", code: deliverable_code, label: "Deliverable code", scope: "job",
    });

    if (!name) {
      const err: any = new Error("Deliverable name is required.");
      err.statusCode = 400;
      throw err;
    }

    if (!Number.isInteger(workload_weight) || workload_weight < 1 || workload_weight > 100) {
      const err: any = new Error("Workload weight must be a whole-number percentage between 1 and 100.");
      err.statusCode = 400;
      throw err;
    }

    const now = new Date().toISOString();
    const { data: newDeliv, error: insertError } = await this.db
      .from("deliverables")
      .insert({
        job_id: jobId,
        deliverable_code,
        name,
        workload_weight,
        start_date: input.start_date || null,
        end_date: input.end_date || null,
        created_at: now,
        modified_at: now,
      })
      .select("*")
      .single();

    if (insertError || !newDeliv) {
      throw new Error(insertError?.message || "Failed to create deliverable.");
    }

    await this.recordLog({
      projectId,
      logType: "deliverable_created",
      text: `Deliverable ${await this.getJobCode(jobId)}/${newDeliv.deliverable_code}: ${newDeliv.name} was created`,
      actorUid: userId,
    });

    return newDeliv;
  }

  /**
   * Update an existing deliverable.
   * Access: Project Leader or Job PIC.
   */
  async updateDeliverable(
    userId: string,
    projectId: string,
    jobId: string,
    deliverableId: string,
    input: UpdateDeliverableInput
  ): Promise<any> {
    await this.verifyJobManagerAccess(userId, projectId, jobId);

    // Verify deliverable exists under this job. The extra columns are selected
    // so the change log can diff them.
    const { data: existing, error: findError } = await this.db
      .from("deliverables")
      .select("id, deliverable_code, name, workload_weight, start_date, end_date")
      .eq("id", deliverableId)
      .eq("job_id", jobId)
      .maybeSingle();

    if (findError || !existing) {
      const err: any = new Error("Deliverable not found.");
      err.statusCode = 404;
      throw err;
    }

    const reason = this.requireReason(input.reason);

    const name = input.name?.trim();
    const workload_weight = Number(input.workload_weight);

    if (!name) {
      const err: any = new Error("Deliverable name is required.");
      err.statusCode = 400;
      throw err;
    }

    if (!Number.isInteger(workload_weight) || workload_weight < 1 || workload_weight > 100) {
      const err: any = new Error("Workload weight must be a whole-number percentage between 1 and 100.");
      err.statusCode = 400;
      throw err;
    }

    const { data: updated, error: updateError } = await this.db
      .from("deliverables")
      .update({
        name,
        workload_weight,
        start_date: input.start_date || null,
        end_date: input.end_date || null,
        modified_at: new Date().toISOString(),
      })
      .eq("id", deliverableId)
      .eq("job_id", jobId)
      .select("*")
      .single();

    if (updateError || !updated) {
      throw new Error(updateError?.message || "Failed to update deliverable.");
    }

    const delivChanges = this.describeChanges([
      { label: "Name", before: existing.name, after: updated.name },
      { label: "Workload weight", before: existing.workload_weight, after: updated.workload_weight },
      { label: "Start date", before: existing.start_date, after: updated.start_date },
      { label: "End date", before: existing.end_date, after: updated.end_date },
    ]);

    if (delivChanges) {
      await this.recordLog({
        projectId,
        logType: "deliverable_updated",
        text: `Deliverable ${await this.getJobCode(jobId)}/${updated.deliverable_code}: ${updated.name} was updated (${delivChanges})`,
        actorUid: userId,
        reason,
      });
    }

    return updated;
  }

  /**
   * Delete a deliverable and cascade-delete its tasks and validations.
   * Access: Project Leader or Job PIC.
   */
  async deleteDeliverable(
    userId: string,
    projectId: string,
    jobId: string,
    deliverableId: string
  ): Promise<any> {
    await this.verifyJobManagerAccess(userId, projectId, jobId);

    // Verify deliverable exists under this job. Code and name are read before
    // the delete so the log line can still name what went.
    const { data: existing, error: findError } = await this.db
      .from("deliverables")
      .select("id, deliverable_code, name")
      .eq("id", deliverableId)
      .eq("job_id", jobId)
      .maybeSingle();

    if (findError || !existing) {
      const err: any = new Error("Deliverable not found.");
      err.statusCode = 404;
      throw err;
    }

    const jobCode = await this.getJobCode(jobId);

    // 1. Find all child tasks for this deliverable
    const { data: childTasks } = await this.db
      .from("tasks")
      .select("id")
      .eq("deliverable_id", deliverableId);

    const taskIds = (childTasks || []).map((t: any) => t.id);

    // 2. Delete validations linked to these tasks
    if (taskIds.length > 0) {
      await this.db
        .from("validations")
        .delete()
        .in("task_id", taskIds);

      // 3. Delete tasks
      await this.db
        .from("tasks")
        .delete()
        .in("id", taskIds);
    }

    // 4. Delete the deliverable
    const { error: deleteError } = await this.db
      .from("deliverables")
      .delete()
      .eq("id", deliverableId)
      .eq("job_id", jobId);

    if (deleteError) {
      throw new Error(deleteError.message || "Failed to delete deliverable.");
    }

    await this.recordLog({
      projectId,
      logType: "deliverable_deleted",
      text: `Deliverable ${jobCode}/${existing.deliverable_code}: ${existing.name} was deleted, along with all of its tasks`,
      actorUid: userId,
    });

    return { message: "Deliverable deleted successfully" };
  }

  /**
   * Create a new task under a deliverable.
   * Access: Project Leader or Job PIC.
   */
  async createTask(
    userId: string,
    projectId: string,
    jobId: string,
    deliverableId: string,
    input: CreateTaskInput
  ): Promise<any> {
    await this.verifyJobManagerAccess(userId, projectId, jobId);

    // Verify deliverable exists under this job
    const { data: deliverable, error: delivError } = await this.db
      .from("deliverables")
      .select(`
        id,
        deliverable_code,
        job:jobs (
          id,
          job_code,
          title,
          minimal_job_level,
          start_date,
          end_date
        )
      `)
      .eq("id", deliverableId)
      .eq("job_id", jobId)
      .maybeSingle();

    if (delivError || !deliverable) {
      const err: any = new Error("Deliverable not found.");
      err.statusCode = 404;
      throw err;
    }

    const task_code = input.task_code?.trim();
    const name = input.name?.trim();
    const start_date = input.start_date?.trim();
    const end_date = input.end_date?.trim();
    const weight = Number(input.weight);
    const assignee_uid = input.assignee_uid?.trim();

    if (!task_code) {
      const err: any = new Error("Task code is required.");
      err.statusCode = 400;
      throw err;
    }

    await this.assertCodeAvailable({
      table: "tasks", parentColumn: "deliverable_id", parentId: deliverableId,
      codeColumn: "task_code", code: task_code, label: "Task code", scope: "deliverable",
    });

    if (!name) {
      const err: any = new Error("Task name is required.");
      err.statusCode = 400;
      throw err;
    }

    if (!start_date || !end_date) {
      const err: any = new Error("Start date and end date are required.");
      err.statusCode = 400;
      throw err;
    }

    if (end_date < start_date) {
      const err: any = new Error("End date must be on or after start date.");
      err.statusCode = 400;
      throw err;
    }

    const parentJobRaw: any = (deliverable as any).job;
    this.assertTaskWithinJob(start_date, end_date, Array.isArray(parentJobRaw) ? parentJobRaw[0] : parentJobRaw);

    if (!Number.isInteger(weight) || weight < 1 || weight > 10) {
      const err: any = new Error("Task weight must be a whole number between 1 and 10.");
      err.statusCode = 400;
      throw err;
    }

    if (!assignee_uid) {
      const err: any = new Error("Assignee is required.");
      err.statusCode = 400;
      throw err;
    }

    // Verify assignee is enrolled in the project
    const { data: enrollment, error: enrollError } = await this.db
      .from("project_enrollments")
      .select("user_id")
      .eq("project_id", projectId)
      .eq("user_id", assignee_uid)
      .maybeSingle();

    if (enrollError || !enrollment) {
      const err: any = new Error("Selected assignee is not enrolled in this project.");
      err.statusCode = 400;
      throw err;
    }

    const now = new Date().toISOString();
    const { data: newTask, error: insertError } = await this.db
      .from("tasks")
      .insert({
        deliverable_id: deliverableId,
        task_code,
        name,
        start_date,
        end_date,
        weight,
        progress: 0,
        status: "Pending Start",
        assignee_uid,
        // Snapshot of who was assigned. assignee_uid is ON DELETE SET NULL, so
        // this is what keeps completed work attributable after the account goes.
        assignee_name: await this.getUserName(assignee_uid),
        created_at: now,
        modified_at: now,
      })
      .select(`
        id,
        deliverable_id,
        task_code,
        name,
        start_date,
        end_date,
        weight,
        progress,
        status,
        assignee_uid,
        created_at,
        modified_at,
        assignee:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .single();

    if (insertError || !newTask) {
      throw new Error(insertError?.message || "Failed to create task.");
    }

    const createdJob: any = deliverable.job;
    const taskPath = `${createdJob?.job_code || ""}/${deliverable.deliverable_code}/${newTask.task_code}`;

    await this.recordLog({
      projectId,
      logType: "task_created",
      text: `Task ${taskPath}: ${newTask.name} was created`,
      actorUid: userId,
    });

    if (newTask.assignee_uid) {
      await this.recordLog({
        projectId,
        logType: "task_assigned",
        text: `The new assignee of ${taskPath}: ${newTask.name} is ${await this.describeUser(newTask.assignee_uid)}`,
        actorUid: userId,
      });
    }

    return newTask;
  }

  /**
   * Update an existing task.
   * Access: Project Leader or Job PIC.
   */
  async updateTask(
    userId: string,
    projectId: string,
    jobId: string,
    deliverableId: string,
    taskId: string,
    input: UpdateTaskInput
  ): Promise<any> {
    await this.verifyJobManagerAccess(userId, projectId, jobId);

    // Verify task exists under this deliverable
    const { data: existingTask, error: findError } = await this.db
      .from("tasks")
      // start_date, end_date and weight are selected so the change log can diff them.
      .select(`
        id,
        deliverable_id,
        assignee_uid,
        task_code,
        name,
        start_date,
        end_date,
        weight,
        deliverable:deliverables (
          id,
          deliverable_code,
          job:jobs (
            id,
            job_code,
            title,
            minimal_job_level,
            start_date,
            end_date
          )
        )
      `)
      .eq("id", taskId)
      .eq("deliverable_id", deliverableId)
      .maybeSingle();

    if (findError || !existingTask) {
      const err: any = new Error("Task not found.");
      err.statusCode = 404;
      throw err;
    }

    const reason = this.requireReason(input.reason);

    const name = input.name?.trim();
    const start_date = input.start_date?.trim();
    const end_date = input.end_date?.trim();
    const weight = Number(input.weight);
    const assignee_uid = input.assignee_uid?.trim();

    if (!name) {
      const err: any = new Error("Task name is required.");
      err.statusCode = 400;
      throw err;
    }

    if (!start_date || !end_date) {
      const err: any = new Error("Start date and end date are required.");
      err.statusCode = 400;
      throw err;
    }

    if (end_date < start_date) {
      const err: any = new Error("End date must be on or after start date.");
      err.statusCode = 400;
      throw err;
    }

    const taskDeliv: any = (existingTask as any).deliverable;
    const existingJobRaw = (Array.isArray(taskDeliv) ? taskDeliv[0] : taskDeliv)?.job;
    this.assertTaskWithinJob(start_date, end_date, Array.isArray(existingJobRaw) ? existingJobRaw[0] : existingJobRaw);

    if (!Number.isInteger(weight) || weight < 1 || weight > 10) {
      const err: any = new Error("Task weight must be a whole number between 1 and 10.");
      err.statusCode = 400;
      throw err;
    }

    if (!assignee_uid) {
      const err: any = new Error("Assignee is required.");
      err.statusCode = 400;
      throw err;
    }

    // Verify assignee is enrolled in project
    const { data: enrollment, error: enrollError } = await this.db
      .from("project_enrollments")
      .select("user_id")
      .eq("project_id", projectId)
      .eq("user_id", assignee_uid)
      .maybeSingle();

    if (enrollError || !enrollment) {
      const err: any = new Error("Selected assignee is not enrolled in this project.");
      err.statusCode = 400;
      throw err;
    }

    const updatePayload: any = {
      name,
      start_date,
      end_date,
      weight,
      assignee_uid,
      assignee_name: await this.getUserName(assignee_uid),
      modified_at: new Date().toISOString(),
    };

    if (typeof input.progress === "number") {
      updatePayload.progress = Math.max(0, Math.min(100, input.progress));
    }
    if (input.status) {
      updatePayload.status = input.status;
    }

    const { data: updated, error: updateError } = await this.db
      .from("tasks")
      .update(updatePayload)
      .eq("id", taskId)
      .eq("deliverable_id", deliverableId)
      .select(`
        id,
        deliverable_id,
        task_code,
        name,
        start_date,
        end_date,
        weight,
        progress,
        status,
        assignee_uid,
        created_at,
        modified_at,
        assignee:users (
          id,
          full_name,
          email,
          skill_level
        )
      `)
      .single();

    if (updateError || !updated) {
      throw new Error(updateError?.message || "Failed to update task.");
    }

    const existingDeliv: any = existingTask.deliverable;
    const existingJob: any = existingDeliv?.job;
    const updatedTaskPath = `${existingJob?.job_code || ""}/${existingDeliv?.deliverable_code || ""}/${updated.task_code}`;

    const taskChanges = this.describeChanges([
      { label: "Name", before: existingTask.name, after: updated.name },
      { label: "Start date", before: existingTask.start_date, after: updated.start_date },
      { label: "End date", before: existingTask.end_date, after: updated.end_date },
      { label: "Weight", before: existingTask.weight, after: updated.weight },
    ]);

    if (taskChanges) {
      await this.recordLog({
        projectId,
        logType: "task_updated",
        text: `Task ${updatedTaskPath}: ${updated.name} was updated (${taskChanges})`,
        actorUid: userId,
        reason,
      });
    }

    if (existingTask.assignee_uid !== assignee_uid) {
      const previousName = await this.getUserName(existingTask.assignee_uid);
      const suffix = previousName ? ` (Previously: ${previousName})` : "";
      await this.recordLog({
        projectId,
        logType: "task_assigned",
        text: `The new assignee of ${updatedTaskPath}: ${updated.name} is ${await this.describeUser(assignee_uid)}${suffix}`,
        actorUid: userId,
        reason,
      });
    }

    return updated;
  }

  /**
   * Delete a task and its validations.
   * Access: Project Leader or Job PIC.
   */
  async deleteTask(
    userId: string,
    projectId: string,
    jobId: string,
    deliverableId: string,
    taskId: string
  ): Promise<any> {
    await this.verifyJobManagerAccess(userId, projectId, jobId);

    // Verify task exists under this deliverable. Code, name and the parent
    // deliverable are read before the delete so the log line can still name it.
    const { data: existingTask, error: findError } = await this.db
      .from("tasks")
      .select(`
        id,
        task_code,
        name,
        deliverable:deliverables (
          deliverable_code
        )
      `)
      .eq("id", taskId)
      .eq("deliverable_id", deliverableId)
      .maybeSingle();

    if (findError || !existingTask) {
      const err: any = new Error("Task not found.");
      err.statusCode = 404;
      throw err;
    }

    const deletedTaskPath = `${await this.getJobCode(jobId)}/${(existingTask.deliverable as any)?.deliverable_code || ""}/${existingTask.task_code}`;

    // 1. Delete linked subtasks
    await this.db
      .from("subtasks")
      .delete()
      .eq("task_id", taskId);

    // 2. Delete linked claims
    await this.db
      .from("claims")
      .delete()
      .eq("task_id", taskId);

    // 3. Delete linked validations
    await this.db
      .from("validations")
      .delete()
      .eq("task_id", taskId);

    // 4. Delete the task
    const { error: deleteError } = await this.db
      .from("tasks")
      .delete()
      .eq("id", taskId)
      .eq("deliverable_id", deliverableId);

    if (deleteError) {
      throw new Error(deleteError.message || "Failed to delete task.");
    }

    await this.recordLog({
      projectId,
      logType: "task_deleted",
      text: `Task ${deletedTaskPath}: ${existingTask.name} was deleted`,
      actorUid: userId,
    });

    return { message: "Task deleted successfully" };
  }

  /**
   * Fetch all tasks allocated to the user in the project, organized in a 4-layer hierarchy:
   * Project -> Jobs -> Deliverables -> Tasks -> Subtasks
   */
  async getWorkspaceTasks(userId: string, projectId: string): Promise<UserWorkspaceData> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    const { data: userProfile } = await this.db
      .from("users")
      .select("id, full_name, email")
      .eq("id", userId)
      .maybeSingle();

    const currentUser = {
      id: userId,
      full_name: userProfile?.full_name || "User",
      email: userProfile?.email || "",
    };

    // 1. Fetch all jobs in this project
    const { data: jobs, error: jErr } = await this.db
      .from("jobs")
      .select("id, project_id, job_code, title, type, pic_uid, end_date, created_at, modified_at")
      .eq("project_id", projectId)
      .order("job_code", { ascending: true });

    if (jErr || !jobs || jobs.length === 0) {
      return {
        projectName: access.project?.name || "Project",
        currentUser,
        jobs: [],
        totalTasks: 0,
        totalSubtasks: 0,
        completedSubtasks: 0,
        lock: access.lock,
      };
    }

    // 2. Fetch deliverables for these jobs
    const jobIds = jobs.map((j: any) => j.id);
    const { data: deliverables, error: dErr } = await this.db
      .from("deliverables")
      .select("id, job_id, deliverable_code, name, created_at, modified_at")
      .in("job_id", jobIds)
      .order("deliverable_code", { ascending: true });

    if (dErr || !deliverables || deliverables.length === 0) {
      return {
        projectName: access.project?.name || "Project",
        currentUser,
        jobs: [],
        totalTasks: 0,
        totalSubtasks: 0,
        completedSubtasks: 0,
        lock: access.lock,
      };
    }

    // 3. Fetch tasks under those deliverables assigned to this user
    const deliverableIds = deliverables.map((d: any) => d.id);
    const { data: userTasks, error: tErr } = await this.db
      .from("tasks")
      .select("id, deliverable_id, task_code, name, start_date, end_date, weight, progress, status, assignee_uid, created_at, modified_at")
      .in("deliverable_id", deliverableIds)
      .eq("assignee_uid", userId)
      .order("created_at", { ascending: true });

    if (tErr || !userTasks || userTasks.length === 0) {
      return {
        projectName: access.project?.name || "Project",
        currentUser,
        jobs: [],
        totalTasks: 0,
        totalSubtasks: 0,
        completedSubtasks: 0,
        lock: access.lock,
      };
    }

    const taskIds = userTasks.map((t: any) => t.id);

    // 4. Fetch subtasks for these user tasks
    const { data: subtasks } = await this.db
      .from("subtasks")
      .select("id, task_id, name, is_completed, created_at, modified_at")
      .in("task_id", taskIds)
      .order("created_at", { ascending: true });

    // 5. Query claims submitted today by this user for these tasks
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const { data: todayClaims } = await this.db
      .from("claims")
      .select("task_id")
      .in("task_id", taskIds)
      .gte("created_at", todayStart.toISOString());

    const claimedTaskIdsToday = new Set((todayClaims || []).map((c: any) => c.task_id));

    // Group subtasks by task_id and calculate totals
    const subtasksMap: Record<string, WorkspaceSubtask[]> = {};
    let totalSubtasks = 0;
    let completedSubtasks = 0;

    (subtasks || []).forEach((st: any) => {
      if (!subtasksMap[st.task_id]) {
        subtasksMap[st.task_id] = [];
      }
      subtasksMap[st.task_id].push(st);
      totalSubtasks++;
      if (st.is_completed) completedSubtasks++;
    });

    // Build hierarchy
    const tasksWithSubtasks: WorkspaceTask[] = userTasks.map((t: any) => ({
      ...t,
      hasClaimToday: claimedTaskIdsToday.has(t.id),
      isOverdue: this.isPastDeadline(t.end_date),
      subtasks: subtasksMap[t.id] || [],
    }));

    const tasksByDeliverableId: Record<string, WorkspaceTask[]> = {};
    tasksWithSubtasks.forEach((t) => {
      if (!tasksByDeliverableId[t.deliverable_id]) {
        tasksByDeliverableId[t.deliverable_id] = [];
      }
      tasksByDeliverableId[t.deliverable_id].push(t);
    });

    const deliverablesByJobId: Record<string, WorkspaceDeliverable[]> = {};
    deliverables.forEach((d: any) => {
      const tasksForDeliverable = tasksByDeliverableId[d.id] || [];
      if (tasksForDeliverable.length > 0) {
        if (!deliverablesByJobId[d.job_id]) {
          deliverablesByJobId[d.job_id] = [];
        }
        deliverablesByJobId[d.job_id].push({
          ...d,
          tasks: tasksForDeliverable,
        });
      }
    });

    const enrichedJobs: WorkspaceJob[] = [];
    jobs.forEach((j: any) => {
      const deliverablesForJob = deliverablesByJobId[j.id] || [];
      if (deliverablesForJob.length > 0) {
        enrichedJobs.push({
          id: j.id,
          project_id: j.project_id,
          job_code: j.job_code,
          title: j.title,
          type: j.type || "quantitative",
          end_date: j.end_date,
          isOverdue: this.isPastDeadline(j.end_date),
          created_at: j.created_at,
          modified_at: j.modified_at,
          deliverables: deliverablesForJob,
        });
      }
    });

    return {
      projectName: access.project?.name || "Project",
      currentUser,
      jobs: enrichedJobs,
      totalTasks: userTasks.length,
      totalSubtasks,
      completedSubtasks,
      lock: access.lock,
    };
  }

  /**
   * Create a new subtask under a task
   */
  async createSubtask(
    userId: string,
    projectId: string,
    taskId: string,
    name: string
  ): Promise<WorkspaceSubtask> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    this.assertProjectWritable(access);

    const { data: task, error: tErr } = await this.db
      .from("tasks")
      .select("id, deliverable_id, status, assignee_uid, end_date")
      .eq("id", taskId)
      .maybeSingle();

    if (tErr || !task) {
      const err: any = new Error("Task not found.");
      err.statusCode = 404;
      throw err;
    }

    await this.assertTaskChainWritable(task);

    if (task.assignee_uid !== userId && !access.isLeader) {
      const err: any = new Error("Access denied. You can only manage subtasks for your own tasks.");
      err.statusCode = 403;
      throw err;
    }

    if (task.status === "Completed" || task.status === "Pending Validation" || task.status === "Pending Review") {
      const err: any = new Error("Cannot add subtasks to a completed or pending validation task.");
      err.statusCode = 400;
      throw err;
    }

    if (!name || !name.trim()) {
      const err: any = new Error("Subtask name cannot be empty.");
      err.statusCode = 400;
      throw err;
    }

    const now = new Date().toISOString();
    const newSubtask = {
      id: crypto.randomUUID(),
      task_id: taskId,
      name: name.trim(),
      is_completed: false,
      created_at: now,
      modified_at: now,
    };

    const { data: inserted, error: iErr } = await this.db
      .from("subtasks")
      .insert(newSubtask)
      .select("*")
      .single();

    if (iErr || !inserted) {
      throw new Error(iErr?.message || "Failed to create subtask.");
    }

    return inserted;
  }

  /**
   * Update an existing subtask (rename or toggle completion)
   */
  async updateSubtask(
    userId: string,
    projectId: string,
    taskId: string,
    subtaskId: string,
    input: { name?: string; is_completed?: boolean }
  ): Promise<WorkspaceSubtask> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    this.assertProjectWritable(access);

    const { data: task, error: tErr } = await this.db
      .from("tasks")
      .select("id, deliverable_id, status, assignee_uid, end_date")
      .eq("id", taskId)
      .maybeSingle();

    if (tErr || !task) {
      const err: any = new Error("Task not found.");
      err.statusCode = 404;
      throw err;
    }

    await this.assertTaskChainWritable(task);

    if (task.assignee_uid !== userId && !access.isLeader) {
      const err: any = new Error("Access denied. You can only manage subtasks for your own tasks.");
      err.statusCode = 403;
      throw err;
    }

    if (task.status === "Completed" || task.status === "Pending Validation" || task.status === "Pending Review") {
      const err: any = new Error("Cannot modify subtasks for a completed or pending validation task.");
      err.statusCode = 400;
      throw err;
    }

    const { data: existingSubtask, error: stErr } = await this.db
      .from("subtasks")
      .select("id, task_id, name, is_completed")
      .eq("id", subtaskId)
      .eq("task_id", taskId)
      .maybeSingle();

    if (stErr || !existingSubtask) {
      const err: any = new Error("Subtask not found.");
      err.statusCode = 404;
      throw err;
    }

    const updates: Record<string, any> = {
      modified_at: new Date().toISOString(),
    };

    if (input.name !== undefined) {
      if (!input.name || !input.name.trim()) {
        const err: any = new Error("Subtask name cannot be empty.");
        err.statusCode = 400;
        throw err;
      }
      updates.name = input.name.trim();
    }

    if (input.is_completed !== undefined) {
      updates.is_completed = Boolean(input.is_completed);
    }

    const { data: updated, error: uErr } = await this.db
      .from("subtasks")
      .update(updates)
      .eq("id", subtaskId)
      .select("*")
      .single();

    if (uErr || !updated) {
      throw new Error(uErr?.message || "Failed to update subtask.");
    }

    return updated;
  }

  /**
   * Delete a subtask
   */
  async deleteSubtask(
    userId: string,
    projectId: string,
    taskId: string,
    subtaskId: string
  ): Promise<{ id: string; message: string }> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    this.assertProjectWritable(access);

    const { data: task, error: tErr } = await this.db
      .from("tasks")
      .select("id, deliverable_id, status, assignee_uid, end_date")
      .eq("id", taskId)
      .maybeSingle();

    if (tErr || !task) {
      const err: any = new Error("Task not found.");
      err.statusCode = 404;
      throw err;
    }

    await this.assertTaskChainWritable(task);

    if (task.assignee_uid !== userId && !access.isLeader) {
      const err: any = new Error("Access denied. You can only delete subtasks for your own tasks.");
      err.statusCode = 403;
      throw err;
    }

    if (task.status === "Completed" || task.status === "Pending Validation" || task.status === "Pending Review") {
      const err: any = new Error("Cannot delete subtasks from a completed or pending validation task.");
      err.statusCode = 400;
      throw err;
    }

    const { error: dErr } = await this.db
      .from("subtasks")
      .delete()
      .eq("id", subtaskId)
      .eq("task_id", taskId);

    if (dErr) {
      throw new Error(dErr.message || "Failed to delete subtask.");
    }

    return { id: subtaskId, message: "Subtask deleted successfully" };
  }

  /**
   * Latest validation per task. Validations are append-only — one row per
   * submission cycle — so callers that want "the current state of this task"
   * must take the most recently submitted row, not an arbitrary one.
   */
  private static latestValidationByTask(validations: any[]): Map<string, any> {
    const byTask = new Map<string, any>();
    for (const validation of validations || []) {
      if (!validation?.task_id) continue;
      const current = byTask.get(validation.task_id);
      const candidateAt = new Date(validation.submitted_at || 0).getTime();
      const currentAt = current ? new Date(current.submitted_at || 0).getTime() : -Infinity;
      if (!current || candidateAt >= currentAt) {
        byTask.set(validation.task_id, validation);
      }
    }
    return byTask;
  }

  /**
   * Resolve a task together with its deliverable and job, applying every write
   * guard on the way: project access, the project/job/task deadline locks, and
   * (when asked) the assignee check.
   *
   * Both the claim write and the claim upload-url endpoint go through this, so
   * a client can never obtain an upload URL for something it may not write to.
   */
  private async resolveTaskForWrite(
    userId: string,
    projectId: string,
    taskId: string,
    opts: { requireAssignee?: boolean } = {}
  ): Promise<{ access: ProjectAccessResult; task: any; deliverable: any; job: any }> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    this.assertProjectWritable(access);

    const { data: task, error: tErr } = await this.db
      .from("tasks")
      .select("id, deliverable_id, task_code, name, progress, status, assignee_uid, end_date")
      .eq("id", taskId)
      .maybeSingle();

    if (tErr || !task) {
      const err: any = new Error("Task not found.");
      err.statusCode = 404;
      throw err;
    }

    await this.assertTaskChainWritable(task);

    if (opts.requireAssignee && task.assignee_uid !== userId) {
      const err: any = new Error("Access denied. Only the assigned member can submit claims for this task.");
      err.statusCode = 403;
      throw err;
    }

    const { data: deliverable } = await this.db
      .from("deliverables")
      .select("id, job_id, deliverable_code, name")
      .eq("id", task.deliverable_id)
      .maybeSingle();

    const { data: job } = await this.db
      .from("jobs")
      .select("id, job_code, title, pic_uid, project_id")
      .eq("id", deliverable?.job_id)
      .maybeSingle();

    if (!deliverable || !job || job.project_id !== projectId) {
      const err: any = new Error("Task does not belong to this project.");
      err.statusCode = 404;
      throw err;
    }

    return { access, task, deliverable, job };
  }

  /**
   * Step 1 of the claim upload: authorise, reserve the claim number, and hand
   * back signed URLs the browser uploads to directly. The reserved number is
   * passed back in with the claim itself.
   */
  async prepareClaimUpload(
    userId: string,
    projectId: string,
    taskId: string,
    files: UploadRequestFile[]
  ): Promise<{ claim_no: number; uploads: UploadTarget[] }> {
    const { job } = await this.resolveTaskForWrite(userId, projectId, taskId, {
      requireAssignee: true,
    });

    this.evidence.assertFilesAllowed(files);

    const claimNo = await this.evidence.nextCounter(projectId, "claim");
    const prefix = EvidenceService.claimPrefix(projectId, job.id, taskId, claimNo);
    const uploads = await this.evidence.createUploadTargets(prefix, files);

    return { claim_no: claimNo, uploads };
  }

  /**
   * Step 1 of the validator-note upload. No number is reserved here: the
   * validation row — and its validation_no — already exists, created when the
   * 100% claim was submitted.
   */
  async prepareValidationUpload(
    userId: string,
    projectId: string,
    validationId: string,
    files: UploadRequestFile[]
  ): Promise<{ validation_no: number; uploads: UploadTarget[] }> {
    const { validation, job } = await this.resolveValidationForDecision(userId, projectId, validationId);

    this.evidence.assertFilesAllowed(files);

    const prefix = EvidenceService.validationPrefix(
      projectId,
      job.id,
      validation.task_id,
      validation.validation_no
    );
    const uploads = await this.evidence.createUploadTargets(prefix, files);

    return { validation_no: validation.validation_no, uploads };
  }

  /**
   * Issue a short-lived read URL for one attachment. Storage is private, so
   * this is the only way to view evidence; access is scoped to the project the
   * attachment belongs to.
   */
  async getAttachmentDownloadUrl(
    userId: string,
    projectId: string,
    attachmentId: string
  ): Promise<{ url: string; file_name: string; mime_type: string }> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    const { data: attachment } = await this.db
      .from("attachments")
      .select("id, project_id, storage_path, file_name, mime_type")
      .eq("id", attachmentId)
      .eq("project_id", projectId)
      .maybeSingle();

    if (!attachment) {
      const err: any = new Error("Attachment not found.");
      err.statusCode = 404;
      throw err;
    }

    const url = await this.evidence.createDownloadUrl(attachment.storage_path);

    return { url, file_name: attachment.file_name, mime_type: attachment.mime_type };
  }

  /**
   * Submit a progress claim for a task
   */
  async submitTaskClaim(
    userId: string,
    projectId: string,
    taskId: string,
    input: {
      durationMinutes: number;
      description?: string;
      claimed_progress?: number;
      proof_link?: string;
      claim_no?: number;
      attachments?: AttachmentInput[];
    }
  ): Promise<any> {
    const { task, deliverable, job } = await this.resolveTaskForWrite(userId, projectId, taskId, {
      requireAssignee: true,
    });

    if (task.status === "Completed" || task.status === "Pending Validation" || task.status === "Pending Review") {
      const err: any = new Error("Cannot submit claim for a completed or pending validation task.");
      err.statusCode = 400;
      throw err;
    }

    // Check if claim has already been submitted today
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const { data: existingClaimToday } = await this.db
      .from("claims")
      .select("id")
      .eq("task_id", taskId)
      .gte("created_at", todayStart.toISOString())
      .maybeSingle();

    if (existingClaimToday) {
      const err: any = new Error("A claim has already been submitted for this task today.");
      err.statusCode = 400;
      throw err;
    }

    // Validate inputs
    const duration = Number(input.durationMinutes);
    if (isNaN(duration) || duration <= 0) {
      const err: any = new Error("Work duration must be a valid number greater than 0 minutes.");
      err.statusCode = 400;
      throw err;
    }

    const desc = input.description ? input.description.trim() : "";
    if (desc) {
      const wordCount = desc.split(/\s+/).length;
      if (wordCount > 250) {
        const err: any = new Error("Description cannot exceed 250 words.");
        err.statusCode = 400;
        throw err;
      }
    }

    // Calculate current progress from subtasks
    const { data: taskSubtasks } = await this.db
      .from("subtasks")
      .select("id, is_completed")
      .eq("task_id", taskId);

    const totalSt = (taskSubtasks || []).length;
    if (totalSt === 0) {
      const err: any = new Error("Cannot submit claim: this task has no subtasks defined.");
      err.statusCode = 400;
      throw err;
    }

    const completedSt = (taskSubtasks || []).filter((s: any) => s.is_completed).length;
    let currentProgress = Math.round((completedSt / totalSt) * 100);

    if (input.claimed_progress !== undefined && !isNaN(Number(input.claimed_progress))) {
      currentProgress = Math.min(100, Math.max(0, Number(input.claimed_progress)));
    }

    const proofLink = EvidenceService.normalizeProofLink(input.proof_link);

    // Evidence the browser has already uploaded. The paths must sit under the
    // prefix we derive here from server-side data, so a tampered request cannot
    // attach a file belonging to another task.
    const attachments = Array.isArray(input.attachments) ? input.attachments : [];
    if (attachments.length > 0) {
      this.evidence.assertFilesAllowed(attachments);
    }

    // The number was reserved when the upload URLs were issued; reserve one now
    // for a claim submitted without attachments.
    const claimNo =
      attachments.length > 0 && Number(input.claim_no) > 0
        ? Number(input.claim_no)
        : await this.evidence.nextCounter(projectId, "claim");

    if (attachments.length > 0) {
      this.evidence.assertPathsWithinPrefix(
        EvidenceService.claimPrefix(projectId, job.id, taskId, claimNo),
        attachments
      );
    }

    const { data: userProfile } = await this.db
      .from("users")
      .select("id, full_name")
      .eq("id", userId)
      .single();

    const now = new Date().toISOString();
    const claimId = crypto.randomUUID();

    // 1. Insert into claims table
    const { data: insertedClaim, error: cErr } = await this.db
      .from("claims")
      .insert({
        id: claimId,
        project_id: projectId,
        job_code: job?.job_code || "",
        deliverable_code: deliverable?.deliverable_code || "",
        deliverable_name: deliverable?.name || "",
        task_code: task.task_code,
        task_name: task.name,
        assignee_name: userProfile?.full_name || "Assignee",
        task_id: taskId,
        claim_no: claimNo,
        claimed_progress: currentProgress,
        claimed_duration: duration,
        description: desc,
        proof_link: proofLink,
        created_at: now,
        modified_at: now,
      })
      .select("*")
      .single();

    if (cErr) {
      // Nothing references the uploaded files yet, so drop them.
      await this.evidence.removeObjects(attachments.map((a) => a.path));
      throw new Error(cErr.message || "Failed to create claim record.");
    }

    await this.evidence.recordAttachments({
      projectId,
      claimId,
      uploadedBy: userId,
      attachments,
    });

    // 2. Update task progress and status
    let nextDbStatus = task.status;
    let nextProgress = currentProgress;
    let userFacingStatus = task.status === "Pending Review" ? "Pending Validation" : task.status;

    if (currentProgress >= 100) {
      // In the tasks.status enum, 'Pending Review' represents tasks awaiting validation
      nextDbStatus = "Pending Review";
      userFacingStatus = "Pending Validation";
      nextProgress = 100;

      // Determine validator: Job PIC or Project Leader
      let validatorUid = job?.pic_uid;
      if (!validatorUid) {
        const { data: leaderEnrollment } = await this.db
          .from("project_enrollments")
          .select("user_id")
          .eq("project_id", projectId)
          .eq("role", "leader")
          .maybeSingle();
        validatorUid = leaderEnrollment?.user_id || userId;
      }

      // Fetch validator full name (required by validations table non-null constraint)
      let validatorName = "Project Leader";
      if (validatorUid) {
        const { data: valUser } = await this.db
          .from("users")
          .select("id, full_name")
          .eq("id", validatorUid)
          .maybeSingle();
        if (valUser?.full_name) {
          validatorName = valUser.full_name;
        }
      }

      // Validations are append-only: every 100% claim opens a NEW row. Upserting
      // a single row per task used to overwrite the previous cycle, leaving
      // stale reason/validated_at behind and destroying the rejection history
      // (and the evidence attached to it).
      const validationNo = await this.evidence.nextCounter(projectId, "validation");

      const { error: vInsertErr } = await this.db
        .from("validations")
        .insert({
          id: crypto.randomUUID(),
          project_id: projectId,
          job_code: job?.job_code || "",
          deliverable_code: deliverable?.deliverable_code || "",
          deliverable_name: deliverable?.name || "",
          task_code: task.task_code,
          task_name: task.name,
          assignee_name: userProfile?.full_name || "Assignee",
          validator_name: validatorName,
          task_id: taskId,
          claim_id: claimId,
          validation_no: validationNo,
          status: "pending",
          validator_uid: validatorUid,
          submitted_at: now,
          modified_at: now,
        });

      if (vInsertErr) {
        console.error("Failed to insert validation record:", vInsertErr);
        throw new Error(vInsertErr.message || "Failed to create validation record.");
      }
    } else {
      if (task.status === "Pending Start") {
        nextDbStatus = "In Progress";
        userFacingStatus = "In Progress";
      }
    }

    const { error: tUpdateErr } = await this.db
      .from("tasks")
      .update({
        progress: nextProgress,
        status: nextDbStatus,
        modified_at: now,
      })
      .eq("id", taskId);

    if (tUpdateErr) {
      console.error("Failed to update task status:", tUpdateErr);
      throw new Error(tUpdateErr.message || "Failed to update task status.");
    }

    return {
      message: "Claim submitted successfully",
      claim: insertedClaim,
      task: {
        id: taskId,
        progress: nextProgress,
        status: userFacingStatus,
        dbStatus: nextDbStatus,
        hasClaimToday: true,
      },
    };
  }

  /**
   * Get all claims submitted by the user for the given project
   */
  async getWorkspaceClaims(userId: string, projectId: string): Promise<WorkspaceClaimsResponse> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    const { data: userProfile } = await this.db
      .from("users")
      .select("id, full_name, email")
      .eq("id", userId)
      .maybeSingle();

    const currentUser = {
      id: userId,
      full_name: userProfile?.full_name || "User",
      email: userProfile?.email || "",
    };

    const emptyResult: WorkspaceClaimsResponse = {
      projectName: access.project?.name || "Project",
      currentUser,
      claims: [],
    };

    // 1. Fetch all jobs in this project
    const { data: jobs } = await this.db
      .from("jobs")
      .select("id, project_id, job_code, title, type, pic_uid")
      .eq("project_id", projectId);

    if (!jobs || jobs.length === 0) {
      return emptyResult;
    }

    const jobMap = new Map(jobs.map((j: any) => [j.id, j]));
    const jobIds = jobs.map((j: any) => j.id);

    // 2. Fetch deliverables
    const { data: deliverables } = await this.db
      .from("deliverables")
      .select("id, job_id, deliverable_code, name")
      .in("job_id", jobIds);

    if (!deliverables || deliverables.length === 0) {
      return emptyResult;
    }

    const deliverableMap = new Map(deliverables.map((d: any) => [d.id, d]));
    const deliverableIds = deliverables.map((d: any) => d.id);

    // 3. Fetch tasks assigned to this user
    const { data: userTasks } = await this.db
      .from("tasks")
      .select("id, deliverable_id, task_code, name, progress, status, weight, assignee_uid")
      .in("deliverable_id", deliverableIds)
      .eq("assignee_uid", userId);

    if (!userTasks || userTasks.length === 0) {
      return emptyResult;
    }

    const taskMap = new Map(userTasks.map((t: any) => [t.id, t]));
    const taskIds = userTasks.map((t: any) => t.id);

    // 4. Fetch claims for these tasks
    const { data: rawClaims, error: claimsErr } = await this.db
      .from("claims")
      .select("*")
      .eq("project_id", projectId)
      .in("task_id", taskIds)
      .order("created_at", { ascending: false });

    if (claimsErr) {
      console.error("Failed to fetch claims:", claimsErr);
      throw new Error(claimsErr.message || "Failed to fetch claims.");
    }

    if (!rawClaims || rawClaims.length === 0) {
      return emptyResult;
    }

    // 5. Fetch validations for these tasks to determine approval status
    const { data: validations } = await this.db
      .from("validations")
      .select("id, task_id, status, revised_progress, reason, submitted_at")
      .eq("project_id", projectId)
      .in("task_id", taskIds);

    const validationMap = ProjectService.latestValidationByTask(validations || []);

    const attachmentsByClaim = await this.evidence.mapByClaimIds(rawClaims.map((c: any) => c.id));

    // 6. Fetch validator (Job PIC) users info
    const validatorUids = Array.from(new Set(jobs.map((j: any) => j.pic_uid).filter(Boolean)));
    const { data: validatorUsers } = await this.db
      .from("users")
      .select("id, full_name, email")
      .in("id", validatorUids.length > 0 ? validatorUids : ["00000000-0000-0000-0000-000000000000"]);

    const userMap = new Map((validatorUsers || []).map((u: any) => [u.id, u]));

    // 7. Enrich claims
    const enrichedClaims: WorkspaceClaimItem[] = rawClaims.map((claim: any) => {
      const task = taskMap.get(claim.task_id);
      const deliv = deliverableMap.get(task?.deliverable_id);
      const job = jobMap.get(deliv?.job_id);
      const val = validationMap.get(claim.task_id);
      const validatorUser = job?.pic_uid ? userMap.get(job.pic_uid) : null;

      let status: "pending" | "approved" | "rejected" = "pending";
      if (val?.status === "approved" || task?.status === "Completed") {
        status = "approved";
      } else if (val?.status === "rejected") {
        status = "rejected";
      } else {
        status = "pending";
      }

      return {
        id: claim.id,
        project_id: projectId,
        task_id: claim.task_id,
        job_code: job?.job_code || claim.job_code || "",
        deliverable_code: deliv?.deliverable_code || claim.deliverable_code || "",
        deliverable_name: deliv?.name || claim.deliverable_name || "",
        task_code: task?.task_code || claim.task_code || "",
        task_name: task?.name || claim.task_name || "",
        assignee_id: userId,
        assignee_name: currentUser.full_name,
        assignee_email: currentUser.email,
        claimed_progress: Number(claim.claimed_progress) || 0,
        claimed_duration: Number(claim.claimed_duration) || 0,
        description: claim.description || "",
        status,
        created_at: claim.created_at,
        modified_at: claim.modified_at,
        task_current_progress: task?.progress ?? claim.claimed_progress ?? 0,
        task_status: task?.status || "Unknown",
        task_weight: task?.weight || 0,
        job_title: job?.title || "Unknown Job",
        job_type: (job?.type as "quantitative" | "qualitative") || "quantitative",
        validator_id: job?.pic_uid || "",
        validator_name: validatorUser?.full_name || "Unassigned",
        validator_email: validatorUser?.email || "",
        claim_no: claim.claim_no ?? null,
        proof_link: claim.proof_link || null,
        attachments: attachmentsByClaim.get(claim.id) || [],
      };
    });

    return {
      projectName: access.project?.name || "Project",
      currentUser,
      claims: enrichedClaims,
    };
  }

  /**
   * Get all validations for tasks assigned to the user for the given project
   */
  async getWorkspaceValidations(userId: string, projectId: string): Promise<WorkspaceValidationsResponse> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    const { data: userProfile } = await this.db
      .from("users")
      .select("id, full_name, email")
      .eq("id", userId)
      .maybeSingle();

    const currentUser = {
      id: userId,
      full_name: userProfile?.full_name || "User",
      email: userProfile?.email || "",
    };

    const emptyResult: WorkspaceValidationsResponse = {
      projectName: access.project?.name || "Project",
      currentUser,
      validations: [],
    };

    // 1. Fetch all jobs in this project
    const { data: jobs } = await this.db
      .from("jobs")
      .select("id, project_id, job_code, title, pic_uid")
      .eq("project_id", projectId);

    if (!jobs || jobs.length === 0) {
      return emptyResult;
    }

    const jobMap = new Map(jobs.map((j: any) => [j.id, j]));
    const jobIds = jobs.map((j: any) => j.id);

    // 2. Fetch deliverables
    const { data: deliverables } = await this.db
      .from("deliverables")
      .select("id, job_id, deliverable_code, name")
      .in("job_id", jobIds);

    if (!deliverables || deliverables.length === 0) {
      return emptyResult;
    }

    const deliverableMap = new Map(deliverables.map((d: any) => [d.id, d]));
    const deliverableIds = deliverables.map((d: any) => d.id);

    // 3. Fetch tasks assigned to this user
    const { data: userTasks } = await this.db
      .from("tasks")
      .select("id, deliverable_id, task_code, name, progress, status, assignee_uid")
      .in("deliverable_id", deliverableIds)
      .eq("assignee_uid", userId);

    if (!userTasks || userTasks.length === 0) {
      return emptyResult;
    }

    const taskMap = new Map(userTasks.map((t: any) => [t.id, t]));
    const taskIds = userTasks.map((t: any) => t.id);

    // 4. Fetch validations for these tasks
    const { data: rawValidations, error: valErr } = await this.db
      .from("validations")
      .select("*")
      .eq("project_id", projectId)
      .in("task_id", taskIds)
      .order("submitted_at", { ascending: false });

    if (valErr) {
      console.error("Failed to fetch validations:", valErr);
      throw new Error(valErr.message || "Failed to fetch validations.");
    }

    if (!rawValidations || rawValidations.length === 0) {
      return emptyResult;
    }

    // 5. Fetch validator users info
    const validatorUids = Array.from(new Set(rawValidations.map((v: any) => v.validator_uid).filter(Boolean)));
    const { data: validatorUsers } = await this.db
      .from("users")
      .select("id, full_name, email")
      .in("id", validatorUids.length > 0 ? validatorUids : ["00000000-0000-0000-0000-000000000000"]);

    const validatorMap = new Map((validatorUsers || []).map((u: any) => [u.id, u]));

    // 6. Enrich validations — including the claim trail and the evidence from
    // both sides, so the assignee sees exactly what the reviewer saw.
    const [claimHistoryByValidation, attachmentsByValidation] = await Promise.all([
      this.getClaimHistoryForValidations(projectId, rawValidations),
      this.evidence.mapByValidationIds(rawValidations.map((v: any) => v.id)),
    ]);

    const enrichedValidations: WorkspaceValidationItem[] = rawValidations.map((val: any) => {
      const task = taskMap.get(val.task_id);
      const deliv = deliverableMap.get(task?.deliverable_id);
      const job = jobMap.get(deliv?.job_id);
      const valUser = val.validator_uid ? validatorMap.get(val.validator_uid) : null;

      return {
        id: val.id,
        project_id: projectId,
        task_id: val.task_id,
        job_code: job?.job_code || val.job_code || "",
        deliverable_code: deliv?.deliverable_code || val.deliverable_code || "",
        deliverable_name: deliv?.name || val.deliverable_name || "",
        task_code: task?.task_code || val.task_code || "",
        task_name: task?.name || val.task_name || "",
        validator_uid: val.validator_uid || "",
        validator_name: valUser?.full_name || val.validator_name || "Validator",
        validator_email: valUser?.email || "",
        assignee_id: userId,
        assignee_name: currentUser.full_name,
        status: val.status || "pending",
        revised_progress: val.revised_progress !== undefined ? val.revised_progress : null,
        reason: val.reason || null,
        submitted_at: val.submitted_at,
        validated_at: val.validated_at || null,
        modified_at: val.modified_at,
        task_current_progress: task?.progress ?? 0,
        task_status: task?.status || "Unknown",
        job_title: job?.title || "Unknown Job",
        isJobOverdue: this.isPastDeadline(job?.end_date),
        validation_no: val.validation_no ?? null,
        claim_id: val.claim_id ?? null,
        attachments: attachmentsByValidation.get(val.id) || [],
        claimHistory: claimHistoryByValidation.get(val.id) || [],
      };
    });

    return {
      projectName: access.project?.name || "Project",
      currentUser,
      validations: enrichedValidations,
    };
  }

  /**
   * Fetch all daily work claims across the entire project for all members.
   * Access: Enrolled project members (Leader or Member).
   */
  async getDailyWorkLogs(userId: string, projectId: string): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    // 1. Fetch all jobs in this project
    const { data: jobs } = await this.db
      .from("jobs")
      .select("id, project_id, job_code, title, type, minimal_job_level, pic_uid")
      .eq("project_id", projectId);

    const jobMap = new Map((jobs || []).map((j: any) => [j.id, j]));
    const jobIds = (jobs || []).map((j: any) => j.id);

    // 2. Fetch all deliverables for these jobs
    let deliverableMap = new Map();
    let deliverableIds: string[] = [];
    if (jobIds.length > 0) {
      const { data: deliverables } = await this.db
        .from("deliverables")
        .select("id, job_id, deliverable_code, name")
        .in("job_id", jobIds);
      deliverableMap = new Map((deliverables || []).map((d: any) => [d.id, d]));
      deliverableIds = (deliverables || []).map((d: any) => d.id);
    }

    // 3. Fetch all tasks for these deliverables
    let taskMap = new Map();
    let taskIds: string[] = [];
    if (deliverableIds.length > 0) {
      const { data: tasks } = await this.db
        .from("tasks")
        .select("id, deliverable_id, task_code, name, progress, status, weight, assignee_uid")
        .in("deliverable_id", deliverableIds);
      taskMap = new Map((tasks || []).map((t: any) => [t.id, t]));
      taskIds = (tasks || []).map((t: any) => t.id);
    }

    // 4. Fetch all claims for this project (or task_ids)
    let rawClaims: any[] = [];
    const { data: claimsByProject, error: cErr } = await this.db
      .from("claims")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (!cErr && claimsByProject) {
      rawClaims = claimsByProject;
    } else if (taskIds.length > 0) {
      const { data: claimsByTasks } = await this.db
        .from("claims")
        .select("*")
        .in("task_id", taskIds)
        .order("created_at", { ascending: false });
      rawClaims = claimsByTasks || [];
    }

    // 5. Fetch all validations for these tasks
    let validationMap = new Map();
    if (taskIds.length > 0) {
      const { data: validations } = await this.db
        .from("validations")
        .select("id, task_id, status, revised_progress, reason, validated_at, submitted_at")
        .in("task_id", taskIds);
      validationMap = ProjectService.latestValidationByTask(validations || []);
    }

    // 6. Fetch users (assignees + validators)
    const userIds = new Set<string>();
    (jobs || []).forEach((j: any) => { if (j.pic_uid) userIds.add(j.pic_uid); });
    taskMap.forEach((t: any) => { if (t.assignee_uid) userIds.add(t.assignee_uid); });
    const userIdsList = Array.from(userIds);

    let userMap = new Map();
    if (userIdsList.length > 0) {
      const { data: users } = await this.db
        .from("users")
        .select("id, full_name, email, skill_level")
        .in("id", userIdsList);
      userMap = new Map((users || []).map((u: any) => [u.id, u]));
    }

    const attachmentsByClaim = await this.evidence.mapByClaimIds(rawClaims.map((c: any) => c.id));

    // 7. Enrich claims
    const enrichedClaims = rawClaims.map((claim: any) => {
      const task = taskMap.get(claim.task_id);
      const deliv = deliverableMap.get(task?.deliverable_id);
      const job = jobMap.get(deliv?.job_id);
      const val = validationMap.get(claim.task_id);
      const assigneeUser = task?.assignee_uid ? userMap.get(task.assignee_uid) : null;
      const validatorUser = job?.pic_uid ? userMap.get(job.pic_uid) : null;

      let status: "pending" | "approved" | "rejected" = "pending";
      if (val?.status === "approved" || task?.status === "Completed") {
        status = "approved";
      } else if (val?.status === "rejected") {
        status = "rejected";
      } else {
        status = "pending";
      }

      return {
        id: claim.id,
        project_id: projectId,
        task_id: claim.task_id,
        job_code: job?.job_code || claim.job_code || "",
        deliverable_code: deliv?.deliverable_code || claim.deliverable_code || "",
        deliverable_name: deliv?.name || claim.deliverable_name || "",
        task_code: task?.task_code || claim.task_code || "",
        task_name: task?.name || claim.task_name || "",
        assignee_id: task?.assignee_uid || "",
        assignee_name: assigneeUser?.full_name || claim.assignee_name || "Assignee",
        assignee_email: assigneeUser?.email || "",
        assignee_skill_level: assigneeUser?.skill_level ?? 1,
        claimed_progress: Number(claim.claimed_progress) || 0,
        claimed_duration: Number(claim.claimed_duration) || 0,
        description: claim.description || "",
        status,
        created_at: claim.created_at,
        modified_at: claim.modified_at,
        task_current_progress: task?.progress ?? claim.claimed_progress ?? 0,
        task_status: task?.status || "Unknown",
        task_weight: task?.weight || 0,
        job_title: job?.title || "Unknown Job",
        job_type: (job?.type as "quantitative" | "qualitative") || "quantitative",
        validator_id: job?.pic_uid || "",
        validator_name: validatorUser?.full_name || "Unassigned",
        validator_email: validatorUser?.email || "",
        claim_no: claim.claim_no ?? null,
        proof_link: claim.proof_link || null,
        attachments: attachmentsByClaim.get(claim.id) || [],
      };
    });

    return {
      projectName: access.project?.name || "Project",
      claims: enrichedClaims,
    };
  }

  /**
   * Fetch all validation records across the entire project for all validators.
   * Access: Enrolled project members (Leader or Member).
   */
  async getValidatorLogs(userId: string, projectId: string): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    // 1. Fetch all jobs in this project
    const { data: jobs } = await this.db
      .from("jobs")
      .select("id, project_id, job_code, title, pic_uid")
      .eq("project_id", projectId);

    const jobMap = new Map((jobs || []).map((j: any) => [j.id, j]));
    const jobIds = (jobs || []).map((j: any) => j.id);

    // 2. Fetch all deliverables for these jobs
    let deliverableMap = new Map();
    let deliverableIds: string[] = [];
    if (jobIds.length > 0) {
      const { data: deliverables } = await this.db
        .from("deliverables")
        .select("id, job_id, deliverable_code, name")
        .in("job_id", jobIds);
      deliverableMap = new Map((deliverables || []).map((d: any) => [d.id, d]));
      deliverableIds = (deliverables || []).map((d: any) => d.id);
    }

    // 3. Fetch all tasks for these deliverables
    let taskMap = new Map();
    let taskIds: string[] = [];
    if (deliverableIds.length > 0) {
      const { data: tasks } = await this.db
        .from("tasks")
        .select("id, deliverable_id, task_code, name, progress, status, assignee_uid")
        .in("deliverable_id", deliverableIds);
      taskMap = new Map((tasks || []).map((t: any) => [t.id, t]));
      taskIds = (tasks || []).map((t: any) => t.id);
    }

    // 4. Fetch validations for project or taskIds
    let rawValidations: any[] = [];
    const { data: valsByProject, error: vErr } = await this.db
      .from("validations")
      .select("*")
      .eq("project_id", projectId);

    if (!vErr && valsByProject) {
      rawValidations = valsByProject;
    } else if (taskIds.length > 0) {
      const { data: valsByTasks } = await this.db
        .from("validations")
        .select("*")
        .in("task_id", taskIds);
      rawValidations = valsByTasks || [];
    }

    // 5. Fetch users
    const userIds = new Set<string>();
    rawValidations.forEach((v: any) => {
      if (v.validator_uid) userIds.add(v.validator_uid);
    });
    taskMap.forEach((t: any) => {
      if (t.assignee_uid) userIds.add(t.assignee_uid);
    });
    const userIdsList = Array.from(userIds);

    let userMap = new Map();
    if (userIdsList.length > 0) {
      const { data: users } = await this.db
        .from("users")
        .select("id, full_name, email")
        .in("id", userIdsList);
      userMap = new Map((users || []).map((u: any) => [u.id, u]));
    }

    // 6. Enrich validations — with the claim trail for the current attempt and
    // the evidence attached to either side, so a reviewer never has to leave
    // the modal to see what was actually done.
    const [claimHistoryByValidation, attachmentsByValidation] = await Promise.all([
      this.getClaimHistoryForValidations(projectId, rawValidations),
      this.evidence.mapByValidationIds(rawValidations.map((v: any) => v.id)),
    ]);

    const enrichedValidations = rawValidations.map((val: any) => {
      const task = taskMap.get(val.task_id);
      const deliv = deliverableMap.get(task?.deliverable_id);
      const job = jobMap.get(deliv?.job_id);
      const validatorUser = userMap.get(val.validator_uid);
      const assigneeUser = task?.assignee_uid ? userMap.get(task.assignee_uid) : null;

      return {
        id: val.id,
        project_id: projectId,
        task_id: val.task_id,
        job_code: job?.job_code || val.job_code || "",
        deliverable_code: deliv?.deliverable_code || val.deliverable_code || "",
        deliverable_name: deliv?.name || val.deliverable_name || "",
        task_code: task?.task_code || val.task_code || "",
        task_name: task?.name || val.task_name || "",
        validator_uid: val.validator_uid || "",
        validator_name: validatorUser?.full_name || val.validator_name || "Unassigned",
        validator_email: validatorUser?.email || "",
        assignee_id: task?.assignee_uid || "",
        assignee_name: assigneeUser?.full_name || val.assignee_name || "Assignee",
        status: val.status,
        revised_progress: val.revised_progress ?? null,
        reason: val.reason ?? val.validator_feedback ?? null,
        submitted_at: val.submitted_at || val.created_at || new Date().toISOString(),
        validated_at: val.validated_at || null,
        modified_at: val.modified_at || val.submitted_at || new Date().toISOString(),
        task_current_progress: task?.progress ?? 0,
        task_status: task?.status || "Unknown",
        job_title: job?.title || "Unknown Job",
        validation_no: val.validation_no ?? null,
        claim_id: val.claim_id ?? null,
        attachments: attachmentsByValidation.get(val.id) || [],
        claimHistory: claimHistoryByValidation.get(val.id) || [],
      };
    });

    return {
      projectName: access.project?.name || "Project",
      validations: enrichedValidations,
    };
  }

  /**
   * Fetch the project's change log: job/deliverable/task create, update and
   * delete entries plus PIC and task-assignee allocations, newest first.
   *
   * Nothing is enriched or joined — each row already carries the sentence it
   * should display, which is what lets entries for deleted jobs and tasks
   * still read correctly.
   *
   * Access: enrolled project members (Leader or Member).
   */
  async getChangeLogs(userId: string, projectId: string): Promise<{
    projectName: string;
    logs: ChangeLogEntry[];
  }> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    const projectName = access.project?.name || `Project ${projectId}`;

    // Ordered by transaction_number, not created_at: a creation and the
    // assignment written with it share a timestamp, and the creation must
    // come first.
    const { data, error } = await this.db
      .from("logs")
      .select("log_id, transaction_number, log_type, change_log_text, reason, actor_name, created_at")
      .eq("project_id", projectId)
      .order("transaction_number", { ascending: false });

    if (error) {
      console.error("Failed to fetch change logs:", error);
      throw new Error(error.message || "Failed to fetch change logs.");
    }

    const logs: ChangeLogEntry[] = (data || []).map((row: any) => ({
      logId: row.log_id,
      transactionNumber: row.transaction_number,
      logType: row.log_type,
      changeLogText: row.change_log_text,
      reason: row.reason ?? null,
      actorName: row.actor_name,
      createdAt: row.created_at,
    }));

    return { projectName, logs };
  }

  /**
   * Fetch complete validation list for a project, partitioned for the current user (myValidations vs allValidations).
   * Access: Enrolled project members (Leader or Member).
   */
  async getProjectValidationList(userId: string, projectId: string): Promise<any> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    const projectName = access.project?.name || `Project ${projectId}`;

    // 1. Fetch all jobs in this project
    const { data: jobs } = await this.db
      .from("jobs")
      .select("id, project_id, job_code, title, pic_uid, end_date")
      .eq("project_id", projectId);

    const isPic = (jobs || []).some((j: any) => j.pic_uid === userId);
    const isUserPicInProject = isPic || !!access.isLeader;

    const jobMap = new Map((jobs || []).map((j: any) => [j.id, j]));
    const jobIds = (jobs || []).map((j: any) => j.id);

    // 2. Fetch all deliverables for these jobs
    let deliverableMap = new Map();
    let deliverableIds: string[] = [];
    if (jobIds.length > 0) {
      const { data: deliverables } = await this.db
        .from("deliverables")
        .select("id, job_id, deliverable_code, name")
        .in("job_id", jobIds);
      deliverableMap = new Map((deliverables || []).map((d: any) => [d.id, d]));
      deliverableIds = (deliverables || []).map((d: any) => d.id);
    }

    // 3. Fetch all tasks for these deliverables
    let taskMap = new Map();
    let taskIds: string[] = [];
    if (deliverableIds.length > 0) {
      const { data: tasks } = await this.db
        .from("tasks")
        .select("id, deliverable_id, task_code, name, progress, status, assignee_uid")
        .in("deliverable_id", deliverableIds);
      taskMap = new Map((tasks || []).map((t: any) => [t.id, t]));
      taskIds = (tasks || []).map((t: any) => t.id);
    }

    // 4. Fetch validations for this project
    let rawValidations: any[] = [];
    const { data: valsByProject, error: vErr } = await this.db
      .from("validations")
      .select("*")
      .eq("project_id", projectId);

    if (!vErr && valsByProject) {
      rawValidations = valsByProject;
    } else if (taskIds.length > 0) {
      const { data: valsByTasks } = await this.db
        .from("validations")
        .select("*")
        .in("task_id", taskIds);
      rawValidations = valsByTasks || [];
    }

    // 5. Fetch users (validators + assignees)
    const userIds = new Set<string>();
    rawValidations.forEach((v: any) => {
      if (v.validator_uid) userIds.add(v.validator_uid);
    });
    taskMap.forEach((t: any) => {
      if (t.assignee_uid) userIds.add(t.assignee_uid);
    });
    const userIdsList = Array.from(userIds);

    let userMap = new Map();
    if (userIdsList.length > 0) {
      const { data: users } = await this.db
        .from("users")
        .select("id, full_name, email")
        .in("id", userIdsList);
      userMap = new Map((users || []).map((u: any) => [u.id, u]));
    }

    // 6. Enrich validations — with the claim trail for the current attempt and
    // the evidence attached to either side, so a reviewer never has to leave
    // the modal to see what was actually done.
    const [claimHistoryByValidation, attachmentsByValidation] = await Promise.all([
      this.getClaimHistoryForValidations(projectId, rawValidations),
      this.evidence.mapByValidationIds(rawValidations.map((v: any) => v.id)),
    ]);

    const enrichedValidations = rawValidations.map((val: any) => {
      const task = taskMap.get(val.task_id);
      const deliv = deliverableMap.get(task?.deliverable_id);
      const job = jobMap.get(deliv?.job_id);
      const validatorUser = userMap.get(val.validator_uid);
      const assigneeUser = task?.assignee_uid ? userMap.get(task.assignee_uid) : null;

      return {
        id: val.id,
        project_id: projectId,
        task_id: val.task_id,
        job_code: job?.job_code || val.job_code || "",
        deliverable_code: deliv?.deliverable_code || val.deliverable_code || "",
        deliverable_name: deliv?.name || val.deliverable_name || "",
        task_code: task?.task_code || val.task_code || "",
        task_name: task?.name || val.task_name || "",
        validator_uid: val.validator_uid || "",
        validator_name: validatorUser?.full_name || val.validator_name || "Unassigned",
        validator_email: validatorUser?.email || "",
        assignee_id: task?.assignee_uid || "",
        assignee_name: assigneeUser?.full_name || val.assignee_name || "Assignee",
        status: val.status,
        revised_progress: val.revised_progress ?? null,
        reason: val.reason ?? null,
        submitted_at: val.submitted_at || val.modified_at || new Date().toISOString(),
        validated_at: val.validated_at || null,
        modified_at: val.modified_at || new Date().toISOString(),
        task_current_progress: task?.progress ?? 0,
        task_status: task?.status || "Unknown",
        job_title: job?.title || "Unknown Job",
        isJobOverdue: this.isPastDeadline(job?.end_date),
        validation_no: val.validation_no ?? null,
        claim_id: val.claim_id ?? null,
        attachments: attachmentsByValidation.get(val.id) || [],
        claimHistory: claimHistoryByValidation.get(val.id) || [],
      };
    });

    // 7. Partition: myValidations vs allValidations
    // myValidations: where current user is the validator_uid, OR if leader/PIC of that job
    const myValidations = enrichedValidations.filter((val: any) => {
      if (val.validator_uid === userId) return true;
      const task = taskMap.get(val.task_id);
      const deliv = deliverableMap.get(task?.deliverable_id);
      const job = jobMap.get(deliv?.job_id);
      if (job && job.pic_uid === userId) return true;
      return false;
    });

    return {
      projectName,
      isUserPicInProject,
      isLeader: !!access.isLeader,
      lock: access.lock,
      allValidations: enrichedValidations,
      myValidations,
    };
  }

  /**
   * Submit approval or rejection decision for a task validation.
   * Access: Assigned validator, Job PIC, or Project Leader.
   */
  /**
   * Shared gate for acting on a validation: project access, the project and job
   * deadline locks, and the validator/PIC/leader check. Used both by the
   * decision itself and by the validator-note upload endpoint.
   */
  private async resolveValidationForDecision(
    userId: string,
    projectId: string,
    validationId: string
  ): Promise<{ access: ProjectAccessResult; validation: any; job: any }> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists || !access.hasAccess) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    this.assertProjectWritable(access);

    const { data: validation, error: valFindErr } = await this.db
      .from("validations")
      .select("*")
      .eq("id", validationId)
      .eq("project_id", projectId)
      .maybeSingle();

    if (valFindErr || !validation) {
      const err: any = new Error("Validation record not found.");
      err.statusCode = 404;
      throw err;
    }

    const { data: taskData } = await this.db
      .from("tasks")
      .select(`
        id,
        deliverable_id,
        deliverable:deliverables (
          id,
          job_id,
          job:jobs (
            id,
            pic_uid,
            end_date
          )
        )
      `)
      .eq("id", validation.task_id)
      .maybeSingle();

    const rawJob: any = (taskData?.deliverable as any)?.job;
    const job = Array.isArray(rawJob) ? rawJob[0] : rawJob;

    if (job) this.assertJobWritable(job);

    const isAssignedValidator = validation.validator_uid === userId;
    const isJobPic = job?.pic_uid === userId;
    const isLeader = !!access.isLeader;

    if (!isAssignedValidator && !isJobPic && !isLeader) {
      const err: any = new Error("Access denied. Only the assigned validator, Job PIC, or Project Leader can submit a validation decision.");
      err.statusCode = 403;
      throw err;
    }

    if (!job) {
      const err: any = new Error("Validation record not found.");
      err.statusCode = 404;
      throw err;
    }

    return { access, validation, job };
  }

  /**
   * The claims a reviewer needs to see for one validation: everything the
   * assignee logged during the *current* attempt.
   *
   * The window opens at the previous rejection for that task (validations are
   * append-only, so that row still exists) and closes at this validation's own
   * submitted_at. With no prior rejection it runs from the beginning.
   */
  async getClaimHistoryForValidations(
    projectId: string,
    validations: Array<{ id: string; task_id: string | null; submitted_at?: string | null }>
  ): Promise<Map<string, any[]>> {
    const byValidation = new Map<string, any[]>();
    const taskIds = Array.from(new Set(validations.map((v) => v.task_id).filter(Boolean))) as string[];
    if (taskIds.length === 0) return byValidation;

    const [{ data: claims }, { data: priorRejections }] = await Promise.all([
      this.db
        .from("claims")
        .select("id, task_id, claim_no, claimed_progress, claimed_duration, description, proof_link, assignee_name, created_at")
        .eq("project_id", projectId)
        .in("task_id", taskIds)
        .order("created_at", { ascending: true }),
      this.db
        .from("validations")
        .select("id, task_id, validated_at")
        .eq("project_id", projectId)
        .eq("status", "rejected")
        .in("task_id", taskIds)
        .order("validated_at", { ascending: true }),
    ]);

    const attachmentsByClaim = await this.evidence.mapByClaimIds((claims || []).map((c: any) => c.id));

    for (const validation of validations) {
      if (!validation.task_id) {
        byValidation.set(validation.id, []);
        continue;
      }

      const closesAt = validation.submitted_at ? new Date(validation.submitted_at).getTime() : Infinity;

      // Latest rejection on this task that was decided before this attempt began.
      let opensAt = -Infinity;
      for (const rejection of priorRejections || []) {
        if (rejection.task_id !== validation.task_id || !rejection.validated_at) continue;
        const rejectedAt = new Date(rejection.validated_at).getTime();
        if (rejectedAt < closesAt && rejectedAt > opensAt) {
          opensAt = rejectedAt;
        }
      }

      const window = (claims || [])
        .filter((claim: any) => {
          if (claim.task_id !== validation.task_id) return false;
          const createdAt = new Date(claim.created_at).getTime();
          return createdAt > opensAt && createdAt <= closesAt;
        })
        .map((claim: any) => ({
          id: claim.id,
          claim_no: claim.claim_no,
          claimed_progress: Number(claim.claimed_progress) || 0,
          claimed_duration: Number(claim.claimed_duration) || 0,
          description: claim.description || "",
          proof_link: claim.proof_link || null,
          assignee_name: claim.assignee_name || "",
          created_at: claim.created_at,
          attachments: attachmentsByClaim.get(claim.id) || [],
        }));

      byValidation.set(validation.id, window);
    }

    return byValidation;
  }

  async submitValidationDecision(
    userId: string,
    projectId: string,
    validationId: string,
    input: {
      decision: "approved" | "rejected";
      revised_progress?: number;
      reason?: string;
      attachments?: AttachmentInput[];
    }
  ): Promise<any> {

    const { decision, revised_progress, reason } = input;

    if (!decision || (decision !== "approved" && decision !== "rejected")) {
      const err: any = new Error("Validation decision must be 'approved' or 'rejected'.");
      err.statusCode = 400;
      throw err;
    }

    if (decision === "rejected" && (!reason || !reason.trim())) {
      const err: any = new Error("Please provide a validator note explaining the reason for rejection.");
      err.statusCode = 400;
      throw err;
    }

    const { validation: valRecord, job: parentJob } = await this.resolveValidationForDecision(
      userId,
      projectId,
      validationId
    );

    const attachments = Array.isArray(input.attachments) ? input.attachments : [];
    if (attachments.length > 0) {
      this.evidence.assertFilesAllowed(attachments);
      this.evidence.assertPathsWithinPrefix(
        EvidenceService.validationPrefix(
          projectId,
          parentJob.id,
          valRecord.task_id,
          valRecord.validation_no
        ),
        attachments
      );
    }

    const now = new Date().toISOString();
    const finalRevisedProgress = decision === "approved" ? 100 : Math.max(0, Math.min(99, Math.round(Number(revised_progress) || 0)));
    const finalReason = reason?.trim() || null;

    // The record is created naming the job PIC as validator, but the leader may
    // decide instead. Store whoever actually decided, so the history and the
    // assignee's "My Validations" credit the right person.
    const deciderName = (await this.getUserName(userId)) || valRecord.validator_name;

    // 3. Update validations table
    const { data: updatedVal, error: valUpdateErr } = await this.db
      .from("validations")
      .update({
        status: decision,
        validated_at: now,
        revised_progress: finalRevisedProgress,
        reason: finalReason,
        validator_uid: userId,
        validator_name: deciderName,
        modified_at: now,
      })
      .eq("id", validationId)
      .select()
      .single();

    if (valUpdateErr || !updatedVal) {
      console.error("Failed to update validation record:", valUpdateErr);
      await this.evidence.removeObjects(attachments.map((a) => a.path));
      throw new Error(valUpdateErr?.message || "Failed to update validation record.");
    }

    await this.evidence.recordAttachments({
      projectId,
      validationId,
      uploadedBy: userId,
      attachments,
    });

    // 4. Update tasks table
    let nextTaskStatus: string;
    if (decision === "approved") {
      nextTaskStatus = "Completed";
    } else {
      nextTaskStatus = finalRevisedProgress > 0 ? "In Progress" : "Pending Start";
    }

    const { data: updatedTask, error: taskUpdateErr } = await this.db
      .from("tasks")
      .update({
        status: nextTaskStatus,
        progress: finalRevisedProgress,
        modified_at: now,
      })
      .eq("id", valRecord.task_id)
      .select()
      .single();

    if (taskUpdateErr) {
      console.error("Failed to update task progress/status:", taskUpdateErr);
    }

    const message =
      decision === "approved"
        ? `Task "${valRecord.task_name}" has been approved successfully!`
        : `Task "${valRecord.task_name}" rejection submitted with revised progress (${finalRevisedProgress}%).`;

    return {
      message,
      validation: updatedVal,
      task: updatedTask,
    };
  }

  /**
   * Fetch complete Gantt chart data for a project:
   * Jobs, Deliverables, Tasks, timeline calendar days, and months.
   */
  async getProjectGantt(userId: string, projectId: string): Promise<ProjectGanttData> {
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    if (!access.hasAccess) {
      const err: any = new Error("Access denied. You are not authorized to view this project.");
      err.statusCode = 403;
      throw err;
    }

    // 1. Fetch project header
    const { data: project, error: pErr } = await this.db
      .from("projects")
      .select("id, name, start_date, end_date")
      .eq("id", projectId)
      .maybeSingle();

    if (pErr || !project) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    // 2. Fetch jobs
    const { data: rawJobs, error: jErr } = await this.db
      .from("jobs")
      .select(`
        id,
        project_id,
        job_code,
        title,
        pic_uid,
        type,
        start_date,
        end_date,
        created_at,
        pic:users (
          id,
          full_name
        )
      `)
      .eq("project_id", projectId)
      .order("job_code", { ascending: true });

    if (jErr) {
      throw new Error(jErr.message || "Failed to fetch project jobs for Gantt.");
    }

    const jobsList = rawJobs || [];
    const jobIds = jobsList.map((j) => j.id);

    // 3. Fetch deliverables
    let rawDeliverables: any[] = [];
    if (jobIds.length > 0) {
      const { data: dData, error: dErr } = await this.db
        .from("deliverables")
        .select("id, job_id, deliverable_code, name, workload_weight, start_date, end_date, created_at")
        .in("job_id", jobIds)
        .order("deliverable_code", { ascending: true });

      if (dErr) {
        throw new Error(dErr.message || "Failed to fetch deliverables for Gantt.");
      }
      rawDeliverables = dData || [];
    }

    const deliverableIds = rawDeliverables.map((d) => d.id);

    // 4. Fetch tasks
    let rawTasks: any[] = [];
    if (deliverableIds.length > 0) {
      const { data: tData, error: tErr } = await this.db
        .from("tasks")
        .select(`
          id,
          deliverable_id,
          task_code,
          name,
          weight,
          progress,
          status,
          start_date,
          end_date,
          assignee_uid,
          created_at,
          assignee:users (
            id,
            full_name
          )
        `)
        .in("deliverable_id", deliverableIds)
        .order("task_code", { ascending: true });

      if (tErr) {
        throw new Error(tErr.message || "Failed to fetch tasks for Gantt.");
      }
      rawTasks = tData || [];
    }

    // Map helpers
    const MONTH_NAMES_ID = [
      "JAN", "FEB", "MAR", "APR", "MEI", "JUN",
      "JUL", "AGU", "SEP", "OKT", "NOV", "DES"
    ];
    const DAY_NAMES_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

    const formatISODate = (d: Date): string => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };

    const allDates: number[] = [];

    // Include project dates if valid
    if (project.start_date) {
      const pst = new Date(project.start_date).getTime();
      if (!isNaN(pst)) allDates.push(pst);
    }
    if (project.end_date) {
      const pet = new Date(project.end_date).getTime();
      if (!isNaN(pet)) allDates.push(pet);
    }

    // Build hierarchical tree
    const jobs: GanttJobItem[] = [];

    for (const rj of jobsList) {
      const picData = Array.isArray(rj.pic) ? rj.pic[0] : rj.pic;
      const picName = picData?.full_name || "Unassigned";

      const jobDelivs = rawDeliverables.filter((d) => d.job_id === rj.id);
      const deliverables: GanttDeliverableItem[] = [];

      for (const rd of jobDelivs) {
        const delivTasks = rawTasks.filter((t) => t.deliverable_id === rd.id);
        const tasks: GanttTaskItem[] = [];

        for (const rt of delivTasks) {
          const taskProg = typeof rt.progress === "number" ? rt.progress : 0;

          const assigneeData = Array.isArray(rt.assignee) ? rt.assignee[0] : rt.assignee;
          const assigneeName = assigneeData?.full_name || "Unassigned";

          const tStart = rt.start_date || rj.start_date || project.start_date;
          const tEnd = rt.end_date || rj.end_date || project.end_date;

          if (tStart) {
            const st = new Date(tStart).getTime();
            if (!isNaN(st)) allDates.push(st);
          }
          if (tEnd) {
            const et = new Date(tEnd).getTime();
            if (!isNaN(et)) allDates.push(et);
          }

          tasks.push({
            id: rt.id,
            type: "task",
            code: rt.task_code || "TASK",
            name: rt.name,
            startDate: tStart,
            endDate: tEnd,
            progress: taskProg,
            status: rt.status || "Pending Start",
            assigneeId: rt.assignee_uid,
            assigneeName,
            deliverableId: rd.id,
          });
        }

        const delivProgress = Math.round(weightedProgress(delivTasks));

        const delivStartDate = rd.start_date || (tasks[0]?.startDate ?? rj.start_date ?? project.start_date);
        const delivEndDate = rd.end_date || (tasks[tasks.length - 1]?.endDate ?? rj.end_date ?? project.end_date);

        if (delivStartDate) {
          const dst = new Date(delivStartDate).getTime();
          if (!isNaN(dst)) allDates.push(dst);
        }
        if (delivEndDate) {
          const det = new Date(delivEndDate).getTime();
          if (!isNaN(det)) allDates.push(det);
        }

        const delivWeight = typeof rd.workload_weight === "number" ? rd.workload_weight : 0;

        deliverables.push({
          id: rd.id,
          type: "deliverable",
          code: rd.deliverable_code || "OUT",
          name: rd.name,
          startDate: delivStartDate,
          endDate: delivEndDate,
          progress: delivProgress,
          workloadWeight: delivWeight,
          jobId: rj.id,
          tasks,
        });
      }

      const jobDelivIds = new Set(jobDelivs.map((d) => d.id));
      const jobProgress = Math.round(weightedProgress(rawTasks.filter((t) => jobDelivIds.has(t.deliverable_id))));

      const jobWorkloadWeight = deliverables.reduce((acc, d) => acc + d.workloadWeight, 0);

      const jobStartDate = rj.start_date || deliverables[0]?.startDate || project.start_date;
      const jobEndDate = rj.end_date || deliverables[deliverables.length - 1]?.endDate || project.end_date;

      if (jobStartDate) {
        const jst = new Date(jobStartDate).getTime();
        if (!isNaN(jst)) allDates.push(jst);
      }
      if (jobEndDate) {
        const jet = new Date(jobEndDate).getTime();
        if (!isNaN(jet)) allDates.push(jet);
      }

      jobs.push({
        id: rj.id,
        type: "job",
        code: rj.job_code || "JOB",
        title: rj.title,
        startDate: jobStartDate,
        endDate: jobEndDate,
        progress: jobProgress,
        workloadWeight: jobWorkloadWeight,
        picId: rj.pic_uid,
        picName,
        jobType: rj.type || "quantitative",
        deliverables,
      });
    }

    // Determine timeline window using current active today date
    const now = new Date();
    const todayTime = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    allDates.push(todayTime.getTime());

    if (allDates.length === 0) {
      allDates.push(new Date("2026-08-10").getTime());
      allDates.push(new Date("2026-09-15").getTime());
    }

    const minRaw = Math.min(...allDates);
    const maxRaw = Math.max(...allDates);

    // Add 3 days padding on left and 5 days on right
    const minDate = new Date(minRaw);
    minDate.setDate(minDate.getDate() - 3);

    const maxDate = new Date(maxRaw);
    maxDate.setDate(maxDate.getDate() + 5);

    const days: TimelineDay[] = [];
    const months: TimelineMonth[] = [];

    const todayStr = formatISODate(todayTime);
    let todayIndex = -1;

    const cur = new Date(minDate);
    cur.setHours(0, 0, 0, 0);

    let currentMonthKey = "";
    let monthStartIndex = 0;
    let monthDaysCount = 0;

    let idx = 0;
    while (cur <= maxDate) {
      const dStr = formatISODate(cur);
      const dayNum = cur.getDate();
      const dayOfWeek = cur.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isToday = dStr === todayStr;

      if (isToday) {
        todayIndex = idx;
      }

      const nextDay = new Date(cur);
      nextDay.setDate(nextDay.getDate() + 1);
      const isMonthEnd = nextDay.getMonth() !== cur.getMonth();

      days.push({
        dateStr: dStr,
        dayNumber: dayNum,
        dayName: DAY_NAMES_ID[dayOfWeek],
        isWeekend,
        isToday,
        isMonthEnd,
      });

      const mKey = `${cur.getFullYear()}-${cur.getMonth() + 1}`;
      if (mKey !== currentMonthKey) {
        if (currentMonthKey !== "") {
          const prevDate = new Date(cur);
          prevDate.setDate(prevDate.getDate() - 1);
          const mLabel = `${MONTH_NAMES_ID[prevDate.getMonth()]} ${prevDate.getFullYear()}`;
          months.push({
            monthKey: currentMonthKey,
            label: mLabel,
            daysCount: monthDaysCount,
            startIndex: monthStartIndex,
          });
        }
        currentMonthKey = mKey;
        monthStartIndex = idx;
        monthDaysCount = 1;
      } else {
        monthDaysCount++;
      }

      cur.setDate(cur.getDate() + 1);
      idx++;
    }

    // Push last month
    if (monthDaysCount > 0) {
      const lastD = new Date(maxDate);
      const mLabel = `${MONTH_NAMES_ID[lastD.getMonth()]} ${lastD.getFullYear()}`;
      months.push({
        monthKey: currentMonthKey,
        label: mLabel,
        daysCount: monthDaysCount,
        startIndex: monthStartIndex,
      });
    }

    return {
      projectId,
      projectName: project.name,
      jobs,
      days,
      months,
      minDateStr: formatISODate(minDate),
      maxDateStr: formatISODate(maxDate),
      todayIndex: todayIndex !== -1 ? todayIndex : Math.floor(days.length / 2),
    };
  }
}

export interface WorkspaceClaimItem {
  id: string;
  project_id: string;
  task_id: string;
  job_code: string;
  deliverable_code: string;
  deliverable_name: string;
  task_code: string;
  task_name: string;
  assignee_id: string;
  assignee_name: string;
  assignee_email: string;
  claimed_progress: number;
  claimed_duration: number;
  description: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  modified_at: string;
  task_current_progress: number;
  task_status: string;
  task_weight: number;
  job_title: string;
  job_type: "quantitative" | "qualitative";
  validator_id: string;
  validator_name: string;
  validator_email: string;
  claim_no?: number | null;
  proof_link?: string | null;
  attachments: AttachmentRecord[];
}

export interface WorkspaceClaimsResponse {
  projectName: string;
  currentUser: {
    id: string;
    full_name: string;
    email: string;
  };
  claims: WorkspaceClaimItem[];
}

export interface WorkspaceValidationItem {
  id: string;
  project_id: string;
  task_id: string;
  job_code: string;
  deliverable_code: string;
  deliverable_name: string;
  task_code: string;
  task_name: string;
  validator_uid: string;
  validator_name: string;
  validator_email: string;
  assignee_id: string;
  assignee_name: string;
  status: "pending" | "approved" | "rejected" | string;
  revised_progress: number | null;
  reason: string | null;
  submitted_at: string;
  validated_at: string | null;
  modified_at: string;
  task_current_progress: number;
  task_status: string;
  job_title: string;
  isJobOverdue?: boolean;
  validation_no?: number | null;
  claim_id?: string | null;
  attachments: AttachmentRecord[];
  claimHistory: any[];
}

export interface WorkspaceValidationsResponse {
  projectName: string;
  currentUser: {
    id: string;
    full_name: string;
    email: string;
  };
  validations: WorkspaceValidationItem[];
}

export default ProjectService;

