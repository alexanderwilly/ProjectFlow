"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  Briefcase,
  Layers,
  CheckSquare,
  Calendar,
  ChevronRight,
  Pencil,
  Trash2,
  Check,
  X,
  ListTodo,
  PlusCircle,
  Send,
} from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import SubmitClaimModal, { SubmitClaimPayload } from "@/components/SubmitClaimModal";
import { uploadClaimAttachments } from "@/lib/attachments";
import { useProjectLock } from "@/contexts/ProjectLockContext";
import { lockTooltip, resolveLockReason } from "@/lib/locks";
import styles from "./tasks.module.css";
import { NAME_MAX_LENGTH } from "@/lib/forms";

export interface WorkspaceSubtask {
  id: string;
  task_id: string;
  name: string;
  is_completed: boolean;
  created_at?: string;
  modified_at?: string;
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
  status: string;
  assignee_uid: string;
  created_at?: string;
  modified_at?: string;
  hasClaimToday?: boolean;
  isOverdue?: boolean;
  subtasks: WorkspaceSubtask[];
}

export interface WorkspaceDeliverable {
  id: string;
  job_id: string;
  deliverable_code: string;
  name: string;
  created_at?: string;
  modified_at?: string;
  tasks: WorkspaceTask[];
}

export interface WorkspaceJob {
  id: string;
  project_id: string;
  job_code: string;
  title: string;
  type: "quantitative" | "qualitative";
  end_date?: string;
  isOverdue?: boolean;
  created_at?: string;
  modified_at?: string;
  deliverables: WorkspaceDeliverable[];
}

export interface UserWorkspaceData {
  projectName: string;
  currentUser: {
    id: string;
    full_name: string;
    email: string;
  };
  jobs: WorkspaceJob[];
  totalTasks: number;
  totalSubtasks: number;
  completedSubtasks: number;
}

export default function MyTasksWorkspacePage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Claims and subtask edits are the assignee's writes, so they freeze under the
  // task's own deadline and under every deadline above it.
  const lock = useProjectLock();

  // Data fetching states
  const [workspaceData, setWorkspaceData] = useState<UserWorkspaceData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Local state for interactive subtasks
  const [subtasksState, setSubtasksState] = useState<
    Record<string, { name: string; is_completed: boolean }>
  >({});

  // Collapsible tree nodes states
  const [collapsedJobs, setCollapsedJobs] = useState<Record<string, boolean>>({});
  const [collapsedDeliverables, setCollapsedDeliverables] = useState<Record<string, boolean>>({});
  const [collapsedTasks, setCollapsedTasks] = useState<Record<string, boolean>>({});

  // Adding new subtask state
  const [addingSubtaskTaskId, setAddingSubtaskTaskId] = useState<string | null>(null);
  const [newSubtaskName, setNewSubtaskName] = useState("");

  // Inline editing state for subtasks
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [editingSubtaskName, setEditingSubtaskName] = useState("");

  // Claim modal state
  const [claimModalState, setClaimModalState] = useState<{
    isOpen: boolean;
    task: WorkspaceTask | null;
    currentProgress: number;
    deliverableName?: string;
  }>({
    isOpen: false,
    task: null,
    currentProgress: 0,
  });

  // Fetch workspace hierarchy from backend database
  const fetchWorkspaceTasks = useCallback(async () => {
    if (!projectId) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/projects/${projectId}/workspace/tasks`);
      const data: UserWorkspaceData = res.data?.data;
      setWorkspaceData(data);

      // Initialize subtasks state and default collapsed tasks
      const stateMap: Record<string, { name: string; is_completed: boolean }> = {};
      const initialCollapsedTasks: Record<string, boolean> = {};

      data.jobs.forEach((job) => {
        job.deliverables.forEach((deliv) => {
          deliv.tasks.forEach((task) => {
            if (task.status === "Completed") {
              initialCollapsedTasks[task.id] = true;
            }
            task.subtasks.forEach((st) => {
              stateMap[st.id] = {
                name: st.name,
                is_completed: st.is_completed,
              };
            });
          });
        });
      });

      setSubtasksState(stateMap);
      setCollapsedTasks(initialCollapsedTasks);
    } catch (err: any) {
      console.error("Failed to fetch workspace tasks:", err);
      const msg = err.response?.data?.message || "Failed to load workspace tasks.";
      setError(msg);
      if (err.response?.status === 403) {
        toast.error("Access forbidden. You are not enrolled in this project.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchWorkspaceTasks();
  }, [fetchWorkspaceTasks]);

  // Toggle handlers for tree collapse / expand
  const toggleJob = (id: string) => {
    setCollapsedJobs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleDeliverable = (id: string) => {
    setCollapsedDeliverables((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleTask = (id: string) => {
    setCollapsedTasks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Toggle Subtask Completion
  const handleToggleSubtask = async (taskId: string, stId: string) => {
    const current = subtasksState[stId];
    if (!current) return;
    const nextCompleted = !current.is_completed;

    // Optimistic state update
    setSubtasksState((prev) => ({
      ...prev,
      [stId]: {
        ...current,
        is_completed: nextCompleted,
      },
    }));

    setWorkspaceData((old) => {
      if (!old) return old;
      return {
        ...old,
        jobs: old.jobs.map((job) => ({
          ...job,
          deliverables: job.deliverables.map((deliv) => ({
            ...deliv,
            tasks: deliv.tasks.map((t) => {
              if (t.id !== taskId) return t;
              return {
                ...t,
                subtasks: t.subtasks.map((st) =>
                  st.id === stId ? { ...st, is_completed: nextCompleted } : st
                ),
              };
            }),
          })),
        })),
      };
    });

    try {
      await api.patch(`/projects/${projectId}/tasks/${taskId}/subtasks/${stId}`, {
        is_completed: nextCompleted,
      });
    } catch (err: any) {
      console.error("Failed to toggle subtask:", err);
      toast.error(err.response?.data?.message || "Failed to update subtask.");
      // Rollback on failure
      setSubtasksState((prev) => ({
        ...prev,
        [stId]: current,
      }));
      setWorkspaceData((old) => {
        if (!old) return old;
        return {
          ...old,
          jobs: old.jobs.map((job) => ({
            ...job,
            deliverables: job.deliverables.map((deliv) => ({
              ...deliv,
              tasks: deliv.tasks.map((t) => {
                if (t.id !== taskId) return t;
                return {
                  ...t,
                  subtasks: t.subtasks.map((st) =>
                    st.id === stId ? { ...st, is_completed: current.is_completed } : st
                  ),
                };
              }),
            })),
          })),
        };
      });
    }
  };

  // Start Inline Editing Subtask Name
  const handleStartEditSubtask = (stId: string, currentName: string) => {
    setAddingSubtaskTaskId(null);
    setNewSubtaskName("");
    setEditingSubtaskId(stId);
    setEditingSubtaskName(currentName);
  };

  // Save Inline Editing Subtask Name
  const handleSaveEditSubtask = async (taskId: string, stId: string) => {
    if (!editingSubtaskName.trim()) {
      toast.error("Subtask name cannot be empty.");
      return;
    }

    const trimmed = editingSubtaskName.trim();

    try {
      const res = await api.patch(`/projects/${projectId}/tasks/${taskId}/subtasks/${stId}`, {
        name: trimmed,
      });

      const updatedSt = res.data?.data;
      setSubtasksState((old) => ({
        ...old,
        [stId]: {
          ...(old[stId] || { is_completed: false }),
          name: updatedSt?.name || trimmed,
        },
      }));

      // Update in workspaceData
      setWorkspaceData((old) => {
        if (!old) return old;
        return {
          ...old,
          jobs: old.jobs.map((job) => ({
            ...job,
            deliverables: job.deliverables.map((deliv) => ({
              ...deliv,
              tasks: deliv.tasks.map((task) => {
                if (task.id !== taskId) return task;
                return {
                  ...task,
                  subtasks: task.subtasks.map((st) =>
                    st.id === stId ? { ...st, name: trimmed } : st
                  ),
                };
              }),
            })),
          })),
        };
      });

      toast.success("Subtask updated successfully!");
      setEditingSubtaskId(null);
      setEditingSubtaskName("");
    } catch (err: any) {
      console.error("Failed to update subtask:", err);
      toast.error(err.response?.data?.message || "Failed to update subtask.");
    }
  };

  // Cancel Inline Editing Subtask Name
  const handleCancelEditSubtask = () => {
    setEditingSubtaskId(null);
    setEditingSubtaskName("");
  };

  // Start Adding New Subtask
  const handleStartAddSubtask = (taskId: string) => {
    setEditingSubtaskId(null);
    setEditingSubtaskName("");
    setAddingSubtaskTaskId(taskId);
    setNewSubtaskName("");
  };

  // Save New Subtask
  const handleSaveNewSubtask = async (taskId: string) => {
    if (!newSubtaskName.trim()) {
      toast.error("Subtask name cannot be empty.");
      return;
    }

    const trimmed = newSubtaskName.trim();

    try {
      const res = await api.post(`/projects/${projectId}/tasks/${taskId}/subtasks`, {
        name: trimmed,
      });

      const newSubtask: WorkspaceSubtask = res.data?.data;

      // Update workspaceData
      setWorkspaceData((old) => {
        if (!old) return old;
        return {
          ...old,
          jobs: old.jobs.map((job) => ({
            ...job,
            deliverables: job.deliverables.map((deliv) => ({
              ...deliv,
              tasks: deliv.tasks.map((task) => {
                if (task.id !== taskId) return task;
                return {
                  ...task,
                  subtasks: [...task.subtasks, newSubtask],
                };
              }),
            })),
          })),
        };
      });

      setSubtasksState((prev) => ({
        ...prev,
        [newSubtask.id]: {
          name: newSubtask.name,
          is_completed: false,
        },
      }));

      toast.success("Subtask added successfully!");
      setAddingSubtaskTaskId(null);
      setNewSubtaskName("");
    } catch (err: any) {
      console.error("Failed to add subtask:", err);
      toast.error(err.response?.data?.message || "Failed to add subtask.");
    }
  };

  // Cancel Adding New Subtask
  const handleCancelNewSubtask = () => {
    setAddingSubtaskTaskId(null);
    setNewSubtaskName("");
  };

  // Delete Subtask
  const handleDeleteSubtask = async (taskId: string, subtaskId: string) => {
    try {
      await api.delete(`/projects/${projectId}/tasks/${taskId}/subtasks/${subtaskId}`);

      setWorkspaceData((old) => {
        if (!old) return old;
        return {
          ...old,
          jobs: old.jobs.map((job) => ({
            ...job,
            deliverables: job.deliverables.map((deliv) => ({
              ...deliv,
              tasks: deliv.tasks.map((task) => {
                if (task.id !== taskId) return task;
                return {
                  ...task,
                  subtasks: task.subtasks.filter((st) => st.id !== subtaskId),
                };
              }),
            })),
          })),
        };
      });

      setSubtasksState((prev) => {
        const next = { ...prev };
        delete next[subtaskId];
        return next;
      });

      toast.success("Subtask removed successfully!");
    } catch (err: any) {
      console.error("Failed to delete subtask:", err);
      toast.error(err.response?.data?.message || "Failed to delete subtask.");
    }
  };

  // Open Claim Modal
  const handleOpenClaimModal = (
    task: WorkspaceTask,
    currentProgress: number,
    deliverableName?: string,
    effectiveClaimedProgress?: number
  ) => {
    setClaimModalState({
      isOpen: true,
      task: {
        ...task,
        progress: effectiveClaimedProgress ?? task.progress,
      },
      currentProgress,
      deliverableName,
    });
  };

  // Close Claim Modal
  const handleCloseClaimModal = () => {
    setClaimModalState({
      isOpen: false,
      task: null,
      currentProgress: 0,
      deliverableName: undefined,
    });
  };

  // Handle Submit Claim
  const handleSubmitClaim = async ({
    taskId,
    durationMinutes,
    description,
    proofLink,
    files,
  }: SubmitClaimPayload) => {
    try {
      const isHundredClaim = (claimModalState.currentProgress >= 100);

      const { claim_no, attachments } = await uploadClaimAttachments(projectId, taskId, files);

      const res = await api.post(`/projects/${projectId}/tasks/${taskId}/claims`, {
        durationMinutes,
        description,
        claimed_progress: claimModalState.currentProgress,
        proof_link: proofLink,
        claim_no,
        attachments,
      });

      const updatedTaskData = res.data?.data?.task;

      setWorkspaceData((old) => {
        if (!old) return old;
        return {
          ...old,
          jobs: old.jobs.map((job) => ({
            ...job,
            deliverables: job.deliverables.map((deliv) => ({
              ...deliv,
              tasks: deliv.tasks.map((task) => {
                if (task.id !== taskId) return task;
                const nextStatus =
                  updatedTaskData?.status ||
                  (isHundredClaim
                    ? "Pending Validation"
                    : task.status === "Pending Start"
                      ? "In Progress"
                      : task.status);
                const nextProgress =
                  updatedTaskData?.progress ??
                  (isHundredClaim ? 100 : task.progress);

                return {
                  ...task,
                  status: nextStatus,
                  progress: nextProgress,
                  hasClaimToday: true,
                };
              }),
            })),
          })),
        };
      });

      toast.success("Claim submitted successfully!");
      handleCloseClaimModal();
    } catch (err: any) {
      console.error("Failed to submit claim:", err);
      toast.error(err.response?.data?.message || err.message || "Failed to submit claim.");
    }
  };

  // Format date helper
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // Status CSS class helper
  const getStatusClass = (status: string) => {
    switch (status) {
      case "Completed":
        return styles.statusCompleted;
      case "In Progress":
        return styles.statusInProgress;
      case "Pending Validation":
      case "Pending Review":
        return styles.statusPendingValidation;
      case "Pending Start":
      default:
        return styles.statusPendingStart;
    }
  };

  // 1. Loading State
  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading allocated tasks...</p>
          <p className={styles.loadingSubtext}>Fetching 4-layer job hierarchy and subtasks from database</p>
        </div>
      </div>
    );
  }

  // 2. Error / Missing State
  if (error || !workspaceData) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIconWrapper}>
            <ListTodo size={28} />
          </div>
          <h2 className={styles.emptyTitle}>Workspace Unavailable</h2>
          <p className={styles.emptyText}>
            {error || "Unable to locate project workspace. Please check your project access or return to Dashboard."}
          </p>
        </div>
      </div>
    );
  }

  const jobs = workspaceData.jobs;

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <ListTodo size={26} color="#0d6efd" />
            <span>My Tasks Workspace</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Showing 4-layer job hierarchy and allocated tasks for <strong>{workspaceData.currentUser.full_name}</strong> in {workspaceData.projectName}
          </p>
        </div>
      </div>

      {/* Tree Hierarchy Section */}
      {jobs.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIconWrapper}>
            <CheckSquare size={28} />
          </div>
          <h2 className={styles.emptyTitle}>No Tasks Allocated</h2>
          <p className={styles.emptyText}>
            You do not have any tasks allocated to you in {workspaceData.projectName}.
          </p>
        </div>
      ) : (
        <div className={styles.treeWrapper}>
          <div className={styles.treeContainer}>
            {jobs.map((job) => {
              const isJobCollapsed = !!collapsedJobs[job.id];
              const jobTypeDisplay = job.type
                ? job.type.charAt(0).toUpperCase() + job.type.slice(1)
                : "Quantitative";

              return (
                <div key={job.id} className={styles.jobCard}>
                  {/* Layer 1: Job Header */}
                  <div
                    className={styles.jobHeader}
                    onClick={() => toggleJob(job.id)}
                    title={isJobCollapsed ? "Click to expand Job" : "Click to collapse Job"}
                  >
                    <div className={styles.jobHeaderLeft}>
                      <ChevronRight
                        size={18}
                        className={`${styles.chevronIcon} ${!isJobCollapsed ? styles.chevronExpanded : ""
                          }`}
                      />
                      <Briefcase size={17} color="#38bdf8" />
                      <span className={styles.jobCodePill}>{job.job_code}</span>
                      <span className={styles.jobTitle}>{job.title}</span>
                    </div>

                    <div className={styles.jobHeaderRight}>
                      <span
                        className={`${styles.jobTypePill} ${job.type === "qualitative"
                            ? styles.jobTypeQualitative
                            : styles.jobTypeQuantitative
                          }`}
                      >
                        {jobTypeDisplay}
                      </span>
                      <span className={styles.jobBadge}>
                        {job.deliverables.length} {job.deliverables.length === 1 ? "Deliverable" : "Deliverables"}
                      </span>
                    </div>
                  </div>

                  {/* Layer 2: Deliverables List */}
                  {!isJobCollapsed && (
                    <div className={styles.deliverablesList}>
                      {job.deliverables.map((deliv) => {
                        const isDelivCollapsed = !!collapsedDeliverables[deliv.id];

                        return (
                          <div key={deliv.id} className={styles.deliverableCard}>
                            {/* Deliverable Header */}
                            <div
                              className={styles.deliverableHeader}
                              onClick={() => toggleDeliverable(deliv.id)}
                              title={
                                isDelivCollapsed
                                  ? "Click to expand Deliverable"
                                  : "Click to collapse Deliverable"
                              }
                            >
                              <div className={styles.deliverableHeaderLeft}>
                                <ChevronRight
                                  size={17}
                                  className={`${styles.chevronIcon} ${!isDelivCollapsed ? styles.chevronExpanded : ""
                                    }`}
                                />
                                <Layers size={16} />
                                <span className={styles.deliverableCodePill}>
                                  {deliv.deliverable_code}
                                </span>
                                <span className={styles.deliverableTitle}>{deliv.name}</span>
                              </div>

                              <span className={styles.deliverableBadge}>
                                {deliv.tasks.length} {deliv.tasks.length === 1 ? "Task" : "Tasks"}
                              </span>
                            </div>

                            {/* Layer 3: Tasks List */}
                            {!isDelivCollapsed && (
                              <div className={styles.tasksList}>
                                {deliv.tasks.map((task) => {
                                  const isTaskCollapsed = !!collapsedTasks[task.id];
                                  const taskSubtasks = task.subtasks || [];
                                  const isAddingThisTask = addingSubtaskTaskId === task.id;

                                  // Dynamically calculate Current Progress from subtask checkmarks
                                  const totalCount = taskSubtasks.length;
                                  const completedCount = taskSubtasks.filter(
                                    (st) => (subtasksState[st.id]?.is_completed ?? st.is_completed)
                                  ).length;
                                  const currentProgress =
                                    totalCount > 0
                                      ? Math.round((completedCount / totalCount) * 100)
                                      : 0;

                                  const effectiveStatus =
                                    task.status === "Pending Review" ? "Pending Validation" : task.status;
                                  const isTaskCompleted = effectiveStatus === "Completed";
                                  const taskLockReason = resolveLockReason(lock, {
                                    jobOverdue: !!job.isOverdue,
                                    taskOverdue: !!task.isOverdue,
                                  });
                                  const isChecklistDisabled =
                                    isTaskCompleted ||
                                    effectiveStatus === "Pending Validation" ||
                                    effectiveStatus === "Pending Review" ||
                                    !!taskLockReason;
                                  const disabledChecklistTooltip =
                                    taskLockReason
                                      ? lockTooltip(taskLockReason)
                                      : isTaskCompleted
                                        ? "Task is completed"
                                        : "Task is pending validation";
                                  const effectiveClaimedProgress = task.progress;
                                  const hasClaimToday = Boolean(task.hasClaimToday);
                                  const hasNoSubtasks = totalCount === 0;
                                  const isClaimDisabled =
                                    isTaskCompleted ||
                                    effectiveStatus === "Pending Validation" ||
                                    effectiveStatus === "Pending Review" ||
                                    hasClaimToday ||
                                    hasNoSubtasks ||
                                    !!taskLockReason;

                                  return (
                                    <div key={task.id} className={styles.taskCard}>
                                      {/* Task Header */}
                                      <div
                                        className={`${styles.taskHeader} ${!isTaskCollapsed ? styles.taskHeaderExpanded : ""
                                          }`}
                                        onClick={() => toggleTask(task.id)}
                                        title={
                                          isTaskCollapsed
                                            ? "Click to view task details and subtasks"
                                            : "Click to collapse task"
                                        }
                                      >
                                        <div className={styles.taskHeaderLeft}>
                                          <ChevronRight
                                            size={16}
                                            className={`${styles.chevronIcon} ${!isTaskCollapsed ? styles.chevronExpanded : ""
                                              }`}
                                          />
                                          <span className={styles.taskCodePill}>
                                            {task.task_code}
                                          </span>
                                          <span className={styles.taskTitle}>{task.name}</span>
                                          <span
                                            className={`${styles.statusBadge} ${getStatusClass(
                                              effectiveStatus
                                            )}`}
                                          >
                                            {effectiveStatus}
                                          </span>
                                        </div>

                                        <div className={styles.taskHeaderRight}>
                                          <button
                                            type="button"
                                            className={`${styles.btnSubmitClaim} ${taskLockReason ? "lockedAction" : ""}`}
                                            disabled={isClaimDisabled}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleOpenClaimModal(
                                                task,
                                                currentProgress,
                                                deliv.name,
                                                effectiveClaimedProgress
                                              );
                                            }}
                                            title={
                                              taskLockReason
                                                ? lockTooltip(taskLockReason)
                                                : hasNoSubtasks
                                                  ? "Cannot submit claim: no subtasks defined"
                                                  : hasClaimToday
                                                    ? "Claim has already been submitted for this task today"
                                                    : isTaskCompleted
                                                      ? "Task is completed"
                                                      : effectiveStatus === "Pending Validation" ||
                                                        effectiveStatus === "Pending Review"
                                                        ? "Task is currently pending validation"
                                                        : "Submit progress claim for this task"
                                            }
                                          >
                                            <Send size={12} />
                                            <span>{hasClaimToday ? "Claim Submitted" : "Submit Claim"}</span>
                                          </button>
                                        </div>
                                      </div>

                                      {/* Layer 4: Task Body (Details Card & Subtasks List) */}
                                      {!isTaskCollapsed && (
                                        <>
                                          {/* Task Details Card */}
                                          <div className={styles.taskDetailsCard}>
                                            <div className={styles.taskDetailsRow}>
                                              <span className={styles.taskDetailsLabel}>Task Duration:</span>
                                              <span className={styles.taskDetailsValue}>
                                                <Calendar size={14} color="#64748b" />
                                                {formatDate(task.start_date)} - {formatDate(task.end_date)}
                                              </span>
                                            </div>

                                            <div className={styles.taskDetailsRow}>
                                              <span className={styles.taskDetailsLabel}>Task Weight:</span>
                                              <span className={styles.taskDetailsValue}>
                                                <span className={styles.weightBadge}>{task.weight}</span>
                                              </span>
                                            </div>

                                            <div className={styles.taskDetailsDivider} />

                                            <div className={styles.taskDetailsRow}>
                                              <span className={styles.taskDetailsLabel}>Claimed Progress:</span>
                                              <span className={styles.taskDetailsValue}>
                                                <span className={styles.claimedProgressBadge}>
                                                  {effectiveClaimedProgress}%
                                                </span>
                                              </span>
                                            </div>

                                            <div className={styles.taskDetailsRow}>
                                              <span className={styles.taskDetailsLabel}>Current Progress:</span>
                                              <span className={styles.taskDetailsValue}>
                                                <span className={styles.currentProgressBadge}>{currentProgress}%</span>
                                              </span>
                                            </div>
                                          </div>

                                          {/* Subtasks List */}
                                          <div className={styles.subtasksContainer}>
                                            <div className={styles.subtasksHeader}>
                                              <span>Subtasks Checklist ({taskSubtasks.length})</span>
                                            </div>

                                            {taskSubtasks.length === 0 && !isAddingThisTask ? (
                                              <div className={styles.emptySubtasks}>
                                                No subtasks defined for this task.
                                              </div>
                                            ) : (
                                              taskSubtasks.map((st) => {
                                                const currentSubtask = subtasksState[st.id] || {
                                                  name: st.name,
                                                  is_completed: st.is_completed,
                                                };
                                                const isEditing = editingSubtaskId === st.id;

                                                return (
                                                  <div
                                                    key={st.id}
                                                    className={`${styles.subtaskRow} ${currentSubtask.is_completed
                                                        ? styles.subtaskRowCompleted
                                                        : ""
                                                      }`}
                                                  >
                                                    <div className={styles.subtaskLeft}>
                                                      {!isEditing && (
                                                        <input
                                                          type="checkbox"
                                                          className={styles.checkboxCustom}
                                                          checked={currentSubtask.is_completed}
                                                          disabled={isChecklistDisabled}
                                                          onChange={() =>
                                                            !isChecklistDisabled &&
                                                            handleToggleSubtask(task.id, st.id)
                                                          }
                                                          title={
                                                            isChecklistDisabled
                                                              ? disabledChecklistTooltip
                                                              : currentSubtask.is_completed
                                                                ? "Mark as incomplete"
                                                                : "Mark as completed"
                                                          }
                                                        />
                                                      )}

                                                      {isEditing ? (
                                                        <input
                                                          type="text"
                                                          className={styles.inlineEditInput}
                                                          value={editingSubtaskName}
                                                          maxLength={NAME_MAX_LENGTH}
                                                          onChange={(e) =>
                                                            setEditingSubtaskName(e.target.value)
                                                          }
                                                          autoFocus
                                                          onKeyDown={(e) => {
                                                            if (e.key === "Enter") {
                                                              handleSaveEditSubtask(task.id, st.id);
                                                            } else if (e.key === "Escape") {
                                                              handleCancelEditSubtask();
                                                            }
                                                          }}
                                                        />
                                                      ) : (
                                                        <span
                                                          className={`${styles.subtaskText} ${currentSubtask.is_completed
                                                              ? styles.subtaskTextCompleted
                                                              : ""
                                                            }`}
                                                        >
                                                          {currentSubtask.name}
                                                        </span>
                                                      )}
                                                    </div>

                                                    <div className={styles.subtaskActions}>
                                                      {isEditing ? (
                                                        <>
                                                          <button
                                                            type="button"
                                                            className={`${styles.btnAction} ${styles.btnSave}`}
                                                            onClick={() =>
                                                              handleSaveEditSubtask(task.id, st.id)
                                                            }
                                                            title="Save changes"
                                                          >
                                                            <Check size={15} />
                                                          </button>
                                                          <button
                                                            type="button"
                                                            className={`${styles.btnAction} ${styles.btnCancel}`}
                                                            onClick={handleCancelEditSubtask}
                                                            title="Cancel editing"
                                                          >
                                                            <X size={15} />
                                                          </button>
                                                        </>
                                                      ) : (
                                                        <>
                                                          <button
                                                            type="button"
                                                            className={styles.btnAction}
                                                            disabled={isChecklistDisabled}
                                                            onClick={() =>
                                                              !isChecklistDisabled &&
                                                              handleStartEditSubtask(
                                                                st.id,
                                                                currentSubtask.name
                                                              )
                                                            }
                                                            title={
                                                              isChecklistDisabled
                                                                ? disabledChecklistTooltip
                                                                : "Edit subtask name"
                                                            }
                                                          >
                                                            <Pencil size={13} />
                                                          </button>
                                                          <button
                                                            type="button"
                                                            className={`${styles.btnAction} ${styles.btnDelete}`}
                                                            disabled={isChecklistDisabled}
                                                            onClick={() =>
                                                              !isChecklistDisabled &&
                                                              handleDeleteSubtask(task.id, st.id)
                                                            }
                                                            title={
                                                              isChecklistDisabled
                                                                ? disabledChecklistTooltip
                                                                : "Delete subtask"
                                                            }
                                                          >
                                                            <Trash2 size={13} />
                                                          </button>
                                                        </>
                                                      )}
                                                    </div>
                                                  </div>
                                                );
                                              })
                                            )}

                                            {/* Inline New Subtask Input Row */}
                                            {isAddingThisTask && (
                                              <div
                                                className={`${styles.subtaskRow} ${styles.newSubtaskRow}`}
                                              >
                                                <div className={styles.newSubtaskLeft}>
                                                  <input
                                                    type="text"
                                                    className={styles.newSubtaskInput}
                                                    placeholder="Enter subtask name..."
                                                    maxLength={NAME_MAX_LENGTH}
                                                    value={newSubtaskName}
                                                    onChange={(e) =>
                                                      setNewSubtaskName(e.target.value)
                                                    }
                                                    autoFocus
                                                    onKeyDown={(e) => {
                                                      if (e.key === "Enter") {
                                                        handleSaveNewSubtask(task.id);
                                                      } else if (e.key === "Escape") {
                                                        handleCancelNewSubtask();
                                                      }
                                                    }}
                                                  />
                                                </div>
                                                <div className={styles.subtaskActions}>
                                                  <button
                                                    type="button"
                                                    className={`${styles.btnAction} ${styles.btnSave}`}
                                                    onClick={() => handleSaveNewSubtask(task.id)}
                                                    title="Add subtask"
                                                  >
                                                    <Check size={15} />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    className={`${styles.btnAction} ${styles.btnCancel}`}
                                                    onClick={handleCancelNewSubtask}
                                                    title="Cancel"
                                                  >
                                                    <X size={15} />
                                                  </button>
                                                </div>
                                              </div>
                                            )}

                                            {/* Add New Subtask Button */}
                                            {!isAddingThisTask && (
                                              <div className={styles.addSubtaskContainer}>
                                                <button
                                                  type="button"
                                                  className={styles.addSubtaskBtn}
                                                  disabled={isChecklistDisabled}
                                                  onClick={() =>
                                                    !isChecklistDisabled &&
                                                    handleStartAddSubtask(task.id)
                                                  }
                                                  title={
                                                    isChecklistDisabled
                                                      ? disabledChecklistTooltip
                                                      : "Add New Subtask"
                                                  }
                                                >
                                                  <PlusCircle size={15} />
                                                  <span>Add New Subtask</span>
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        </>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Submit Claim Modal */}
      <SubmitClaimModal
        isOpen={claimModalState.isOpen}
        onClose={handleCloseClaimModal}
        task={claimModalState.task}
        currentProgress={claimModalState.currentProgress}
        deliverableName={claimModalState.deliverableName}
        onSubmit={handleSubmitClaim}
      />
    </div>
  );
}
