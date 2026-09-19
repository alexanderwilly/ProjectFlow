import { SupabaseClient } from "@supabase/supabase-js";

export type WorkloadLevel = "low" | "moderate" | "high";

export interface UserOverallWorkload {
  userId: string;
  totalTasks: number;
  completedTasks: number;
  openedTasks: number;
  totalEstimatedHours: number;
  completedHours: number;
  remainingHours: number;
  progressPercentage: number;
  workloadLevel: WorkloadLevel;
  workloadLabel: string;
}

export interface AdminUserWithWorkload {
  id: string;
  full_name: string;
  email: string;
  skill_level: number;
  is_admin?: boolean;
  workload: UserOverallWorkload;
}

export interface CreateUserInput {
  full_name: string;
  email: string;
  skill_level: number;
  password?: string;
  is_admin?: boolean;
}

/**
 * Calculate total calendar days (inclusive) between two ISO date strings (e.g. YYYY-MM-DD).
 */
export function getTaskCalendarDays(
  startDateStr?: string,
  endDateStr?: string
): number {
  if (!startDateStr || !endDateStr) return 1;
  const start = new Date(startDateStr).getTime();
  const end = new Date(endDateStr).getTime();
  if (isNaN(start) || isNaN(end) || end < start) return 1;
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diffDays);
}

export class UserService {
  private supabaseClient: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabaseClient = supabaseClient;
  }

  /**
   * Fetch all registered users and compute their current workload based on database tasks.
   */
  async getAllUsersWithWorkload(): Promise<AdminUserWithWorkload[]> {
    // 1. Fetch all users from public.users table
    const { data: users, error: usersError } = await this.supabaseClient
      .from("users")
      .select("id, full_name, email, skill_level, is_admin")
      .order("full_name", { ascending: true });


    if (usersError) {
      throw new Error(usersError.message || "Failed to fetch user directory.");
    }

    // 2. Fetch all tasks to aggregate workload metrics
    const { data: tasks, error: tasksError } = await this.supabaseClient
      .from("tasks")
      .select("id, assignee_uid, start_date, end_date, progress, status");

    if (tasksError) {
      console.warn("Failed to fetch tasks for workload calculation:", tasksError.message);
    }

    // 3. Group tasks by assignee_uid
    const tasksByAssignee = new Map<string, any[]>();
    for (const task of tasks || []) {
      if (task.assignee_uid) {
        const list = tasksByAssignee.get(task.assignee_uid) || [];
        list.push(task);
        tasksByAssignee.set(task.assignee_uid, list);
      }
    }

    // 4. Calculate workload for each user
    const usersWithWorkload: AdminUserWithWorkload[] = (users || []).map((user) => {
      const userTasks = tasksByAssignee.get(user.id) || [];

      let totalEstimatedHours = 0;
      let completedHours = 0;
      let completedTasks = 0;
      let openedTasks = 0;

      for (const task of userTasks) {
        const days = getTaskCalendarDays(task.start_date, task.end_date);
        const taskEstimatedHours = days * 8; // 8 working hours per calendar day
        const taskProgress = typeof task.progress === "number" ? task.progress : 0;
        const taskCompletedHours = taskEstimatedHours * (taskProgress / 100);

        totalEstimatedHours += taskEstimatedHours;
        completedHours += taskCompletedHours;

        if (task.status === "Completed" || taskProgress >= 100) {
          completedTasks += 1;
        } else {
          openedTasks += 1;
        }
      }

      const remainingHours = Math.max(0, totalEstimatedHours - completedHours);
      const progressPercentage =
        totalEstimatedHours > 0
          ? Math.min(100, Math.round((completedHours / totalEstimatedHours) * 100))
          : 0;

      // Workload Classification based on Remaining Working Hours:
      // Low Load: < 8 hrs (< 1 working day)
      // Moderate Load: 8 - 24 hrs (1 - 3 working days)
      // High Load: > 24 hrs (> 3 working days)
      let workloadLevel: WorkloadLevel = "low";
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

      return {
        id: user.id,
        full_name: user.full_name || "Unknown User",
        email: user.email || "",
        skill_level: user.skill_level ?? 10,
        is_admin: user.is_admin ?? false,
        workload: {
          userId: user.id,
          totalTasks: userTasks.length,
          completedTasks,
          openedTasks,
          totalEstimatedHours: Math.round(totalEstimatedHours),
          completedHours: Math.round(completedHours),
          remainingHours: Math.round(remainingHours),
          progressPercentage,
          workloadLevel,
          workloadLabel,
        },
      };
    });

    return usersWithWorkload;
  }

  /**
   * Provision a new user in Supabase Auth and synchronize their profile in public.users.
   */
  async createUser(input: CreateUserInput): Promise<AdminUserWithWorkload> {
    const fullName = input.full_name?.trim();
    const email = input.email?.trim().toLowerCase();
    const skillLevel = Math.round(Number(input.skill_level));
    const isAdmin = !!input.is_admin;

    // Input validations
    if (!fullName) {
      throw new Error("Please provide the user's Full Name.");
    }

    if (!email || !email.includes("@")) {
      throw new Error("Please provide a valid Email Address.");
    }

    if (isNaN(skillLevel) || skillLevel < 1 || skillLevel > 20) {
      throw new Error("Skill level must be an integer between 1 and 20.");
    }

    // Check if user with email already exists in public.users
    const { data: existingUser } = await this.supabaseClient
      .from("users")
      .select("id, email")
      .eq("email", email)
      .maybeSingle();

    if (existingUser) {
      throw new Error(`A user with email "${email}" already exists.`);
    }

    // 1. Provision user via Supabase Auth Admin API
    const tempPassword = input.password || "ProjectFlow@2026!";
    const { data: authData, error: authError } =
      await this.supabaseClient.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          skill_level: skillLevel,
          is_admin: isAdmin,
        },
      });

    if (authError || !authData.user) {
      throw new Error(authError?.message || "Failed to provision user in Supabase Auth.");
    }

    const userId = authData.user.id;

    // 2. The Supabase database trigger automatically inserts into public.users (id, email, full_name).
    // Update public.users to ensure the specified skill_level, full_name, and is_admin is set.
    const { data: updatedUser, error: updateError } = await this.supabaseClient
      .from("users")
      .update({
        full_name: fullName,
        skill_level: skillLevel,
        is_admin: isAdmin,
      })
      .eq("id", userId)
      .select()
      .maybeSingle();

    if (updateError || !updatedUser) {
      // Fallback: If trigger had any delay or didn't populate, upsert directly
      await this.supabaseClient.from("users").upsert({
        id: userId,
        email,
        full_name: fullName,
        skill_level: skillLevel,
        is_admin: isAdmin,
      });
    }

    return {
      id: userId,
      full_name: fullName,
      email,
      skill_level: skillLevel,
      is_admin: isAdmin,
      workload: {
        userId,
        totalTasks: 0,
        completedTasks: 0,
        openedTasks: 0,
        totalEstimatedHours: 0,
        completedHours: 0,
        remainingHours: 0,
        progressPercentage: 0,
        workloadLevel: "low",
        workloadLabel: "Low Load",
      },
    };
  }
}

export default UserService;
