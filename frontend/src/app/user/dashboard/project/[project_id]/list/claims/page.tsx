"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  ClipboardCheck,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast } from "react-toastify";
import projectsData from "@/db/projects.json";
import { getProjectClaims, EnrichedClaim } from "@/lib/data/claims";
import styles from "./claims.module.css";

type TabType = "pending" | "history";
type SortColumn = "progress" | "duration" | "submitted" | "validated";
type SortOrder = "asc" | "desc";

const ITEMS_PER_PAGE = 5;

export default function ClaimListPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Get project details
  const project = projectsData.find((p) => p.id === projectId);
  const projectName = project ? project.name : `Project ${projectId}`;

  // View Tab state
  const [activeTab, setActiveTab] = useState<TabType>("pending");

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  // Sorting state for History tab
  const [sortColumn, setSortColumn] = useState<SortColumn>("validated");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Claims state
  const [projectClaims, setProjectClaims] = useState<EnrichedClaim[]>([]);

  useEffect(() => {
    if (projectId) {
      setProjectClaims(getProjectClaims(projectId));
    }
  }, [projectId]);

  // Compute counts for Pending and History tabs
  const pendingCount = useMemo(() => {
    return projectClaims.filter((c) => c.status === "pending").length;
  }, [projectClaims]);

  const historyCount = useMemo(() => {
    return projectClaims.filter((c) => c.status === "approved" || c.status === "rejected").length;
  }, [projectClaims]);

  // Handle Approve claim
  const handleApproveClaim = (claimId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const claim = projectClaims.find((c) => c.id === claimId);
    setProjectClaims((prev) =>
      prev.map((c) =>
        c.id === claimId
          ? {
            ...c,
            status: "approved",
            modified_at: new Date().toISOString(),
          }
          : c
      )
    );
    toast.success(`Claim for "${claim?.task_name || 'Task'}" has been approved successfully!`);
  };

  // Handle Reject claim
  const handleRejectClaim = (claimId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const claim = projectClaims.find((c) => c.id === claimId);
    setProjectClaims((prev) =>
      prev.map((c) =>
        c.id === claimId
          ? {
            ...c,
            status: "rejected",
            modified_at: new Date().toISOString(),
          }
          : c
      )
    );
    toast.error(`Claim for "${claim?.task_name || 'Task'}" has been rejected.`);
  };

  // Handle sort toggle in History tab
  const handleSort = (col: SortColumn) => {
    if (sortColumn === col) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(col);
      setSortOrder(col === "validated" || col === "submitted" ? "desc" : "asc");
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

  // Filter and sort claims
  const filteredClaims = useMemo(() => {
    const list = projectClaims.filter((claim) => {
      // Tab filter
      if (activeTab === "pending" && claim.status !== "pending") {
        return false;
      }
      if (activeTab === "history" && claim.status === "pending") {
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
        const matchesAssignee = claim.assignee_name.toLowerCase().includes(query);
        const matchesValidator = claim.validator_name.toLowerCase().includes(query);

        return (
          matchesName ||
          matchesCode ||
          matchesStatus ||
          matchesDeliverable ||
          matchesAssignee ||
          matchesValidator
        );
      }

      return true;
    });

    // Pending tab: sorted in chronological order (older first)
    if (activeTab === "pending") {
      return list.sort((a, b) => {
        const timeA = new Date(a.created_at).getTime() || 0;
        const timeB = new Date(b.created_at).getTime() || 0;
        return timeA - timeB;
      });
    }

    // History tab: Dynamic interactive sorting (default: latest validated at)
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
        valA = new Date(a.modified_at).getTime() || 0;
        valB = new Date(b.modified_at).getTime() || 0;
      }

      if (valA === valB) return 0;
      return sortOrder === "asc" ? valA - valB : valB - valA;
    });
  }, [projectClaims, activeTab, searchQuery, sortColumn, sortOrder]);

  // Tab change handler
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  // Search input change handler
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  // Pagination calculations
  const totalPages = Math.ceil(filteredClaims.length / ITEMS_PER_PAGE) || 1;
  const safeCurrentPage = Math.min(Math.max(currentPage, 1), totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, filteredClaims.length);

  const paginatedClaims = useMemo(() => {
    return filteredClaims.slice(startIndex, endIndex);
  }, [filteredClaims, startIndex, endIndex]);

  // Generate pagination numbered items (1, 2, ..., N)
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
            <ClipboardCheck size={26} color="#0d6efd" />
            <span>Project Claims</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Manage and validate task progress submissions for <strong>{projectName}</strong>
          </p>
        </div>
      </div>

      {/* Controls Bar: Search & Tab Switcher */}
      <div className={styles.controlsBar}>
        {/* Search Bar */}
        <div className={styles.searchWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by task name, code, assignee, or status..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        {/* View Tabs: Pending vs Approval History */}
        <div className={styles.viewTabs}>
          <button
            type="button"
            className={`${styles.viewTab} ${activeTab === "pending" ? styles.viewTabActive : ""}`}
            onClick={() => handleTabChange("pending")}
          >
            <span>Pending Claims</span>
            <span
              className={`${styles.tabBadge} ${activeTab === "pending" ? styles.tabBadgePendingActive : ""
                }`}
            >
              {pendingCount}
            </span>
          </button>

          <button
            type="button"
            className={`${styles.viewTab} ${activeTab === "history" ? styles.viewTabActive : ""}`}
            onClick={() => handleTabChange("history")}
          >
            <span>Approval History</span>
            <span
              className={`${styles.tabBadge} ${activeTab === "history" ? styles.tabBadgeActive : ""
                }`}
            >
              {historyCount}
            </span>
          </button>
        </div>
      </div>

      {/* Claims Table Container */}
      <div className={styles.tableContainer}>
        {filteredClaims.length === 0 ? (
          <div className={styles.emptyState}>
            <AlertCircle size={36} className={styles.emptyIcon} />
            <h3 className={styles.emptyTitle}>
              {activeTab === "pending" ? "No Pending Claims" : "No Approval History"}
            </h3>
            <p className={styles.emptySubtitle}>
              {searchQuery
                ? "No claims match your search query."
                : activeTab === "pending"
                  ? "All task claims have been reviewed and resolved."
                  : "No claims have been approved or rejected yet."}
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
                    <th className={`${styles.th} ${styles.thAssignee}`}>Assignee</th>

                    {/* Pending Tab Headers (Static) */}
                    {activeTab === "pending" ? (
                      <>
                        <th className={`${styles.th} ${styles.thProgress}`}>Progress</th>
                        <th className={`${styles.th} ${styles.thDuration}`}>Duration</th>
                        <th className={`${styles.th} ${styles.thSubmitted}`}>Submitted At</th>
                        <th className={`${styles.th} ${styles.thActions}`}>Approve or Reject</th>
                      </>
                    ) : (
                      /* History Tab Headers (Sortable on Progress, Duration, Submitted At, Validated At) */
                      <>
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
                      </>
                    )}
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

                        {/* Assignee */}
                        <td className={styles.td}>
                          <div className={styles.assigneeCell}>
                            <div className={styles.assigneeAvatar}>
                              {claim.assignee_name
                                .split(" ")
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join("")}
                            </div>
                            <span className={styles.assigneeName}>{claim.assignee_name}</span>
                          </div>
                        </td>

                        {/* Progress */}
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
                        {activeTab === "history" && (
                          <td className={styles.td}>
                            {renderStatusBadge(claim.status)}
                          </td>
                        )}

                        {/* Submitted At */}
                        <td className={styles.td}>
                          <span className={styles.dateText}>
                            {formatDateTime(claim.created_at)}
                          </span>
                        </td>

                        {/* Pending Tab: Approve or Reject Actions */}
                        {activeTab === "pending" ? (
                          <td className={styles.td}>
                            <div className={styles.actionsWrapper}>
                              <button
                                type="button"
                                className={styles.approveBtn}
                                onClick={(e) => handleApproveClaim(claim.id, e)}
                                title="Approve Claim"
                              >
                                <Check size={14} />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                className={styles.rejectBtn}
                                onClick={(e) => handleRejectClaim(claim.id, e)}
                                title="Reject Claim"
                              >
                                <X size={14} />
                                <span>Reject</span>
                              </button>
                            </div>
                          </td>
                        ) : (
                          /* History Tab: Validated At */
                          <td className={styles.td}>
                            <span className={styles.dateText}>
                              {formatDateTime(claim.modified_at)}
                            </span>
                          </td>
                        )}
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
