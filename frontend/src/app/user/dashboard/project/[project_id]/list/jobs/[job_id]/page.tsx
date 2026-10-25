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
import { useAuth } from "@/contexts/AuthContext";
import { ProjectEnrolledUser } from "@/components/NewJobModal";
import NewDeliverableModal from "@/components/NewDeliverableModal";
import NewTaskModal from "@/components/NewTaskModal";
import EditJobModal from "@/components/EditJobModal";
import EditDeliverableModal from "@/components/EditDeliverableModal";
import EditTaskModal from "@/components/EditTaskModal";
import { useProjectLock } from "@/contexts/ProjectLockContext";
import { lockTooltip, resolveLockReason } from "@/lib/locks";
import { nextFreeCode } from "@/lib/forms";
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
  isOverdue?: boolean;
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
  const { user } = useAuth();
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
  const jobDetail = data?.job || null;
  const enrolledMembers = useMemo(() => data?.enrolledMembers || [], [data]);

  // Role permissions (Admins have read-only view of jobs, deliverables, and tasks)
  const isProjectLeader = !user?.is_admin && !!jobDetail?.isProjectLeader;
  const isJobPic = !user?.is_admin && !!jobDetail?.isJobPic;
  const canManageDeliverablesAndTasks = !user?.is_admin && !!jobDetail?.canManageDeliverablesAndTasks;

  // Editing the job is how the leader extends an overdue job's deadline, so it
  // answers to the project lock only. Everything under the job — deliverables
  // and tasks — is additionally frozen once the job itself is past due.
  const lock = useProjectLock();
  const jobEditLockReason = resolveLockReason(lock);
  const wbsLockReason = resolveLockReason(lock, { jobOverdue: !!jobDetail?.isOverdue });

  // Project end date and job end date constraint
  const projectEndDate = project?.end_date;
  const effectiveTaskMaxDate = useMemo(() => {
    const jobEnd = jobDetail?.end_date || jobDetail?.endDate;
    if (jobEnd && projectEndDate) {
      return jobEnd < projectEndDate ? jobEnd : projectEndDate;
    }
    return jobEnd || projectEndDate;
  }, [jobDetail?.end_date, jobDetail?.endDate, projectEndDate]);

  const allDeliverables: EnrichedJobDeliverable[] = useMemo(() => {
    return jobDetail?.deliverables || [];
  }, [jobDetail]);

  const jobProgress = jobDetail?.jobProgress ?? 0;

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
                className={`${styles.actionBtn} ${jobEditLockReason ? "lockedAction" : ""}`}
                disabled={!!jobEditLockReason}
                title={jobEditLockReason ? lockTooltip(jobEditLockReason) : "Edit Job Details"}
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

              {/* Billable Hours */}
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Billable Hours</span>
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

            {/* Job Timeline */}
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Job Timeline</span>
              <div className={styles.detailValue} style={{ fontSize: "0.875rem", color: "#1e293b", fontWeight: 600 }}>
                <Calendar size={15} color="#0284c7" />
                <span>
                  {formatDate(jobDetail.start_date || jobDetail.startDate)} - {formatDate(jobDetail.end_date || jobDetail.endDate)}
                </span>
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
                          className={`${styles.bannerEditBtn} ${wbsLockReason ? "lockedAction" : ""}`}
                          disabled={!!wbsLockReason}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingDeliverable(deliverable);
                          }}
                          title={wbsLockReason ? lockTooltip(wbsLockReason) : "Edit Deliverable"}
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
                                      className={`${styles.taskEditBtn} ${wbsLockReason ? "lockedAction" : ""}`}
                                      disabled={!!wbsLockReason}
                                      title={wbsLockReason ? lockTooltip(wbsLockReason) : "Edit Task"}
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
                            className={`${styles.addTaskBtn} ${wbsLockReason ? "lockedAction" : ""}`}
                            disabled={!!wbsLockReason}
                            onClick={() => setActiveDeliverableForTask(deliverable)}
                            title={wbsLockReason ? lockTooltip(wbsLockReason) : "Add New Task"}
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
              className={`${styles.addDeliverableBtn} ${wbsLockReason ? "lockedAction" : ""}`}
              disabled={!!wbsLockReason}
              onClick={() => setIsNewDeliverableModalOpen(true)}
              title={wbsLockReason ? lockTooltip(wbsLockReason) : "Add New Deliverable"}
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
        projectId={projectId}
        jobId={jobId}
        jobCode={jobDetail.job_code}
        jobTitle={jobDetail.title}
        defaultDeliverableCode={nextFreeCode("OUT", allDeliverables.map((d) => d.deliverable_code))}
        onSuccess={fetchJobDetail}
      />

      {/* Create New Task Modal */}
      {activeDeliverableForTask && (
        <NewTaskModal
          isOpen={!!activeDeliverableForTask}
          onClose={() => setActiveDeliverableForTask(null)}
          projectId={projectId}
          jobId={jobId}
          deliverableId={activeDeliverableForTask.id}
          deliverableCode={activeDeliverableForTask.deliverable_code}
          deliverableName={activeDeliverableForTask.name}
          defaultTaskCode={nextFreeCode("TASK", allDeliverables.flatMap((d) => d.tasks.map((t) => t.task_code)))}
          jobStartDate={jobDetail?.start_date || undefined}
          projectEndDate={effectiveTaskMaxDate}
          enrolledUsers={enrolledMembers}
          onSuccess={fetchJobDetail}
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
          projectStartDate={project?.start_date}
          projectEndDate={project?.end_date}
          isJobOverdue={!!jobDetail.isOverdue}
          initialData={{
            job_code: jobDetail.job_code,
            title: jobDetail.title,
            pic_uid: jobDetail.pic_uid,
            type: jobDetail.type,
            minimal_job_level: jobDetail.minimal_job_level,
            estimated_hours: jobDetail.estimated_hours,
            start_date: jobDetail.start_date || jobDetail.startDate,
            end_date: jobDetail.end_date || jobDetail.endDate,
          }}
          enrolledUsers={enrolledMembers}
          onSuccess={fetchJobDetail}
          onDeleteSuccess={() => {
            router.replace(`/user/dashboard/project/${projectId}/list/jobs`);
          }}
        />
      )}

      {/* Edit Deliverable Modal */}
      {editingDeliverable && (
        <EditDeliverableModal
          isOpen={!!editingDeliverable}
          onClose={() => setEditingDeliverable(null)}
          projectId={projectId}
          jobId={jobId}
          jobCode={jobDetail.job_code}
          jobTitle={jobDetail.title}
          initialData={{
            id: editingDeliverable.id,
            deliverable_code: editingDeliverable.deliverable_code,
            name: editingDeliverable.name,
            workload_weight: editingDeliverable.workload_weight,
          }}
          onSuccess={fetchJobDetail}
        />
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <EditTaskModal
          isOpen={!!editingTask}
          onClose={() => setEditingTask(null)}
          projectId={projectId}
          jobId={jobId}
          deliverableId={editingTask.deliverable.id}
          deliverableCode={editingTask.deliverable.deliverable_code}
          deliverableName={editingTask.deliverable.name}
          jobStartDate={jobDetail?.start_date || undefined}
          projectEndDate={effectiveTaskMaxDate}
          initialData={{
            id: editingTask.task.id,
            task_code: editingTask.task.task_code,
            name: editingTask.task.name,
            start_date: editingTask.task.start_date,
            end_date: editingTask.task.end_date,
            weight: editingTask.task.weight,
            assignee_uid: editingTask.task.assignee_uid,
          }}
          enrolledUsers={enrolledMembers}
          onSuccess={fetchJobDetail}
        />
      )}
    </div>
  );
}
