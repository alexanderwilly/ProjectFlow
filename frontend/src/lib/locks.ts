/**
 * Shared vocabulary for the project read-only locks.
 *
 * Locks cascade downwards — a lock at one level freezes every level beneath it —
 * and are cleared by the role one step above:
 *
 *   disabled         -> Admin re-enables the project
 *   project_overdue  -> Admin extends the project deadline
 *   job_overdue      -> Project Leader extends the job deadline
 *   task_overdue     -> Job PIC extends the task deadline
 *
 * The API is the authority (see assertProjectWritable / assertJobWritable /
 * assertTaskWritable in project_service.ts); everything here only decides how a
 * blocked button looks and what its tooltip says.
 */

export type LockReason =
  | "disabled"
  | "project_overdue"
  | "job_overdue"
  | "task_overdue";

export interface ProjectLock {
  isDisabled: boolean;
  isOverdue: boolean;
  isReadOnly: boolean;
  endDate: string | null;
  reason: LockReason | null;
}

export const EMPTY_LOCK: ProjectLock = {
  isDisabled: false,
  isOverdue: false,
  isReadOnly: false,
  endDate: null,
  reason: null,
};

/** Tooltip for a button that a lock has disabled. */
export function lockTooltip(reason: LockReason): string {
  switch (reason) {
    case "disabled":
      return "This project is disabled — ask the project leader or an administrator to re-enable it.";
    case "project_overdue":
      return "This project passed its deadline — ask the project leader or an administrator to extend it.";
    case "job_overdue":
      return "This job passed its deadline — ask the project leader to extend it.";
    case "task_overdue":
      return "This task passed its deadline — ask the job PIC to extend it.";
  }
}

/**
 * Picks the tooltip for a button whose availability depends on several levels.
 * Higher levels win, matching the backend's precedence order.
 */
export function resolveLockReason(
  lock: ProjectLock | null | undefined,
  opts: { jobOverdue?: boolean; taskOverdue?: boolean } = {}
): LockReason | null {
  if (lock?.isDisabled) return "disabled";
  if (lock?.isOverdue) return "project_overdue";
  if (opts.jobOverdue) return "job_overdue";
  if (opts.taskOverdue) return "task_overdue";
  return null;
}

/** Headline shown in the read-only banner at the top of a locked project. */
export function lockBannerText(lock: ProjectLock): {
  title: string;
  detail: string;
} {
  if (lock.isDisabled) {
    return {
      title: "This project is disabled",
      detail:
        "Everything is view-only. The project leader or an administrator can re-enable it from Edit Project Details.",
    };
  }

  return {
    title: `This project passed its deadline${lock.endDate ? ` on ${lock.endDate}` : ""}`,
    detail:
      "Everything is view-only. The project leader or an administrator must extend the project deadline before work can continue.",
  };
}
