import jobsData from "@/db/jobs.json";
import deliverablesData from "@/db/deliverables.json";
import tasksData from "@/db/tasks.json";
import usersData from "@/db/users.json";
import projectsData from "@/db/projects.json";
import projectEnrollmentsData from "@/db/project_enrollments.json";

export interface User {
  id: string;
  full_name: string;
  email: string;
  skill_level: number;
}

export interface Subtask {
  id: string;
  task_id: string;
  name: string;
  is_completed: boolean;
  created_at: string;
  modified_at: string;
}

export interface Task {
  id: string;
  deliverable_id: string;
  task_code: string;
  name: string;
  start_date: string;
  end_date: string;
  weight: number;
  progress: number;
  status: "Pending Start" | "In Progress" | "Pending Review" | "Completed";
  assignee_uid: string;
  created_at: string;
  modified_at: string;
  subtasks?: Subtask[];
}

export interface Deliverable {
  id: string;
  job_id: string;
  deliverable_code: string;
  name: string;
  workload_weight?: number;
  start_date?: string;
  end_date?: string;
  created_at: string;
  modified_at: string;
  tasks?: Task[];
}

export interface Job {
  id: string;
  project_id: string;
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
  created_at: string;
  modified_at: string;
}

export interface EnrichedJob extends Job {
  projectName?: string;
  pic: User;
  deliverables: Deliverable[];
  tasks: Task[];
  startDate: string;
  endDate: string;
  claimedProgress: number; // 0 - 100% based on day progression
  validatedProgress: number; // 0 - 100% based on tasks weighted average
  remainingHours: number;
  picMeetsMinLevel: boolean;
}

/**
 * Calculates day progression percentage between start date and end date
 * using current date (reference Aug 2026 if matching mock timestamps)
 */
export function calculateClaimedProgress(startDateStr: string, endDateStr: string, referenceDate: Date = new Date()): number {
  const start = new Date(startDateStr).getTime();
  const end = new Date(endDateStr).getTime();
  const now = referenceDate.getTime();

  if (isNaN(start) || isNaN(end) || end <= start) return 0;
  if (now <= start) return 0;
  if (now >= end) return 100;

  const progress = ((now - start) / (end - start)) * 100;
  return Math.min(100, Math.max(0, Math.round(progress)));
}

/**
 * Calculates validated progress from weighted average of tasks
 */
export function calculateValidatedProgress(tasks: Task[]): number {
  if (!tasks || tasks.length === 0) return 0;

  const totalWeight = tasks.reduce((sum, t) => sum + (t.weight || 1), 0);
  if (totalWeight === 0) return 0;

  const weightedSum = tasks.reduce((sum, t) => sum + (t.progress || 0) * (t.weight || 1), 0);
  return Math.round((weightedSum / totalWeight) * 10) / 10;
}

/**
 * Retrieves and enriches all jobs for a specific project
 */
export function getEnrichedJobsByProject(projectId: string, referenceDate: Date = new Date()): EnrichedJob[] {
  const project = projectsData.find((p) => p.id === projectId);
  const jobs = (jobsData as Job[]).filter((j) => j.project_id === projectId);

  return jobs.map((job) => {
    const pic = (usersData as User[]).find((u) => u.id === job.pic_uid) || {
      id: job.pic_uid,
      full_name: "Unassigned",
      email: "",
      skill_level: 0,
    };

    // Find deliverables for this job
    const deliverables = (deliverablesData as Deliverable[]).filter((d) => d.job_id === job.id);
    const deliverableIds = new Set(deliverables.map((d) => d.id));

    // Find tasks for all deliverables under this job
    const tasks = (tasksData as Task[]).filter((t) => deliverableIds.has(t.deliverable_id));

    // Determine start and end dates from tasks or fallback to project dates
    let startDate = "";
    let endDate = "";

    if (tasks.length > 0) {
      const startDates = tasks.map((t) => new Date(t.start_date).getTime()).filter((t) => !isNaN(t));
      const endDates = tasks.map((t) => new Date(t.end_date).getTime()).filter((t) => !isNaN(t));

      if (startDates.length > 0) {
        startDate = new Date(Math.min(...startDates)).toISOString().split("T")[0];
      }
      if (endDates.length > 0) {
        endDate = new Date(Math.max(...endDates)).toISOString().split("T")[0];
      }
    }

    if (!startDate) {
      startDate = job.created_at ? job.created_at.split("T")[0] : "2026-08-10";
    }
    if (!endDate) {
      endDate = "2026-09-05";
    }

    const claimedProgress = calculateClaimedProgress(startDate, endDate, referenceDate);
    const validatedProgress = calculateValidatedProgress(tasks);

    // Remaining hours based on estimated hours and validated progress
    const remainingHours = Math.max(
      0,
      Math.round(job.estimated_hours * (1 - validatedProgress / 100) * 10) / 10
    );

    const picMeetsMinLevel = pic.skill_level >= job.minimal_job_level;

    return {
      ...job,
      pic,
      deliverables,
      tasks,
      startDate,
      endDate,
      claimedProgress,
      validatedProgress,
      remainingHours,
      picMeetsMinLevel,
    };
  });
}

export interface EnrichedTask extends Task {
  assignee: User;
}

export interface EnrichedDeliverable extends Deliverable {
  tasks: EnrichedTask[];
  totalWeight: number;
  totalProgress: number;
}

export interface JobDetail extends EnrichedJob {
  projectName: string;
  deliverables: EnrichedDeliverable[];
}

/**
 * Retrieves full details for a single job with child deliverables and tasks
 */
export function getEnrichedJobDetail(
  projectId: string,
  jobId: string,
  referenceDate: Date = new Date()
): JobDetail | null {
  const project = projectsData.find((p) => p.id === projectId);
  const job = (jobsData as Job[]).find((j) => j.id === jobId && j.project_id === projectId);
  if (!job) return null;

  const pic = (usersData as User[]).find((u) => u.id === job.pic_uid) || {
    id: job.pic_uid,
    full_name: "Unassigned",
    email: "",
    skill_level: 0,
  };

  // Find deliverables for this job
  const deliverables = (deliverablesData as Deliverable[]).filter((d) => d.job_id === job.id);

  // For each deliverable, enrich tasks
  const allTasks: Task[] = [];
  const enrichedDeliverables: EnrichedDeliverable[] = deliverables.map((d) => {
    const rawTasks = (tasksData as Task[])
      .filter((t) => t.deliverable_id === d.id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const tasks: EnrichedTask[] = rawTasks.map((t) => {
      const assignee = (usersData as User[]).find((u) => u.id === t.assignee_uid) || {
        id: t.assignee_uid,
        full_name: "Unassigned",
        email: "",
        skill_level: 0,
      };
      return {
        ...t,
        assignee,
      };
    });

    allTasks.push(...tasks);

    const totalWeight = tasks.reduce((sum, t) => sum + (t.weight || 0), 0);
    const totalProgress = calculateValidatedProgress(tasks);

    return {
      ...d,
      tasks,
      totalWeight,
      totalProgress,
    };
  });

  // Calculate start/end date
  let startDate = "";
  let endDate = "";
  if (allTasks.length > 0) {
    const startDates = allTasks.map((t) => new Date(t.start_date).getTime()).filter((t) => !isNaN(t));
    const endDates = allTasks.map((t) => new Date(t.end_date).getTime()).filter((t) => !isNaN(t));
    if (startDates.length > 0) {
      startDate = new Date(Math.min(...startDates)).toISOString().split("T")[0];
    }
    if (endDates.length > 0) {
      endDate = new Date(Math.max(...endDates)).toISOString().split("T")[0];
    }
  }
  if (!startDate) startDate = job.created_at ? job.created_at.split("T")[0] : "2026-08-10";
  if (!endDate) endDate = "2026-09-05";

  const claimedProgress = calculateClaimedProgress(startDate, endDate, referenceDate);
  const validatedProgress = calculateValidatedProgress(allTasks);
  const remainingHours = Math.max(
    0,
    Math.round(job.estimated_hours * (1 - validatedProgress / 100) * 10) / 10
  );
  const picMeetsMinLevel = pic.skill_level >= job.minimal_job_level;

  return {
    ...job,
    projectName: project ? project.name : `Project ${projectId}`,
    pic,
    deliverables: enrichedDeliverables,
    tasks: allTasks,
    startDate,
    endDate,
    claimedProgress,
    validatedProgress,
    remainingHours,
    picMeetsMinLevel,
  };
}

/**
 * Returns all users enrolled in a specific project
 */
export function getProjectEnrolledUsers(projectId: string): User[] {
  const enrollments = projectEnrollmentsData.filter(
    (e) => e.project_id === projectId
  );
  const enrolledUserIds = new Set(enrollments.map((e) => e.user_id));
  return (usersData as User[]).filter((u) => enrolledUserIds.has(u.id));
}

