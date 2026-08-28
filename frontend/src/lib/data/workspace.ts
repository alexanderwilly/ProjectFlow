import jobsData from "@/db/jobs.json";
import deliverablesData from "@/db/deliverables.json";
import tasksData from "@/db/tasks.json";
import subtasksData from "@/db/subtasks.json";
import projectsData from "@/db/projects.json";
import { Subtask, Task, Deliverable, Job } from "./jobs";

export interface WorkspaceSubtask {
  id: string;
  task_id: string;
  name: string;
  is_completed: boolean;
  created_at: string;
  modified_at: string;
}

export interface WorkspaceTask {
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
  subtasks: WorkspaceSubtask[];
}

export interface WorkspaceDeliverable {
  id: string;
  job_id: string;
  deliverable_code: string;
  name: string;
  created_at: string;
  modified_at: string;
  tasks: WorkspaceTask[];
}

export interface WorkspaceJob {
  id: string;
  project_id: string;
  job_code: string;
  title: string;
  type: "quantitative" | "qualitative";
  created_at: string;
  modified_at: string;
  deliverables: WorkspaceDeliverable[];
}

export interface UserWorkspaceData {
  projectName: string;
  jobs: WorkspaceJob[];
  totalTasks: number;
  totalSubtasks: number;
  completedSubtasks: number;
}

/**
 * Returns a 4-layer hierarchy (Job -> Deliverable -> Task -> Subtask)
 * containing only tasks allocated to the given userId in the given projectId.
 */
export function getUserWorkspaceHierarchy(
  projectId: string,
  userId: string
): UserWorkspaceData {
  const project = projectsData.find((p) => p.id === projectId);
  const projectName = project ? project.name : `Project ${projectId}`;

  // Find all tasks assigned to the user
  const userTasks = (tasksData as Task[]).filter(
    (t) => t.assignee_uid === userId
  );

  // Group subtasks by task_id
  const subtasksByTaskId: Record<string, WorkspaceSubtask[]> = {};
  (subtasksData as Subtask[]).forEach((st) => {
    if (!subtasksByTaskId[st.task_id]) {
      subtasksByTaskId[st.task_id] = [];
    }
    subtasksByTaskId[st.task_id].push({ ...st });
  });

  // Find all deliverables that contain at least one task assigned to this user
  const relevantDeliverableIds = new Set(userTasks.map((t) => t.deliverable_id));
  const relevantDeliverables = (deliverablesData as Deliverable[]).filter((d) =>
    relevantDeliverableIds.has(d.id)
  );

  // Find all jobs for this project that contain at least one relevant deliverable
  const relevantJobIds = new Set(relevantDeliverables.map((d) => d.job_id));
  const projectJobs = (jobsData as Job[]).filter(
    (j) => j.project_id === projectId && relevantJobIds.has(j.id)
  );

  let totalTasks = 0;
  let totalSubtasks = 0;
  let completedSubtasks = 0;

  // Build the nested hierarchy
  const jobs: WorkspaceJob[] = projectJobs.map((job) => {
    // Deliverables for this job
    const deliverables: WorkspaceDeliverable[] = relevantDeliverables
      .filter((d) => d.job_id === job.id)
      .map((d) => {
        // User tasks for this deliverable
        const tasks: WorkspaceTask[] = userTasks
          .filter((t) => t.deliverable_id === d.id)
          .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
          .map((t) => {
            const subtasks = subtasksByTaskId[t.id] || [];
            totalTasks += 1;
            totalSubtasks += subtasks.length;
            completedSubtasks += subtasks.filter((st) => st.is_completed).length;

            return {
              ...t,
              subtasks,
            };
          });

        return {
          id: d.id,
          job_id: d.job_id,
          deliverable_code: d.deliverable_code,
          name: d.name,
          created_at: d.created_at,
          modified_at: d.modified_at,
          tasks,
        };
      })
      .filter((d) => d.tasks.length > 0);

    return {
      id: job.id,
      project_id: job.project_id,
      job_code: job.job_code,
      title: job.title,
      type: job.type || "quantitative",
      created_at: job.created_at,
      modified_at: job.modified_at,
      deliverables,
    };
  }).filter((j) => j.deliverables.length > 0);

  return {
    projectName,
    jobs,
    totalTasks,
    totalSubtasks,
    completedSubtasks,
  };
}
