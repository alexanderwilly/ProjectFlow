"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Users,
  Layers,
  ArrowRight,
  Calendar,
  User,
  ListTodo,
  CalendarRange,
  ShieldCheck,
  TrendingUp,
  Pencil,
} from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { useAuth } from "@/contexts/AuthContext";
import EditProjectModal from "@/components/EditProjectModal";
import { useProjectLock } from "@/contexts/ProjectLockContext";
import styles from "./dashboard.module.css";

export interface ProjectDashboardHeader {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  project_leader_uid: string;
  project_leader_name: string;
  project_leader_email?: string;
  isProjectLeader: boolean;
  /** Administrators and the project leader may edit or delete the project. */
  canEditProject: boolean;
  userRole?: string;
}

export interface ProjectDashboardKPI {
  totalJobs: number;
  totalDeliverables: number;
  taskStats: {
    total: number;
    completed: number;
    inProgress: number;
    toReview: number;
    toDo: number;
    overallPercentage: number;
  };
}

export interface ProjectDashboardJobOverview {
  id: string;
  job_code: string;
  title: string;
  pic_uid: string;
  picName: string;
  tasksCount: number;
  progress: number;
}

export interface ProjectDashboardProgressDeliverable {
  id: string;
  code: string;
  name: string;
  letter: string;
  percentComplete: number;
  weight: number;
  estWeightPercentage: number;
  weightPercentage: number;
  total: number;
}

export interface ProjectDashboardProgressJob {
  id: string;
  code: string;
  title: string;
  weight: number;
  estWeightPercentage: number;
  weightPercentage: number;
  deliverables: ProjectDashboardProgressDeliverable[];
}

export interface ProjectDashboardProgressTable {
  jobs: ProjectDashboardProgressJob[];
  totalProjectWeight: number;
  grandTotalPercentage: number;
}

export interface ProjectDashboardPendingValidation {
  id: string;
  job_code: string;
  deliverable_code: string;
  deliverable_name: string;
  task_code: string;
  task_name: string;
  assignee_name: string;
  submitted_at: string;
  status: string;
}

export interface ProjectDashboardValidatorNotification {
  canView: boolean;
  allPendingCount: number;
  pendingValidations: ProjectDashboardPendingValidation[];
}

export interface ProjectDashboardTeamMember {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isLeader: boolean;
  dateJoined: string;
  totalTasks: number;
  completedTasks: number;
  progressPercentage: number;
  workloadLevel: "low" | "moderate" | "high";
  workloadLabel: string;
}

export interface ProjectDashboardData {
  project: ProjectDashboardHeader;
  kpi: ProjectDashboardKPI;
  jobsOverview: ProjectDashboardJobOverview[];
  progressTable: ProjectDashboardProgressTable;
  validatorNotification: ProjectDashboardValidatorNotification;
  teamMembers: ProjectDashboardTeamMember[];
}

const formatToIndonesianDate = (dateStr?: string): string => {
  if (!dateStr) return "-";
  if (dateStr.includes(" ") && !dateStr.includes("T")) {
    return dateStr;
  }
  const months = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agt", "Sep", "Okt", "Nov", "Des"
  ];
  try {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const day = parseInt(parts[2], 10);
      const monthIndex = parseInt(parts[1], 10) - 1;
      const year = parts[0];
      if (!isNaN(day) && monthIndex >= 0 && monthIndex < 12) {
        return `${day} ${months[monthIndex]} ${year}`;
      }
    }
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
};

const formatDateTime = (isoDateStr?: string | null): string => {
  if (!isoDateStr) return "-";
  try {
    const d = new Date(isoDateStr);
    if (isNaN(d.getTime())) return isoDateStr;
    const months = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
      "Jul", "Agt", "Sep", "Okt", "Nov", "Des"
    ];
    const day = String(d.getDate()).padStart(2, "0");
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${day} ${month} ${year}, ${hours}:${minutes}`;
  } catch {
    return isoDateStr;
  }
};

export default function ProjectDashboardPage() {
  const router = useRouter();
  const params = useParams();
  const { user } = useAuth();
  const lock = useProjectLock();
  const projectId = (params?.project_id as string) || "";

  const [dashboardData, setDashboardData] = useState<ProjectDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);

  // Fetch consolidated project dashboard data from backend database
  const fetchDashboard = useCallback(async () => {
    if (!projectId) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/projects/${projectId}/dashboard`);
      setDashboardData(res.data?.data || null);
    } catch (err: any) {
      console.error("Failed to fetch project dashboard:", err);
      setError(
        err.response?.data?.message ||
          "Failed to load project dashboard data from database. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);


  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // 1. Loading State with buffer spinner
  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading project dashboard & metrics...</p>
          <p className={styles.loadingSubtext}>Fetching latest data from database</p>
        </div>
      </div>
    );
  }

  // 2. Error State with Retry
  if (error || !dashboardData) {
    return (
      <div className={styles.container}>
        <div className={styles.errorContainer}>
          <p className={styles.errorText}>
            {error || "Project dashboard data could not be loaded."}
          </p>
          <button type="button" className={styles.retryBtn} onClick={fetchDashboard}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const {
    project,
    kpi,
    jobsOverview,
    progressTable,
    validatorNotification,
    teamMembers,
  } = dashboardData;

  const isProjectLeader = project.isProjectLeader;

  return (
    <div className={styles.container}>
      {/* 1. Project Header Banner */}
      <div className={styles.projectHeader}>
        <div className={styles.headerLeft}>
          <div className={styles.titleRow}>
            <h1 className={styles.projectTitle}>{project.name}</h1>
            <span className={styles.statusPill}>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  backgroundColor: lock.isDisabled
                    ? "#64748b"
                    : lock.isOverdue
                    ? "#f97316"
                    : "#10b981",
                }}
              />
              {lock.isDisabled
                ? "Disabled Project"
                : lock.isOverdue
                ? "Overdue Project"
                : "Active Project"}
            </span>
            {project.canEditProject && (
              <button
                type="button"
                className={styles.editProjectBtn}
                onClick={() => setIsEditProjectModalOpen(true)}
                title="Edit Project Details"
              >
                <Pencil size={13} />
                <span>Edit</span>
              </button>
            )}
          </div>

          <div className={styles.projectMeta}>
            <div className={styles.metaItem}>
              <User size={15} color="#64748b" />
              <span>Project Leader:</span>
              <div className={styles.leaderAvatar}>
                {project.project_leader_name ? project.project_leader_name.charAt(0).toUpperCase() : "P"}
              </div>
              <strong style={{ color: "#1e293b" }}>
                {project.project_leader_name || "Unassigned"}
              </strong>
            </div>

            <div className={styles.metaItem}>
              <Calendar size={15} color="#64748b" />
              <span>
                {formatToIndonesianDate(project.start_date)} - {formatToIndonesianDate(project.end_date)}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.headerActions}>
          {!user?.is_admin && (
            <Link
              href={`/user/dashboard/project/${projectId}/workspace/tasks`}
              className={styles.actionBtnOutline}
            >
              <CheckCircle2 size={15} color="#0d6efd" />
              <span>My Tasks</span>
            </Link>
          )}
          <Link
            href={`/user/dashboard/project/${projectId}/gantt`}
            className={styles.actionBtnOutline}
          >
            <CalendarRange size={15} color="#0284c7" />
            <span>Gantt Chart</span>
          </Link>
          <Link
            href={`/user/dashboard/project/${projectId}/list/jobs`}
            className={styles.actionBtnPrimary}
          >
            <ListTodo size={15} />
            <span>Job List</span>
          </Link>
        </div>
      </div>

      {/* 2. Top KPI Metric Cards Row (3 Grid Cards) */}
      <div className={styles.kpiGrid}>
        {/* Card 1: Total Jobs */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiLeft}>
            <span className={styles.kpiLabel}>Total Jobs</span>
            <span className={styles.kpiValue}>{kpi.totalJobs}</span>
            <span className={styles.kpiSubtext}>
              <span>Active project jobs</span>
            </span>
          </div>
          <div className={`${styles.kpiIconWrapper} ${styles.iconBlue}`}>
            <ListTodo size={22} />
          </div>
        </div>

        {/* Card 2: Total Deliverables */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiLeft}>
            <span className={styles.kpiLabel}>Total Deliverables</span>
            <span className={styles.kpiValue}>{kpi.totalDeliverables}</span>
            <span className={styles.kpiSubtext}>
              <span>Linked across all jobs</span>
            </span>
          </div>
          <div className={`${styles.kpiIconWrapper} ${styles.iconPurple}`}>
            <Layers size={22} />
          </div>
        </div>

        {/* Card 3: Total Tasks */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiLeft}>
            <span className={styles.kpiLabel}>Total Tasks</span>
            <span className={styles.kpiValue}>{kpi.taskStats.total}</span>
            <span className={styles.kpiSubtext}>
              <span className={styles.kpiSubtextSuccess}>
                {kpi.taskStats.completed} Completed
              </span>
              <span> • {kpi.taskStats.inProgress} In Progress</span>
            </span>
          </div>
          <div className={`${styles.kpiIconWrapper} ${styles.iconGreen}`}>
            <CheckCircle2 size={22} />
          </div>
        </div>
      </div>

      {/* 3. Main Dashboard Layout (2 Columns: Left 60%, Right 40%) */}
      <div className={styles.mainGrid}>
        {/* Left Column: Validator Notification & Project Jobs */}
        <div className={styles.leftColumn}>
          {/* Card 1: Validator Notification (Pending Validations) */}
          {validatorNotification.canView && (
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitleWrapper}>
                  <ShieldCheck size={18} color="#d97706" />
                  <h3 className={styles.cardTitle}>Validator Notification</h3>
                  {validatorNotification.allPendingCount > 0 && (
                    <span className={styles.cardBadge}>
                      {validatorNotification.allPendingCount} Pending
                    </span>
                  )}
                </div>
                <Link
                  href={`/user/dashboard/project/${projectId}/list/validations`}
                  className={styles.viewAllLink}
                >
                  <span>View More</span>
                  <ArrowRight size={14} />
                </Link>
              </div>

              {validatorNotification.pendingValidations.length === 0 ? (
                <div className={styles.emptyState}>
                  <CheckCircle2 size={32} color="#10b981" />
                  <p className={styles.emptyStateTitle}>All Caught Up!</p>
                  <p className={styles.emptyStateSubtitle}>
                    {isProjectLeader
                      ? "No pending task validation claims awaiting review in this project."
                      : "No pending validations for your managed jobs."}
                  </p>
                </div>
              ) : (
                <div className={styles.tableContainer}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th className={styles.th}>Code Hierarchy</th>
                        <th className={styles.th}>Task Name</th>
                        <th className={styles.th}>Assignee</th>
                        <th className={styles.th}>Submitted At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {validatorNotification.pendingValidations.map((val) => {
                        const hierarchyCode = `${val.job_code}/${val.deliverable_code}/${val.task_code}`;
                        const initials = val.assignee_name
                          ? val.assignee_name
                              .split(" ")
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join("")
                              .toUpperCase()
                          : "U";

                        return (
                          <tr key={val.id} className={styles.tr}>
                            <td className={styles.td}>
                              <span className={styles.codeBadge}>
                                {hierarchyCode}
                              </span>
                            </td>
                            <td className={styles.td}>
                              <div className={styles.taskCell}>
                                <span className={styles.taskNameText} title={val.task_name}>
                                  {val.task_name}
                                </span>
                                <span className={styles.taskSubText} title={val.deliverable_name}>
                                  {val.deliverable_name}
                                </span>
                              </div>
                            </td>
                            <td className={styles.td}>
                              <div className={styles.assigneeCell}>
                                <div className={styles.assigneeAvatar}>
                                  {initials}
                                </div>
                                <span>{val.assignee_name}</span>
                              </div>
                            </td>
                            <td className={styles.td}>
                              <span className={styles.dateText}>
                                {formatDateTime(val.submitted_at)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Card 2: Project Jobs Overview */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleWrapper}>
                <ListTodo size={18} color="#0d6efd" />
                <h3 className={styles.cardTitle}>Project Jobs</h3>
              </div>
              <Link
                href={`/user/dashboard/project/${projectId}/list/jobs`}
                className={styles.viewAllLink}
              >
                <span>View All Jobs</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className={styles.teamWorkloadList}>
              {jobsOverview.length === 0 ? (
                <div style={{ padding: "1.5rem", textAlign: "center", color: "#64748b", fontSize: "0.875rem" }}>
                  No jobs found in this project.
                </div>
              ) : (
                jobsOverview.map((job) => (
                  <div key={job.id} className={styles.teamMemberRow}>
                    <div className={styles.memberTopSection}>
                      <div className={styles.memberInfo}>
                        <span className={styles.memberName}>{job.title}</span>
                        <span className={styles.memberRole}>
                          PIC: {job.picName} • {job.tasksCount} Tasks
                        </span>
                      </div>
                    </div>
                    <div className={styles.memberProgressWrapper}>
                      <div className={styles.memberProgressBarTrack}>
                        <div
                          className={`${styles.memberProgressBarFill} ${styles.barLow}`}
                          style={{ width: `${job.progress}%` }}
                        />
                      </div>
                      <span className={styles.memberPercentText}>{job.progress}%</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Team Members */}
        <div className={styles.rightColumn}>
          {/* Card 1: Team Members & Workload */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleWrapper}>
                <Users size={18} color="#0d6efd" />
                <h3 className={styles.cardTitle}>Team Members</h3>
                <span
                  className={styles.cardBadge}
                  style={{
                    backgroundColor: "#e0f2fe",
                    color: "#0284c7",
                    borderColor: "#bae6fd",
                  }}
                >
                  {teamMembers.length}
                </span>
              </div>
              <Link
                href={`/user/dashboard/project/${projectId}/team`}
                className={styles.viewAllLink}
              >
                <span>View Details</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className={styles.teamWorkloadList}>
              {teamMembers.length === 0 ? (
                <div style={{ padding: "1.5rem", textAlign: "center", color: "#64748b", fontSize: "0.875rem" }}>
                  No team members enrolled.
                </div>
              ) : (
                teamMembers.map((member) => {
                  const initials = member.fullName
                    ? member.fullName
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()
                    : "M";

                  const barClass =
                    member.workloadLevel === "high"
                      ? styles.barHigh
                      : member.workloadLevel === "moderate"
                        ? styles.barModerate
                        : styles.barLow;

                  return (
                    <div key={member.id} className={styles.teamMemberRow}>
                      <div className={styles.memberTopSection}>
                        <div className={styles.memberAvatar}>
                          {initials}
                        </div>
                        <div className={styles.memberInfo}>
                          <span className={styles.memberName}>{member.fullName}</span>
                          <span className={styles.memberRole}>
                            {member.role} • {member.completedTasks}/{member.totalTasks} Tasks
                          </span>
                        </div>
                      </div>
                      <div className={styles.memberProgressWrapper}>
                        <div className={styles.memberProgressBarTrack}>
                          <div
                            className={`${styles.memberProgressBarFill} ${barClass}`}
                            style={{ width: `${member.progressPercentage}%` }}
                          />
                        </div>
                        <span className={styles.memberPercentText}>
                          {member.progressPercentage}%
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Faint Section Divider */}
      <hr className={styles.sectionDivider} />

      {/* 4. Bottom Full-Width Section: Overall Project Progress Tabular Breakdown */}
      <div className={styles.fullWidthSection}>
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleWrapper}>
              <TrendingUp size={18} color="#0d6efd" />
              <h3 className={styles.cardTitle}>Overall Project Progress</h3>
            </div>
          </div>

          <div className={styles.progressTableContainer}>
            <table className={styles.progressTable}>
              <thead>
                <tr>
                  <th style={{ width: "24%" }}>Job</th>
                  <th style={{ width: "28%" }}>Deliverable</th>
                  <th style={{ textAlign: "right", width: "9%" }}>% Complete</th>
                  <th style={{ textAlign: "right", width: "7%" }}>Weight</th>
                  <th style={{ textAlign: "right", width: "10%" }}>% Weight (Target)</th>
                  <th style={{ textAlign: "right", width: "10%" }}>% Weight (Actual)</th>
                  <th style={{ textAlign: "right", width: "12%" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {progressTable.jobs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        textAlign: "center",
                        padding: "2rem",
                        color: "#64748b",
                      }}
                    >
                      No jobs or deliverables found in this project.
                    </td>
                  </tr>
                ) : (
                  progressTable.jobs.map((job) => (
                    <React.Fragment key={job.id}>
                      {/* Job Header Row */}
                      <tr className={styles.jobGroupRow}>
                        <td>
                          <div className={styles.jobTitleText}>
                            <span className={styles.jobCodeTag}>{job.code}</span>
                            <span>{job.title}</span>
                          </div>
                        </td>
                        <td></td>
                        <td style={{ textAlign: "right" }}></td>
                        <td style={{ textAlign: "right" }} className={styles.jobNeonText}>
                          {job.weight}
                        </td>
                        <td style={{ textAlign: "right" }} className={styles.jobNeonText}>
                          {job.estWeightPercentage.toFixed(2)}%
                        </td>
                        <td style={{ textAlign: "right" }} className={styles.jobNeonText}>
                          {job.weightPercentage.toFixed(2)}%
                        </td>
                        <td style={{ textAlign: "right" }}></td>
                      </tr>

                      {/* Deliverable Sub-rows */}
                      {job.deliverables.map((deliv) => (
                        <tr key={deliv.id} className={styles.deliverableRow}>
                          <td></td>
                          <td>
                            <div className={styles.deliverableTitle}>
                              <span className={styles.delivCodeTag}>{deliv.code}</span>
                              <span className={styles.delivName}>{deliv.name}</span>
                            </div>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {deliv.percentComplete.toFixed(2)}%
                          </td>
                          <td style={{ textAlign: "right" }}>{deliv.weight}</td>
                          <td style={{ textAlign: "right" }}>
                            {deliv.estWeightPercentage.toFixed(2)}%
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {deliv.weightPercentage.toFixed(2)}%
                          </td>
                          <td style={{ textAlign: "right", fontWeight: 600 }}>
                            {deliv.total.toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))
                )}

                {/* Summary Total Row */}
                <tr className={styles.tableTotalRow}>
                  <td colSpan={2} style={{ textAlign: "center", fontWeight: 700 }}>
                    Total
                  </td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td style={{ textAlign: "right", fontWeight: 700, color: "#0d6efd" }}>
                    {progressTable.grandTotalPercentage.toFixed(2)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Below Table Summary Info */}
          <div className={styles.progressTableFooter}>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Total weight:</span>
              <span className={styles.summaryValue}>{progressTable.totalProjectWeight}</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Total percentage:</span>
              <span className={`${styles.summaryValue} ${styles.summaryValueTotal}`}>
                {progressTable.grandTotalPercentage.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Project Modal (administrators and the project leader) */}
      {project.canEditProject && (
        <EditProjectModal
          isOpen={isEditProjectModalOpen}
          onClose={() => setIsEditProjectModalOpen(false)}
          projectId={projectId}
          initialData={{
            name: project.name,
            start_date: project.start_date,
            end_date: project.end_date,
            project_leader_uid: project.project_leader_uid,
            project_leader_name: project.project_leader_name,
            is_disabled: lock.isDisabled,
          }}
          onSuccess={fetchDashboard}
          onDeleteSuccess={() => {
            router.replace("/user/dashboard");
          }}
        />
      )}
    </div>
  );
}
