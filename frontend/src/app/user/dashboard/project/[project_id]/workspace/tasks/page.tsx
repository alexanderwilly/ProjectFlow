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
  Check,
  X,
  ListTodo,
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

  // Initialize subtasks state from loaded data
  useEffect(() => {
    if (initialData) {
      const stateMap: Record<string, { name: string; is_completed: boolean }> = {};
      initialData.jobs.forEach((job) => {
        job.deliverables.forEach((deliv) => {
          deliv.tasks.forEach((task) => {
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
      case "Pending Review":
        return styles.statusPendingReview;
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
                      className={`${styles.chevronIcon} ${
                        !isJobCollapsed ? styles.chevronExpanded : ""
                      }`}
                    />
                    <Briefcase size={17} color="#38bdf8" />
                    <span className={styles.jobCodePill}>{job.job_code}</span>
                    <span className={styles.jobTitle}>{job.title}</span>
                  </div>

                  <div className={styles.jobHeaderRight}>
                    <span
                      className={`${styles.jobTypePill} ${
                        job.type === "qualitative"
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
                                className={`${styles.chevronIcon} ${
                                  !isDelivCollapsed ? styles.chevronExpanded : ""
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

                                return (
                                  <div key={task.id} className={styles.taskCard}>
                                    {/* Task Header */}
                                    <div
                                      className={`${styles.taskHeader} ${
                                        !isTaskCollapsed ? styles.taskHeaderExpanded : ""
                                      }`}
                                      onClick={() => toggleTask(task.id)}
                                      title={
                                        isTaskCollapsed
                                          ? "Click to view subtasks"
                                          : "Click to collapse subtasks"
                                      }
                                    >
                                      <div className={styles.taskHeaderLeft}>
                                        <ChevronRight
                                          size={16}
                                          className={`${styles.chevronIcon} ${
                                            !isTaskCollapsed ? styles.chevronExpanded : ""
                                          }`}
                                        />
                                        <span className={styles.taskCodePill}>
                                          {task.task_code}
                                        </span>
                                        <span className={styles.taskTitle}>{task.name}</span>
                                        <span
                                          className={`${styles.statusBadge} ${getStatusClass(
                                            task.status
                                          )}`}
                                        >
                                          {task.status}
                                        </span>
                                      </div>

                                      <div className={styles.taskHeaderRight}>
                                        <div className={styles.taskMetaPill}>
                                          <Calendar size={13} />
                                          <span>
                                            {formatDate(task.start_date)} - {formatDate(task.end_date)}
                                          </span>
                                        </div>
                                        <span className={styles.weightPill}>
                                          Weight: {task.weight}
                                        </span>
                                        <span className={styles.progressPill}>
                                          Progress: {task.progress}%
                                        </span>
                                      </div>
                                    </div>

                                    {/* Layer 4: Subtasks List */}
                                    {!isTaskCollapsed && (
                                      <div className={styles.subtasksContainer}>
                                        <div className={styles.subtasksHeader}>
                                          <span>Subtasks Checklist ({task.subtasks.length})</span>
                                        </div>

                                        {task.subtasks.length === 0 ? (
                                          <div className={styles.emptySubtasks}>
                                            No subtasks defined for this task.
                                          </div>
                                        ) : (
                                          task.subtasks.map((st) => {
                                            const currentSubtask = subtasksState[st.id] || {
                                              name: st.name,
                                              is_completed: st.is_completed,
                                            };
                                            const isEditing = editingSubtaskId === st.id;

                                            return (
                                              <div
                                                key={st.id}
                                                className={`${styles.subtaskRow} ${
                                                  currentSubtask.is_completed
                                                    ? styles.subtaskRowCompleted
                                                    : ""
                                                }`}
                                              >
                                                <div className={styles.subtaskLeft}>
                                                  <input
                                                    type="checkbox"
                                                    className={styles.checkboxCustom}
                                                    checked={currentSubtask.is_completed}
                                                    onChange={() => handleToggleSubtask(st.id)}
                                                    title={
                                                      currentSubtask.is_completed
                                                        ? "Mark as incomplete"
                                                        : "Mark as completed"
                                                    }
                                                  />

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
                                                      className={`${styles.subtaskText} ${
                                                        currentSubtask.is_completed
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
                                                    <button
                                                      type="button"
                                                      className={styles.btnAction}
                                                      onClick={() =>
                                                        handleStartEditSubtask(
                                                          st.id,
                                                          currentSubtask.name
                                                        )
                                                      }
                                                      title="Edit subtask name"
                                                    >
                                                      <Pencil size={13} />
                                                    </button>
                                                  )}
                                                </div>
                                              </div>
                                            );
                                          })
                                        )}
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
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
