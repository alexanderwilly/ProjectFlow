"use client";

import React, { useState, useMemo } from "react";
import { useParams } from "next/navigation";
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
import { getEnrichedJobDetail } from "@/lib/data/jobs";
import styles from "./job-detail.module.css";

export default function JobDetailPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";
  const jobId = (params?.job_id as string) || "";

  // State to track collapsed deliverables (default: all expanded)
  const [collapsedDeliverables, setCollapsedDeliverables] = useState<Record<string, boolean>>({});

  // Toggle single deliverable accordion
  const toggleDeliverable = (deliverableId: string) => {
    setCollapsedDeliverables((prev) => ({
      ...prev,
      [deliverableId]: !prev[deliverableId],
    }));
  };

  // Load enriched job detail
  const jobDetail = useMemo(() => {
    if (!jobId) return null;
    return getEnrichedJobDetail(projectId, jobId);
  }, [projectId, jobId]);

  if (!jobDetail) {
    return (
      <div className={styles.container}>
        <Link href={`/user/dashboard/project/${projectId}/list/jobs`} className={styles.backLink}>
          <ArrowLeft size={16} /> Back to Job List
        </Link>
        <div style={{ background: "#ffffff", padding: "3rem", borderRadius: "0.75rem", border: "1px solid #e5e7eb", textAlign: "center" }}>
          <h2 style={{ fontSize: "1.25rem", color: "#1f2937", marginBottom: "0.5rem" }}>Job Not Found</h2>
          <p style={{ color: "#6b7280" }}>The requested job does not exist for this project.</p>
        </div>
      </div>
    );
  }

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

            <button
              type="button"
              className={styles.actionBtn}
              title="Edit Job Details"
            >
              <Pencil size={15} />
              <span>Edit Job</span>
            </button>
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
                  <span>{jobDetail.estimated_hours.toFixed(1)} hrs</span>
                </div>
              </div>

              {/* Remaining Hours */}
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Remaining Hours</span>
                <div className={styles.detailValue}>
                  <Clock size={16} color="#64748b" />
                  <span>{jobDetail.remainingHours.toFixed(1)} hrs</span>
                </div>
              </div>
            </div>

            {/* Progress Row (Horizontally Expanded) */}
            <div className={styles.progressRow}>
              {/* Claimed Progress */}
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Claimed Progress</span>
                <div className={styles.progressWrapper}>
                  <div className={styles.progressValueRow}>
                    <span>Day Progression</span>
                    <span>{jobDetail.claimedProgress}%</span>
                  </div>
                  <div className={styles.progressBarTrack}>
                    <div
                      className={styles.progressBarClaimed}
                      style={{ width: `${jobDetail.claimedProgress}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Validated Progress */}
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Validated Progress</span>
                <div className={styles.progressWrapper}>
                  <div className={styles.progressValueRow}>
                    <span>Tasks Average</span>
                    <span>{jobDetail.validatedProgress}%</span>
                  </div>
                  <div className={styles.progressBarTrack}>
                    <div
                      className={styles.progressBarValidated}
                      style={{ width: `${jobDetail.validatedProgress}%` }}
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
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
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
          {jobDetail.deliverables.map((deliverable) => {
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
                    <button
                      type="button"
                      className={styles.bannerEditBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                      title="Edit Deliverable"
                      aria-label="Edit Deliverable"
                    >
                      <Pencil size={13} />
                      <span>Edit</span>
                    </button>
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
                                <button
                                  type="button"
                                  className={styles.taskEditBtn}
                                  title="Edit Task"
                                  aria-label="Edit Task"
                                >
                                  <Pencil size={12} />
                                  <span>Edit</span>
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                    {/* Add New Task Button */}
                    <div className={styles.addTaskContainer}>
                      <button
                        type="button"
                        className={styles.addTaskBtn}
                        title="Add New Task"
                      >
                        <PlusCircle size={16} />
                        <span>Add New Task</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Add New Deliverable Button */}
          <button
            type="button"
            className={styles.addDeliverableBtn}
            title="Add New Deliverable"
          >
            <Plus size={18} />
            <span>Add New Deliverable</span>
          </button>
        </div>
      </div>
    </div>
  );
}
