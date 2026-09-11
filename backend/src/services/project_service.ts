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

export class ProjectService {
  private supabaseClient: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabaseClient = supabaseClient;
  }

  /**
   * Fetch all projects where the user is either the project leader or enrolled as a member.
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
   * Create a new project, setting the creator as the project leader and enrolling them as leader.
   */
  async createProject(
    userId: string,
    data: CreateProjectInput
  ): Promise<ProjectResponse> {
    const trimmedName = data.name?.trim();

    if (!trimmedName) {
      throw new Error("Project name is required.");
    }

    if (!data.start_date) {
      throw new Error("Project start date is required.");
    }

    if (!data.end_date) {
      throw new Error("Project end date is required.");
    }

    if (data.end_date < data.start_date) {
      throw new Error("End date cannot be earlier than start date.");
    }

    // 1. Insert into projects table
    const { data: createdProjects, error: createError } = await this.supabaseClient
      .from("projects")
      .insert({
        name: trimmedName,
        start_date: data.start_date,
        end_date: data.end_date,
        project_leader_uid: userId,
      })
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

    if (createError || !createdProjects || createdProjects.length === 0) {
      throw new Error(createError?.message || "Failed to create project.");
    }

    const newProject = createdProjects[0];

    // 2. Automatically enroll the creator as 'leader' in project_enrollments
    const { error: enrollError } = await this.supabaseClient
      .from("project_enrollments")
      .insert({
        project_id: newProject.id,
        user_id: userId,
        role: "leader",
      });

    if (enrollError) {
      console.warn("Failed to auto-enroll creator:", enrollError.message);
    }

    const leaderData = Array.isArray(newProject.leader)
      ? newProject.leader[0]
      : newProject.leader;

    return {
      id: newProject.id,
      name: newProject.name,
      start_date: newProject.start_date,
      end_date: newProject.end_date,
      project_leader_uid: newProject.project_leader_uid,
      project_leader_name: leaderData?.full_name || "Unassigned",
      role: "leader",
    };
  }
}

export default ProjectService;
