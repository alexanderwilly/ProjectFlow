"use client";

import React, { useState, useMemo, useEffect } from "react";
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
import currentUser from "@/db/current_user.json";
import {
  getUserWorkspaceHierarchy,
  WorkspaceJob,
  WorkspaceDeliverable,
  WorkspaceTask,
  WorkspaceSubtask,
} from "@/lib/data/workspace";
import SubmitClaimModal from "@/components/SubmitClaimModal";
import styles from "./tasks.module.css";

export default function MyTasksWorkspacePage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Load initial hierarchy for current user and project
  const initialData = useMemo(() => {
    if (!projectId || !currentUser?.id) return null;
    return getUserWorkspaceHierarchy(projectId, currentUser.id);
  }, [projectId]);

  // Local state for interactive subtasks
  const [subtasksState, setSubtasksState] = useState<
    Record<string, { name: string; is_completed: boolean }>
  >({});

  // Newly created subtasks mapped by task_id
  const [customSubtasks, setCustomSubtasks] = useState<
    Record<string, WorkspaceSubtask[]>
  >({});

  // Deleted subtask IDs
  const [deletedSubtaskIds, setDeletedSubtaskIds] = useState<string[]>([]);

  // Task status overrides upon claim submission
  const [taskStatusOverrides, setTaskStatusOverrides] = useState<
    Record<string, "Pending Start" | "In Progress" | "Pending Validation" | "Pending Review" | "Completed">
  >({});

  // Task claimed progress overrides upon claim submission (< 100%)
  const [taskClaimedProgressOverrides, setTaskClaimedProgressOverrides] = useState<
    Record<string, number>
  >({});

  // Submitted claims tracking for today
  const [submittedClaimTaskIds, setSubmittedClaimTaskIds] = useState<
    Record<string, { submittedAt: string; durationMinutes: number; description?: string }>
  >({});

  // Adding new subtask state
  const [addingSubtaskTaskId, setAddingSubtaskTaskId] = useState<string | null>(null);
  const [newSubtaskName, setNewSubtaskName] = useState("");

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

  // Initialize subtasks state and default collapsed tasks from loaded data
  useEffect(() => {
    if (initialData) {
      const stateMap: Record<string, { name: string; is_completed: boolean }> = {};
      const initialCollapsedTasks: Record<string, boolean> = {};

      initialData.jobs.forEach((job) => {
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
    }
  }, [initialData]);

  // Collapsible tree nodes states
  const [collapsedJobs, setCollapsedJobs] = useState<Record<string, boolean>>({});
  const [collapsedDeliverables, setCollapsedDeliverables] = useState<Record<string, boolean>>({});
  const [collapsedTasks, setCollapsedTasks] = useState<Record<string, boolean>>({});

  // Inline editing state for subtasks
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [editingSubtaskName, setEditingSubtaskName] = useState("");

  // Toggle handlers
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
  const handleToggleSubtask = (stId: string) => {
    setSubtasksState((prev) => {
      const current = prev[stId];
      if (!current) return prev;
      const nextCompleted = !current.is_completed;
      return {
        ...prev,
        [stId]: {
          ...current,
          is_completed: nextCompleted,
        },
      };
    });
  };

  // Start Inline Editing Subtask Name
  const handleStartEditSubtask = (stId: string, currentName: string) => {
    setAddingSubtaskTaskId(null);
    setNewSubtaskName("");
    setEditingSubtaskId(stId);
    setEditingSubtaskName(currentName);
  };

  // Save Inline Editing Subtask Name
  const handleSaveEditSubtask = (stId: string) => {
    if (!editingSubtaskName.trim()) {
      toast.error("Subtask name cannot be empty.");
      return;
    }

    setSubtasksState((prev) => ({
      ...prev,
      [stId]: {
        ...(prev[stId] || { is_completed: false }),
        name: editingSubtaskName.trim(),
      },
    }));

    toast.success("Subtask updated successfully!");
    setEditingSubtaskId(null);
    setEditingSubtaskName("");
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
  const handleSaveNewSubtask = (taskId: string) => {
    if (!newSubtaskName.trim()) {
      toast.error("Subtask name cannot be empty.");
      return;
    }

    const newId = `st_new_${Date.now()}`;
    const newSubtask: WorkspaceSubtask = {
      id: newId,
      task_id: taskId,
      name: newSubtaskName.trim(),
      is_completed: false,
      created_at: new Date().toISOString(),
      modified_at: new Date().toISOString(),
    };

    setCustomSubtasks((prev) => ({
      ...prev,
      [taskId]: [...(prev[taskId] || []), newSubtask],
    }));

    setSubtasksState((prev) => ({
      ...prev,
      [newId]: {
        name: newSubtaskName.trim(),
        is_completed: false,
      },
    }));

    toast.success("Subtask added successfully!");
    setAddingSubtaskTaskId(null);
    setNewSubtaskName("");
  };

  // Cancel Adding New Subtask
  const handleCancelNewSubtask = () => {
    setAddingSubtaskTaskId(null);
    setNewSubtaskName("");
  };

  // Delete Subtask
  const handleDeleteSubtask = (taskId: string, subtaskId: string) => {
    setDeletedSubtaskIds((prev) => [...prev, subtaskId]);
    setCustomSubtasks((prev) => ({
      ...prev,
      [taskId]: (prev[taskId] || []).filter((st) => st.id !== subtaskId),
    }));
    toast.success("Subtask removed successfully!");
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
  const handleSubmitClaim = (taskId: string, durationMinutes: number, description?: string) => {
    const submittedProgress = claimModalState.currentProgress;

    if (submittedProgress >= 100) {
      // If submitted progress reaches 100%, change status from In Progress to Pending Validation
      setTaskStatusOverrides((prev) => ({
        ...prev,
        [taskId]: "Pending Validation",
      }));
      setTaskClaimedProgressOverrides((prev) => ({
        ...prev,
        [taskId]: 100,
      }));
    } else {
      // Otherwise, straight automatic change the previous claimed progress with the submitted claimed progress
      setTaskClaimedProgressOverrides((prev) => ({
        ...prev,
        [taskId]: submittedProgress,
      }));
    }

    setSubmittedClaimTaskIds((prev) => ({
      ...prev,
      [taskId]: {
        submittedAt: new Date().toISOString(),
        durationMinutes,
        description: description || "",
      },
    }));

    toast.success("Claim submitted successfully!");
    handleCloseClaimModal();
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

  if (!initialData) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIconWrapper}>
            <ListTodo size={28} />
          </div>
          <h2 className={styles.emptyTitle}>Project Not Found</h2>
          <p className={styles.emptyText}>
            Unable to locate project workspace. Please check the project ID or return to Dashboard.
          </p>
        </div>
      </div>
    );
  }

  const jobs = initialData.jobs;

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
            Showing 4-layer job hierarchy and allocated tasks for <strong>{currentUser.full_name}</strong> in {initialData.projectName}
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
            You do not have any tasks allocated to you in {initialData.projectName}.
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
                                const taskSubtasks = [
                                  ...(task.subtasks || []),
                                  ...(customSubtasks[task.id] || []),
                                ].filter((st) => !deletedSubtaskIds.includes(st.id));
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
                                  taskStatusOverrides[task.id] ||
                                  (task.status === "Pending Review" ? "Pending Validation" : task.status);
                                const isTaskCompleted = effectiveStatus === "Completed";
                                const isChecklistDisabled =
                                  isTaskCompleted ||
                                  effectiveStatus === "Pending Validation" ||
                                  effectiveStatus === "Pending Review";
                                const disabledChecklistTooltip =
                                  isTaskCompleted
                                    ? "Task is completed"
                                    : "Task is pending validation";
                                const effectiveClaimedProgress =
                                  taskClaimedProgressOverrides[task.id] ?? task.progress;
                                const hasClaimToday = !!submittedClaimTaskIds[task.id];
                                const isClaimDisabled =
                                  isTaskCompleted ||
                                  effectiveStatus === "Pending Validation" ||
                                  effectiveStatus === "Pending Review" ||
                                  hasClaimToday;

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
                                          className={styles.btnSubmitClaim}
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
                                            hasClaimToday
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
                                        {/* Task Details Card*/}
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
                                                        onChange={() => !isChecklistDisabled && handleToggleSubtask(st.id)}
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
                                                        onChange={(e) =>
                                                          setEditingSubtaskName(e.target.value)
                                                        }
                                                        autoFocus
                                                        onKeyDown={(e) => {
                                                          if (e.key === "Enter") {
                                                            handleSaveEditSubtask(st.id);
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
                                                            handleSaveEditSubtask(st.id)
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
                                                          onClick={() => !isChecklistDisabled && handleDeleteSubtask(task.id, st.id)}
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
                                            <div className={`${styles.subtaskRow} ${styles.newSubtaskRow}`}>
                                              <div className={styles.newSubtaskLeft}>
                                                <input
                                                  type="text"
                                                  className={styles.newSubtaskInput}
                                                  placeholder="Enter subtask name..."
                                                  value={newSubtaskName}
                                                  onChange={(e) => setNewSubtaskName(e.target.value)}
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
                                                onClick={() => !isChecklistDisabled && handleStartAddSubtask(task.id)}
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

