import { SupabaseClient } from "@supabase/supabase-js";

export interface ProjectResponse {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  project_leader_uid?: string;
  project_leader_name: string;
  role?: string;
}

export interface CreateProjectInput {
  name: string;
  start_date: string;
  end_date: string;
}

export interface ProjectAccessResult {
  projectExists: boolean;
  hasAccess: boolean;
  isLeader?: boolean;
  role?: string;
  project?: {
    id: string;
    name: string;
    project_leader_uid: string;
  };
}

export class ProjectService {
  private supabaseClient: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabaseClient = supabaseClient;
  }

  /**
   * Fetch all projects where the user is either the project leader or an enrolled member.
   */
  async getAssignedProjects(userId: string): Promise<ProjectResponse[]> {
    // 1. Fetch all project enrollments for this user
    const { data: enrollments, error: enrollError } = await this.supabaseClient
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

    // 2. Query projects where user is leader OR project id is in enrolled list
    let query = this.supabaseClient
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
      `);

    if (enrolledProjectIds.length > 0) {
      query = query.or(
        `project_leader_uid.eq.${userId},id.in.(${enrolledProjectIds.join(",")})`
      );
    } else {
      query = query.eq("project_leader_uid", userId);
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
      const userRole = roleMap.get(p.id) || (isLeader ? "leader" : "member");
      const leaderData = Array.isArray(p.leader) ? p.leader[0] : p.leader;

      return {
        id: p.id,
        name: p.name,
        start_date: p.start_date,
        end_date: p.end_date,
        project_leader_uid: p.project_leader_uid,
        project_leader_name: leaderData?.full_name || "Unassigned",
        role: userRole,
      };
    });
  }

  /**
   * Create a new project, setting the creator as project leader and enrolling them automatically.
   */
  async createProject(
    userId: string,
    input: CreateProjectInput
  ): Promise<ProjectResponse> {
    const name = input.name?.trim();
    const startDate = input.start_date;
    const endDate = input.end_date;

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

    // 1. Insert new project
    const { data: newProject, error: projectError } = await this.supabaseClient
      .from("projects")
      .insert({
        name,
        start_date: startDate,
        end_date: endDate,
        project_leader_uid: userId,
      })
      .select()
      .single();

    if (projectError || !newProject) {
      throw new Error(projectError?.message || "Failed to create project record.");
    }

    // 2. Automatically enroll creator as leader
    const { error: enrollError } = await this.supabaseClient
      .from("project_enrollments")
      .insert({
        project_id: newProject.id,
        user_id: userId,
        role: "leader",
        date_joined: new Date().toISOString(),
      });

    if (enrollError) {
      console.warn("Failed to auto-enroll project creator:", enrollError.message);
    }

    // 3. Fetch leader's name
    const { data: leaderUser } = await this.supabaseClient
      .from("users")
      .select("full_name")
      .eq("id", userId)
      .maybeSingle();

    return {
      id: newProject.id,
      name: newProject.name,
      start_date: newProject.start_date,
      end_date: newProject.end_date,
      project_leader_uid: userId,
      project_leader_name: leaderUser?.full_name || "Unassigned",
      role: "leader",
    };
  }

  /**
   * Verify if a project exists and whether the user is authorized to access it.
   */
  async checkProjectAccess(
    userId: string,
    projectId: string
  ): Promise<ProjectAccessResult> {
    if (!projectId) {
      return { projectExists: false, hasAccess: false };
    }

    // 1. Query project
    const { data: project, error: projError } = await this.supabaseClient
      .from("projects")
      .select("id, name, project_leader_uid")
      .eq("id", projectId)
      .maybeSingle();

    if (projError || !project) {
      return { projectExists: false, hasAccess: false };
    }

    // 2. Check if user is the project leader
    if (project.project_leader_uid === userId) {
      return {
        projectExists: true,
        hasAccess: true,
        isLeader: true,
        role: "leader",
        project,
      };
    }

    // 3. Check if user is enrolled as a member
    const { data: enrollment, error: enrollError } = await this.supabaseClient
      .from("project_enrollments")
      .select("role")
      .eq("project_id", projectId)
      .eq("user_id", userId)
      .maybeSingle();

    if (enrollError || !enrollment) {
      return {
        projectExists: true,
        hasAccess: false,
        isLeader: false,
        project,
      };
    }

    return {
      projectExists: true,
      hasAccess: true,
      isLeader: false,
      role: enrollment.role || "member",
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

    const { data: project, error: projError } = await this.supabaseClient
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
    };
  }
}

export default ProjectService;
