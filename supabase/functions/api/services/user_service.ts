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

export interface UpdateUserInput {
  full_name?: string;
  email?: string;
  skill_level?: number;
  password?: string;
  is_admin?: boolean;
}

/** One spreadsheet row, straight from the parser and not yet trusted. */
export interface BulkUserRow {
  full_name?: string;
  email?: string;
  password?: string;
  skill_level?: number | string;
  is_admin?: boolean | string;
}

export interface BulkUploadResult {
  created: Array<{ row: number; email: string; full_name: string; is_admin: boolean }>;
  skipped: Array<{ row: number; email: string; reason: string }>;
}

/**
 * The five template column headers, in order.
 *
 * These mirror templates/template-users.xlsx exactly — that workbook is the
 * source of truth, and scripts/upload-user-template.mjs refuses to publish it
 * if the two ever drift apart. The uploader demands exactly this set: a
 * missing or extra column fails the whole file rather than importing half.
 */
export const USER_TEMPLATE_HEADERS = [
  "fullname",
  "email",
  "password",
  "skill_level",
  "is_admin",
] as const;

/** Where the template lives in the private "projectflow" bucket. */
export const USER_TEMPLATE_PATH = "templates/users/template-users.xlsx";

export const MIN_PASSWORD_LENGTH = 6;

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

    // Required, not defaulted. This used to fall back to a hard-coded shared
    // password, which meant a row with a blank password silently produced an
    // account whose credentials everyone knows.
    const password = input.password ?? "";
    if (!password) {
      throw new Error("Please provide a Password for this user.");
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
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
    const { data: authData, error: authError } =
      await this.supabaseClient.auth.admin.createUser({
        email,
        password,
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

  /**
   * Create many users from parsed spreadsheet rows.
   *
   * Every row is validated and created independently: one bad row does not
   * cost the rest of the file. The caller gets back what was created and what
   * was skipped, with a reason per skip.
   */
  async createUsersBulk(rows: BulkUserRow[]): Promise<BulkUploadResult> {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("The file contains no data rows.");
    }

    if (rows.length > 500) {
      throw new Error("Please upload at most 500 rows at a time.");
    }

    const result: BulkUploadResult = { created: [], skipped: [] };

    // Catches the same address twice in one file, which the per-row existence
    // check cannot see (the first copy is not committed when the second is read).
    const seenEmails = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      // +2 so the number matches the spreadsheet: row 1 is the header.
      const rowNumber = i + 2;
      const row = rows[i] || {};
      const email = String(row.email ?? "").trim().toLowerCase();

      try {
        const isAdmin = UserService.parseAdminFlag(row.is_admin);

        if (seenEmails.has(email)) {
          throw new Error("Duplicate email within the uploaded file.");
        }

        const created = await this.createUser({
          full_name: String(row.full_name ?? ""),
          email,
          password: String(row.password ?? ""),
          skill_level: Number(row.skill_level),
          is_admin: isAdmin,
        });

        seenEmails.add(email);
        result.created.push({
          row: rowNumber,
          email: created.email,
          full_name: created.full_name,
          is_admin: !!created.is_admin,
        });
      } catch (error: any) {
        result.skipped.push({
          row: rowNumber,
          email: email || "(blank)",
          reason: error?.message || "Could not create this user.",
        });
      }
    }

    return result;
  }

  /**
   * "Y"/"N" from the template, plus the values a spreadsheet is likely to turn
   * them into. Anything else is a typo, not a default — better to reject the
   * row than to quietly create a non-admin the file asked to be an admin.
   */
  private static parseAdminFlag(value: unknown): boolean {
    if (typeof value === "boolean") return value;

    const normalized = String(value ?? "").trim().toLowerCase();
    if (["y", "yes", "true", "1"].includes(normalized)) return true;
    if (["n", "no", "false", "0", ""].includes(normalized)) return false;

    throw new Error(`"${value}" is not valid for Is Admin (Y/N). Use Y or N.`);
  }

  /**
   * Update a user's profile, and mirror email/password changes into Supabase
   * Auth. Editing only public.users would leave sign-in and the directory
   * disagreeing about the address.
   */
  async updateUser(
    actorUserId: string,
    userId: string,
    input: UpdateUserInput
  ): Promise<AdminUserWithWorkload> {
    const { data: existing } = await this.supabaseClient
      .from("users")
      .select("id, full_name, email, skill_level, is_admin")
      .eq("id", userId)
      .maybeSingle();

    if (!existing) {
      const err: any = new Error("User not found.");
      err.statusCode = 404;
      throw err;
    }

    // Administrators are peers, not subordinates: one admin may not edit
    // another's profile, email, password or access. Editing yourself is fine.
    if (existing.is_admin && existing.id !== actorUserId) {
      const err: any = new Error(
        `${existing.full_name} is an administrator. Administrators can only edit their own account.`
      );
      err.statusCode = 403;
      throw err;
    }

    const updates: Record<string, any> = {};
    const authUpdates: Record<string, any> = {};

    if (input.full_name !== undefined) {
      const fullName = input.full_name.trim();
      if (!fullName) throw new Error("Please provide the user's Full Name.");
      updates.full_name = fullName;
    }

    if (input.email !== undefined) {
      const email = input.email.trim().toLowerCase();
      if (!email || !email.includes("@")) {
        throw new Error("Please provide a valid Email Address.");
      }

      if (email !== existing.email) {
        const { data: clash } = await this.supabaseClient
          .from("users")
          .select("id")
          .eq("email", email)
          .neq("id", userId)
          .maybeSingle();

        if (clash) throw new Error(`A user with email "${email}" already exists.`);

        updates.email = email;
        authUpdates.email = email;
      }
    }

    if (input.skill_level !== undefined) {
      const skillLevel = Math.round(Number(input.skill_level));
      if (isNaN(skillLevel) || skillLevel < 1 || skillLevel > 20) {
        throw new Error("Skill level must be an integer between 1 and 20.");
      }
      updates.skill_level = skillLevel;
    }

    // Blank means "leave the password alone", so only a filled field resets it.
    if (input.password !== undefined && input.password !== "") {
      if (input.password.length < MIN_PASSWORD_LENGTH) {
        throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      }
      authUpdates.password = input.password;
    }

    if (input.is_admin !== undefined && !!input.is_admin !== !!existing.is_admin) {
      await this.assertAdminFlagChangeAllowed(actorUserId, userId, !!input.is_admin);
      updates.is_admin = !!input.is_admin;
    }

    if (Object.keys(updates).length === 0 && Object.keys(authUpdates).length === 0) {
      throw new Error("No changes to save.");
    }

    // Auth first: if it fails the profile is untouched, which is the recoverable
    // direction. The reverse would leave a directory row pointing at an address
    // the user cannot sign in with.
    if (Object.keys(authUpdates).length > 0) {
      const { error: authError } = await this.supabaseClient.auth.admin.updateUserById(
        userId,
        authUpdates
      );
      if (authError) {
        throw new Error(authError.message || "Failed to update the sign-in account.");
      }
    }

    if (Object.keys(updates).length > 0) {
      const { error: updateError } = await this.supabaseClient
        .from("users")
        .update(updates)
        .eq("id", userId);

      if (updateError) {
        throw new Error(updateError.message || "Failed to update the user profile.");
      }
    }

    const all = await this.getAllUsersWithWorkload();
    const updated = all.find((u) => u.id === userId);
    if (!updated) throw new Error("Failed to reload the updated user.");
    return updated;
  }

  /**
   * Admins sit outside the project role model: they cannot be project leaders,
   * job PICs or members. Promoting someone who already holds a role would
   * create exactly the state those rules exist to prevent, so it is refused
   * until the role is handed over.
   */
  private async assertAdminFlagChangeAllowed(
    actorUserId: string,
    userId: string,
    nextIsAdmin: boolean
  ): Promise<void> {
    if (actorUserId === userId) {
      throw new Error("You cannot change your own administrator access.");
    }

    // Only promotion can reach here: updateUser already refuses any edit to
    // another admin, and the line above refuses self-edits of the flag, so
    // there is no path left that demotes an administrator.
    if (!nextIsAdmin) {
      throw new Error("Administrator access can only be removed by another administrator directly in Supabase.");
    }

    const blockers = await this.describeProjectCommitments(userId);
    if (blockers.length > 0) {
      throw new Error(
        `This user cannot be made an administrator while they ${blockers.join(", ")}. Hand that over first.`
      );
    }
  }

  /** Human-readable list of the project roles a user currently holds. */
  private async describeProjectCommitments(userId: string): Promise<string[]> {
    const [leads, pics, enrollments] = await Promise.all([
      this.supabaseClient.from("projects").select("name").eq("project_leader_uid", userId),
      this.supabaseClient.from("jobs").select("job_code").eq("pic_uid", userId),
      this.supabaseClient.from("project_enrollments").select("project_id").eq("user_id", userId),
    ]);

    const blockers: string[] = [];
    const leadNames = (leads.data || []).map((p: any) => p.name);
    const picCodes = (pics.data || []).map((j: any) => j.job_code);

    if (leadNames.length > 0) blockers.push(`lead ${leadNames.join(", ")}`);
    if (picCodes.length > 0) blockers.push(`are PIC of ${picCodes.join(", ")}`);
    if ((enrollments.data || []).length > 0) {
      blockers.push(`are enrolled in ${(enrollments.data || []).length} project(s)`);
    }

    return blockers;
  }

  /**
   * Permanently delete a user, but only once they hold no live commitments.
   *
   * Deleting someone mid-flight silently damages the project: jobs.pic_uid and
   * tasks.assignee_uid are ON DELETE SET NULL, so a job would lose the person
   * who validates its claims and open tasks would become unowned. Completed
   * work is fine to leave behind — logs, claims, validations and
   * tasks.assignee_name all keep the person's name.
   */
  async deleteUser(actorUserId: string, userId: string): Promise<{ id: string; message: string }> {
    const { data: existing } = await this.supabaseClient
      .from("users")
      .select("id, full_name, is_admin")
      .eq("id", userId)
      .maybeSingle();

    if (!existing) {
      const err: any = new Error("User not found.");
      err.statusCode = 404;
      throw err;
    }

    if (actorUserId === userId) {
      throw new Error("You cannot delete your own account.");
    }

    // Only admins reach this endpoint, so "cannot delete yourself" plus
    // "cannot delete another admin" means no administrator account is
    // deletable from the app at all. Removing one is a deliberate act for the
    // Supabase dashboard, not a two-click operation in the user list.
    if (existing.is_admin) {
      const err: any = new Error(
        `${existing.full_name} is an administrator. Administrator accounts cannot be deleted here.`
      );
      err.statusCode = 403;
      throw err;
    }

    const blockers = await this.describeDeletionBlockers(userId);
    if (blockers.length > 0) {
      throw new Error(
        `${existing.full_name} still ${blockers.join("; ")}. Reassign that work before deleting the account.`
      );
    }

    // Deleting the auth user cascades public.users (users.id references
    // auth.users ON DELETE CASCADE), which in turn cascades their enrollments.
    const { error } = await this.supabaseClient.auth.admin.deleteUser(userId);
    if (error) {
      throw new Error(error.message || "Failed to delete the user account.");
    }

    return { id: userId, message: `User "${existing.full_name}" deleted successfully` };
  }

  /**
   * Live commitments that must be handed over before an account can go.
   * Completed tasks are deliberately absent: that history is meant to survive.
   */
  private async describeDeletionBlockers(userId: string): Promise<string[]> {
    const [leads, pics, openTasks, pendingValidations] = await Promise.all([
      this.supabaseClient.from("projects").select("name").eq("project_leader_uid", userId),
      this.supabaseClient.from("jobs").select("job_code").eq("pic_uid", userId),
      this.supabaseClient
        .from("tasks")
        .select("task_code")
        .eq("assignee_uid", userId)
        .neq("status", "Completed"),
      this.supabaseClient
        .from("validations")
        .select("task_code")
        .eq("validator_uid", userId)
        .eq("status", "pending"),
    ]);

    const blockers: string[] = [];
    const leadNames = (leads.data || []).map((p: any) => p.name);
    const picCodes = (pics.data || []).map((j: any) => j.job_code);
    const taskCodes = (openTasks.data || []).map((t: any) => t.task_code);
    const validationCodes = (pendingValidations.data || []).map((v: any) => v.task_code);

    if (leadNames.length > 0) {
      blockers.push(`leads ${leadNames.length} project(s): ${leadNames.join(", ")}`);
    }
    if (picCodes.length > 0) {
      blockers.push(`is PIC of ${picCodes.length} job(s): ${picCodes.join(", ")}`);
    }
    if (taskCodes.length > 0) {
      blockers.push(`is assigned ${taskCodes.length} unfinished task(s): ${taskCodes.join(", ")}`);
    }
    if (validationCodes.length > 0) {
      blockers.push(
        `is the validator on ${validationCodes.length} pending validation(s): ${validationCodes.join(", ")}`
      );
    }

    return blockers;
  }
}

export default UserService;
