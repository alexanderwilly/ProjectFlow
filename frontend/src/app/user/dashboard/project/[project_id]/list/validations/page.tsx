"use client";

import React, { useState, useMemo } from "react";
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
  UserCheck,
  Globe,
} from "lucide-react";
import currentUser from "@/db/current_user.json";
import projectsData from "@/db/projects.json";
import {
  getProjectValidations,
  getValidatorProjectValidations,
  EnrichedValidation,
} from "@/lib/data/validations";
import ValidateTaskModal from "@/components/ValidateTaskModal";
import ValidationDetailsModal from "@/components/ValidationDetailsModal";
import styles from "./validations.module.css";

type ScopeType = "my-jobs" | "all";
type StatusTabType = "pending" | "history";
type SortOrder = "asc" | "desc";
const ITEMS_PER_PAGE = 5;

export default function ValidationListPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Get project details
  const project = projectsData.find((p) => p.id === projectId);
  const projectName = project ? project.name : `Project ${projectId}`;

  // 1. Scope Switcher state: "my-jobs" (PIC View) vs "all" (Project Lead View)
  const [viewScope, setViewScope] = useState<ScopeType>("my-jobs");

  // 2. Status Switcher state: "pending" vs "history" (Approved & Rejected)
  const [statusTab, setStatusTab] = useState<StatusTabType>("pending");

  // Search & Sorting states
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Modal states
  const [selectedValidation, setSelectedValidation] = useState<EnrichedValidation | null>(null);
  const [isValidateModalOpen, setIsValidateModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Validations where current user is the PIC validator
  const myJobValidations = useMemo(() => {
    if (!projectId || !currentUser?.id) return [];
    return getValidatorProjectValidations(projectId, currentUser.id);
  }, [projectId]);

  // All project validations
  const allProjectValidations = useMemo(() => {
    if (!projectId) return [];
    return getProjectValidations(projectId);
  }, [projectId]);

  // Active dataset based on selected scope
  const activeScopeDataset = viewScope === "my-jobs" ? myJobValidations : allProjectValidations;

  // Counts for Status Tabs within current active scope
  const pendingCount = useMemo(() => {
    return activeScopeDataset.filter((v) => v.status === "pending").length;
  }, [activeScopeDataset]);

  const historyCount = useMemo(() => {
    return activeScopeDataset.filter((v) => v.status === "approved" || v.status === "rejected").length;
  }, [activeScopeDataset]);

  // Handle Scope Switch
  const handleScopeChange = (scope: ScopeType) => {
    setViewScope(scope);
    setCurrentPage(1);
  };

  // Handle Status Tab Switch
  const handleStatusTabChange = (tab: StatusTabType) => {
    setStatusTab(tab);
    setCurrentPage(1);
  };

  // Handle Sort Toggle on Date column
  const handleSortToggle = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  // Open appropriate modal (ValidateTaskModal for PIC pending validations, ValidationDetailsModal for history/lead)
  const handleOpenModal = (val: EnrichedValidation) => {
    setSelectedValidation(val);
    if (viewScope === "my-jobs" && statusTab === "pending") {
      setIsValidateModalOpen(true);
    } else {
      setIsDetailsModalOpen(true);
    }
  };

  // Filtered & Sorted validations
  const filteredValidations = useMemo(() => {
    // 1. Filter by Status Tab
    let list = activeScopeDataset.filter((v) => {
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
  }, [activeScopeDataset, statusTab, searchQuery, sortOrder]);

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
  const isProjectLeadView = viewScope === "all";

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <ClipboardCheck size={26} color="#0d6efd" />
            <span>Validation List</span>
            <span className={styles.countBadge}>{activeScopeDataset.length} Validations</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Manage and review task progress submissions for <strong>{projectName}</strong>
          </p>
        </div>
      </div>

      {/* Level 1: Scope Switcher (My Job Validations vs All Validations) */}
      <div className={styles.scopeSwitcher}>
        <button
          type="button"
          className={`${styles.scopeBtn} ${viewScope === "my-jobs" ? styles.scopeBtnActive : ""}`}
          onClick={() => handleScopeChange("my-jobs")}
        >
          <UserCheck size={16} />
          <span>My Job Validations (PIC View)</span>
          <span className={styles.scopeBadge}>{myJobValidations.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.scopeBtn} ${viewScope === "all" ? styles.scopeBtnActive : ""}`}
          onClick={() => handleScopeChange("all")}
        >
          <Globe size={16} />
          <span>All Validations (Project Lead View)</span>
          <span className={styles.scopeBadge}>{allProjectValidations.length}</span>
        </button>
      </div>

      {/* Level 2: Controls Bar with Search & Status Tabs (Pending vs History) */}
      <div className={styles.controlsBar}>
        {/* Search Bar */}
        <div className={styles.searchWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder={
              isProjectLeadView
                ? "Search by task, code, validator, assignee, or status..."
                : "Search by task, code, assignee, or status..."
            }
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
              className={`${styles.tabBadge} ${
                statusTab === "pending" ? styles.tabBadgePendingActive : ""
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
              className={`${styles.tabBadge} ${
                statusTab === "history" ? styles.tabBadgeActive : ""
              }`}
            >
              {historyCount}
            </span>
          </button>
        </div>
      </div>

      {/* Validations Table Container */}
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
                ? viewScope === "my-jobs"
                  ? "All task validations under your managed jobs have been reviewed."
                  : "No pending validations awaiting review across the project."
                : viewScope === "my-jobs"
                ? "No approved or rejected validations found for your managed jobs."
                : "No validation history records found for this project."}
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
                    
                    {/* Project Lead View ONLY: Validator (PIC) column before Assignee */}
                    {isProjectLeadView && (
                      <th className={`${styles.th} ${styles.thValidator}`}>Validator (PIC)</th>
                    )}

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

                    <th className={`${styles.th} ${styles.thActions}`}>
                      {viewScope === "my-jobs" && statusTab === "pending" ? "Review" : "View Details"}
                    </th>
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

                        {/* Project Lead View ONLY: Validator (PIC) Name */}
                        {isProjectLeadView && (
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
                        )}

                        {/* 4. Assignee Name */}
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

                        {/* 5. Date Column: Validated At (History) or Submitted At (Pending) */}
                        <td className={styles.td}>
                          <span className={styles.dateText}>
                            {formatDateTime(isHistoryTab ? val.validated_at : val.submitted_at)}
                          </span>
                        </td>

                        {/* 6. View Details / Review Button */}
                        <td className={styles.td}>
                          <div className={styles.actionsWrapper}>
                            <button
                              type="button"
                              className={styles.viewDetailsBtn}
                              onClick={() => handleOpenModal(val)}
                              title={viewScope === "my-jobs" && statusTab === "pending" ? "Review & Validate Task" : "View Validation Details"}
                            >
                              <span>{viewScope === "my-jobs" && statusTab === "pending" ? "Validate" : "Details"}</span>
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

      {/* 1. Interactive PIC Task Validation Modal (for Pending validations in PIC view) */}
      <ValidateTaskModal
        isOpen={isValidateModalOpen}
        onClose={() => setIsValidateModalOpen(false)}
        validation={selectedValidation}
      />

      {/* 2. Read-Only Validation Details Modal (for History & Lead view) */}
      <ValidationDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        validation={selectedValidation}
      />
    </div>
  );
}
