"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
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
import { api } from "@/app/api/axios";
import { useAuth } from "@/contexts/AuthContext";
import EditProjectModal, { EditProjectFormData } from "@/components/EditProjectModal";
import styles from "./dashboard.module.css";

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

interface TeamMemberItem {
  id: string;
  fullName: string;
  email: string;
  role: string;
  totalTasks: number;
  completedTasks: number;
  progressPercentage: number;
  workloadLevel: "low" | "moderate" | "high";
}

export default function ProjectDashboardPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";
  const { user } = useAuth();

  const [dashboardData, setDashboardData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);

  // Fetch project dashboard data from backend API
  const fetchDashboardData = useCallback(async () => {
    if (!projectId) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/projects/${projectId}/dashboard`);
      setDashboardData(res.data?.data || null);
    } catch (err: any) {
      console.error("Failed to load project dashboard data:", err);
      setError(
        err.response?.data?.message || "Failed to load project dashboard."
      );
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (user && projectId) {
      fetchDashboardData();
    }
  }, [user, projectId, fetchDashboardData]);

  // Handle Edit Project
  const handleEditProject = async (data: EditProjectFormData) => {
    await api.patch(`/projects/${projectId}`, data);
    await fetchDashboardData();
  };

  // 1. Project details & user roles
  const project = dashboardData?.project;
  const userRole = dashboardData?.userRole || {};
  const isProjectLeader = userRole.isProjectLeader || (project?.project_leader_uid === user?.id);
  const isJobPic = userRole.isJobPic || false;
  const canViewValidatorNotification = isProjectLeader || isJobPic;

  const projectJobs: any[] = useMemo(() => dashboardData?.jobs || [], [dashboardData]);
  const projectDeliverables: any[] = useMemo(() => dashboardData?.deliverables || [], [dashboardData]);
  const projectTasks: any[] = useMemo(() => dashboardData?.tasks || [], [dashboardData]);
  const teamMembers: TeamMemberItem[] = useMemo(() => dashboardData?.teamMembers || [], [dashboardData]);
  const validations: any[] = useMemo(() => dashboardData?.validations || [], [dashboardData]);

  const pendingValidations = useMemo(() => validations.slice(0, 5), [validations]);
  const allPendingCount = validations.length;

  // 2. Tasks & Progress Calculations
  const taskStats = useMemo(() => {
    const total = projectTasks.length;
    let completed = 0;
    let inProgress = 0;
    let toReview = 0;
    let toDo = 0;
    let totalProgressSum = 0;

    for (const t of projectTasks) {
      const p = typeof t.progress === "number" ? t.progress : 0;
      totalProgressSum += p;

      if (t.status === "Completed" || p >= 100) {
        completed++;
      } else if (t.status === "Under Review" || t.status === "Pending Review") {
        toReview++;
      } else if (t.status === "In Progress" || p > 0) {
        inProgress++;
      } else {
        toDo++;
      }
    }

    const overallPercentage = total > 0 ? Math.round(totalProgressSum / total) : 0;

    return {
      total,
      completed,
      inProgress,
      toReview,
      toDo,
      overallPercentage,
    };
  }, [projectTasks]);

  // 3. Jobs Overview with Progress
  const jobsOverview = useMemo(() => {
    const deliverablesByJob = new Map<string, string[]>();

    for (const d of projectDeliverables) {
      if (!deliverablesByJob.has(d.job_id)) {
        deliverablesByJob.set(d.job_id, []);
      }
      deliverablesByJob.get(d.job_id)!.push(d.id);
    }

    return projectJobs.map((job) => {
      const delivIds = new Set(deliverablesByJob.get(job.id) || []);
      const tasksInJob = projectTasks.filter((t) => delivIds.has(t.deliverable_id));

      let progressSum = 0;
      for (const t of tasksInJob) {
        progressSum += typeof t.progress === "number" ? t.progress : 0;
      }
      const progress = tasksInJob.length > 0 ? Math.round(progressSum / tasksInJob.length) : 0;

      return {
        ...job,
        picName: job.pic_name || "Unassigned",
        tasksCount: tasksInJob.length,
        progress,
      };
    });
  }, [projectJobs, projectDeliverables, projectTasks]);

  // 4. Overall Project Progress Tabular Breakdown
  const progressTableData = useMemo(() => {
    const deliverablesMap = new Map<string, typeof projectDeliverables>();
    for (const d of projectDeliverables) {
      if (!deliverablesMap.has(d.job_id)) {
        deliverablesMap.set(d.job_id, []);
      }
      deliverablesMap.get(d.job_id)!.push(d);
    }

    interface ProcessedDeliverable {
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

    interface ProcessedJob {
      id: string;
      code: string;
      title: string;
      weight: number;
      estWeightPercentage: number;
      weightPercentage: number;
      deliverables: ProcessedDeliverable[];
    }

    // First pass: gather deliverables with raw weights and % complete
    const tempJobs = projectJobs.map((job) => {
      const delivs = deliverablesMap.get(job.id) || [];
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

      const processedDelivs = delivs.map((d, index) => {
        const tasks = projectTasks.filter((t) => t.deliverable_id === d.id);
        const taskWeightsSum = tasks.reduce(
          (sum, t) => sum + (typeof t.weight === "number" ? t.weight : 0),
          0
        );
        const delivWeight =
          taskWeightsSum > 0 ? taskWeightsSum : (d.workload_weight || 0);
        const delivEstWeight =
          typeof d.workload_weight === "number" ? d.workload_weight : 0;

        let progressSum = 0;
        for (const t of tasks) {
          progressSum += typeof t.progress === "number" ? t.progress : 0;
        }
        const percentComplete =
          tasks.length > 0 ? progressSum / tasks.length : 0;

        return {
          id: d.id,
          code: d.deliverable_code || `OUT${index + 1}`,
          name: d.name,
          letter: alphabet[index % alphabet.length] || `D${index + 1}`,
          percentComplete,
          weight: delivWeight,
          estWeightPercentage: delivEstWeight,
          weightPercentage: 0,
          total: 0,
        };
      });

      const jobWeight = processedDelivs.reduce((sum, d) => sum + d.weight, 0);
      const jobEstWeight = processedDelivs.reduce(
        (sum, d) => sum + d.estWeightPercentage,
        0
      );

      return {
        id: job.id,
        code: job.job_code,
        title: job.title,
        weight: jobWeight,
        estWeightPercentage: jobEstWeight,
        weightPercentage: 0,
        deliverables: processedDelivs,
      };
    });

    const totalProjectWeight = tempJobs.reduce((sum, j) => sum + j.weight, 0);

    let grandTotalPercentage = 0;
    const processedJobs: ProcessedJob[] = tempJobs.map((job) => {
      const jobWeightPercentage =
        totalProjectWeight > 0 ? (job.weight / totalProjectWeight) * 100 : 0;

      const deliverables: ProcessedDeliverable[] = job.deliverables.map((d) => {
        const weightPercentage =
          totalProjectWeight > 0 ? (d.weight / totalProjectWeight) * 100 : 0;
        const total = (d.percentComplete * weightPercentage) / 100;
        grandTotalPercentage += total;

        return {
          ...d,
          weightPercentage,
          total,
        };
      });

      return {
        ...job,
        weightPercentage: jobWeightPercentage,
        deliverables,
      };
    });

    return {
      jobs: processedJobs,
      totalProjectWeight,
      grandTotalPercentage,
    };
  }, [projectJobs, projectDeliverables, projectTasks]);

  // Loading Screen
  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading project workspace...</p>
        </div>
      </div>
    );
  }

  // Error Screen
  if (error || !project) {
    return (
      <div className={styles.container}>
        <div className={styles.errorContainer}>
          <AlertCircle size={36} color="#dc2626" />
          <p className={styles.errorText}>
            {error || "Project details could not be loaded."}
          </p>
          <button
            type="button"
            className={styles.retryBtn}
            onClick={fetchDashboardData}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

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
                  backgroundColor: "#10b981",
                }}
              />
              Active Project
            </span>
            {isProjectLeader && (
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
                {project.project_leader_name ? project.project_leader_name.charAt(0) : "P"}
              </div>
              <strong style={{ color: "#1e293b" }}>
                {project.project_leader_name || "Unassigned"}
              </strong>
            </div>

            <div className={styles.metaItem}>
              <Calendar size={15} color="#64748b" />
              <span>
                {formatToIndonesianDate(project.start_date)} -{" "}
                {formatToIndonesianDate(project.end_date)}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.headerActions}>
          <Link
            href={`/user/dashboard/project/${projectId}/workspace/tasks`}
            className={styles.actionBtnOutline}
          >
            <CheckCircle2 size={15} color="#0d6efd" />
            <span>My Tasks</span>
          </Link>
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
            <span className={styles.kpiValue}>{projectJobs.length}</span>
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
            <span className={styles.kpiValue}>{projectDeliverables.length}</span>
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
            <span className={styles.kpiValue}>{taskStats.total}</span>
            <span className={styles.kpiSubtext}>
              <span className={styles.kpiSubtextSuccess}>
                {taskStats.completed} Completed
              </span>
              <span>• {taskStats.inProgress} In Progress</span>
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
          {/* Card 1: Validator Notification (Pending Validations - Top 5) */}
          {canViewValidatorNotification && (
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitleWrapper}>
                  <ShieldCheck size={18} color="#d97706" />
                  <h3 className={styles.cardTitle}>Validator Notification</h3>
                  {allPendingCount > 0 && (
                    <span className={styles.cardBadge}>
                      {allPendingCount} Pending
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

              {pendingValidations.length === 0 ? (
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
                      {pendingValidations.map((val: any) => {
                        const hierarchyCode = `${val.job_code}/${val.deliverable_code}/${val.task_code}`;
                        const initials = (val.assignee_name || "U")
                          .split(" ")
                          .map((n: string) => n[0])
                          .slice(0, 2)
                          .join("");

                        return (
                          <tr key={val.id} className={styles.tr}>
                            <td className={styles.td}>
                              <span className={styles.codeBadge}>
                                {hierarchyCode}
                              </span>
                            </td>
                            <td className={styles.td}>
                              <div className={styles.taskCell}>
                                <span
                                  className={styles.taskNameText}
                                  title={val.task_name}
                                >
                                  {val.task_name}
                                </span>
                                <span
                                  className={styles.taskSubText}
                                  title={val.deliverable_name}
                                >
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

            {jobsOverview.length === 0 ? (
              <div className={styles.emptyState}>
                <ListTodo size={32} color="#94a3b8" />
                <p className={styles.emptyStateTitle}>No Jobs Yet</p>
                <p className={styles.emptyStateSubtitle}>
                  There are currently no active jobs created for this project.
                </p>
              </div>
            ) : (
              <div className={styles.teamWorkloadList}>
                {jobsOverview.map((job) => (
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
                      <span className={styles.memberPercentText}>
                        {job.progress}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Team Members */}
        <div className={styles.rightColumn}>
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

            {teamMembers.length === 0 ? (
              <div className={styles.emptyState}>
                <Users size={32} color="#94a3b8" />
                <p className={styles.emptyStateTitle}>No Enrolled Members</p>
                <p className={styles.emptyStateSubtitle}>
                  No members are currently enrolled in this project.
                </p>
              </div>
            ) : (
              <div className={styles.teamWorkloadList}>
                {teamMembers.map((member) => {
                  const initials = (member.fullName || "U")
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("");

                  const barClass =
                    member.workloadLevel === "high"
                      ? styles.barHigh
                      : member.workloadLevel === "moderate"
                        ? styles.barModerate
                        : styles.barLow;

                  return (
                    <div key={member.id} className={styles.teamMemberRow}>
                      <div className={styles.memberTopSection}>
                        <div className={styles.memberAvatar}>{initials}</div>
                        <div className={styles.memberInfo}>
                          <span className={styles.memberName}>
                            {member.fullName}
                          </span>
                          <span className={styles.memberRole}>
                            {member.role} • {member.completedTasks}/
                            {member.totalTasks} Tasks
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
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section Divider */}
      <hr className={styles.sectionDivider} />

      {/* 4. Bottom Full-Width Section: Overall Project Progress Breakdown */}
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
                  <th style={{ textAlign: "right", width: "10%" }}>
                    % Weight (Target)
                  </th>
                  <th style={{ textAlign: "right", width: "10%" }}>
                    % Weight (Actual)
                  </th>
                  <th style={{ textAlign: "right", width: "12%" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {progressTableData.jobs.length === 0 ? (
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
                  progressTableData.jobs.map((job) => (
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
                        <td
                          style={{ textAlign: "right" }}
                          className={styles.jobNeonText}
                        >
                          {job.weight}
                        </td>
                        <td
                          style={{ textAlign: "right" }}
                          className={styles.jobNeonText}
                        >
                          {job.estWeightPercentage.toFixed(2)}%
                        </td>
                        <td
                          style={{ textAlign: "right" }}
                          className={styles.jobNeonText}
                        >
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
                              <span className={styles.delivCodeTag}>
                                {deliv.code}
                              </span>
                              <span className={styles.delivName}>
                                {deliv.name}
                              </span>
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
                          <td
                            style={{ textAlign: "right", fontWeight: 600 }}
                          >
                            {deliv.total.toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))
                )}

                {/* Summary Total Row */}
                <tr className={styles.tableTotalRow}>
                  <td
                    colSpan={2}
                    style={{ textAlign: "center", fontWeight: 700 }}
                  >
                    Total
                  </td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td
                    style={{
                      textAlign: "right",
                      fontWeight: 700,
                      color: "#0d6efd",
                    }}
                  >
                    {progressTableData.grandTotalPercentage.toFixed(2)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Below Table Summary Info */}
          <div className={styles.progressTableFooter}>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Total weight:</span>
              <span className={styles.summaryValue}>
                {progressTableData.totalProjectWeight}
              </span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Total percentage:</span>
              <span
                className={`${styles.summaryValue} ${styles.summaryValueTotal}`}
              >
                {progressTableData.grandTotalPercentage.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Project Modal (Project Leader only) */}
      {isProjectLeader && project && (
        <EditProjectModal
          isOpen={isEditProjectModalOpen}
          onClose={() => setIsEditProjectModalOpen(false)}
          initialData={{
            name: project.name,
            start_date: project.start_date,
            end_date: project.end_date,
          }}
          onSubmit={handleEditProject}
        />
      )}
    </div>
  );
}
