import usersData from "@/db/users.json";
import projectsData from "@/db/projects.json";
import projectEnrollmentsData from "@/db/project_enrollments.json";
import jobsData from "@/db/jobs.json";
import deliverablesData from "@/db/deliverables.json";
import tasksData from "@/db/tasks.json";

export type WorkloadLevel = "low" | "moderate" | "high";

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
  workloadLevel: WorkloadLevel;
  workloadLabel: string;
}

/**
 * Calculate total calendar days (inclusive) between two ISO date strings (e.g. YYYY-MM-DD)
 */
export function getTaskCalendarDays(startDateStr: string, endDateStr: string): number {
  if (!startDateStr || !endDateStr) return 1;
  const start = new Date(startDateStr).getTime();
  const end = new Date(endDateStr).getTime();
  if (isNaN(start) || isNaN(end) || end < start) return 1;
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diffDays);
}

/**
 * Get all team members and their calculated workload metrics for a specific project
 */
export function getProjectTeamWorkload(projectId: string): TeamMemberWorkload[] {
  const project = projectsData.find((p) => p.id === projectId);
  if (!project) return [];

  // 1. Get enrollments for this project
  const enrollments = projectEnrollmentsData.filter((e) => e.project_id === projectId);
  const enrolledUserIds = new Set(enrollments.map((e) => e.user_id));

  // 2. Get all jobs, deliverables, and tasks under this project
  const projectJobs = jobsData.filter((j) => j.project_id === projectId);
  const jobIds = new Set(projectJobs.map((j) => j.id));

  const projectDeliverables = deliverablesData.filter((d) => jobIds.has(d.job_id));
  const deliverableIds = new Set(projectDeliverables.map((d) => d.id));

  const projectTasks = tasksData.filter((t) => deliverableIds.has(t.deliverable_id));

  const usersMap = new Map(usersData.map((u) => [u.id, u]));
  const enrollmentMap = new Map(enrollments.map((e) => [e.user_id, e]));

  // Reference date for overdued check (defaults to current date)
  const now = new Date().getTime();

  // 3. Aggregate metrics for each enrolled member
  const teamMembers: TeamMemberWorkload[] = [];

  for (const userId of enrolledUserIds) {
    const user = usersMap.get(userId);
    if (!user) continue;

    const enrollment = enrollmentMap.get(userId);
    const dateJoined = enrollment ? enrollment.date_joined : "-";
    const isLeader = project.project_leader_uid === user.id;
    const role: "Project Lead" | "Team Member" = isLeader ? "Project Lead" : "Team Member";

    // Tasks assigned to this team member in this project
    const memberTasks = projectTasks.filter((t) => t.assignee_uid === user.id);

    let totalEstimatedHours = 0;
    let completedHours = 0;
    let completedTasks = 0;
    let openedTasks = 0;
    let overduedTasks = 0;

    for (const task of memberTasks) {
      const days = getTaskCalendarDays(task.start_date, task.end_date);
      const taskEstimatedHours = days * 8; // 8 working hours per calendar day
      const taskProgress = typeof task.progress === "number" ? task.progress : 0;
      const taskCompletedHours = taskEstimatedHours * (taskProgress / 100);

      totalEstimatedHours += taskEstimatedHours;
      completedHours += taskCompletedHours;

      // Task status stats
      if (task.status === "Completed" || taskProgress >= 100) {
        completedTasks += 1;
      } else {
        openedTasks += 1;

        // Check if overdued
        if (task.end_date) {
          const taskEndTime = new Date(task.end_date).getTime();
          if (!isNaN(taskEndTime) && taskEndTime < now) {
            overduedTasks += 1;
          }
        }
      }
    }

    const remainingHours = Math.max(0, totalEstimatedHours - completedHours);
    const progressPercentage =
      totalEstimatedHours > 0
        ? Math.min(100, Math.round((completedHours / totalEstimatedHours) * 100))
        : 0;

    // Workload Classification based on Remaining Working Hours:
    // Low Load (Green): < 8 hrs (< 1 working day)
    // Moderate Load (Yellow): 8 - 24 hrs (1 - 3 working days)
    // High Load (Red): > 24 hrs (> 3 working days)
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

    teamMembers.push({
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      skillLevel: user.skill_level,
      role,
      isLeader,
      dateJoined,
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
    });
  }

  // Sort: Project Lead first, then alphabetical by full name
  return teamMembers.sort((a, b) => {
    if (a.isLeader && !b.isLeader) return -1;
    if (!a.isLeader && b.isLeader) return 1;
    return a.fullName.localeCompare(b.fullName);
  });
}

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

/**
 * Calculate aggregated workload across all projects and tasks for a given user
 */
export function getUserOverallWorkload(userId: string): UserOverallWorkload {
  const userTasks = (tasksData as Array<{
    id: string;
    start_date: string;
    end_date: string;
    progress: number;
    status: string;
    assignee_uid: string;
  }>).filter((t) => t.assignee_uid === userId);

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
  // Low Load (Green): < 8 hrs (< 1 working day)
  // Moderate Load (Yellow): 8 - 24 hrs (1 - 3 working days)
  // High Load (Red): > 24 hrs (> 3 working days)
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
    userId,
    totalTasks: userTasks.length,
    completedTasks,
    openedTasks,
    totalEstimatedHours: Math.round(totalEstimatedHours),
    completedHours: Math.round(completedHours),
    remainingHours: Math.round(remainingHours),
    progressPercentage,
    workloadLevel,
    workloadLabel,
  };
}

/**
 * Get aggregated workload metrics for all users
 */
export function getAllUsersOverallWorkload(): Map<string, UserOverallWorkload> {
  const map = new Map<string, UserOverallWorkload>();
  for (const user of usersData) {
    map.set(user.id, getUserOverallWorkload(user.id));
  }
  return map;
}

