"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast } from "react-toastify";
import { api } from "@/app/api/axios";
import { EnrichedValidation } from "@/lib/data/validations";
import ValidationDetailsModal from "@/components/ValidationDetailsModal";
import styles from "./validations.module.css";

type SortOrder = "asc" | "desc";
const ITEMS_PER_PAGE = 5;

export default function MyValidationsWorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const projectId = (params?.project_id as string) || "";

  // Data states
  const [validations, setValidations] = useState<EnrichedValidation[]>([]);
  const [projectName, setProjectName] = useState("");
  const [userName, setUserName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter, Sort & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Modal state
  const [selectedValidation, setSelectedValidation] = useState<EnrichedValidation | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch validations from backend API
  const fetchValidations = useCallback(async () => {
    if (!projectId) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/projects/${projectId}/workspace/validations`);
      const data = res.data?.data;
      if (data) {
        setValidations(data.validations || []);
        setProjectName(data.projectName || `Project ${projectId}`);
        setUserName(data.currentUser?.full_name || "User");
      }
    } catch (err: any) {
      console.error("Failed to load workspace validations:", err);
      const msg = err.response?.data?.message || "Failed to load validations.";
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
    fetchValidations();
  }, [fetchValidations]);

  // Handle Sort Toggle on Submitted Date
  const handleSortToggle = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  // Open Details Modal
  const handleOpenDetailsModal = (validation: EnrichedValidation) => {
    setSelectedValidation(validation);
    setIsDetailsModalOpen(true);
  };

  // Filtered & Sorted validations
  const filteredValidations = useMemo(() => {
    const list = validations.filter((val) => {
      if (!searchQuery.trim()) return true;

      const query = searchQuery.toLowerCase();
      const hierarchyCode = `${val.job_code}/${val.deliverable_code}/${val.task_code}`.toLowerCase();
      const matchesName = (val.task_name || "").toLowerCase().includes(query);
      const matchesCode = hierarchyCode.includes(query);
      const matchesDeliverable = (val.deliverable_name || "").toLowerCase().includes(query);
      const matchesValidator = (val.validator_name || "").toLowerCase().includes(query);
      const matchesStatus = (val.status || "").toLowerCase().includes(query);

      return (
        matchesName ||
        matchesCode ||
        matchesDeliverable ||
        matchesValidator ||
        matchesStatus
      );
    });

    return list.sort((a, b) => {
      const timeA = new Date(a.submitted_at).getTime() || 0;
      const timeB = new Date(b.submitted_at).getTime() || 0;
      return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
    });
  }, [validations, searchQuery, sortOrder]);

  // Reset page when search changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  // Pagination calculation
  const totalPages = Math.ceil(filteredValidations.length / ITEMS_PER_PAGE) || 1;
  const safeCurrentPage = Math.min(Math.max(currentPage, 1), totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, filteredValidations.length);

  const paginatedValidations = useMemo(() => {
    return filteredValidations.slice(startIndex, endIndex);
  }, [filteredValidations, startIndex, endIndex]);

  // Format date helper
  const formatDateTime = (dateStr?: string | null) => {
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

  // Render Status Badge
  const renderStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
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
            <ShieldCheck size={26} color="#0d6efd" />
            <span>My Validations</span>
            <span className={styles.countBadge}>{validations.length} Validations</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Validation history and review status for <strong>{userName || "User"}</strong> in {projectName}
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
            placeholder="Search by task name, code, validator, or status..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {/* Validations Table Container or Loading */}
      {isLoading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading validations...</p>
          <p className={styles.loadingSubtext}>Fetching review status from server</p>
        </div>
      ) : (
        <div className={styles.tableContainer}>
        {filteredValidations.length === 0 ? (
          <div className={styles.emptyState}>
            <AlertCircle size={36} className={styles.emptyIcon} />
            <h3 className={styles.emptyTitle}>No Validations Found</h3>
            <p className={styles.emptySubtitle}>
              {searchQuery
                ? "No validations match your search criteria."
                : "You do not have any validation records for this project yet."}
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
                    <th className={`${styles.th} ${styles.thStatus}`}>Status</th>
                    <th className={`${styles.th} ${styles.thValidator}`}>Validator (PIC)</th>

                    {/* Sortable Submitted Date Header */}
                    <th
                      className={`${styles.th} ${styles.thSubmitted} ${styles.thSortable}`}
                      onClick={handleSortToggle}
                      title={`Click to sort by date submitted (${sortOrder === "asc" ? "Oldest first" : "Latest first"})`}
                    >
                      <div className={styles.thSortContent}>
                        <span>Submitted At</span>
                        {sortOrder === "asc" ? (
                          <ArrowUp size={13} className={styles.sortIconActive} />
                        ) : (
                          <ArrowDown size={13} className={styles.sortIconActive} />
                        )}
                      </div>
                    </th>

                    <th className={`${styles.th} ${styles.thValidated}`}>Validated At</th>
                    <th className={`${styles.th} ${styles.thActions}`}>View Details</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedValidations.map((val) => {
                    const hierarchyCode = `${val.job_code}/${val.deliverable_code}/${val.task_code}`;

                    return (
                      <tr key={val.id} className={styles.tr}>
                        {/* 1. Code Hierarchy */}
                        <td className={styles.td}>
                          <span className={styles.codeHierarchyBadge} title="Job / Deliverable / Task Code">
                            {hierarchyCode}
                          </span>
                        </td>

                        {/* 2. Task Name */}
                        <td className={styles.td}>
                          <div className={styles.taskCell}>
                            <span className={styles.taskName}>{val.task_name}</span>
                            <span className={styles.taskContext}>{val.deliverable_name}</span>
                          </div>
                        </td>

                        {/* 3. Status */}
                        <td className={styles.td}>
                          {renderStatusBadge(val.status)}
                        </td>

                        {/* 4. Validator (PIC) Name */}
                        <td className={styles.td}>
                          <div className={styles.validatorCell}>
                            <div className={styles.validatorAvatar}>
                              {val.validator_name
                                .split(" ")
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join("")}
                            </div>
                            <span className={styles.validatorName}>{val.validator_name}</span>
                          </div>
                        </td>

                        {/* 5. Submitted At */}
                        <td className={styles.td}>
                          <span className={styles.dateText}>
                            {formatDateTime(val.submitted_at)}
                          </span>
                        </td>

                        {/* 6. Validated At */}
                        <td className={styles.td}>
                          <span className={styles.dateText}>
                            {formatDateTime(val.validated_at)}
                          </span>
                        </td>

                        {/* 7. View Details Button */}
                        <td className={styles.td}>
                          <div className={styles.actionsWrapper}>
                            <button
                              type="button"
                              className={styles.viewDetailsBtn}
                              onClick={() => handleOpenDetailsModal(val)}
                              title="View Validation Details"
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
                <span className={styles.paginationHighlight}>{filteredValidations.length}</span> validations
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

      {/* Validation Details Modal */}
      <ValidationDetailsModal
        projectId={projectId}
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        validation={selectedValidation}
      />
    </div>
  );
}
