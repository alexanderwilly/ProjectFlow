"use client";

import React, { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  LayoutGrid,
  List as ListIcon,
  Plus,
  FileText,
  ShieldCheck,
  ArrowRight,
  User as UserIcon,
  Clock,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Briefcase,
  Award,
} from "lucide-react";
import { getEnrichedJobsByProject, EnrichedJob, User } from "@/lib/data/jobs";
import projectsData from "@/db/projects.json";
import usersData from "@/db/users.json";
import NewJobModal, { NewJobFormData } from "@/components/NewJobModal";
import styles from "./jobs.module.css";

type ViewMode = "list" | "grid";
type TypeFilter = "all" | "quantitative" | "qualitative";
type SortField = "title" | "type" | "pic" | "level" | "hours" | "claimed" | "validated" | null;
type SortDirection = "asc" | "desc";

export default function JobListPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = (params?.project_id as string);

  // Get project information
  const project = projectsData.find((p) => p.id === projectId);
  const projectName = project ? project.name : `Project ${projectId}`;

  // State management
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [isNewJobModalOpen, setIsNewJobModalOpen] = useState(false);
  const [customJobs, setCustomJobs] = useState<EnrichedJob[]>([]);

  // Load enriched jobs for this project
  const rawJobs = useMemo(() => {
    return getEnrichedJobsByProject(projectId);
  }, [projectId]);

  // Combine raw dataset and user-created jobs
  const allJobs = useMemo(() => {
    return [...rawJobs, ...customJobs];
  }, [rawJobs, customJobs]);

  // Handle Create Job
  const handleCreateJob = (formData: NewJobFormData) => {
    const picUser = (usersData as User[]).find((u) => u.id === formData.pic_uid) || {
      id: formData.pic_uid,
      full_name: "Assigned PIC",
      email: "",
      skill_level: formData.minimal_job_level,
    };

    const newJob: EnrichedJob = {
      id: `j_new_${Date.now()}`,
      project_id: projectId,
      job_code: formData.job_code,
      title: formData.title,
      pic_uid: formData.pic_uid,
      type: formData.type,
      minimal_job_level: formData.minimal_job_level,
      estimated_hours: formData.estimated_hours,
      created_at: new Date().toISOString(),
      modified_at: new Date().toISOString(),
      projectName,
      pic: picUser,
      deliverables: [],
      tasks: [],
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
      claimedProgress: 0,
      validatedProgress: 0,
      remainingHours: formData.estimated_hours,
      picMeetsMinLevel: picUser.skill_level >= formData.minimal_job_level,
    };

    setCustomJobs((prev) => [...prev, newJob]);
  };

  // Handle Sort Toggle
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Filtered & Sorted Jobs
  const filteredAndSortedJobs = useMemo(() => {
    let result = allJobs.filter((job) => {
      const matchesSearch =
        job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.job_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.pic.full_name.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = typeFilter === "all" || job.type === typeFilter;

      return matchesSearch && matchesType;
    });

    if (sortField) {
      result = [...result].sort((a, b) => {
        let aVal: string | number = 0;
        let bVal: string | number = 0;

        switch (sortField) {
          case "title":
            aVal = a.title.toLowerCase();
            bVal = b.title.toLowerCase();
            break;
          case "type":
            aVal = a.type;
            bVal = b.type;
            break;
          case "pic":
            aVal = a.pic.full_name.toLowerCase();
            bVal = b.pic.full_name.toLowerCase();
            break;
          case "level":
            aVal = a.minimal_job_level;
            bVal = b.minimal_job_level;
            break;
          case "hours":
            aVal = a.estimated_hours;
            bVal = b.estimated_hours;
            break;
          case "claimed":
            aVal = a.claimedProgress;
            bVal = b.claimedProgress;
            break;
          case "validated":
            aVal = a.validatedProgress;
            bVal = b.validatedProgress;
            break;
        }

        if (typeof aVal === "string" && typeof bVal === "string") {
          return sortDirection === "asc"
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }
        return sortDirection === "asc"
          ? (aVal as number) - (bVal as number)
          : (bVal as number) - (aVal as number);
      });
    }

    return result;
  }, [rawJobs, searchQuery, typeFilter, sortField, sortDirection]);

  // Navigate to job detail page
  const handleJobClick = (jobId: string) => {
    router.push(`/user/dashboard/project/${projectId}/list/jobs/${jobId}`);
  };

  return (
    <div className={styles.container}>
      {/* Header Area */}
      <div className={styles.headerSection}>
        <div className={styles.titleArea}>
          <h1 className={styles.pageTitle}>
            Project Jobs
            <span className={styles.countBadge}>{allJobs.length} Jobs</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Overview and progress breakdown for <strong>{projectName}</strong>
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          {/* Search Box */}
          <div className={styles.searchBox}>
            <Search size={18} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search by job title, code, or PIC..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          {/* Type Filter Buttons */}
          <div className={styles.filterGroup}>
            <button
              type="button"
              className={`${styles.filterBtn} ${typeFilter === "all" ? styles.filterBtnActive : ""}`}
              onClick={() => setTypeFilter("all")}
            >
              All Types
            </button>
            <button
              type="button"
              className={`${styles.filterBtn} ${typeFilter === "quantitative" ? styles.filterBtnActive : ""}`}
              onClick={() => setTypeFilter("quantitative")}
            >
              Quantitative
            </button>
            <button
              type="button"
              className={`${styles.filterBtn} ${typeFilter === "qualitative" ? styles.filterBtnActive : ""}`}
              onClick={() => setTypeFilter("qualitative")}
            >
              Qualitative
            </button>
          </div>
        </div>

        <div className={styles.toolbarRight}>
          {/* View Toggles (List / Grid) */}
          <div className={styles.viewToggles}>
            <button
              type="button"
              className={`${styles.toggleBtn} ${viewMode === "grid" ? styles.activeToggle : ""}`}
              onClick={() => setViewMode("grid")}
              title="Grid View"
              aria-label="Grid View"
            >
              <LayoutGrid size={18} />
            </button>
            <button
              type="button"
              className={`${styles.toggleBtn} ${viewMode === "list" ? styles.activeToggle : ""}`}
              onClick={() => setViewMode("list")}
              title="List View"
              aria-label="List View"
            >
              <ListIcon size={18} />
            </button>
          </div>

          {/* New Job Button */}
          <button
            type="button"
            className={styles.newJobBtn}
            onClick={() => setIsNewJobModalOpen(true)}
          >
            <Plus size={18} />
            <span>New Job</span>
          </button>
        </div>
      </div>

      {/* Main Content (List / Grid) */}
      {viewMode === "list" ? (
        <div className={styles.listView}>
          <table className={styles.table}>
            <thead className={styles.tableHeader}>
              <tr>
                <th
                  className={`${styles.th} ${styles.sortableHeader} ${styles.colJob}`}
                  onClick={() => handleSort("title")}
                >
                  <div className={styles.sortContent}>
                    <span>Job Title</span>
                    {sortField === "title" && (
                      <span className={styles.sortArrow}>
                        {sortDirection === "asc" ? "↑" : "↓"}
                      </span>
                    )}
                  </div>
                </th>
                <th
                  className={`${styles.th} ${styles.sortableHeader}`}
                  onClick={() => handleSort("type")}
                >
                  <div className={styles.sortContent}>
                    <span>Type</span>
                    {sortField === "type" && (
                      <span className={styles.sortArrow}>
                        {sortDirection === "asc" ? "↑" : "↓"}
                      </span>
                    )}
                  </div>
                </th>
                <th
                  className={`${styles.th} ${styles.sortableHeader}`}
                  onClick={() => handleSort("pic")}
                >
                  <div className={styles.sortContent}>
                    <span>PIC</span>
                    {sortField === "pic" && (
                      <span className={styles.sortArrow}>
                        {sortDirection === "asc" ? "↑" : "↓"}
                      </span>
                    )}
                  </div>
                </th>
                <th
                  className={`${styles.th} ${styles.sortableHeader}`}
                  style={{ textAlign: "center" }}
                  onClick={() => handleSort("level")}
                >
                  <div className={styles.sortContent} style={{ justifyContent: "center", width: "100%" }}>
                    <span>Min Level</span>
                    {sortField === "level" && (
                      <span className={styles.sortArrow}>
                        {sortDirection === "asc" ? "↑" : "↓"}
                      </span>
                    )}
                  </div>
                </th>
                <th
                  className={`${styles.th} ${styles.sortableHeader}`}
                  onClick={() => handleSort("hours")}
                >
                  <div className={styles.sortContent}>
                    <span>Est. / Rem. Hours</span>
                    {sortField === "hours" && (
                      <span className={styles.sortArrow}>
                        {sortDirection === "asc" ? "↑" : "↓"}
                      </span>
                    )}
                  </div>
                </th>
                <th
                  className={`${styles.th} ${styles.sortableHeader}`}
                  onClick={() => handleSort("validated")}
                >
                  <div className={styles.sortContent}>
                    <span>Progress (Claimed / Validated)</span>
                    {sortField === "validated" && (
                      <span className={styles.sortArrow}>
                        {sortDirection === "asc" ? "↑" : "↓"}
                      </span>
                    )}
                  </div>
                </th>
                <th className={styles.th} style={{ textAlign: "right" }}>
                  Quick Actions
                </th>
              </tr>
            </thead>
            <tbody className={styles.tableBody}>
              {filteredAndSortedJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className={styles.emptyState}>
                    <Briefcase size={36} className={styles.emptyIcon} />
                    <p>No jobs found matching your filter criteria.</p>
                  </td>
                </tr>
              ) : (
                filteredAndSortedJobs.map((job) => (
                  <tr
                    key={job.id}
                    onClick={() => handleJobClick(job.id)}
                    style={{ cursor: "pointer" }}
                  >
                    {/* Job Title & Code */}
                    <td className={styles.td}>
                      <div className={styles.jobTitleBlock}>
                        <span className={styles.jobCodePill}>{job.job_code}</span>
                        <span className={styles.jobTitleText}>{job.title}</span>
                        <div className={styles.jobMetaRow}>
                          <Calendar size={13} />
                          <span>
                            {job.startDate} - {job.endDate}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Job Type */}
                    <td className={styles.td}>
                      <span
                        className={`${styles.typeBadge} ${job.type === "quantitative"
                          ? styles.typeQuantitative
                          : styles.typeQualitative
                          }`}
                      >
                        {job.type}
                      </span>
                    </td>

                    {/* PIC */}
                    <td className={styles.td}>
                      <div className={styles.picCell}>
                        <div className={styles.picAvatar}>
                          {job.pic.full_name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")}
                        </div>
                        <div className={styles.picInfo}>
                          <span className={styles.picName}>{job.pic.full_name}</span>
                        </div>
                      </div>
                    </td>

                    {/* Minimal Level */}
                    <td className={styles.td} style={{ textAlign: "center" }}>
                      <span className={styles.levelBadge}>
                        <Award size={14} className={styles.levelBadgeIcon} />
                        Level {job.minimal_job_level}
                      </span>
                    </td>

                    {/* Estimated & Remaining Hours */}
                    <td className={styles.td}>
                      <div className={styles.hoursCell}>
                        <span className={styles.estHours}>{job.estimated_hours.toFixed(1)} hrs est.</span>
                        <span className={styles.remHours}>
                          {job.remainingHours.toFixed(1)} hrs remaining
                        </span>
                      </div>
                    </td>

                    {/* Progress (Claimed vs Validated) */}
                    <td className={styles.td}>
                      <div className={styles.progressCell}>
                        {/* Claimed Progress (Day Progression) */}
                        <div className={styles.progressItem}>
                          <div className={styles.progressLabelRow}>
                            <span className={styles.progressLabelText}>Claimed (Day)</span>
                            <span className={styles.progressValue}>{job.claimedProgress}%</span>
                          </div>
                          <div className={styles.progressBarContainer}>
                            <div
                              className={styles.progressBarClaimed}
                              style={{ width: `${job.claimedProgress}%` }}
                            />
                          </div>
                        </div>

                        {/* Validated Progress (Tasks Progression) */}
                        <div className={styles.progressItem}>
                          <div className={styles.progressLabelRow}>
                            <span className={styles.progressLabelText}>Validated (Tasks)</span>
                            <span className={styles.progressValue}>{job.validatedProgress}%</span>
                          </div>
                          <div className={styles.progressBarContainer}>
                            <div
                              className={styles.progressBarValidated}
                              style={{ width: `${job.validatedProgress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Quick Action Buttons */}
                    <td
                      className={styles.td}
                      style={{ textAlign: "right" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className={styles.actionsCell} style={{ justifyContent: "flex-end" }}>
                        {/* Daily Work Log */}
                        <Link
                          href={`/user/dashboard/project/${projectId}/logs/daily-work`}
                          className={styles.actionBtn}
                          title="View Daily Work Logs"
                          aria-label="View Daily Work Logs"
                        >
                          <FileText size={16} />
                        </Link>

                        {/* Validator Log */}
                        <Link
                          href={`/user/dashboard/project/${projectId}/logs/validator`}
                          className={styles.actionBtn}
                          title="View Validator Log"
                          aria-label="View Validator Log"
                        >
                          <ShieldCheck size={16} />
                        </Link>

                        {/* Job Details */}
                        <Link
                          href={`/user/dashboard/project/${projectId}/list/jobs/${job.id}`}
                          className={styles.viewDetailsBtn}
                          title="Open Job Details"
                        >
                          <span>Details</span>
                          <ArrowRight size={14} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Grid View */
        <div className={styles.gridView}>
          {filteredAndSortedJobs.length === 0 ? (
            <div className={styles.emptyState} style={{ gridColumn: "1 / -1" }}>
              <Briefcase size={40} className={styles.emptyIcon} />
              <p>No jobs found matching your filter criteria.</p>
            </div>
          ) : (
            filteredAndSortedJobs.map((job) => (
              <div
                key={job.id}
                className={styles.gridCard}
                onClick={() => handleJobClick(job.id)}
                style={{ cursor: "pointer" }}
              >
                {/* Top: Code, Type, Title */}
                <div className={styles.cardTop}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                    <span className={styles.jobCodePill}>{job.job_code}</span>
                    <h3 className={styles.cardTitle}>{job.title}</h3>
                  </div>
                  <span
                    className={`${styles.typeBadge} ${job.type === "quantitative"
                      ? styles.typeQuantitative
                      : styles.typeQualitative
                      }`}
                  >
                    {job.type}
                  </span>
                </div>

                {/* PIC & Min Level */}
                <div className={styles.cardPicRow}>
                  <div className={styles.cardPicSection}>
                    <div className={styles.picAvatar}>
                      {job.pic.full_name
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <div className={styles.picInfo}>
                      <span className={styles.cardFieldLabel}>PIC</span>
                      <span className={styles.picName}>{job.pic.full_name}</span>
                    </div>
                  </div>

                  <div className={styles.cardMinLevelSection}>
                    <span className={styles.cardFieldLabel}>MIN LEVEL</span>
                    <span className={styles.levelBadge}>
                      <Award size={13} className={styles.levelBadgeIcon} />
                      Level {job.minimal_job_level}
                    </span>
                  </div>
                </div>

                {/* Metrics: Hours */}
                <div className={styles.cardMetricsGrid}>
                  <div className={styles.cardMetricBox}>
                    <span className={styles.metricLabel}>ESTIMATED</span>
                    <span className={styles.metricValue}>{job.estimated_hours} hrs</span>
                  </div>
                  <div className={styles.cardMetricBox}>
                    <span className={styles.metricLabel}>REMAINING</span>
                    <span className={styles.metricValue}>{job.remainingHours} hrs</span>
                  </div>
                </div>

                {/* Progress bars */}
                <div className={styles.cardProgressBlock}>
                  <div className={styles.progressItem}>
                    <div className={styles.progressLabelRow}>
                      <span className={styles.progressLabelText}>Claimed (Day)</span>
                      <span className={styles.progressValue}>{job.claimedProgress}%</span>
                    </div>
                    <div className={styles.progressBarContainer}>
                      <div
                        className={styles.progressBarClaimed}
                        style={{ width: `${job.claimedProgress}%` }}
                      />
                    </div>
                  </div>

                  <div className={styles.progressItem}>
                    <div className={styles.progressLabelRow}>
                      <span className={styles.progressLabelText}>Validated (Tasks)</span>
                      <span className={styles.progressValue}>{job.validatedProgress}%</span>
                    </div>
                    <div className={styles.progressBarContainer}>
                      <div
                        className={styles.progressBarValidated}
                        style={{ width: `${job.validatedProgress}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div
                  className={styles.cardFooterActions}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={styles.cardActionIcons}>
                    <Link
                      href={`/user/dashboard/project/${projectId}/logs/daily-work`}
                      className={styles.actionBtn}
                      title="Daily Work Log"
                    >
                      <FileText size={15} />
                    </Link>
                    <Link
                      href={`/user/dashboard/project/${projectId}/logs/validator`}
                      className={styles.actionBtn}
                      title="Validator Log"
                    >
                      <ShieldCheck size={15} />
                    </Link>
                  </div>
                  <Link
                    href={`/user/dashboard/project/${projectId}/list/jobs/${job.id}`}
                    className={styles.viewDetailsBtn}
                  >
                    <span>View Details</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create New Job Modal */}
      <NewJobModal
        isOpen={isNewJobModalOpen}
        onClose={() => setIsNewJobModalOpen(false)}
        projectId={projectId}
        projectName={projectName}
        defaultJobCode={`JOB${allJobs.length + 1}`}
        onSubmit={handleCreateJob}
      />
    </div>
  );
}
