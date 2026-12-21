"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  CalendarCheck,
  Search,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Paperclip,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { EnrichedClaim } from "@/lib/data/claims";
import ClaimDetailsModal from "@/components/ClaimDetailsModal";
import { api } from "@/app/api/axios";
import styles from "./daily-work.module.css";

type SortOrder = "asc" | "desc";
const ITEMS_PER_PAGE = 5;

export default function DailyWorkLogPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Project and claims state
  const [projectClaims, setProjectClaims] = useState<EnrichedClaim[]>([]);
  const [projectName, setProjectName] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filter, Sort & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Modal state
  const [selectedClaim, setSelectedClaim] = useState<EnrichedClaim | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Load all claims for this project from backend API
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (!projectId) return;
      setIsLoading(true);
      setFetchError(null);
      try {
        const res = await api.get(`/projects/${projectId}/logs/daily-work`);
        if (isMounted && res.data?.data) {
          setProjectClaims(res.data.data.claims || []);
          setProjectName(res.data.data.projectName || `Project ${projectId}`);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error("Failed to load daily work logs:", err);
          setFetchError(err.response?.data?.message || "Failed to load daily work logs");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [projectId]);

  // Handle Sort Toggle on Submitted Date
  const handleSortToggle = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  // Open Claim Details Modal
  const handleOpenDetailsModal = (claim: EnrichedClaim) => {
    setSelectedClaim(claim);
    setIsDetailsModalOpen(true);
  };

  // Filtered & Sorted claims
  const filteredClaims = useMemo(() => {
    const list = projectClaims.filter((claim) => {
      if (!searchQuery.trim()) return true;

      const query = searchQuery.toLowerCase();
      const hierarchyCode = `${claim.job_code}/${claim.deliverable_code}/${claim.task_code}`.toLowerCase();
      const matchesName = claim.task_name.toLowerCase().includes(query);
      const matchesCode = hierarchyCode.includes(query);
      const matchesDeliverable = claim.deliverable_name.toLowerCase().includes(query);
      const matchesAssignee = claim.assignee_name.toLowerCase().includes(query);
      const matchesDescription = (claim.description || "").toLowerCase().includes(query);

      return (
        matchesName ||
        matchesCode ||
        matchesDeliverable ||
        matchesAssignee ||
        matchesDescription
      );
    });

    return list.sort((a, b) => {
      const timeA = new Date(a.created_at).getTime() || 0;
      const timeB = new Date(b.created_at).getTime() || 0;
      return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
    });
  }, [projectClaims, searchQuery, sortOrder]);

  // Reset page when search changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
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

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <CalendarCheck size={26} color="#0d6efd" />
            <span>Daily Work Log</span>
            <span className={styles.countBadge}>{projectClaims.length} Claims</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Comprehensive log of daily progress claims submitted by all team members in <strong>{projectName || `Project ${projectId}`}</strong>
          </p>
        </div>
      </div>

      {/* Controls Bar: Search */}
      <div className={styles.controlsBar}>
        <div className={styles.searchWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by task name, code, assignee, or description..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {/* Claims Table Container */}
      {isLoading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading Daily Work Logs...</p>
          <p className={styles.loadingSubtext}>Fetching project claims and activity history</p>
        </div>
      ) : fetchError ? (
        <div className={styles.emptyState}>
          <AlertCircle size={36} className={styles.emptyIcon} style={{ color: "#ef4444" }} />
          <h3 className={styles.emptyTitle}>Failed to Load Claims</h3>
          <p className={styles.emptySubtitle}>{fetchError}</p>
        </div>
      ) : (
        <div className={styles.tableContainer}>
          {filteredClaims.length === 0 ? (
            <div className={styles.emptyState}>
              <AlertCircle size={36} className={styles.emptyIcon} />
              <h3 className={styles.emptyTitle}>No Claims Found</h3>
              <p className={styles.emptySubtitle}>
                {searchQuery
                  ? "No claims match your search criteria."
                  : "There are no daily work claims submitted for this project yet."}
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
                    <th className={`${styles.th} ${styles.thProgress}`}>Progress</th>
                    <th className={`${styles.th} ${styles.thDuration}`}>Duration</th>
                    <th className={`${styles.th} ${styles.thAssignee}`}>Assignee</th>

                    {/* Sortable Date Header */}
                    <th
                      className={`${styles.th} ${styles.thSubmitted} ${styles.thSortable}`}
                      onClick={handleSortToggle}
                      title={`Click to sort by date submitted (${sortOrder === "asc" ? "Oldest first" : "Latest first"})`}
                    >
                      <div className={styles.thSortContent}>
                        <span>Date Submitted</span>
                        {sortOrder === "asc" ? (
                          <ArrowUp size={13} className={styles.sortIconActive} />
                        ) : (
                          <ArrowDown size={13} className={styles.sortIconActive} />
                        )}
                      </div>
                    </th>

                    <th className={`${styles.th} ${styles.thActions}`}>View Details</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedClaims.map((claim) => {
                    const hierarchyCode = `${claim.job_code}/${claim.deliverable_code}/${claim.task_code}`;
                    const evidenceCount =
                      (claim.attachments?.length ?? 0) + (claim.proof_link ? 1 : 0);

                    return (
                      <tr key={claim.id} className={styles.tr}>
                        {/* 1. Code Hierarchy */}
                        <td className={styles.td}>
                          <span className={styles.codeHierarchyBadge} title="Job / Deliverable / Task Code">
                            {hierarchyCode}
                          </span>
                        </td>

                        {/* 2. Task Name & Deliverable */}
                        <td className={styles.td}>
                          <div className={styles.taskCell}>
                            <span className={styles.taskName}>
                              {claim.task_name}
                              {evidenceCount > 0 && (
                                <span
                                  className={styles.evidenceBadge}
                                  title={`${evidenceCount} piece(s) of supporting evidence`}
                                >
                                  <Paperclip size={11} />
                                  <span>{evidenceCount}</span>
                                </span>
                              )}
                            </span>
                            <span className={styles.taskContext}>{claim.deliverable_name}</span>
                          </div>
                        </td>

                        {/* 3. Progress */}
                        <td className={styles.td}>
                          <span className={styles.progressBadge}>{claim.claimed_progress}%</span>
                        </td>

                        {/* 4. Duration */}
                        <td className={styles.td}>
                          <div className={styles.durationCell}>
                            <Clock size={13} color="#0284c7" />
                            <span>{claim.claimed_duration} mins</span>
                            <span className={styles.durationHours}>
                              ({(claim.claimed_duration / 60).toFixed(1)}h)
                            </span>
                          </div>
                        </td>

                        {/* 5. Assignee */}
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

                        {/* 6. Date Submitted */}
                        <td className={styles.td}>
                          <span className={styles.dateText}>
                            {formatDateTime(claim.created_at)}
                          </span>
                        </td>

                        {/* 7. View Details Button */}
                        <td className={styles.td}>
                          <div className={styles.actionsWrapper}>
                            <button
                              type="button"
                              className={styles.viewDetailsBtn}
                              onClick={() => handleOpenDetailsModal(claim)}
                              title="View Claim Details"
                            >
                              <span>Details</span>
                              <ArrowRight size={14} />
                            </button>
                          </div>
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
      )}

      {/* Claim Details Modal */}
      <ClaimDetailsModal
        projectId={projectId}
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        claim={selectedClaim}
      />
    </div>
  );
}
