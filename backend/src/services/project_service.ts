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

  /**
   * Check if a user has access to a specific project.
   * A user has access if they are the project leader OR enrolled in project_enrollments.
   */
  async checkProjectAccess(
    userId: string,
    projectId: string
  ): Promise<{
    projectExists: boolean;
    hasAccess: boolean;
    role?: string;
    project?: {
      id: string;
      name: string;
      start_date: string;
      end_date: string;
      project_leader_uid: string;
      project_leader_name: string;
    };
  }> {
    // 1. Check if the project exists and join the leader
    const { data: project, error: projectError } = await this.supabaseClient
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
      .maybeSingle();

    if (projectError || !project) {
      return {
        projectExists: false,
        hasAccess: false,
      };
    }

    const leaderData = Array.isArray(project.leader)
      ? project.leader[0]
      : project.leader;

    const formattedProject = {
      id: project.id,
      name: project.name,
      start_date: project.start_date,
      end_date: project.end_date,
      project_leader_uid: project.project_leader_uid,
      project_leader_name: leaderData?.full_name || "Unassigned",
    };

    // 2. If user is the project leader, they have immediate leader access
    if (project.project_leader_uid === userId) {
      return {
        projectExists: true,
        hasAccess: true,
        role: "leader",
        project: formattedProject,
      };
    }

    // 3. Check if user is enrolled in project_enrollments
    const { data: enrollment, error: enrollError } = await this.supabaseClient
      .from("project_enrollments")
      .select("role")
      .eq("project_id", projectId)
      .eq("user_id", userId)
      .maybeSingle();

    if (enrollment) {
      return {
        projectExists: true,
        hasAccess: true,
        role: enrollment.role || "member",
        project: formattedProject,
      };
    }

    // Project exists, but user is not leader and not enrolled
    return {
      projectExists: true,
      hasAccess: false,
      project: formattedProject,
    };
  }

  /**
   * Fetch all consolidated dashboard data for a project.
   */
  async getProjectDashboardData(
    userId: string,
    projectId: string
  ): Promise<any> {
    // 1. Verify access and project existence
    const access = await this.checkProjectAccess(userId, projectId);
    if (!access.projectExists) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }
    if (!access.hasAccess) {
      const err: any = new Error(
        "Access denied. You are not authorized to view this project."
      );
      err.statusCode = 403;
      throw err;
    }

    const project = access.project!;

    // 2. Fetch Project Jobs
    const { data: jobsData, error: jobsError } = await this.supabaseClient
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
        pic:users!jobs_pic_uid_fkey (
          id,
          full_name
        )
      `)
      .eq("project_id", projectId)
      .order("job_code", { ascending: true });

    if (jobsError) {
      console.warn("Failed to fetch project jobs:", jobsError.message);
    }

    const jobs = (jobsData || []).map((j: any) => {
      const picData = Array.isArray(j.pic) ? j.pic[0] : j.pic;
      return {
        id: j.id,
        project_id: j.project_id,
        job_code: j.job_code,
        title: j.title,
        pic_uid: j.pic_uid,
        pic_name: picData?.full_name || "Unassigned",
        type: j.type,
        minimal_job_level: j.minimal_job_level,
        estimated_hours: j.estimated_hours,
        start_date: j.start_date,
        end_date: j.end_date,
      };
    });

    const jobIds = jobs.map((j) => j.id);

    // 3. Fetch Deliverables for these jobs
    let deliverables: any[] = [];
    if (jobIds.length > 0) {
      const { data: delivsData, error: delivsError } = await this.supabaseClient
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

      if (delivsError) {
        console.warn("Failed to fetch deliverables:", delivsError.message);
      }
      deliverables = delivsData || [];
    }

    const deliverableIds = deliverables.map((d) => d.id);

    // 4. Fetch Tasks for these deliverables
    let tasks: any[] = [];
    if (deliverableIds.length > 0) {
      const { data: tasksData, error: tasksError } = await this.supabaseClient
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
          assignee:users!tasks_assignee_uid_fkey (
            id,
            full_name
          )
        `)
        .in("deliverable_id", deliverableIds)
        .order("task_code", { ascending: true });

      if (tasksError) {
        console.warn("Failed to fetch tasks:", tasksError.message);
      }
      tasks = (tasksData || []).map((t: any) => {
        const assigneeData = Array.isArray(t.assignee)
          ? t.assignee[0]
          : t.assignee;
        return {
          id: t.id,
          deliverable_id: t.deliverable_id,
          task_code: t.task_code,
          name: t.name,
          start_date: t.start_date,
          end_date: t.end_date,
          weight: typeof t.weight === "number" ? t.weight : 0,
          progress: typeof t.progress === "number" ? t.progress : 0,
          status: t.status || "To Do",
          assignee_uid: t.assignee_uid,
          assignee_name: assigneeData?.full_name || "Unassigned",
        };
      });
    }

    // 5. Fetch Team Members from project_enrollments joined with users
    const { data: enrollmentsData, error: enrollmentsError } =
      await this.supabaseClient
        .from("project_enrollments")
        .select(`
          project_id,
          user_id,
          role,
          date_joined,
          user:users!project_enrollments_user_id_fkey (
            id,
            full_name,
            email,
            skill_level
          )
        `)
        .eq("project_id", projectId);

    if (enrollmentsError) {
      console.warn("Failed to fetch enrollments:", enrollmentsError.message);
    }

    const teamMembers = (enrollmentsData || []).map((e: any) => {
      const userData = Array.isArray(e.user) ? e.user[0] : e.user;
      const uid = e.user_id;

      // Filter tasks assigned to this user
      const userTasks = tasks.filter((t) => t.assignee_uid === uid);
      const totalTasks = userTasks.length;
      let completedTasks = 0;
      let progressSum = 0;

      for (const t of userTasks) {
        progressSum += t.progress;
        if (t.status === "Completed" || t.progress >= 100) {
          completedTasks++;
        }
      }

      const progressPercentage =
        totalTasks > 0 ? Math.round(progressSum / totalTasks) : 0;

      let workloadLevel: "low" | "moderate" | "high" = "low";
      if (totalTasks >= 5) {
        workloadLevel = "high";
      } else if (totalTasks >= 3) {
        workloadLevel = "moderate";
      }

      const roleDisplay =
        e.role === "leader" ? "Leader" : e.role === "pic" ? "PIC" : "Member";

      return {
        id: uid,
        fullName: userData?.full_name || "Unknown User",
        email: userData?.email || "",
        skill_level: userData?.skill_level ?? 1,
        role: roleDisplay,
        date_joined: e.date_joined,
        totalTasks,
        completedTasks,
        progressPercentage,
        workloadLevel,
      };
    });

    // 6. Fetch Pending Validations for this project
    const { data: validationsData, error: valError } = await this.supabaseClient
      .from("validations")
      .select(`
        id,
        project_id,
        task_id,
        validator_uid,
        job_code,
        deliverable_code,
        deliverable_name,
        task_code,
        task_name,
        validator_name,
        assignee_name,
        status,
        revised_progress,
        reason,
        submitted_at,
        validated_at
      `)
      .eq("project_id", projectId)
      .eq("status", "pending")
      .order("submitted_at", { ascending: false });

    if (valError) {
      console.warn("Failed to fetch validations:", valError.message);
    }

    const validations = validationsData || [];

    const isProjectLeader = project.project_leader_uid === userId;
    const isJobPic = jobs.some((j) => j.pic_uid === userId);

    return {
      project,
      userRole: {
        isProjectLeader,
        isJobPic,
        role: access.role || (isProjectLeader ? "leader" : "member"),
      },
      jobs,
      deliverables,
      tasks,
      teamMembers,
      validations,
    };
  }

  /**
   * Update project details (Project Leader only).
   */
  async updateProject(
    userId: string,
    projectId: string,
    data: { name?: string; end_date?: string }
  ): Promise<any> {
    // 1. Verify that project exists and user is project leader
    const { data: project, error: checkError } = await this.supabaseClient
      .from("projects")
      .select("id, name, project_leader_uid")
      .eq("id", projectId)
      .maybeSingle();

    if (!project) {
      const err: any = new Error("Project not found.");
      err.statusCode = 404;
      throw err;
    }

    if (project.project_leader_uid !== userId) {
      const err: any = new Error(
        "Only the project leader can edit project details."
      );
      err.statusCode = 403;
      throw err;
    }

    const updates: any = {};
    if (data.name && data.name.trim()) {
      updates.name = data.name.trim();
    }
    if (data.end_date) {
      updates.end_date = data.end_date;
    }

    const { data: updatedProjects, error: updateError } =
      await this.supabaseClient
        .from("projects")
        .update(updates)
        .eq("id", projectId)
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

    if (updateError || !updatedProjects || updatedProjects.length === 0) {
      throw new Error(updateError?.message || "Failed to update project.");
    }

    const updated = updatedProjects[0];
    const leaderData = Array.isArray(updated.leader)
      ? updated.leader[0]
      : updated.leader;

    return {
      id: updated.id,
      name: updated.name,
      start_date: updated.start_date,
      end_date: updated.end_date,
      project_leader_uid: updated.project_leader_uid,
      project_leader_name: leaderData?.full_name || "Unassigned",
    };
  }
}

export default ProjectService;
