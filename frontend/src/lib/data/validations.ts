import validationsData from "@/db/validations.json";
import tasksData from "@/db/tasks.json";
import deliverablesData from "@/db/deliverables.json";
import jobsData from "@/db/jobs.json";
import usersData from "@/db/users.json";
import type { AttachmentRecord } from "@/lib/attachments";

export interface Validation {
  id: string;
  project_id?: string;
  job_code?: string;
  deliverable_code?: string;
  deliverable_name?: string;
  task_code?: string;
  task_name?: string;
  validator_name?: string;
  assignee_name?: string;
  task_id: string;
  status: "approved" | "pending" | "rejected" | string;
  validator_uid: string;
  revised_progress?: number | null;
  reason?: string | null;
  submitted_at: string;
  validated_at: string | null;
  modified_at: string;
}

export interface EnrichedValidation extends Validation {
  task_name: string;
  task_code: string;
  task_current_progress: number;
  task_status: string;
  deliverable_name: string;
  deliverable_code: string;
  job_title: string;
  job_code: string;
  project_id: string;
  assignee_id: string;
  assignee_name: string;
  validator_name: string;
  validator_email: string;
  isJobOverdue?: boolean;
  validation_no?: number | null;
  claim_id?: string | null;
  attachments?: AttachmentRecord[];
  claimHistory?: ValidationClaimHistoryItem[];
}

export interface ValidationClaimHistoryItem {
  id: string;
  claim_no?: number | null;
  claimed_progress: number;
  claimed_duration: number;
  description: string;
  proof_link?: string | null;
  assignee_name: string;
  created_at: string;
  attachments?: AttachmentRecord[];
}

/**
 * Returns all validations enriched with task, deliverable, job, assignee, and validator information.
 */
export function getEnrichedValidations(): EnrichedValidation[] {
  const tasksMap = new Map(tasksData.map((t) => [t.id, t]));
  const deliverablesMap = new Map(deliverablesData.map((d) => [d.id, d]));
  const jobsMap = new Map(jobsData.map((j) => [j.id, j]));
  const usersMap = new Map(usersData.map((u) => [u.id, u]));

  return (validationsData as Validation[]).map((v) => {
    const task = tasksMap.get(v.task_id);
    const deliverable = task ? deliverablesMap.get(task.deliverable_id) : undefined;
    const job = deliverable ? jobsMap.get(deliverable.job_id) : undefined;
    const assignee = task ? usersMap.get(task.assignee_uid) : undefined;
    const validator = usersMap.get(v.validator_uid) || (job ? usersMap.get(job.pic_uid) : undefined);

    const task_name = task?.name || v.task_name || "Unknown Task";
    const task_code = task?.task_code || v.task_code || "TASK";
    const deliverable_name = deliverable?.name || v.deliverable_name || "Unknown Deliverable";
    const deliverable_code = deliverable?.deliverable_code || v.deliverable_code || "OUT";
    const job_code = job?.job_code || v.job_code || "JOB";
    const job_title = job?.title || "Unknown Job";
    const project_id = job ? String(job.project_id) : (v.project_id ? String(v.project_id) : "");
    const assignee_name = assignee?.full_name || v.assignee_name || "Unassigned";
    const validator_name = validator?.full_name || v.validator_name || "Unknown Validator";

    return {
      ...v,
      revised_progress: v.revised_progress !== undefined ? v.revised_progress : null,
      reason: v.reason || null,
      task_name,
      task_code,
      task_current_progress: task ? task.progress : 0,
      task_status: task ? task.status : "Unknown",
      deliverable_name,
      deliverable_code,
      job_title,
      job_code,
      project_id,
      assignee_id: task ? task.assignee_uid : "",
      assignee_name,
      validator_name,
      validator_email: validator ? validator.email : "",
    };
  });
}

/**
 * Returns validations for a specific user (tasks assigned to / submitted by the user) within a project.
 */
export function getUserProjectValidations(projectId: string, userId: string): EnrichedValidation[] {
  const all = getEnrichedValidations();
  return all.filter(
    (v) =>
      String(v.project_id) === String(projectId) &&
      String(v.assignee_id) === String(userId)
  );
}

/**
 * Returns validations for tasks where the specified user is the Job PIC (validator).
 */
export function getValidatorProjectValidations(projectId: string, validatorUid: string): EnrichedValidation[] {
  const all = getEnrichedValidations();
  return all.filter(
    (v) =>
      String(v.project_id) === String(projectId) &&
      String(v.validator_uid) === String(validatorUid)
  );
}

/**
 * Returns all validations for a specific project.
 */
export function getProjectValidations(projectId: string): EnrichedValidation[] {
  const all = getEnrichedValidations();
  return all.filter((v) => String(v.project_id) === String(projectId));
}
