/**
 * Project change log types.
 *
 * Each row arrives from the API fully rendered — change_log_text already names
 * the job, deliverable, task and people involved — so there is nothing to join
 * or enrich on the client. That is deliberate: an entry for a deleted job still
 * reads correctly because nothing about it is looked up at display time.
 */

/** Mirrors public.log_type_enum. */
export type LogType =
  | "job_created"
  | "job_updated"
  | "job_deleted"
  | "deliverable_created"
  | "deliverable_updated"
  | "deliverable_deleted"
  | "task_created"
  | "task_updated"
  | "task_deleted"
  | "pic_assigned"
  | "task_assigned";

export interface ChangeLogEntry {
  logId: string;
  transactionNumber: number;
  logType: LogType;
  changeLogText: string;
  /** Only edits (and the reallocations made inside them) carry one. */
  reason: string | null;
  actorName: string;
  createdAt: string;
}

/** The tab groups shown above the table. */
export type LogCategory = "all" | "job" | "deliverable" | "task" | "assignment";

const CATEGORY_MEMBERS: Record<Exclude<LogCategory, "all">, LogType[]> = {
  job: ["job_created", "job_updated", "job_deleted"],
  deliverable: ["deliverable_created", "deliverable_updated", "deliverable_deleted"],
  task: ["task_created", "task_updated", "task_deleted"],
  assignment: ["pic_assigned", "task_assigned"],
};

export function isInCategory(logType: LogType, category: LogCategory): boolean {
  if (category === "all") return true;
  return CATEGORY_MEMBERS[category].includes(logType);
}

/** Short label for the TYPE badge. */
export const LOG_TYPE_LABEL: Record<LogType, string> = {
  job_created: "Job Created",
  job_updated: "Job Updated",
  job_deleted: "Job Deleted",
  deliverable_created: "Deliverable Created",
  deliverable_updated: "Deliverable Updated",
  deliverable_deleted: "Deliverable Deleted",
  task_created: "Task Created",
  task_updated: "Task Updated",
  task_deleted: "Task Deleted",
  pic_assigned: "PIC Assigned",
  task_assigned: "Task Assigned",
};

/** Which badge colour a log type gets: created, updated, deleted or assignment. */
export function logTypeTone(
  logType: LogType
): "created" | "updated" | "deleted" | "assigned" {
  if (logType.endsWith("_created")) return "created";
  if (logType.endsWith("_updated")) return "updated";
  if (logType.endsWith("_deleted")) return "deleted";
  return "assigned";
}
