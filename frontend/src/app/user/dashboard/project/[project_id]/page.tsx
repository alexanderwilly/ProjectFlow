"use client";

import React, { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  Layers,
  ArrowRight,
  Calendar,
  User,
  ListTodo,
  CalendarRange,
  FileText,
  ShieldCheck,
  BarChart3,
  TrendingUp,
  Pencil,
} from "lucide-react";
import projectsData from "@/db/projects.json";
import usersData from "@/db/users.json";
import jobsData from "@/db/jobs.json";
import deliverablesData from "@/db/deliverables.json";
import tasksData from "@/db/tasks.json";
import currentUser from "@/db/current_user.json";
import {
  getProjectValidations,
  getValidatorProjectValidations,
  EnrichedValidation,
} from "@/lib/data/validations";
import { getProjectTeamWorkload, TeamMemberWorkload } from "@/lib/data/team";
import EditProjectModal, { EditProjectFormData } from "@/components/EditProjectModal";
import styles from "./dashboard.module.css";

const formatToIndonesianDate = (dateStr?: string): string => {
  if (!dateStr) return "-";
  // If already formatted like "10 Agt 2026"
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
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // 1. Project details
  const project = useMemo(() => {
    return projectsData.find((p) => p.id === projectId);
  }, [projectId]);

  const [customProjectName, setCustomProjectName] = useState<string | null>(null);
  const [customEndDate, setCustomEndDate] = useState<string | null>(null);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);

  const projectName = customProjectName || (project ? project.name : `Project ${projectId}`);
  const projectEndDate = customEndDate || (project ? project.end_date : "");

  const handleEditProject = (data: EditProjectFormData) => {
    setCustomProjectName(data.name);
    setCustomEndDate(data.end_date);
  };

  const leaderUser = useMemo(() => {
    if (!project) return null;
    return usersData.find((u) => u.id === project.project_leader_uid);
  }, [project]);

  // 2. Project Jobs, Deliverables, and Tasks
  const projectJobs = useMemo(() => {
    if (!projectId) return [];
    return jobsData.filter((j) => String(j.project_id) === String(projectId));
  }, [projectId]);

  const projectDeliverables = useMemo(() => {
    const jobIds = new Set(projectJobs.map((j) => j.id));
    return deliverablesData.filter((d) => jobIds.has(d.job_id));
  }, [projectJobs]);

  const projectTasks = useMemo(() => {
    const deliverableIds = new Set(projectDeliverables.map((d) => d.id));
    return tasksData.filter((t) => deliverableIds.has(t.deliverable_id));
  }, [projectDeliverables]);

  // 3. User Role in this project
  const isProjectLeader = useMemo(() => {
    if (!project || !currentUser?.id) return false;
    return project.project_leader_uid === currentUser.id;
  }, [project]);

  const isJobPic = useMemo(() => {
    if (!currentUser?.id) return false;
    return projectJobs.some((j) => j.pic_uid === currentUser.id);
  }, [projectJobs]);

  const canViewValidatorNotification = isProjectLeader || isJobPic;

  // 4. Tasks & Progress Calculations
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

  // 5. Total Estimated and Tracked Hours
  const hoursStats = useMemo(() => {
    let totalEstimatedHours = 0;
    for (const j of projectJobs) {
      totalEstimatedHours += j.estimated_hours || 0;
    }

    const teamWorkload = getProjectTeamWorkload(projectId);
    let totalCompletedHours = 0;
    for (const m of teamWorkload) {
      totalCompletedHours += m.completedHours || 0;
    }

    return {
      totalEstimated: totalEstimatedHours,
      totalCompleted: Math.round(totalCompletedHours),
    };
  }, [projectJobs, projectId]);

  // 6. Pending Validations for Validator Notification (Top 5)
  const { pendingValidations, allPendingCount } = useMemo(() => {
    if (!projectId || !canViewValidatorNotification) {
      return { pendingValidations: [], allPendingCount: 0 };
    }

    let allPending: EnrichedValidation[] = [];
    if (isProjectLeader) {
      allPending = getProjectValidations(projectId).filter((v) => v.status === "pending");
    } else if (isJobPic) {
      allPending = getValidatorProjectValidations(projectId, currentUser.id).filter(
        (v) => v.status === "pending"
      );
    }

    return {
      pendingValidations: allPending.slice(0, 5),
      allPendingCount: allPending.length,
    };
  }, [projectId, canViewValidatorNotification, isProjectLeader, isJobPic]);

  // 7. Team Members & Workload
  const teamMembers = useMemo(() => {
    if (!projectId) return [];
    return getProjectTeamWorkload(projectId);
  }, [projectId]);

  // 8. Jobs Overview with Progress
  const jobsOverview = useMemo(() => {
    const usersMap = new Map(usersData.map((u) => [u.id, u]));
    const deliverablesByJob = new Map<string, string[]>();

    for (const d of projectDeliverables) {
      if (!deliverablesByJob.has(d.job_id)) {
        deliverablesByJob.set(d.job_id, []);
      }
      deliverablesByJob.get(d.job_id)!.push(d.id);
    }

    return projectJobs.map((job) => {
      const picUser = usersMap.get(job.pic_uid);
      const delivIds = new Set(deliverablesByJob.get(job.id) || []);
      const tasksInJob = projectTasks.filter((t) => delivIds.has(t.deliverable_id));

      let progressSum = 0;
      for (const t of tasksInJob) {
        progressSum += typeof t.progress === "number" ? t.progress : 0;
      }
      const progress = tasksInJob.length > 0 ? Math.round(progressSum / tasksInJob.length) : 0;

      return {
        ...job,
        picName: picUser ? picUser.full_name : "Unassigned",
        tasksCount: tasksInJob.length,
        progress,
      };
    });
  }, [projectJobs, projectDeliverables, projectTasks]);

  // 9. Overall Project Progress Tabular Breakdown
  const progressTableData = useMemo(() => {
    // Group deliverables by job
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
      weightPercentage: number;
      total: number;
    }

    interface ProcessedJob {
      id: string;
      code: string;
      title: string;
      weight: number;
      weightPercentage: number;
      deliverables: ProcessedDeliverable[];
    }

    // First pass: gather deliverables with raw weights and % complete
    const tempJobs = projectJobs.map((job) => {
      const delivs = deliverablesMap.get(job.id) || [];
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

      const processedDelivs = delivs.map((d, index) => {
        const tasks = projectTasks.filter((t) => t.deliverable_id === d.id);
        const taskWeightsSum = tasks.reduce((sum, t) => sum + (typeof t.weight === "number" ? t.weight : 0), 0);
        const delivWeight = taskWeightsSum > 0 ? taskWeightsSum : (d.workload_weight || 0);

        let progressSum = 0;
        for (const t of tasks) {
          progressSum += typeof t.progress === "number" ? t.progress : 0;
        }
        const percentComplete = tasks.length > 0 ? progressSum / tasks.length : 0;

        return {
          id: d.id,
          code: d.deliverable_code || `OUT${index + 1}`,
          name: d.name,
          letter: alphabet[index % alphabet.length] || `D${index + 1}`,
          percentComplete,
          weight: delivWeight,
          weightPercentage: 0,
          total: 0,
        };
      });

      const jobWeight = processedDelivs.reduce((sum, d) => sum + d.weight, 0);

      return {
        id: job.id,
        code: job.job_code,
        title: job.title,
        weight: jobWeight,
        weightPercentage: 0,
        deliverables: processedDelivs,
      };
    });

    // Compute total project weight
    const totalProjectWeight = tempJobs.reduce((sum, j) => sum + j.weight, 0);

    // Second pass: compute weightPercentage and total contribution
    let grandTotalPercentage = 0;

    const processedJobs: ProcessedJob[] = tempJobs.map((job) => {
      const jobWeightPercentage = totalProjectWeight > 0 ? (job.weight / totalProjectWeight) * 100 : 0;

      const deliverables: ProcessedDeliverable[] = job.deliverables.map((d) => {
        const weightPercentage = totalProjectWeight > 0 ? (d.weight / totalProjectWeight) * 100 : 0;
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

  return (
    <div className={styles.container}>
      {/* 1. Project Header Banner */}
      <div className={styles.projectHeader}>
        <div className={styles.headerLeft}>
          <div className={styles.titleRow}>
            <h1 className={styles.projectTitle}>{projectName}</h1>
            <span className={styles.statusPill}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#10b981" }} />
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
                {leaderUser ? leaderUser.full_name.charAt(0) : "P"}
              </div>
              <strong style={{ color: "#1e293b" }}>
                {leaderUser ? leaderUser.full_name : "Unassigned"}
              </strong>
            </div>

            <div className={styles.metaItem}>
              <Calendar size={15} color="#64748b" />
              <span>
                {formatToIndonesianDate(project?.start_date)} - {formatToIndonesianDate(projectEndDate)}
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

      {/* 2. Top KPI Metric Cards Row (4 Grid Cards) */}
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

        {/* Card 4: Hours Progress */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiLeft}>
            <span className={styles.kpiLabel}>Hours Progress</span>
            <span className={styles.kpiValue}>{hoursStats.totalCompleted}h</span>
            <span className={styles.kpiSubtext}>
              <span>of {hoursStats.totalEstimated}h estimated</span>
            </span>
          </div>
          <div className={`${styles.kpiIconWrapper} ${styles.iconAmber}`}>
            <Clock size={22} />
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
                      {pendingValidations.map((val) => {
                        const hierarchyCode = `${val.job_code}/${val.deliverable_code}/${val.task_code}`;
                        const initials = val.assignee_name
                          .split(" ")
                          .map((n) => n[0])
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
              {jobsOverview.map((job) => (
                <div key={job.id} className={styles.teamMemberRow}>
                  <div className={styles.memberInfo}>
                    <span className={styles.memberName}>{job.title}</span>
                    <span className={styles.memberRole}>
                      PIC: {job.picName} • {job.tasksCount} Tasks
                    </span>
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
              ))}
            </div>
          </div>
        </div>

        {/* Right / Sidebar Column: Team Members */}
        <div className={styles.rightColumn}>
          {/* Card 1: Team Members & Workload */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleWrapper}>
                <Users size={18} color="#0d6efd" />
                <h3 className={styles.cardTitle}>Team Members</h3>
                <span className={styles.cardBadge} style={{ backgroundColor: "#e0f2fe", color: "#0284c7", borderColor: "#bae6fd" }}>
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
              {teamMembers.map((member: TeamMemberWorkload) => {
                const initials = member.fullName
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
                    <div className={styles.memberAvatar}>
                      {initials}
                    </div>
                    <div className={styles.memberInfo}>
                      <span className={styles.memberName}>{member.fullName}</span>
                      <span className={styles.memberRole}>
                        {member.role} • {member.completedTasks}/{member.totalTasks} Tasks
                      </span>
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
                  <th style={{ width: "26%" }}>Job</th>
                  <th style={{ width: "34%" }}>Deliverable</th>
                  <th style={{ textAlign: "right", width: "10%" }}>% Complete</th>
                  <th style={{ textAlign: "right", width: "8%" }}>Weight</th>
                  <th style={{ textAlign: "right", width: "11%" }}>% Weight</th>
                  <th style={{ textAlign: "right", width: "11%" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {progressTableData.jobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "1.5rem", color: "#64748b" }}>
                      No jobs or deliverables found in this project.
                    </td>
                  </tr>
                ) : (
                  progressTableData.jobs.map((job) => (
                    <React.Fragment key={job.id}>
                      {/* Job Header Row (Black with neon cyan-blue text) */}
                      <tr className={styles.jobGroupRow}>
                        <td>
                          <div className={styles.jobTitleText}>
                            <span className={styles.jobCodeTag}>{job.code}</span>
                            <span>{job.title}</span>
                          </div>
                        </td>
                        <td></td>
                        <td style={{ textAlign: "right" }}></td>
                        <td style={{ textAlign: "right" }} className={styles.jobNeonText}>{job.weight}</td>
                        <td style={{ textAlign: "right" }} className={styles.jobNeonText}>{job.weightPercentage.toFixed(2)}%</td>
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
                          <td style={{ textAlign: "right" }}>{deliv.percentComplete.toFixed(2)}%</td>
                          <td style={{ textAlign: "right" }}>{deliv.weight}</td>
                          <td style={{ textAlign: "right" }}>{deliv.weightPercentage.toFixed(2)}%</td>
                          <td style={{ textAlign: "right", fontWeight: 600 }}>{deliv.total.toFixed(2)}%</td>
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
                  <td style={{ textAlign: "right", fontWeight: 700, color: "#0d6efd" }}>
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
              <span className={styles.summaryValue}>{progressTableData.totalProjectWeight}</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Total percentage:</span>
              <span className={`${styles.summaryValue} ${styles.summaryValueTotal}`}>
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
            name: projectName,
            start_date: project.start_date,
            end_date: projectEndDate,
          }}
          onSubmit={handleEditProject}
        />
      )}
    </div>
  );
}
