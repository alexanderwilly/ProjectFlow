"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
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
  ArrowRight,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { EnrichedValidation } from "@/lib/data/validations";
import ValidateTaskModal from "@/components/ValidateTaskModal";
import ValidationDetailsModal from "@/components/ValidationDetailsModal";
import { api } from "@/app/api/axios";
import { useAuth } from "@/contexts/AuthContext";
import { uploadValidationAttachments } from "@/lib/attachments";
import { useProjectLock } from "@/contexts/ProjectLockContext";
import { lockTooltip, resolveLockReason } from "@/lib/locks";
import styles from "./validations.module.css";

type StatusTabType = "pending" | "history" | "all";
type SortOrder = "asc" | "desc";
const ITEMS_PER_PAGE = 5;

export default function ValidationListPage() {
  const params = useParams();
  const { user } = useAuth();
  const projectId = (params?.project_id as string) || "";

  // Project and validation state from backend
  const [projectName, setProjectName] = useState<string>("");
  const [isUserPicInProject, setIsUserPicInProject] = useState<boolean>(false);
  const [myJobValidations, setMyJobValidations] = useState<EnrichedValidation[]>([]);
  const [allProjectValidations, setAllProjectValidations] = useState<EnrichedValidation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Status Switcher state: "pending" vs "history" vs "all"
  const [statusTab, setStatusTab] = useState<StatusTabType>("all");

  // Search & Sorting states
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Modal states
  const [selectedValidation, setSelectedValidation] = useState<EnrichedValidation | null>(null);
  const [isValidateModalOpen, setIsValidateModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Deciding a validation is a write, so it freezes with the project and with
  // the job the task belongs to. "Details" stays clickable in every state.
  const lock = useProjectLock();

  // Load validations from backend API
  const loadData = useCallback(async () => {
    if (!projectId) return;
    try {
      setIsLoading(true);
      setFetchError(null);
      const res = await api.get(`/projects/${projectId}/validations`);
      if (res.data?.data) {
        const d = res.data.data;
        const isPic = !user?.is_admin && !!d.isUserPicInProject;
        setProjectName(d.projectName || `Project ${projectId}`);
        setIsUserPicInProject(isPic);
        setMyJobValidations(d.myValidations || []);
        setAllProjectValidations(d.allValidations || []);
        // Set initial active tab based on role if default
        if (isPic) {
          setStatusTab((prev) => (prev === "all" ? "pending" : prev));
        } else {
          setStatusTab("all");
        }
      }
    } catch (err: any) {
      console.error("Failed to load project validations:", err);
      setFetchError(err.response?.data?.message || "Failed to load project validations");
    } finally {
      setIsLoading(false);
    }
  }, [projectId, user?.is_admin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Counts for Status Tabs
  const pendingCount = useMemo(() => {
    return myJobValidations.filter((v) => v.status === "pending").length;
  }, [myJobValidations]);

  const historyCount = useMemo(() => {
    return myJobValidations.filter((v) => v.status === "approved" || v.status === "rejected").length;
  }, [myJobValidations]);

  const allCount = useMemo(() => {
    return allProjectValidations.length;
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

  // Open appropriate modal (ValidateTaskModal for pending validations in pending tab, ValidationDetailsModal for history & all)
  const handleOpenModal = (val: EnrichedValidation) => {
    setSelectedValidation(val);
    if (!user?.is_admin && statusTab === "pending") {
      setIsValidateModalOpen(true);
    } else {
      setIsDetailsModalOpen(true);
    }
  };

  // Handle submitting validation decision (approve / reject)
  const handleValidationSubmit = async (data: {
    validationId: string;
    decision: "approved" | "rejected";
    revisedProgress: number;
    reason: string;
    files: File[];
  }) => {
    const attachments = await uploadValidationAttachments(
      projectId,
      data.validationId,
      data.files
    );

    await api.post(`/projects/${projectId}/validations/${data.validationId}/decision`, {
      decision: data.decision,
      revised_progress: data.revisedProgress,
      reason: data.reason,
      attachments,
    });
    await loadData();
  };

  // Filtered & Sorted validations
  const filteredValidations = useMemo(() => {
    // 1. Filter by Status Tab
    let list: EnrichedValidation[] = [];
    if (statusTab === "pending") {
      list = myJobValidations.filter((v) => v.status === "pending");
    } else if (statusTab === "history") {
      list = myJobValidations.filter((v) => v.status === "approved" || v.status === "rejected");
    } else {
      list = [...allProjectValidations];
    }

    // 2. Filter by Search Query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      list = list.filter((val) => {
        const hierarchyCode = `${val.job_code}/${val.deliverable_code}/${val.task_code}`.toLowerCase();
        const matchesName = val.task_name.toLowerCase().includes(query);
        const matchesCode = hierarchyCode.includes(query);
        const matchesDeliverable = val.deliverable_name.toLowerCase().includes(query);
        const matchesAssignee = val.assignee_name.toLowerCase().includes(query);
        const matchesValidator = val.validator_name.toLowerCase().includes(query);
        const matchesStatus = val.status.toLowerCase().includes(query);

        return (
          matchesName ||
          matchesCode ||
          matchesDeliverable ||
          matchesAssignee ||
          matchesValidator ||
          matchesStatus
        );
      });
    }

    // 3. Sort by Date column (Submitted At for pending & all, Validated At for history)
    return list.sort((a, b) => {
      if (statusTab === "pending") {
        const timeA = new Date(a.submitted_at).getTime() || 0;
        const timeB = new Date(b.submitted_at).getTime() || 0;
        return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
      } else if (statusTab === "history") {
        const timeA = new Date(a.validated_at || a.modified_at || 0).getTime() || 0;
        const timeB = new Date(b.validated_at || b.modified_at || 0).getTime() || 0;
        return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
      } else {
        const timeA = new Date(a.submitted_at).getTime() || 0;
        const timeB = new Date(b.submitted_at).getTime() || 0;
        return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
      }
    });
  }, [myJobValidations, allProjectValidations, statusTab, searchQuery, sortOrder]);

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

  const isHistoryTab = statusTab === "history";

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <ClipboardCheck size={26} color="#0d6efd" />
            <span>Validation List</span>
            <span className={styles.countBadge}>
              {statusTab === "all"
                ? `${allCount} Validations`
                : statusTab === "history"
                  ? `${historyCount} Validations`
                  : `${pendingCount} Validations`}
            </span>
          </h1>
          <p className={styles.pageSubtitle}>
            {isUserPicInProject
              ? `Review and manage task progress submissions for your managed jobs in ${projectName}`
              : `Overview of all task validations and progress reviews in ${projectName}`}
          </p>
        </div>
      </div>

      {/* Controls Bar with Search & Status Tabs */}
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

        {/* Status Switcher: Pending vs History vs All */}
        <div className={`${styles.viewTabs} ${!isUserPicInProject ? styles.viewTabsSingle : ""}`}>
          {isUserPicInProject && (
            <>
              <button
                type="button"
                className={`${styles.viewTab} ${statusTab === "pending" ? styles.viewTabActive : ""}`}
                onClick={() => handleStatusTabChange("pending")}
              >
                <span className={styles.tabTextFull}>Pending Validations</span>
                <span className={styles.tabTextShort}>Pending</span>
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
                <span className={styles.tabTextFull}>Validation History</span>
                <span className={styles.tabTextShort}>History</span>
                <span
                  className={`${styles.tabBadge} ${statusTab === "history" ? styles.tabBadgeActive : ""
                    }`}
                >
                  {historyCount}
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            className={`${styles.viewTab} ${statusTab === "all" ? styles.viewTabActive : ""}`}
            onClick={() => handleStatusTabChange("all")}
          >
            <span className={styles.tabTextFull}>All Validations</span>
            <span className={styles.tabTextShort}>All</span>
            <span
              className={`${styles.tabBadge} ${statusTab === "all" ? styles.tabBadgeAllActive : ""
                }`}
            >
              {allCount}
            </span>
          </button>
        </div>
      </div>

      {/* Validations Table Container */}
      {isLoading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading Validations...</p>
          <p className={styles.loadingSubtext}>Fetching project submissions and review history</p>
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
                {statusTab === "pending"
                  ? "No Pending Validations"
                  : statusTab === "history"
                    ? "No Validation History"
                    : "No Validations Found"}
              </h3>
              <p className={styles.emptySubtitle}>
                {searchQuery
                  ? "No validations match your search criteria."
                  : statusTab === "pending"
                    ? "All task validations under your managed jobs have been reviewed."
                    : statusTab === "history"
                      ? "No approved or rejected validations found for your managed jobs."
                      : "No validation records exist for this project yet."}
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
                      {statusTab === "all" && (
                        <th className={`${styles.th} ${styles.thValidator}`}>Validator (PIC)</th>
                      )}
                      <th className={`${styles.th} ${styles.thAssignee}`}>Assignee</th>

                      {/* Date Columns */}
                      {statusTab !== "all" ? (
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
                      ) : (
                        <>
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
                        </>
                      )}

                      <th className={`${styles.th} ${styles.thActions}`}>
                        {statusTab === "pending" && !user?.is_admin ? "Validate" : "View Details"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedValidations.map((val) => {
                      const hierarchyCode = `${val.job_code}/${val.deliverable_code}/${val.task_code}`;
                      const isValidateAction = statusTab === "pending" && !user?.is_admin;
                      const validateLockReason = isValidateAction
                        ? resolveLockReason(lock, { jobOverdue: !!val.isJobOverdue })
                        : null;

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

                          {/* 4. Validator (PIC) - only shown on All tab */}
                          {statusTab === "all" && (
                            <td className={styles.td}>
                              <div className={styles.assigneeCell}>
                                <div
                                  className={styles.validatorAvatar}
                                  style={{
                                    width: "1.75rem",
                                    height: "1.75rem",
                                    borderRadius: "50%",
                                    backgroundColor: "#e0f2fe",
                                    color: "#0284c7",
                                    border: "1px solid #bae6fd",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontWeight: 600,
                                    fontSize: "0.75rem",
                                    flexShrink: 0,
                                  }}
                                >
                                  {val.validator_name
                                    .split(" ")
                                    .map((n) => n[0])
                                    .slice(0, 2)
                                    .join("")}
                                </div>
                                <span className={styles.assigneeName}>{val.validator_name}</span>
                              </div>
                            </td>
                          )}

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

                          {/* 6. Submitted / Validated Date */}
                          {statusTab !== "all" ? (
                            <td className={styles.td}>
                              <span className={styles.dateText}>
                                {formatDateTime(isHistoryTab ? val.validated_at : val.submitted_at)}
                              </span>
                            </td>
                          ) : (
                            <>
                              <td className={styles.td}>
                                <span className={styles.dateText}>{formatDateTime(val.submitted_at)}</span>
                              </td>
                              <td className={styles.td}>
                                <span className={styles.dateText}>
                                  {val.validated_at ? formatDateTime(val.validated_at) : "-"}
                                </span>
                              </td>
                            </>
                          )}

                          {/* 7. View Details / Validate Button */}
                          <td className={styles.td}>
                            <div className={styles.actionsWrapper}>
                              <button
                                type="button"
                                className={`${styles.viewDetailsBtn} ${validateLockReason ? "lockedAction" : ""}`}
                                disabled={!!validateLockReason}
                                onClick={() => handleOpenModal(val)}
                                title={
                                  validateLockReason
                                    ? lockTooltip(validateLockReason)
                                    : isValidateAction
                                      ? "Review & Validate Task"
                                      : "View Validation Details"
                                }
                              >
                                <span>{isValidateAction ? "Validate" : "Details"}</span>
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

      {/* 1. Interactive PIC Task Validation Modal (for Pending validations) */}
      <ValidateTaskModal
        isOpen={isValidateModalOpen}
        onClose={() => setIsValidateModalOpen(false)}
        projectId={projectId}
        validation={selectedValidation}
        onSubmit={handleValidationSubmit}
      />

      {/* 2. Read-Only Validation Details Modal (for History) */}
      <ValidationDetailsModal
        projectId={projectId}
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        validation={selectedValidation}
      />
    </div>
  );
}
