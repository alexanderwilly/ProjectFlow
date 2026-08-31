"use client";

import React, { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import {
  FileCheck2,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import currentUser from "@/db/current_user.json";
import projectsData from "@/db/projects.json";
import { getUserProjectClaims, EnrichedClaim } from "@/lib/data/claims";
import styles from "./claims.module.css";

type StatusFilter = "all" | "approved" | "pending" | "rejected";
type SortColumn = "progress" | "duration" | "submitted" | "validated";
type SortOrder = "asc" | "desc";

export default function MyClaimsWorkspacePage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Get project information
  const project = projectsData.find((p) => p.id === projectId);
  const projectName = project ? project.name : `Project ${projectId}`;

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Sorting state
  const [sortColumn, setSortColumn] = useState<SortColumn>("submitted");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Load claims submitted by current user for this project
  const userClaims = useMemo(() => {
    if (!projectId || !currentUser?.id) return [];
    return getUserProjectClaims(projectId, currentUser.id);
  }, [projectId]);

  // Compute status counts
  const counts = useMemo(() => {
    return {
      all: userClaims.length,
      approved: userClaims.filter((c) => c.status === "approved").length,
      pending: userClaims.filter((c) => c.status === "pending").length,
      rejected: userClaims.filter((c) => c.status === "rejected").length,
      totalDurationMinutes: userClaims.reduce((sum, c) => sum + (c.claimed_duration || 0), 0),
    };
  }, [userClaims]);

  // Handle sort column toggle
  const handleSort = (col: SortColumn) => {
    if (sortColumn === col) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(col);
      setSortOrder("desc");
    }
  };

  // Render Sort Icon helper
  const renderSortIcon = (col: SortColumn) => {
    if (sortColumn !== col) {
      return <ArrowUpDown size={13} className={styles.sortIconInactive} />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp size={13} className={styles.sortIconActive} />
    ) : (
      <ArrowDown size={13} className={styles.sortIconActive} />
    );
  };

  // Filtered & Sorted claims
  const filteredClaims = useMemo(() => {
    const list = userClaims.filter((claim) => {
      // Status filter
      if (statusFilter !== "all" && claim.status !== statusFilter) {
        return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const hierarchyCode = `${claim.job_code}/${claim.deliverable_code}/${claim.task_code}`.toLowerCase();
        const matchesName = claim.task_name.toLowerCase().includes(query);
        const matchesCode = hierarchyCode.includes(query);
        const matchesStatus = claim.status.toLowerCase().includes(query);
        const matchesDeliverable = claim.deliverable_name.toLowerCase().includes(query);

        return matchesName || matchesCode || matchesStatus || matchesDeliverable;
      }

      return true;
    });

    return list.sort((a, b) => {
      let valA = 0;
      let valB = 0;

      if (sortColumn === "progress") {
        valA = a.claimed_progress || 0;
        valB = b.claimed_progress || 0;
      } else if (sortColumn === "duration") {
        valA = a.claimed_duration || 0;
        valB = b.claimed_duration || 0;
      } else if (sortColumn === "submitted") {
        valA = new Date(a.created_at).getTime() || 0;
        valB = new Date(b.created_at).getTime() || 0;
      } else if (sortColumn === "validated") {
        valA = a.status === "pending" ? 0 : new Date(a.modified_at).getTime() || 0;
        valB = b.status === "pending" ? 0 : new Date(b.modified_at).getTime() || 0;
      }

      if (valA === valB) return 0;
      return sortOrder === "asc" ? valA - valB : valB - valA;
    });
  }, [userClaims, statusFilter, searchQuery, sortColumn, sortOrder]);

  // Format date helper
  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  // Render Status Badge helper
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <span className={`${styles.statusBadge} ${styles.statusApproved}`}>
            <CheckCircle2 size={13} />
            <span>Approved</span>
          </span>
        );
      case "pending":
        return (
          <span className={`${styles.statusBadge} ${styles.statusPending}`}>
            <Clock size={13} />
            <span>Pending</span>
          </span>
        );
      case "rejected":
        return (
          <span className={`${styles.statusBadge} ${styles.statusRejected}`}>
            <XCircle size={13} />
            <span>Rejected</span>
          </span>
        );
      default:
        return (
          <span className={styles.statusBadge}>
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <FileCheck2 size={26} color="#0d6efd" />
            <span>My Claims History</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Showing progress and duration claims submitted by <strong>{currentUser.full_name}</strong> in {projectName}
          </p>
        </div>
      </div>

      {/* Controls Bar: Search & Status Filter Tabs */}
      <div className={styles.controlsBar}>
        {/* Search Bar */}
        <div className={styles.searchWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by task name, code, or status..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filter Tabs */}
        <div className={styles.filterTabs}>
          <button
            type="button"
            className={`${styles.filterTab} ${statusFilter === "all" ? styles.filterTabActive : ""
              }`}
            onClick={() => setStatusFilter("all")}
          >
            <span>All Status</span>
            <span
              className={`${styles.tabBadge} ${statusFilter === "all" ? styles.tabBadgeActive : ""
                }`}
            >
              {counts.all}
            </span>
          </button>

          <button
            type="button"
            className={`${styles.filterTab} ${statusFilter === "approved" ? styles.filterTabActive : ""
              }`}
            onClick={() => setStatusFilter("approved")}
          >
            <span>Approved</span>
            <span
              className={`${styles.tabBadge} ${statusFilter === "approved" ? styles.tabBadgeActive : ""
                }`}
            >
              {counts.approved}
            </span>
          </button>

          <button
            type="button"
            className={`${styles.filterTab} ${statusFilter === "pending" ? styles.filterTabActive : ""
              }`}
            onClick={() => setStatusFilter("pending")}
          >
            <span>Pending</span>
            <span
              className={`${styles.tabBadge} ${statusFilter === "pending" ? styles.tabBadgeActive : ""
                }`}
            >
              {counts.pending}
            </span>
          </button>

          <button
            type="button"
            className={`${styles.filterTab} ${statusFilter === "rejected" ? styles.filterTabActive : ""
              }`}
            onClick={() => setStatusFilter("rejected")}
          >
            <span>Rejected</span>
            <span
              className={`${styles.tabBadge} ${statusFilter === "rejected" ? styles.tabBadgeActive : ""
                }`}
            >
              {counts.rejected}
            </span>
          </button>
        </div>
      </div>

      {/* Claims Table Container */}
      <div className={styles.tableContainer}>
        {filteredClaims.length === 0 ? (
          <div className={styles.emptyState}>
            <AlertCircle size={36} className={styles.emptyIcon} />
            <h3 className={styles.emptyTitle}>No Claims Found</h3>
            <p className={styles.emptySubtitle}>
              {searchQuery || statusFilter !== "all"
                ? "No claims match your current filter and search criteria."
                : "You have not submitted any task claims for this project yet."}
            </p>
          </div>
        ) : (
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={`${styles.th} ${styles.thHierarchy}`}>Code Hierarchy</th>
                  <th className={`${styles.th} ${styles.thTaskName}`}>Task Name</th>
                  
                  {/* Sortable: Progress */}
                  <th
                    className={`${styles.th} ${styles.thProgress} ${styles.thSortable}`}
                    onClick={() => handleSort("progress")}
                    title="Sort by Progress"
                  >
                    <div className={styles.thSortContent}>
                      <span>Progress</span>
                      {renderSortIcon("progress")}
                    </div>
                  </th>

                  {/* Sortable: Duration */}
                  <th
                    className={`${styles.th} ${styles.thDuration} ${styles.thSortable}`}
                    onClick={() => handleSort("duration")}
                    title="Sort by Duration"
                  >
                    <div className={styles.thSortContent}>
                      <span>Duration</span>
                      {renderSortIcon("duration")}
                    </div>
                  </th>

                  <th className={`${styles.th} ${styles.thStatus}`}>Status</th>

                  {/* Sortable: Submitted At */}
                  <th
                    className={`${styles.th} ${styles.thSubmitted} ${styles.thSortable}`}
                    onClick={() => handleSort("submitted")}
                    title="Sort by Submitted At"
                  >
                    <div className={styles.thSortContent}>
                      <span>Submitted At</span>
                      {renderSortIcon("submitted")}
                    </div>
                  </th>

                  {/* Sortable: Validated At */}
                  <th
                    className={`${styles.th} ${styles.thValidated} ${styles.thSortable}`}
                    onClick={() => handleSort("validated")}
                    title="Sort by Validated At"
                  >
                    <div className={styles.thSortContent}>
                      <span>Validated At</span>
                      {renderSortIcon("validated")}
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredClaims.map((claim) => {
                  const hierarchyCode = `${claim.job_code}/${claim.deliverable_code}/${claim.task_code}`;

                  return (
                    <tr key={claim.id} className={styles.tr}>
                      {/* Hierarchy Code */}
                      <td className={styles.td}>
                        <span className={styles.codeHierarchyBadge} title="Job / Deliverable / Task Code">
                          {hierarchyCode}
                        </span>
                      </td>

                      {/* Task Name */}
                      <td className={styles.td}>
                        <div className={styles.taskCell}>
                          <span className={styles.taskName}>{claim.task_name}</span>
                          <span className={styles.taskContext}>{claim.deliverable_name}</span>
                        </div>
                      </td>

                      {/* Progress (plain text, no badge/box) */}
                      <td className={`${styles.td} ${styles.tdProgress}`}>
                        <span className={styles.progressText}>
                          {claim.claimed_progress}%
                        </span>
                      </td>

                      {/* Duration */}
                      <td className={styles.td}>
                        <div className={styles.durationWrapper}>
                          <Clock size={13} color="#64748b" />
                          <span>{claim.claimed_duration} mins</span>
                          <span className={styles.durationHours}>
                            ({(claim.claimed_duration / 60).toFixed(1)} hrs)
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className={styles.td}>
                        {renderStatusBadge(claim.status)}
                      </td>

                      {/* Submitted At */}
                      <td className={styles.td}>
                        <span className={styles.dateText}>
                          {formatDateTime(claim.created_at)}
                        </span>
                      </td>

                      {/* Validated At */}
                      <td className={styles.td}>
                        {claim.status === "pending" ? (
                          <span className={styles.emptyDash}>-</span>
                        ) : (
                          <span className={styles.dateText}>
                            {formatDateTime(claim.modified_at)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
