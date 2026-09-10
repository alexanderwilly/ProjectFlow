import assignmentHistoryData from "@/db/assignment_history.json";
import jobsData from "@/db/jobs.json";
import deliverablesData from "@/db/deliverables.json";
import tasksData from "@/db/tasks.json";
import usersData from "@/db/users.json";
import projectsData from "@/db/projects.json";

export interface AssignmentHistoryRecord {
  id: string;
  type: "pic" | "task";
  project_id?: string;
  user_name?: string;
  user_level?: number;
  job_code?: string;
  job_name?: string;
  job_level?: number;
  deliverable_code?: string | null;
  task_code?: string | null;
  task_name?: string | null;
  new_uid: string;
  job_id: string | null;
  task_id: string | null;
  created_at: string;
}

export interface EnrichedAssignmentHistory {
  id: string;
  type: "pic" | "task";
  newUid: string;
  userName: string;
  userEmail: string;
  userSkillLevel: number;
  jobId: string | null;
  jobCode: string | null;
  jobTitle: string | null;
  jobType: "quantitative" | "qualitative" | null;
  jobMinimalLevel: number | null;
  taskId: string | null;
  taskCode: string | null;
  taskName: string | null;
  taskWeight: number | null;
  deliverableId: string | null;
  deliverableCode: string | null;
  deliverableName: string | null;
  projectId: string;
  projectName: string;
  isCompatible: boolean;
  compatibilityLevelDiff: number;
  compatibilityStatus: string;
  createdAt: string;
}

/**
 * Returns enriched assignment history records for a specific project,
 * sorted chronologically with the newest entries first.
 */
export function getProjectAssignmentHistory(
  projectId: string
): EnrichedAssignmentHistory[] {
  const project = projectsData.find((p) => p.id === projectId);
  const projectName = project ? project.name : `Project ${projectId}`;

  const usersMap = new Map(usersData.map((u) => [u.id, u]));
  const jobsMap = new Map(jobsData.map((j) => [j.id, j]));
  const deliverablesMap = new Map(deliverablesData.map((d) => [d.id, d]));
  const tasksMap = new Map(tasksData.map((t) => [t.id, t]));

  const rawHistory = assignmentHistoryData as AssignmentHistoryRecord[];

  const enriched: EnrichedAssignmentHistory[] = [];

  for (const record of rawHistory) {
    const user = usersMap.get(record.new_uid);
    const userName = user ? user.full_name : (record.user_name || "Unknown User");
    const userEmail = user ? user.email : "";
    const userSkillLevel = user ? user.skill_level : (record.user_level ?? 0);

    let recProjectId = record.project_id || "";
    let jobId: string | null = record.job_id;
    let jobCode: string | null = record.job_code || null;
    let jobTitle: string | null = record.job_name || null;
    let jobType: "quantitative" | "qualitative" | null = null;
    let jobMinimalLevel: number | null = record.job_level ?? null;

    let taskId: string | null = record.task_id;
    let taskCode: string | null = record.task_code || null;
    let taskName: string | null = record.task_name || null;
    let taskWeight: number | null = null;

    let deliverableId: string | null = null;
    let deliverableCode: string | null = record.deliverable_code || null;
    let deliverableName: string | null = null;

    if (record.type === "pic" && record.job_id) {
      const job = jobsMap.get(record.job_id);
      if (job) {
        recProjectId = job.project_id;
        jobId = job.id;
        jobCode = job.job_code;
        jobTitle = job.title;
        jobType = job.type as "quantitative" | "qualitative";
        jobMinimalLevel = job.minimal_job_level;
      }
    } else if (record.type === "task" && record.task_id) {
      const task = tasksMap.get(record.task_id);
      if (task) {
        taskId = task.id;
        taskCode = task.task_code;
        taskName = task.name;
        taskWeight = task.weight;

        const deliv = deliverablesMap.get(task.deliverable_id);
        if (deliv) {
          deliverableId = deliv.id;
          deliverableCode = deliv.deliverable_code;
          deliverableName = deliv.name;

          const job = jobsMap.get(deliv.job_id);
          if (job) {
            recProjectId = job.project_id;
            jobId = job.id;
            jobCode = job.job_code;
            jobTitle = job.title;
            jobType = job.type as "quantitative" | "qualitative";
            jobMinimalLevel = job.minimal_job_level;
          }
        }
      }
    }

    // Filter to current project
    if (recProjectId !== projectId) {
      continue;
    }

    const minLevel = jobMinimalLevel ?? 1;
    const isCompatible = userSkillLevel >= minLevel;
    const diff = userSkillLevel - minLevel;
    const compatibilityStatus = isCompatible
      ? `Compatible (Level ${userSkillLevel} >= ${minLevel})`
      : `Underqualified (Level ${userSkillLevel} < ${minLevel})`;

    enriched.push({
      id: record.id,
      type: record.type,
      newUid: record.new_uid,
      userName,
      userEmail,
      userSkillLevel,
      jobId,
      jobCode,
      jobTitle,
      jobType,
      jobMinimalLevel,
      taskId,
      taskCode,
      taskName,
      taskWeight,
      deliverableId,
      deliverableCode,
      deliverableName,
      projectId: recProjectId,
      projectName,
      isCompatible,
      compatibilityLevelDiff: diff,
      compatibilityStatus,
      createdAt: record.created_at,
    });
  }

  // Sort newest first
  return enriched.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
