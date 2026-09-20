"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  FileCheck2,
  Search,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { EnrichedClaim } from "@/lib/data/claims";
import ClaimDetailsModal from "@/components/ClaimDetailsModal";
import styles from "./claims.module.css";

type SortOrder = "asc" | "desc";
const ITEMS_PER_PAGE = 5;

export default function MyClaimsWorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const projectId = (params?.project_id as string) || "";

  // Data states
  const [claims, setClaims] = useState<EnrichedClaim[]>([]);
  const [projectName, setProjectName] = useState("");
  const [userName, setUserName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter, Sort & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Modal state
  const [selectedClaim, setSelectedClaim] = useState<EnrichedClaim | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch claims from backend API
  const fetchClaims = useCallback(async () => {
    if (!projectId) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/projects/${projectId}/workspace/claims`);
      const data = res.data?.data;
      if (data) {
        setClaims(data.claims || []);
        setProjectName(data.projectName || `Project ${projectId}`);
        setUserName(data.currentUser?.full_name || "User");
      }
    } catch (err: any) {
      console.error("Failed to load workspace claims:", err);
      const msg = err.response?.data?.message || "Failed to load claims.";
      setError(msg);
      if (err.response?.status === 403 || err.response?.status === 404) {
        router.push("/user/forbidden");
      } else {
        toast.error(msg);
      }
    } finally {
      setIsLoading(false);
    }
  }, [projectId, router]);

  useEffect(() => {
    fetchClaims();
  }, [fetchClaims]);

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
    const list = claims.filter((claim) => {
      if (!searchQuery.trim()) return true;

      const query = searchQuery.toLowerCase();
      const hierarchyCode = `${claim.job_code}/${claim.deliverable_code}/${claim.task_code}`.toLowerCase();
      const matchesName = (claim.task_name || "").toLowerCase().includes(query);
      const matchesCode = hierarchyCode.includes(query);
      const matchesDeliverable = (claim.deliverable_name || "").toLowerCase().includes(query);
      const matchesDescription = (claim.description || "").toLowerCase().includes(query);

      return matchesName || matchesCode || matchesDeliverable || matchesDescription;
    });

    return list.sort((a, b) => {
      const timeA = new Date(a.created_at).getTime() || 0;
      const timeB = new Date(b.created_at).getTime() || 0;
      return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
    });
  }, [claims, searchQuery, sortOrder]);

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
            <FileCheck2 size={26} color="#0d6efd" />
            <span>My Claims</span>
            <span className={styles.claimsCountBadge}>{claims.length} Claims</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Claims history and submissions for <strong>{userName || "User"}</strong> in {projectName}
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
            placeholder="Search by task name, code, or description..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {/* Claims Table Container or Loading */}
      {isLoading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading claims...</p>
          <p className={styles.loadingSubtext}>Fetching submission history from server</p>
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

                    {/* Sortable Submitted Date Header */}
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

                    return (
                      <tr key={claim.id} className={styles.tr}>
                        {/* 1. Code Hierarchy */}
                        <td className={styles.td}>
                          <span className={styles.codeHierarchyBadge} title="Job / Deliverable / Task Code">
                            {hierarchyCode}
                          </span>
                        </td>

                        {/* 2. Task Name */}
                        <td className={styles.td}>
                          <div className={styles.taskCell}>
                            <span className={styles.taskName}>{claim.task_name}</span>
                            <span className={styles.taskContext}>{claim.deliverable_name}</span>
                          </div>
                        </td>

                        {/* 3. Date Submitted (created_at) */}
                        <td className={styles.td}>
                          <span className={styles.dateText}>
                            {formatDateTime(claim.created_at)}
                          </span>
                        </td>

                        {/* 4. Button to View Details */}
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
