import type { McpServer } from "@modelcontextprotocol/server";
import { UserService } from "../../backend/services/user_service.ts";
import { db } from "../../backend/db/mysql.ts";
import { page, paging, readTool } from "../tool.ts";

export function registerUserTools(server: McpServer): void {
  readTool(server, "list_users", {
    title: "All users",
    description: "Every ProjectFlow user with skill level and workload across all projects.",
    input: paging,
  }, async (args) => {
    const users = await new UserService(db).getAllUsersWithWorkload();
    return page(users.map((u) => ({
      name: u.full_name,
      email: u.email,
      skill_level: u.skill_level,
      is_admin: !!u.is_admin,
      tasks: { total: u.workload.totalTasks, completed: u.workload.completedTasks, open: u.workload.openedTasks },
      workload: u.workload.workloadLevel,
      remaining_hours: u.workload.remainingHours,
    })), args);
  });
}
