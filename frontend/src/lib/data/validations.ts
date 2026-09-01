import validationsData from "@/db/validations.json";
import tasksData from "@/db/tasks.json";
import deliverablesData from "@/db/deliverables.json";
import jobsData from "@/db/jobs.json";
import usersData from "@/db/users.json";

export interface Validation {
  id: string;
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

    return {
      ...v,
      revised_progress: v.revised_progress !== undefined ? v.revised_progress : null,
      reason: v.reason || null,
      task_name: task ? task.name : "Unknown Task",
      task_code: task ? task.task_code : "TASK",
      task_current_progress: task ? task.progress : 0,
      task_status: task ? task.status : "Unknown",
      deliverable_name: deliverable ? deliverable.name : "Unknown Deliverable",
      deliverable_code: deliverable ? deliverable.deliverable_code : "OUT",
      job_title: job ? job.title : "Unknown Job",
      job_code: job ? job.job_code : "JOB",
      project_id: job ? String(job.project_id) : "",
      assignee_id: task ? task.assignee_uid : "",
      assignee_name: assignee ? assignee.full_name : "Unassigned",
      validator_name: validator ? validator.full_name : "Unknown Validator",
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
