import claimsData from "@/db/claims.json";
import tasksData from "@/db/tasks.json";
import deliverablesData from "@/db/deliverables.json";
import jobsData from "@/db/jobs.json";
import usersData from "@/db/users.json";
import type { AttachmentRecord } from "@/lib/attachments";

export interface Claim {
  id: string;
  project_id?: string;
  job_code?: string;
  deliverable_code?: string;
  deliverable_name?: string;
  task_code?: string;
  task_name?: string;
  assignee_name?: string;
  task_id: string;
  claimed_progress: number;
  claimed_duration: number;
  description: string;
  status?: "pending" | "approved" | "rejected";
  claim_no?: number | null;
  proof_link?: string | null;
  attachments?: AttachmentRecord[];
  created_at: string;
  modified_at: string;
}

export interface EnrichedClaim extends Claim {
  status: "pending" | "approved" | "rejected";
  task_name: string;
  task_code: string;
  task_current_progress: number;
  task_status: string;
  task_weight: number;
  deliverable_name: string;
  deliverable_code: string;
  job_title: string;
  job_code: string;
  job_type: "quantitative" | "qualitative";
  project_id: string;
  assignee_id: string;
  assignee_name: string;
  assignee_email: string;
  assignee_skill_level: number;
  validator_id: string;
  validator_name: string;
  validator_email: string;
}

/**
 * Get all raw claims
 */
export function getAllClaims(): Claim[] {
  return claimsData as Claim[];
}

/**
 * Get all claims enriched with Task, Deliverable, Job, and User details
 */
export function getEnrichedClaims(): EnrichedClaim[] {
  const tasksMap = new Map(tasksData.map((t) => [t.id, t]));
  const deliverablesMap = new Map(deliverablesData.map((d) => [d.id, d]));
  const jobsMap = new Map(jobsData.map((j) => [j.id, j]));
  const usersMap = new Map(usersData.map((u) => [u.id, u]));

  return (claimsData as Claim[]).map((claim) => {
    const task = tasksMap.get(claim.task_id);
    const deliverable = task ? deliverablesMap.get(task.deliverable_id) : undefined;
    const job = deliverable ? jobsMap.get(deliverable.job_id) : undefined;
    const user = task ? usersMap.get(task.assignee_uid) : undefined;
    const validator = job ? usersMap.get(job.pic_uid) : undefined;

    const status: "pending" | "approved" | "rejected" =
      claim.status ||
      (task?.status === "Pending Review" || task?.status === "Pending Validation"
        ? "pending"
        : task?.status === "Completed"
          ? "approved"
          : "pending");

    const task_name = task?.name || claim.task_name || "Unknown Task";
    const task_code = task?.task_code || claim.task_code || "TASK-?";
    const deliverable_name = deliverable?.name || claim.deliverable_name || "Unknown Deliverable";
    const deliverable_code = deliverable?.deliverable_code || claim.deliverable_code || "DELIV-?";
    const job_title = job?.title || "Unknown Job";
    const job_code = job?.job_code || claim.job_code || "JOB-?";
    const project_id = job?.project_id || claim.project_id || "";
    const assignee_name = user?.full_name || claim.assignee_name || "Unknown User";

    return {
      ...claim,
      status,
      task_name,
      task_code,
      task_current_progress: task?.progress || 0,
      task_status: task?.status || "Unknown",
      task_weight: task?.weight || 0,
      deliverable_name,
      deliverable_code,
      job_title,
      job_code,
      job_type: (job?.type as "quantitative" | "qualitative") || "quantitative",
      project_id,
      assignee_id: user?.id || (task?.assignee_uid || ""),
      assignee_name,
      assignee_email: user?.email || "",
      assignee_skill_level: user?.skill_level || 1,
      validator_id: validator?.id || "",
      validator_name: validator?.full_name || "Unassigned",
      validator_email: validator?.email || "",
    };
  });
}

/**
 * Get claims for a specific project
 */
export function getProjectClaims(projectId: string): EnrichedClaim[] {
  return getEnrichedClaims().filter((c) => c.project_id === projectId);
}

/**
 * Get claims submitted by a specific user in a project
 */
export function getUserProjectClaims(projectId: string, userId: string): EnrichedClaim[] {
  return getEnrichedClaims().filter(
    (c) => c.project_id === projectId && c.assignee_id === userId
  );
}
