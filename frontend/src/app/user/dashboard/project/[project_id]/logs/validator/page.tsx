"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  ShieldAlert,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Paperclip,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { EnrichedValidation } from "@/lib/data/validations";
import ValidationDetailsModal from "@/components/ValidationDetailsModal";
import { api } from "@/app/api/axios";
import styles from "./validator.module.css";

type StatusTabType = "pending" | "history";
type SortOrder = "asc" | "desc";
const ITEMS_PER_PAGE = 5;

export default function ValidatorLogPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Data and loading states
  const [allProjectValidations, setAllProjectValidations] = useState<EnrichedValidation[]>([]);
  const [projectName, setProjectName] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Status Switcher state: "pending" vs "history"
  const [statusTab, setStatusTab] = useState<StatusTabType>("pending");

  // Search & Sorting states
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Modal state
  const [selectedValidation, setSelectedValidation] = useState<EnrichedValidation | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Load all validations for this project from backend API
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (!projectId) return;
      setIsLoading(true);
      setFetchError(null);
      try {
        const res = await api.get(`/projects/${projectId}/logs/validator`);
        if (isMounted && res.data?.data) {
          setAllProjectValidations(res.data.data.validations || []);
          setProjectName(res.data.data.projectName || `Project ${projectId}`);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error("Failed to load validator logs:", err);
          setFetchError(err.response?.data?.message || "Failed to load validator logs");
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

  // Counts for Status Tabs
  const pendingCount = useMemo(() => {
    return allProjectValidations.filter((v) => v.status === "pending").length;
  }, [allProjectValidations]);

  const historyCount = useMemo(() => {
    return allProjectValidations.filter(
      (v) => v.status === "approved" || v.status === "rejected"
    ).length;
  }, [allProjectValidations]);

  // Handle Status Tab Switch
  const handleStatusTabChange = (tab: StatusTabType) => {
    setStatusTab(tab);
    setCurrentPage(1);
  };

  // Handle Sort Toggle on Date column
  const handleSortToggle = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  // Open Details Modal
  const handleOpenDetailsModal = (val: EnrichedValidation) => {
    setSelectedValidation(val);
    setIsDetailsModalOpen(true);
  };

  // Filtered & Sorted validations
  const filteredValidations = useMemo(() => {
    // 1. Filter by Status Tab
    let list = allProjectValidations.filter((v) => {
      if (statusTab === "pending") {
        return v.status === "pending";
      }
      return v.status === "approved" || v.status === "rejected";
    });

    // 2. Filter by Search Query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      list = list.filter((val) => {
        const hierarchyCode = `${val.job_code}/${val.deliverable_code}/${val.task_code}`.toLowerCase();
        const matchesName = val.task_name.toLowerCase().includes(query);
        const matchesCode = hierarchyCode.includes(query);
        const matchesDeliverable = val.deliverable_name.toLowerCase().includes(query);
        const matchesValidator = val.validator_name.toLowerCase().includes(query);
        const matchesAssignee = val.assignee_name.toLowerCase().includes(query);
        const matchesStatus = val.status.toLowerCase().includes(query);

        return (
          matchesName ||
          matchesCode ||
          matchesDeliverable ||
          matchesValidator ||
          matchesAssignee ||
          matchesStatus
        );
      });
    }

    // 3. Sort by Date column (Submitted At for pending, Validated At for history)
    return list.sort((a, b) => {
      if (statusTab === "pending") {
        const timeA = new Date(a.submitted_at).getTime() || 0;
        const timeB = new Date(b.submitted_at).getTime() || 0;
        return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
      } else {
        const timeA = new Date(a.validated_at || a.modified_at || 0).getTime() || 0;
        const timeB = new Date(b.validated_at || b.modified_at || 0).getTime() || 0;
        return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
      }
    });
  }, [allProjectValidations, statusTab, searchQuery, sortOrder]);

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
  const formatDateTime = (dateStr: string | null) => {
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

  // Render Status Badge helper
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

  const isHistoryTab = statusTab === "history";

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <ShieldAlert size={26} color="#0d6efd" />
            <span>Validator Log</span>
            <span className={styles.countBadge}>{allProjectValidations.length} Validations</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Comprehensive audit log of all validator reviews and progress validations in <strong>{projectName || `Project ${projectId}`}</strong>
          </p>
        </div>
      </div>

      {/* Controls Bar: Search & Status Tabs */}
      <div className={styles.controlsBar}>
        {/* Search Bar */}
        <div className={styles.searchWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by task, code, validator, assignee, or status..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        {/* Status Switcher: Pending vs History */}
        <div className={styles.viewTabs}>
          <button
            type="button"
            className={`${styles.viewTab} ${statusTab === "pending" ? styles.viewTabActive : ""}`}
            onClick={() => handleStatusTabChange("pending")}
          >
            <span>Pending Validations</span>
            <span
              className={`${styles.tabBadge} ${statusTab === "pending" ? styles.tabBadgePendingActive : ""
                }`}
            >
              {pendingCount}
            </span>
          </button>

          <button
            type="button"
            className={`${styles.viewTab} ${statusTab === "history" ? styles.viewTabActive : ""}`}
            onClick={() => handleStatusTabChange("history")}
          >
            <span>Validation History</span>
            <span
              className={`${styles.tabBadge} ${statusTab === "history" ? styles.tabBadgeActive : ""
                }`}
            >
              {historyCount}
            </span>
          </button>
        </div>
      </div>

      {/* Validations Table Container */}
      {isLoading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading Validator Logs...</p>
          <p className={styles.loadingSubtext}>Fetching review submissions and validation history</p>
        </div>
      ) : fetchError ? (
        <div className={styles.emptyState}>
          <AlertCircle size={36} className={styles.emptyIcon} style={{ color: "#ef4444" }} />
          <h3 className={styles.emptyTitle}>Failed to Load Validations</h3>
          <p className={styles.emptySubtitle}>{fetchError}</p>
        </div>
      ) : (
        <div className={styles.tableContainer}>
          {filteredValidations.length === 0 ? (
            <div className={styles.emptyState}>
              <AlertCircle size={36} className={styles.emptyIcon} />
              <h3 className={styles.emptyTitle}>
                {statusTab === "pending" ? "No Pending Validations" : "No Validation History"}
              </h3>
              <p className={styles.emptySubtitle}>
                {searchQuery
                  ? "No validations match your search criteria."
                  : statusTab === "pending"
                    ? "There are no pending validations awaiting review across the project."
                    : "There are no validation history records found for this project."}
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
                      <th className={`${styles.th} ${styles.thAssignee}`}>Assignee</th>

                      {/* Date Column: "Submitted At" for Pending tab, "Validated At" for History tab */}
                      <th
                        className={`${styles.th} ${isHistoryTab ? styles.thValidated : styles.thSubmitted} ${styles.thSortable}`}
                        onClick={handleSortToggle}
                        title={`Click to sort by date ${isHistoryTab ? "validated" : "submitted"} (${sortOrder === "asc" ? "Oldest first" : "Latest first"})`}
                      >
                        <div className={styles.thSortContent}>
                          <span>{isHistoryTab ? "Validated At" : "Submitted At"}</span>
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
                    {paginatedValidations.map((val) => {
                      const hierarchyCode = `${val.job_code}/${val.deliverable_code}/${val.task_code}`;
                      const evidenceCount =
                        (val.attachments?.length ?? 0) +
                        (val.claimHistory || []).reduce(
                          (sum, claim) =>
                            sum + (claim.attachments?.length ?? 0) + (claim.proof_link ? 1 : 0),
                          0
                        );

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
                              <span className={styles.taskName}>
                                {val.task_name}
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

                          {/* 5. Assignee Name */}
                          <td className={styles.td}>
                            <div className={styles.assigneeCell}>
                              <div className={styles.assigneeAvatar}>
                                {val.assignee_name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .slice(0, 2)
                                  .join("")}
                              </div>
                              <span className={styles.assigneeName}>{val.assignee_name}</span>
                            </div>
                          </td>

                          {/* 6. Date Column: Validated At (History) or Submitted At (Pending) */}
                          <td className={styles.td}>
                            <span className={styles.dateText}>
                              {formatDateTime(isHistoryTab ? val.validated_at : val.submitted_at)}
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

      {/* Read-Only Validation Details Modal */}
      <ValidationDetailsModal
        projectId={projectId}
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        validation={selectedValidation}
      />
    </div>
  );
}
