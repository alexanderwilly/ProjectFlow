import validationsData from "@/db/validations.json";
import tasksData from "@/db/tasks.json";
import deliverablesData from "@/db/deliverables.json";
import jobsData from "@/db/jobs.json";
import usersData from "@/db/users.json";

export interface Validation {
  id: string;
  task_id: string;
  status: "approved" | "pending" | "rejected";
  validator_uid: string;
  submitted_at: string;
  validated_at: string | null;
  modified_at: string;
}

export interface EnrichedValidation extends Validation {
  task_name: string;
  task_code: string;
  task_current_progress: number;
  task_status: string;
  task_weight: number;
  deliverable_name: string;
  deliverable_code: string;
  job_title: string;
  job_code: string;
  project_id: string;
  assignee_id: string;
  assignee_name: string;
  assignee_email: string;
  validator_name: string;
  validator_email: string;
}

/**
 * Get all raw validation logs
 */
export function getAllValidations(): Validation[] {
  return validationsData as Validation[];
}

/**
 * Get all validations enriched with Task, Deliverable, Job, Assignee, and Validator details
 */
export function getEnrichedValidations(): EnrichedValidation[] {
  const tasksMap = new Map(tasksData.map((t) => [t.id, t]));
  const deliverablesMap = new Map(deliverablesData.map((d) => [d.id, d]));
  const jobsMap = new Map(jobsData.map((j) => [j.id, j]));
  const usersMap = new Map(usersData.map((u) => [u.id, u]));

  return (validationsData as Validation[]).map((validation) => {
    const task = tasksMap.get(validation.task_id);
    const deliverable = task ? deliverablesMap.get(task.deliverable_id) : undefined;
    const job = deliverable ? jobsMap.get(deliverable.job_id) : undefined;
    const assignee = task ? usersMap.get(task.assignee_uid) : undefined;
    const validator = usersMap.get(validation.validator_uid) || (job ? usersMap.get(job.pic_uid) : undefined);

    return {
      ...validation,
      task_name: task?.name || "Unknown Task",
      task_code: task?.task_code || "TASK-?",
      task_current_progress: task?.progress || 0,
      task_status: task?.status || "Unknown",
      task_weight: task?.weight || 0,
      deliverable_name: deliverable?.name || "Unknown Deliverable",
      deliverable_code: deliverable?.deliverable_code || "DELIV-?",
      job_title: job?.title || "Unknown Job",
      job_code: job?.job_code || "JOB-?",
      project_id: job?.project_id || "",
      assignee_id: assignee?.id || "",
      assignee_name: assignee?.full_name || "Unknown Assignee",
      assignee_email: assignee?.email || "",
      validator_name: validator?.full_name || "Unassigned",
      validator_email: validator?.email || "",
    };
  });
}

/**
 * Get validations for a specific project
 */
export function getProjectValidations(projectId: string): EnrichedValidation[] {
  return getEnrichedValidations().filter((v) => v.project_id === projectId);
}
