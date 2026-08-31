"use client";

import React, { useState, useMemo, useEffect } from "react";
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
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import currentUser from "@/db/current_user.json";
import projectsData from "@/db/projects.json";
import { getUserProjectClaims, EnrichedClaim } from "@/lib/data/claims";
import styles from "./claims.module.css";

type StatusFilter = "all" | "approved" | "pending" | "rejected";
type SortColumn = "progress" | "duration" | "submitted" | "validated";
type SortOrder = "asc" | "desc";

const ITEMS_PER_PAGE = 5;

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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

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
        const matchesValidator = claim.validator_name.toLowerCase().includes(query);

        return matchesName || matchesCode || matchesStatus || matchesDeliverable || matchesValidator;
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

  // Reset page when filter or search changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (status: StatusFilter) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  // Pagination calculation
  const totalPages = Math.ceil(filteredClaims.length / ITEMS_PER_PAGE) || 1;
  const safeCurrentPage = Math.min(Math.max(currentPage, 1), totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, filteredClaims.length);

  const paginatedClaims = useMemo(() => {
    return filteredClaims.slice(startIndex, endIndex);
  }, [filteredClaims, startIndex, endIndex]);

  // Generate pagination items (1, 2, ..., N)
  const getPaginationItems = (page: number, total: number): (number | string)[] => {
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    if (page <= 3) {
      return [1, 2, 3, "...", total];
    }
    if (page >= total - 2) {
      return [1, "...", total - 2, total - 1, total];
    }
    return [1, "...", page - 1, page, page + 1, "...", total];
  };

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
            placeholder="Search by task name, code, validator, or status..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        {/* Filter Tabs */}
        <div className={styles.filterTabs}>
          <button
            type="button"
            className={`${styles.filterTab} ${statusFilter === "all" ? styles.filterTabActive : ""
              }`}
            onClick={() => handleStatusFilterChange("all")}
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
            onClick={() => handleStatusFilterChange("approved")}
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
            onClick={() => handleStatusFilterChange("pending")}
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
            onClick={() => handleStatusFilterChange("rejected")}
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
          <>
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
                    <th className={`${styles.th} ${styles.thValidator}`}>Validator (PIC)</th>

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
                  {paginatedClaims.map((claim) => {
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

                        {/* Validator (PIC) */}
                        <td className={styles.td}>
                          <div className={styles.validatorCell}>
                            <div className={styles.validatorAvatar}>
                              {claim.validator_name
                                .split(" ")
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join("")}
                            </div>
                            <span className={styles.validatorName}>{claim.validator_name}</span>
                          </div>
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

            {/* Pagination Controls */}
            <div className={styles.paginationContainer}>
              <div className={styles.paginationInfo}>
                Showing <span className={styles.paginationHighlight}>{startIndex + 1}</span> to{" "}
                <span className={styles.paginationHighlight}>{endIndex}</span> of{" "}
                <span className={styles.paginationHighlight}>{filteredClaims.length}</span> claims
              </div>

              <div className={styles.paginationControls}>
                {/* Previous Page Button */}
                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={safeCurrentPage === 1}
                  aria-label="Previous Page"
                  title="Previous Page"
                >
                  <ChevronLeft size={16} />
                </button>

                {/* Page Number Buttons */}
                {getPaginationItems(safeCurrentPage, totalPages).map((item, idx) => {
                  if (item === "...") {
                    return (
                      <span key={`ellipsis-${idx}`} className={styles.pageEllipsis}>
                        ...
                      </span>
                    );
                  }

                  const pageNum = item as number;
                  const isActive = pageNum === safeCurrentPage;

                  return (
                    <button
                      key={`page-${pageNum}`}
                      type="button"
                      className={`${styles.pageNumberBtn} ${isActive ? styles.pageNumberActive : ""}`}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                {/* Next Page Button */}
                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  disabled={safeCurrentPage === totalPages}
                  aria-label="Next Page"
                  title="Next Page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
