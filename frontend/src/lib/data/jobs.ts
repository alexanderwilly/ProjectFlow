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
  start_date?: string;
  end_date?: string;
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
  progress: number; // 0 - 100% based on average of all tasks assigned to this job
  claimedProgress: number; // legacy day progression
  validatedProgress: number; // legacy weighted progression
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
 * Calculates average task progress of all tasks assigned to a job
 */
export function calculateJobProgress(tasks: Task[]): number {
  if (!tasks || tasks.length === 0) return 0;
  const sum = tasks.reduce((acc, t) => acc + (typeof t.progress === "number" ? t.progress : 0), 0);
  return Math.round(sum / tasks.length);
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

    // Determine start and end dates directly from job if present, or tasks fallback
    let startDate = job.start_date || "";
    let endDate = job.end_date || "";

    if (!startDate || !endDate) {
      if (tasks.length > 0) {
        const startDates = tasks.map((t) => new Date(t.start_date).getTime()).filter((t) => !isNaN(t));
        const endDates = tasks.map((t) => new Date(t.end_date).getTime()).filter((t) => !isNaN(t));

        if (!startDate && startDates.length > 0) {
          startDate = new Date(Math.min(...startDates)).toISOString().split("T")[0];
        }
        if (!endDate && endDates.length > 0) {
          endDate = new Date(Math.max(...endDates)).toISOString().split("T")[0];
        }
      }
    }

    if (!startDate) {
      startDate = job.created_at ? job.created_at.split("T")[0] : "2026-08-10";
    }
    if (!endDate) {
      endDate = "2026-09-05";
    }

    // 1. Calculate estimated hours: date difference between start and end date * 8 hours
    const startMs = new Date(startDate).getTime();
    const endMs = new Date(endDate).getTime();
    const totalDays = isNaN(startMs) || isNaN(endMs) || endMs <= startMs
      ? 0
      : Math.max(0, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
    const estimatedHours = totalDays * 8;

    // 2. Calculate remaining hours: date difference from current date to job end date * 8 hours
    const nowMs = referenceDate.getTime();
    let remainingDays = 0;
    if (nowMs <= startMs) {
      remainingDays = totalDays;
    } else if (nowMs >= endMs) {
      remainingDays = 0;
    } else {
      remainingDays = Math.max(0, Math.round((endMs - nowMs) / (1000 * 60 * 60 * 24)));
    }
    const remainingHours = remainingDays * 8;

    // 3. Single progress bar: average of all tasks assigned to that job
    const progress = calculateJobProgress(tasks);
    const claimedProgress = calculateClaimedProgress(startDate, endDate, referenceDate);
    const validatedProgress = calculateValidatedProgress(tasks);

    const picMeetsMinLevel = pic.skill_level >= job.minimal_job_level;

    return {
      ...job,
      estimated_hours: estimatedHours > 0 ? estimatedHours : job.estimated_hours,
      pic,
      deliverables,
      tasks,
      startDate,
      endDate,
      progress,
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
    const totalProgress = calculateJobProgress(tasks);

    return {
      ...d,
      tasks,
      totalWeight,
      totalProgress,
    };
  });

  // Calculate start/end date
  let startDate = job.start_date || "";
  let endDate = job.end_date || "";

  if (!startDate || !endDate) {
    if (allTasks.length > 0) {
      const startDates = allTasks.map((t) => new Date(t.start_date).getTime()).filter((t) => !isNaN(t));
      const endDates = allTasks.map((t) => new Date(t.end_date).getTime()).filter((t) => !isNaN(t));
      if (!startDate && startDates.length > 0) {
        startDate = new Date(Math.min(...startDates)).toISOString().split("T")[0];
      }
      if (!endDate && endDates.length > 0) {
        endDate = new Date(Math.max(...endDates)).toISOString().split("T")[0];
      }
    }
  }

  if (!startDate) startDate = job.created_at ? job.created_at.split("T")[0] : "2026-08-10";
  if (!endDate) endDate = "2026-09-05";

  // 1. Calculate estimated hours: date difference between start and end date * 8 hours
  const startMs = new Date(startDate).getTime();
  const endMs = new Date(endDate).getTime();
  const totalDays = isNaN(startMs) || isNaN(endMs) || endMs <= startMs
    ? 0
    : Math.max(0, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
  const estimatedHours = totalDays * 8;

  // 2. Calculate remaining hours: date difference from current date to job end date * 8 hours
  const nowMs = referenceDate.getTime();
  let remainingDays = 0;
  if (nowMs <= startMs) {
    remainingDays = totalDays;
  } else if (nowMs >= endMs) {
    remainingDays = 0;
  } else {
    remainingDays = Math.max(0, Math.round((endMs - nowMs) / (1000 * 60 * 60 * 24)));
  }
  const remainingHours = remainingDays * 8;

  // 3. Single progress bar: average of all tasks assigned to that job
  const progress = calculateJobProgress(allTasks);
  const claimedProgress = calculateClaimedProgress(startDate, endDate, referenceDate);
  const validatedProgress = calculateValidatedProgress(allTasks);
  const picMeetsMinLevel = pic.skill_level >= job.minimal_job_level;

  return {
    ...job,
    estimated_hours: estimatedHours > 0 ? estimatedHours : job.estimated_hours,
    projectName: project ? project.name : `Project ${projectId}`,
    pic,
    deliverables: enrichedDeliverables,
    tasks: allTasks,
    startDate,
    endDate,
    progress,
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

