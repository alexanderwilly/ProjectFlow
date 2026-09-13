"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  ShieldCheck,
  Award,
  ChevronRight,
  User as UserIcon,
  Calendar,
  Layers,
  Clock,
  Pencil,
  Plus,
  PlusCircle,
} from "lucide-react";
import { api } from "@/app/api/axios";
import { ProjectEnrolledUser } from "@/components/NewJobModal";
import NewDeliverableModal, { NewDeliverableFormData } from "@/components/NewDeliverableModal";
import NewTaskModal, { NewTaskFormData } from "@/components/NewTaskModal";
import EditJobModal, { EditJobFormData } from "@/components/EditJobModal";
import EditDeliverableModal, { EditDeliverableFormData } from "@/components/EditDeliverableModal";
import EditTaskModal, { EditTaskFormData } from "@/components/EditTaskModal";
import styles from "./job-detail.module.css";

export interface EnrichedDeliverableTask {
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
  assignee: ProjectEnrolledUser;
}

export interface EnrichedJobDeliverable {
  id: string;
  job_id: string;
  deliverable_code: string;
  name: string;
  workload_weight: number;
  start_date?: string;
  end_date?: string;
  created_at?: string;
  modified_at?: string;
  tasks: EnrichedDeliverableTask[];
  totalWeight: number;
  totalProgress: number;
}

export interface JobDetailData {
  id: string;
  project_id: string;
  projectName: string;
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
  start_date: string;
  end_date: string;
  startDate: string;
  endDate: string;
  created_at?: string;
  modified_at?: string;
  pic: ProjectEnrolledUser;
  picMeetsMinLevel: boolean;
  remainingHours: number;
  jobProgress: number;
  isProjectLeader: boolean;
  isJobPic: boolean;
  canManageDeliverablesAndTasks: boolean;
  userRole?: string;
  deliverables: EnrichedJobDeliverable[];
  totalTasks: number;
}

export interface JobDetailResponse {
  project: {
    id: string;
    name: string;
    start_date: string;
    end_date: string;
    project_leader_uid: string;
    isProjectLeader: boolean;
  };
  job: JobDetailData;
  enrolledMembers: ProjectEnrolledUser[];
}

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = (params?.project_id as string) || "";
  const jobId = (params?.job_id as string) || "";

  // Data fetching state
  const [data, setData] = useState<JobDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // State to track collapsed deliverables (default: all expanded)
  const [collapsedDeliverables, setCollapsedDeliverables] = useState<Record<string, boolean>>({});
  const [isNewDeliverableModalOpen, setIsNewDeliverableModalOpen] = useState(false);
  const [isEditJobModalOpen, setIsEditJobModalOpen] = useState(false);
  const [activeDeliverableForTask, setActiveDeliverableForTask] = useState<EnrichedJobDeliverable | null>(null);

  // Edit Deliverable and Edit Task modal states
  const [editingDeliverable, setEditingDeliverable] = useState<EnrichedJobDeliverable | null>(null);
  const [editingTask, setEditingTask] = useState<{
    deliverable: EnrichedJobDeliverable;
    task: EnrichedDeliverableTask;
  } | null>(null);

  // Local overrides for UI interactivity
  const [jobOverrides, setJobOverrides] = useState<Partial<EditJobFormData> | null>(null);
  const [customDeliverables, setCustomDeliverables] = useState<EnrichedJobDeliverable[]>([]);
  const [customTasks, setCustomTasks] = useState<Record<string, EnrichedDeliverableTask[]>>({});
  const [deliverableOverrides, setDeliverableOverrides] = useState<Record<string, Partial<EditDeliverableFormData>>>({});
  const [taskOverrides, setTaskOverrides] = useState<Record<string, Partial<EditTaskFormData>>>({});

  // Fetch job detail from backend
  const fetchJobDetail = useCallback(async () => {
    if (!projectId || !jobId) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/projects/${projectId}/jobs/${jobId}`);
      setData(res.data?.data || null);
    } catch (err: any) {
      console.error("Failed to fetch job detail:", err);
      if (err.response?.status === 403 || err.response?.status === 404) {
        router.replace("/user/forbidden");
        return;
      }
      setError(
        err.response?.data?.message ||
        "Failed to load job details from database. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [projectId, jobId, router]);

  useEffect(() => {
    fetchJobDetail();
  }, [fetchJobDetail]);

  // Toggle single deliverable accordion
  const toggleDeliverable = (deliverableId: string) => {
    setCollapsedDeliverables((prev) => ({
      ...prev,
      [deliverableId]: !prev[deliverableId],
    }));
  };

  const project = data?.project;
  const rawJobDetail = data?.job;
  const enrolledMembers = useMemo(() => data?.enrolledMembers || [], [data]);

  // Derived job detail with applied user overrides
  const jobDetail = useMemo(() => {
    if (!rawJobDetail) return null;
    if (!jobOverrides) return rawJobDetail;

    const pic = jobOverrides.pic_uid
      ? enrolledMembers.find((u) => u.id === jobOverrides.pic_uid) || rawJobDetail.pic
      : rawJobDetail.pic;

    const estimatedHours = jobOverrides.estimated_hours ?? rawJobDetail.estimated_hours;
    const minimalJobLevel = jobOverrides.minimal_job_level ?? rawJobDetail.minimal_job_level;
    const picMeetsMinLevel = pic.skill_level >= minimalJobLevel;

    return {
      ...rawJobDetail,
      title: jobOverrides.title ?? rawJobDetail.title,
      type: jobOverrides.type ?? rawJobDetail.type,
      pic_uid: jobOverrides.pic_uid ?? rawJobDetail.pic_uid,
      pic,
      minimal_job_level: minimalJobLevel,
      estimated_hours: estimatedHours,
      picMeetsMinLevel,
    };
  }, [rawJobDetail, jobOverrides, enrolledMembers]);

  // Role permissions
  const isProjectLeader = !!rawJobDetail?.isProjectLeader;
  const isJobPic = !!rawJobDetail?.isJobPic;
  const canManageDeliverablesAndTasks = !!rawJobDetail?.canManageDeliverablesAndTasks;

  // Project end date constraint
  const projectEndDate = project?.end_date;

  // Combine raw deliverables, user-created deliverables, newly added tasks, and applied edits
  const allDeliverables: EnrichedJobDeliverable[] = useMemo(() => {
    const base = [...(jobDetail?.deliverables || []), ...customDeliverables];
    return base.map((d) => {
      const delivOverride = deliverableOverrides[d.id];
      const extraTasks = customTasks[d.id] || [];
      const initialTasks = [...d.tasks, ...extraTasks];

      const updatedTasks = initialTasks.map((t) => {
        const tOverride = taskOverrides[t.id];
        if (!tOverride) return t;

        const assignee = tOverride.assignee_uid
          ? enrolledMembers.find((u) => u.id === tOverride.assignee_uid) || t.assignee
          : t.assignee;

        return {
          ...t,
          name: tOverride.name ?? t.name,
          start_date: tOverride.start_date ?? t.start_date,
          end_date: tOverride.end_date ?? t.end_date,
          weight: tOverride.weight ?? t.weight,
          assignee_uid: tOverride.assignee_uid ?? t.assignee_uid,
          assignee,
        };
      });

      const totalWeight = updatedTasks.reduce((sum, t) => sum + (t.weight || 0), 0);
      let totalProgress = 0;
      if (updatedTasks.length > 0) {
        if (totalWeight > 0) {
          totalProgress = Math.round(
            updatedTasks.reduce((sum, t) => sum + (t.progress * t.weight) / totalWeight, 0)
          );
        } else {
          totalProgress = Math.round(
            updatedTasks.reduce((sum, t) => sum + t.progress, 0) / updatedTasks.length
          );
        }
      }

      return {
        ...d,
        name: delivOverride?.name ?? d.name,
        workload_weight: delivOverride?.workload_weight ?? d.workload_weight,
        tasks: updatedTasks,
        totalWeight,
        totalProgress,
      };
    });
  }, [jobDetail, customDeliverables, customTasks, deliverableOverrides, taskOverrides, enrolledMembers]);

  // Total tasks across all deliverables in this job
  const totalTasksInJob = useMemo(() => {
    return allDeliverables.reduce((sum, d) => sum + d.tasks.length, 0);
  }, [allDeliverables]);

  const allTasksInJob = useMemo(() => {
    return allDeliverables.flatMap((d) => d.tasks);
  }, [allDeliverables]);

  const jobProgress = useMemo(() => {
    if (allTasksInJob.length === 0) return 0;
    const sum = allTasksInJob.reduce((acc, t) => acc + (t.progress || 0), 0);
    return Math.round(sum / allTasksInJob.length);
  }, [allTasksInJob]);

  // Handle Create Deliverable
  const handleCreateDeliverable = (formData: NewDeliverableFormData) => {
    const newDeliverable: EnrichedJobDeliverable = {
      id: `d_new_${Date.now()}`,
      job_id: jobId,
      deliverable_code: formData.deliverable_code,
      name: formData.name,
      workload_weight: formData.workload_weight,
      created_at: new Date().toISOString(),
      modified_at: new Date().toISOString(),
      tasks: [],
      totalWeight: 0,
      totalProgress: 0,
    };

    setCustomDeliverables((prev) => [...prev, newDeliverable]);
  };

  // Handle Create Task
  const handleCreateTask = (formData: NewTaskFormData) => {
    if (!activeDeliverableForTask) return;
    const assignee = enrolledMembers.find((u) => u.id === formData.assignee_uid) || {
      id: formData.assignee_uid,
      full_name: "Assigned User",
      email: "",
      skill_level: 0,
    };

    const newTask: EnrichedDeliverableTask = {
      id: `t_new_${Date.now()}`,
      deliverable_id: activeDeliverableForTask.id,
      task_code: formData.task_code,
      name: formData.name,
      start_date: formData.start_date,
      end_date: formData.end_date,
      weight: formData.weight,
      progress: 0,
      status: "Pending Start",
      assignee_uid: formData.assignee_uid,
      created_at: new Date().toISOString(),
      modified_at: new Date().toISOString(),
      assignee,
    };

    setCustomTasks((prev) => ({
      ...prev,
      [activeDeliverableForTask.id]: [
        ...(prev[activeDeliverableForTask.id] || []),
        newTask,
      ],
    }));
  };

  // Handle Edit Job Submit
  const handleEditJobSubmit = (formData: EditJobFormData) => {
    setJobOverrides(formData);
    fetchJobDetail();
  };

  // Handle Edit Deliverable Submit
  const handleEditDeliverableSubmit = (formData: EditDeliverableFormData) => {
    setDeliverableOverrides((prev) => ({
      ...prev,
      [formData.id]: formData,
    }));
  };

  // Handle Edit Task Submit
  const handleEditTaskSubmit = (formData: EditTaskFormData) => {
    setTaskOverrides((prev) => ({
      ...prev,
      [formData.id]: formData,
    }));
  };

  // Format date helper
  const formatDate = (dateStr?: string) => {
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

  // Helper for status badge styling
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

  // 1. Loading State
  if (isLoading) {
    return (
      <div className={styles.container}>
        <Link href={`/user/dashboard/project/${projectId}/list/jobs`} className={styles.backLink}>
          <ArrowLeft size={16} /> Back to Job List
        </Link>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading job details & deliverables...</p>
          <p className={styles.loadingSubtext}>Fetching latest data from database</p>
        </div>
      </div>
    );
  }

  // 2. Error State
  if (error || !jobDetail) {
    return (
      <div className={styles.container}>
        <Link href={`/user/dashboard/project/${projectId}/list/jobs`} className={styles.backLink}>
          <ArrowLeft size={16} /> Back to Job List
        </Link>
        <div className={styles.errorContainer}>
          <p className={styles.errorText}>
            {error || "Job details could not be loaded."}
          </p>
          <button type="button" className={styles.retryBtn} onClick={fetchJobDetail}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Back Link */}
      <Link href={`/user/dashboard/project/${projectId}/list/jobs`} className={styles.backLink}>
        <ArrowLeft size={16} /> Back to Job List
      </Link>

      {/* =====================================================================
          1) Job Details Card
          ===================================================================== */}
      <div className={styles.topCard}>
        {/* Card Header: Job Code, Title & Quick Actions */}
        <div className={styles.cardHeader}>
          <div className={styles.headerInfo}>
            <div className={styles.codeBreadcrumb}>
              <span>{jobDetail.projectName}</span>
              <span>/</span>
              <span className={styles.jobCodePill}>{jobDetail.job_code}</span>
            </div>
            <h1 className={styles.jobTitle}>{jobDetail.title}</h1>
          </div>

          {/* Quick Action Buttons */}
          <div className={styles.quickActions}>
            <Link
              href={`/user/dashboard/project/${projectId}/logs/daily-work`}
              className={styles.actionBtn}
              title="Daily Work Log"
            >
              <FileText size={16} />
              <span>Daily Work Log</span>
            </Link>

            <Link
              href={`/user/dashboard/project/${projectId}/logs/validator`}
              className={styles.actionBtn}
              title="Validator Log"
            >
              <ShieldCheck size={16} />
              <span>Validator Log</span>
            </Link>

            {/* Edit Job Button (Visible only to Project Leader) */}
            {isProjectLeader && (
              <button
                type="button"
                className={styles.actionBtn}
                title="Edit Job Details"
                onClick={() => setIsEditJobModalOpen(true)}
              >
                <Pencil size={15} />
                <span>Edit Job</span>
              </button>
            )}
          </div>
        </div>

        {/* Details 2-Column Grid */}
        <div className={styles.detailsGrid}>
          {/* Left Column: Job Details & Expanded Progress Bars */}
          <div className={styles.leftDetails}>
            {/* Top Metrics Row: Type, Min Level, Est Hours, Remaining Hours */}
            <div className={styles.metricsRow}>
              {/* Job Type */}
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Job Type</span>
                <div className={styles.detailValue}>
                  <span
                    className={`${styles.typeBadge} ${jobDetail.type === "quantitative"
                      ? styles.typeQuantitative
                      : styles.typeQualitative
                      }`}
                  >
                    {jobDetail.type}
                  </span>
                </div>
              </div>

              {/* Min Level */}
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Minimal Level</span>
                <div className={styles.detailValue}>
                  <span className={styles.levelBadge}>
                    <Award size={14} color="#0284c7" />
                    Level {jobDetail.minimal_job_level}
                  </span>
                </div>
              </div>

              {/* Estimated Hours */}
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Estimated Hours</span>
                <div className={styles.detailValue}>
                  <Clock size={16} color="#64748b" />
                  <span>{jobDetail.estimated_hours} hrs</span>
                </div>
              </div>

              {/* Remaining Hours */}
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Remaining Hours</span>
                <div className={styles.detailValue}>
                  <Clock size={16} color="#64748b" />
                  <span>{jobDetail.remainingHours} hrs</span>
                </div>
              </div>
            </div>

            {/* Progress Row (Single Progress Bar) */}
            <div className={styles.progressRow}>
              <div className={styles.detailItem} style={{ width: "100%" }}>
                <div className={styles.progressWrapper}>
                  <div className={styles.progressValueRow}>
                    <span className={styles.detailLabel}>Job Progress</span>
                    <span>{jobProgress}%</span>
                  </div>
                  <div className={styles.progressBarTrack}>
                    <div
                      className={styles.progressBarFill}
                      style={{ width: `${jobProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: People & Dates */}
          <div className={styles.rightMetadata}>
            {/* PIC */}
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Person in Charge (PIC)</span>
              <div className={styles.picRow}>
                <div className={styles.picAvatar}>
                  {jobDetail.pic.full_name
                    ? jobDetail.pic.full_name
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()
                    : "U"}
                </div>
                <span className={styles.picName}>{jobDetail.pic.full_name}</span>
              </div>
            </div>

            {/* Created At */}
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Date Created</span>
              <div className={styles.detailValue} style={{ fontSize: "0.875rem", color: "#475569" }}>
                <Calendar size={15} color="#94a3b8" />
                <span>{formatDate(jobDetail.created_at)}</span>
              </div>
            </div>

            {/* Modified At */}
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Date Modified</span>
              <div className={styles.detailValue} style={{ fontSize: "0.875rem", color: "#475569" }}>
                <Calendar size={15} color="#94a3b8" />
                <span>{formatDate(jobDetail.modified_at)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2) 2-Layer Table (Deliverables & Tasks)
          ===================================================================== */}
      <div className={styles.tableSection}>
        <h2 className={styles.sectionHeading}>
          <Layers size={20} color="#0d6efd" />
          Deliverables & Assigned Tasks
        </h2>

        <div className={styles.deliverablesList}>
          {allDeliverables.length === 0 ? (
            <div className={styles.emptyDeliverablesCard}>
              <Layers size={38} className={styles.emptyDeliverablesIcon} />
              <p className={styles.emptyDeliverablesTitle}>No deliverables or tasks assigned</p>
              <p className={styles.emptyDeliverablesSubtext}>
                {canManageDeliverablesAndTasks
                  ? "Get started by adding the first deliverable for this job below."
                  : "There are currently no deliverables or tasks assigned to this job."}
              </p>
            </div>
          ) : (
            allDeliverables.map((deliverable) => {
              const isExpanded = !collapsedDeliverables[deliverable.id];

              return (
                <div key={deliverable.id} className={styles.deliverableCard}>
                  {/* Deliverable Banner (Clickable to Collapse / Expand) */}
                  <div
                    className={styles.deliverableBanner}
                    onClick={() => toggleDeliverable(deliverable.id)}
                    title={isExpanded ? "Click to collapse" : "Click to expand"}
                  >
                    <div className={styles.bannerLeft}>
                      <ChevronRight
                        size={18}
                        className={`${styles.chevronIcon} ${isExpanded ? styles.chevronIconExpanded : ""
                          }`}
                      />
                      <div className={styles.deliverableTitle}>
                        <span>{deliverable.deliverable_code}:</span>
                        <span>{deliverable.name}</span>
                      </div>
                    </div>

                    <div className={styles.bannerRight}>
                      <span className={`${styles.bannerPill} ${styles.bannerPillWeight}`}>
                        Total Weight: {deliverable.totalWeight}
                      </span>
                      <span className={`${styles.bannerPill} ${styles.bannerPillProgress}`}>
                        Progress: {deliverable.totalProgress}%
                      </span>
                      {canManageDeliverablesAndTasks && (
                        <button
                          type="button"
                          className={styles.bannerEditBtn}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingDeliverable(deliverable);
                          }}
                          title="Edit Deliverable"
                          aria-label="Edit Deliverable"
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Layer 3 - Tasks Table (Shown when expanded) */}
                  {isExpanded && (
                    <div className={styles.tasksTableContainer}>
                      <table className={styles.tasksTable}>
                        <thead>
                          <tr className={styles.tableHeaderRow}>
                            <th className={`${styles.th} ${styles.colNo}`}>NO</th>
                            <th className={`${styles.th} ${styles.colTask}`}>TASK</th>
                            <th className={`${styles.th} ${styles.colStart}`}>START</th>
                            <th className={`${styles.th} ${styles.colEnd}`}>END</th>
                            <th className={`${styles.th} ${styles.colWeight}`}>WEIGHT</th>
                            <th className={`${styles.th} ${styles.colProgress}`}>PROGRESS</th>
                            <th className={`${styles.th} ${styles.colCode}`}>CODE</th>
                            <th className={`${styles.th} ${styles.colAssignee}`}>ASSIGNED TO</th>
                            <th className={`${styles.th} ${styles.colAction}`} style={{ textAlign: "right" }}></th>
                          </tr>
                        </thead>
                        <tbody>
                          {deliverable.tasks.length === 0 ? (
                            <tr>
                              <td colSpan={9} className={styles.emptyTasks}>
                                No tasks yet.
                              </td>
                            </tr>
                          ) : (
                            deliverable.tasks.map((task, index) => (
                              <tr key={task.id} className={styles.taskRow}>
                                <td className={`${styles.td} ${styles.colNo}`}>{index + 1}</td>
                                <td className={`${styles.td} ${styles.colTask}`}>{task.name}</td>
                                <td className={`${styles.td} ${styles.colStart}`}>
                                  {formatDate(task.start_date)}
                                </td>
                                <td className={`${styles.td} ${styles.colEnd}`}>
                                  {formatDate(task.end_date)}
                                </td>
                                <td className={`${styles.td} ${styles.colWeight}`}>{task.weight}</td>
                                <td className={`${styles.td} ${styles.colProgress}`}>
                                  <span
                                    className={`${styles.statusBadge} ${getStatusClass(
                                      task.status
                                    )}`}
                                  >
                                    {task.progress}% {task.status}
                                  </span>
                                </td>
                                <td className={`${styles.td} ${styles.colCode}`}>
                                  <span className={styles.taskCodePill}>{task.task_code}</span>
                                </td>
                                <td className={`${styles.td} ${styles.colAssignee}`}>
                                  <div className={styles.assigneePill}>
                                    <UserIcon size={13} className={styles.assigneeIcon} />
                                    <span>{task.assignee.full_name}</span>
                                  </div>
                                </td>
                                <td className={`${styles.td} ${styles.colAction}`} style={{ textAlign: "right" }}>
                                  {canManageDeliverablesAndTasks && (
                                    <button
                                      type="button"
                                      className={styles.taskEditBtn}
                                      title="Edit Task"
                                      aria-label="Edit Task"
                                      onClick={() => setEditingTask({ deliverable, task })}
                                    >
                                      <Pencil size={12} />
                                      <span>Edit</span>
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                      {/* Add New Task Button */}
                      {canManageDeliverablesAndTasks && (
                        <div className={styles.addTaskContainer}>
                          <button
                            type="button"
                            className={styles.addTaskBtn}
                            onClick={() => setActiveDeliverableForTask(deliverable)}
                            title="Add New Task"
                          >
                            <PlusCircle size={16} />
                            <span>Add New Task</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Add New Deliverable Button */}
          {canManageDeliverablesAndTasks && (
            <button
              type="button"
              className={styles.addDeliverableBtn}
              onClick={() => setIsNewDeliverableModalOpen(true)}
              title="Add New Deliverable"
            >
              <Plus size={18} />
              <span>Add New Deliverable</span>
            </button>
          )}
        </div>
      </div>

      {/* Create New Deliverable Modal */}
      <NewDeliverableModal
        isOpen={isNewDeliverableModalOpen}
        onClose={() => setIsNewDeliverableModalOpen(false)}
        jobCode={jobDetail.job_code}
        jobTitle={jobDetail.title}
        defaultDeliverableCode={`OUT${allDeliverables.length + 1}`}
        onSubmit={handleCreateDeliverable}
      />

      {/* Create New Task Modal */}
      {activeDeliverableForTask && (
        <NewTaskModal
          isOpen={!!activeDeliverableForTask}
          onClose={() => setActiveDeliverableForTask(null)}
          projectId={projectId}
          deliverableCode={activeDeliverableForTask.deliverable_code}
          deliverableName={activeDeliverableForTask.name}
          defaultTaskCode={`TASK${totalTasksInJob + 1}`}
          projectEndDate={projectEndDate}
          onSubmit={handleCreateTask}
        />
      )}

      {/* Edit Job Modal */}
      {jobDetail && (
        <EditJobModal
          isOpen={isEditJobModalOpen}
          onClose={() => setIsEditJobModalOpen(false)}
          projectId={projectId}
          jobId={jobDetail.id}
          projectName={jobDetail.projectName || project?.name || `Project ${projectId}`}
          initialData={{
            job_code: jobDetail.job_code,
            title: jobDetail.title,
            pic_uid: jobDetail.pic_uid,
            type: jobDetail.type,
            minimal_job_level: jobDetail.minimal_job_level,
            estimated_hours: jobDetail.estimated_hours,
          }}
          enrolledUsers={enrolledMembers}
          onSuccess={() => {
            setJobOverrides(null);
            fetchJobDetail();
          }}
          onSubmit={handleEditJobSubmit}
        />
      )}

      {/* Edit Deliverable Modal */}
      {editingDeliverable && (
        <EditDeliverableModal
          isOpen={!!editingDeliverable}
          onClose={() => setEditingDeliverable(null)}
          jobCode={jobDetail.job_code}
          jobTitle={jobDetail.title}
          initialData={{
            id: editingDeliverable.id,
            deliverable_code: editingDeliverable.deliverable_code,
            name: editingDeliverable.name,
            workload_weight: editingDeliverable.workload_weight,
          }}
          onSubmit={handleEditDeliverableSubmit}
        />
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <EditTaskModal
          isOpen={!!editingTask}
          onClose={() => setEditingTask(null)}
          projectId={projectId}
          deliverableCode={editingTask.deliverable.deliverable_code}
          deliverableName={editingTask.deliverable.name}
          projectEndDate={projectEndDate}
          initialData={{
            id: editingTask.task.id,
            task_code: editingTask.task.task_code,
            name: editingTask.task.name,
            start_date: editingTask.task.start_date,
            end_date: editingTask.task.end_date,
            weight: editingTask.task.weight,
            assignee_uid: editingTask.task.assignee_uid,
          }}
          onSubmit={handleEditTaskSubmit}
        />
      )}
    </div>
  );
}
