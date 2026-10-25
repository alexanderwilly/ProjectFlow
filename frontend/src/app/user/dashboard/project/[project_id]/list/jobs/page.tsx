"use client";

import React, { useState, useEffect, useCallback, useMemo, type KeyboardEvent, type AriaAttributes } from "react";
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
  Calendar,
  Briefcase,
  Award,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { useAuth } from "@/contexts/AuthContext";
import NewJobModal, { NewJobFormData, ProjectEnrolledUser } from "@/components/NewJobModal";
import { useProjectLock } from "@/contexts/ProjectLockContext";
import { lockTooltip, resolveLockReason } from "@/lib/locks";
import { nextFreeCode } from "@/lib/forms";
import styles from "./jobs.module.css";

export interface EnrichedJob {
  id: string;
  project_id: string;
  job_code: string;
  title: string;
  pic_uid: string;
  type: "quantitative" | "qualitative";
  minimal_job_level: number;
  estimated_hours: number;
  start_date?: string;
  end_date?: string;
  startDate: string;
  endDate: string;
  created_at?: string;
  modified_at?: string;
  pic: ProjectEnrolledUser;
  progress: number;
  remainingHours: number;
  picMeetsMinLevel: boolean;
  deliverablesCount?: number;
  tasksCount?: number;
}

export interface ProjectInfo {
  id: string;
  name: string;
  start_date?: string;
  end_date?: string;
  isProjectLeader: boolean;
}

type ViewMode = "list" | "grid";
type TypeFilter = "all" | "quantitative" | "qualitative";
type SortField = "pic" | "level" | "est_hours" | "rem_hours" | null;
type SortDirection = "asc" | "desc";

export default function JobListPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const projectId = (params?.project_id as string) || "";

  // State management
  const [jobs, setJobs] = useState<EnrichedJob[]>([]);
  const [projectInfo, setProjectInfo] = useState<ProjectInfo | null>(null);
  const [enrolledMembers, setEnrolledMembers] = useState<ProjectEnrolledUser[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [isNewJobModalOpen, setIsNewJobModalOpen] = useState(false);

  // Fetch project jobs from backend database
  const fetchJobs = useCallback(async () => {
    if (!projectId) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/projects/${projectId}/jobs`);
      const data = res.data?.data;
      setJobs(data?.jobs || []);
      setProjectInfo(data?.project || null);
      setEnrolledMembers(data?.enrolledMembers || []);
    } catch (err: any) {
      console.error("Failed to fetch project jobs:", err);
      setError(
        err.response?.data?.message ||
        "Failed to load project jobs from database. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const isProjectLeader = !user?.is_admin && !!projectInfo?.isProjectLeader;

  // A disabled or past-deadline project freezes job creation; only an admin can
  // clear it. The button stays visible so the reason is discoverable.
  const lock = useProjectLock();
  const newJobLockReason = resolveLockReason(lock);
  const projectName = projectInfo ? projectInfo.name : `Project ${projectId}`;

  // Handle Create Job via backend API
  const handleCreateJob = async (formData: NewJobFormData) => {
    try {
      const res = await api.post(`/projects/${projectId}/jobs`, formData);
      toast.success(res.data?.message || "Job created successfully!");
      setIsNewJobModalOpen(false);
      await fetchJobs();
    } catch (err: any) {
      console.error("Failed to create job:", err);
      toast.error(err.response?.data?.message || "Failed to create job.");
    }
  };

  // Handle Sort Toggle
  // Sortable headers work from the keyboard too: Tab to a header, then Enter or Space.
  const sortableProps = (field: SortField) => ({
    onClick: () => handleSort(field),
    onKeyDown: (e: KeyboardEvent<HTMLTableCellElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSort(field);
      }
    },
    tabIndex: 0,
    "aria-sort": (sortField === field
      ? sortDirection === "asc" ? "ascending" : "descending"
      : "none") as AriaAttributes["aria-sort"],
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Render Sort Icon helper
  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown size={13} className={styles.sortIconInactive} />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp size={13} className={styles.sortIconActive} />
    ) : (
      <ArrowDown size={13} className={styles.sortIconActive} />
    );
  };

  // Filtered & Sorted Jobs
  const filteredAndSortedJobs = useMemo(() => {
    let result = jobs.filter((job) => {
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
          case "pic":
            aVal = a.pic.full_name.toLowerCase();
            bVal = b.pic.full_name.toLowerCase();
            break;
          case "level":
            aVal = a.minimal_job_level;
            bVal = b.minimal_job_level;
            break;
          case "est_hours":
            aVal = a.estimated_hours;
            bVal = b.estimated_hours;
            break;
          case "rem_hours":
            aVal = a.remainingHours;
            bVal = b.remainingHours;
            break;
          default:
            return 0;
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
  }, [jobs, searchQuery, typeFilter, sortField, sortDirection]);

  // Navigate to job detail page
  const handleJobClick = (jobId: string) => {
    router.push(`/user/dashboard/project/${projectId}/list/jobs/${jobId}`);
  };

  // Loading State
  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading project jobs...</p>
          <p className={styles.loadingSubtext}>Fetching job details from database</p>
        </div>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.errorContainer}>
          <p className={styles.errorText}>{error}</p>
          <button type="button" className={styles.retryBtn} onClick={fetchJobs}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header Area */}
      <div className={styles.headerSection}>
        <div className={styles.titleArea}>
          <h1 className={styles.pageTitle}>
            Project Jobs
            <span className={styles.countBadge}>{jobs.length} Jobs</span>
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

          {/* New Job Button (Visible only to Project Leader) */}
          {isProjectLeader && (
            <button
              type="button"
              className={`${styles.newJobBtn} ${newJobLockReason ? "lockedAction" : ""}`}
              disabled={!!newJobLockReason}
              title={newJobLockReason ? lockTooltip(newJobLockReason) : "Create a new job"}
              onClick={() => setIsNewJobModalOpen(true)}
            >
              <Plus size={18} />
              <span>New Job</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content (List / Grid) */}
      {viewMode === "list" ? (
        <div className={styles.listView}>
          <table className={styles.table}>
            <thead className={styles.tableHeader}>
              <tr>
                {/* Non-sortable: Job Title */}
                <th className={`${styles.th} ${styles.colJob}`}>
                  <span>Job Title</span>
                </th>

                {/* Non-sortable: Type */}
                <th className={styles.th}>
                  <span>Type</span>
                </th>

                {/* Sortable: PIC */}
                <th
                  className={`${styles.th} ${styles.sortableHeader}`}
                  {...sortableProps("pic")}
                  title="Sort by PIC"
                >
                  <div className={styles.sortContent}>
                    <span>PIC</span>
                    {renderSortIcon("pic")}
                  </div>
                </th>

                {/* Sortable: Min Level */}
                <th
                  className={`${styles.th} ${styles.sortableHeader}`}
                  style={{ textAlign: "center" }}
                  {...sortableProps("level")}
                  title="Sort by Min Level"
                >
                  <div className={styles.sortContent} style={{ justifyContent: "center", width: "100%" }}>
                    <span>Min Level</span>
                    {renderSortIcon("level")}
                  </div>
                </th>

                {/* Sortable: Billable Hours */}
                <th
                  className={`${styles.th} ${styles.sortableHeader}`}
                  {...sortableProps("est_hours")}
                  title="Sort by Billable Hours"
                >
                  <div className={styles.sortContent}>
                    <span>Billable Hours</span>
                    {renderSortIcon("est_hours")}
                  </div>
                </th>

                {/* Sortable: Remaining Hours */}
                <th
                  className={`${styles.th} ${styles.sortableHeader}`}
                  {...sortableProps("rem_hours")}
                  title="Sort by Remaining Hours"
                >
                  <div className={styles.sortContent}>
                    <span>Rem. Hours</span>
                    {renderSortIcon("rem_hours")}
                  </div>
                </th>

                {/* Non-sortable: Progress */}
                <th className={styles.th}>
                  <span>Progress</span>
                </th>

                {/* Non-sortable: Quick Actions */}
                <th className={styles.th} style={{ textAlign: "right" }}>
                  Quick Actions
                </th>
              </tr>
            </thead>
            <tbody className={styles.tableBody}>
              {filteredAndSortedJobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className={styles.emptyTd}>
                    <div className={styles.emptyState}>
                      <Briefcase size={38} className={styles.emptyIcon} />
                      <p className={styles.emptyText}>No jobs found matching your filter criteria.</p>
                    </div>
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

                    {/* Type Badge */}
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

                    {/* PIC Avatar & Name */}
                    <td className={styles.td}>
                      <div className={styles.picCell}>
                        <div className={styles.picAvatar}>
                          {job.pic.full_name
                            ? job.pic.full_name
                              .split(" ")
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join("")
                              .toUpperCase()
                            : "U"}
                        </div>
                        <div className={styles.picInfo}>
                          <span className={styles.picName}>{job.pic.full_name}</span>
                          <span className={styles.picSub}>
                            Level {job.pic.skill_level}
                            {!job.picMeetsMinLevel && (
                              <span className={styles.levelWarning}> (Below Min)</span>
                            )}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Minimum Job Level */}
                    <td className={styles.td} style={{ textAlign: "center" }}>
                      <span className={styles.levelBadge}>
                        <Award size={14} className={styles.levelBadgeIcon} />
                        Level {job.minimal_job_level}
                      </span>
                    </td>

                    {/* Estimated Hours */}
                    <td className={styles.td}>
                      <span className={styles.estHoursText}>
                        {job.estimated_hours} hrs
                      </span>
                    </td>

                    {/* Remaining Hours */}
                    <td className={styles.td}>
                      <span className={styles.remHoursText}>
                        {job.remainingHours} hrs
                      </span>
                    </td>

                    {/* Single Progress Bar */}
                    <td className={styles.td}>
                      <div className={styles.singleProgressCell}>
                        <div className={styles.progressLabelRow}>
                          <span className={styles.progressLabelText}>Progress</span>
                          <span className={styles.progressValue}>{job.progress}%</span>
                        </div>
                        <div className={styles.progressBarContainer}>
                          <div
                            className={styles.progressBarFill}
                            style={{ width: `${job.progress}%` }}
                          />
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
            <div className={styles.emptyState} style={{ gridColumn: "1 / -1", padding: "4rem 1.5rem" }}>
              <Briefcase size={42} className={styles.emptyIcon} />
              <p className={styles.emptyText}>No jobs found matching your filter criteria.</p>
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
                        ? job.pic.full_name
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()
                        : "U"}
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
                    <span className={styles.metricLabel}>BILLABLE</span>
                    <span className={styles.metricValue}>{job.estimated_hours} hrs</span>
                  </div>
                  <div className={styles.cardMetricBox}>
                    <span className={styles.metricLabel}>REMAINING</span>
                    <span className={styles.metricValue}>{job.remainingHours} hrs</span>
                  </div>
                </div>

                {/* Single Progress bar */}
                <div className={styles.cardProgressBlock}>
                  <div className={styles.progressItem}>
                    <div className={styles.progressLabelRow}>
                      <span className={styles.progressLabelText}>Progress</span>
                      <span className={styles.progressValue}>{job.progress}%</span>
                    </div>
                    <div className={styles.progressBarContainer}>
                      <div
                        className={styles.progressBarFill}
                        style={{ width: `${job.progress}%` }}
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
        defaultJobCode={nextFreeCode("JOB", jobs.map((j) => j.job_code))}
        projectStartDate={projectInfo?.start_date}
        projectEndDate={projectInfo?.end_date}
        enrolledUsers={enrolledMembers}
        onSubmit={handleCreateJob}
      />
    </div>
  );
}
