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
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ArrowRight,
} from "lucide-react";
import projectsData from "@/db/projects.json";
import { getProjectValidations, EnrichedValidation } from "@/lib/data/validations";
import styles from "./validations.module.css";

type TabType = "pending" | "history";
type SortColumn = "submitted" | "validated";
type SortOrder = "asc" | "desc";

const ITEMS_PER_PAGE = 5;

export default function ValidationListPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Get project details
  const project = projectsData.find((p) => p.id === projectId);
  const projectName = project ? project.name : `Project ${projectId}`;

  // View Tab state (Pending vs Validation History)
  const [activeTab, setActiveTab] = useState<TabType>("pending");

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  // Sorting state
  const [sortColumn, setSortColumn] = useState<SortColumn>("submitted");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Validations state
  const [projectValidations, setProjectValidations] = useState<EnrichedValidation[]>([]);

  useEffect(() => {
    if (projectId) {
      setProjectValidations(getProjectValidations(projectId));
    }
  }, [projectId]);

  // Compute counts for Pending and History tabs
  const pendingCount = useMemo(() => {
    return projectValidations.filter((v) => v.status === "pending").length;
  }, [projectValidations]);

  const historyCount = useMemo(() => {
    return projectValidations.filter((v) => v.status === "approved" || v.status === "rejected").length;
  }, [projectValidations]);

  // Tab switcher
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setCurrentPage(1);
    if (tab === "pending") {
      setSortColumn("submitted");
      setSortOrder("desc");
    } else {
      setSortColumn("validated");
      setSortOrder("desc");
    }
  };

  // Search filter
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  // Sort toggle handler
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

  // Filter and Sort Validations
  const filteredValidations = useMemo(() => {
    // 1. Tab filter
    let list = projectValidations.filter((v) => {
      if (activeTab === "pending") {
        return v.status === "pending";
      }
      return v.status === "approved" || v.status === "rejected";
    });

    // 2. Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((v) => {
        const hierarchy = `${v.job_code}/${v.deliverable_code}/${v.task_code}`.toLowerCase();
        return (
          v.task_name.toLowerCase().includes(q) ||
          hierarchy.includes(q) ||
          v.validator_name.toLowerCase().includes(q) ||
          v.assignee_name.toLowerCase().includes(q) ||
          v.status.toLowerCase().includes(q) ||
          v.deliverable_name.toLowerCase().includes(q)
        );
      });
    }

    // 3. Sorting
    return list.sort((a, b) => {
      let valA: number = 0;
      let valB: number = 0;

      if (sortColumn === "submitted") {
        valA = new Date(a.submitted_at).getTime() || 0;
        valB = new Date(b.submitted_at).getTime() || 0;
      } else if (sortColumn === "validated") {
        valA = a.validated_at ? new Date(a.validated_at).getTime() : 0;
        valB = b.validated_at ? new Date(b.validated_at).getTime() : 0;
      }

      if (valA === valB) return 0;
      return sortOrder === "asc" ? valA - valB : valB - valA;
    });
  }, [projectValidations, activeTab, searchQuery, sortColumn, sortOrder]);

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
            <span>Validation List</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Review and track task progress validations for <strong>{projectName}</strong>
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
            placeholder="Search by task name, code, validator, or status..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        {/* View Tabs: Pending vs Validation History */}
        <div className={styles.viewTabs}>
          <button
            type="button"
            className={`${styles.viewTab} ${activeTab === "pending" ? styles.viewTabActive : ""}`}
            onClick={() => handleTabChange("pending")}
          >
            <span>Pending Validations</span>
            <span
              className={`${styles.tabBadge} ${
                activeTab === "pending" ? styles.tabBadgePendingActive : ""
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
            <span>Validation History</span>
            <span
              className={`${styles.tabBadge} ${
                activeTab === "history" ? styles.tabBadgeActive : ""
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
              {activeTab === "pending" ? "No Pending Validations" : "No Validation History"}
            </h3>
            <p className={styles.emptySubtitle}>
              {searchQuery
                ? "No validations match your search criteria."
                : activeTab === "pending"
                ? "All task claims have been reviewed and validated."
                : "No validations have been approved or rejected yet."}
            </p>
          </div>
        ) : (
          <>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    {/* 1. Code Hierarchy */}
                    <th className={`${styles.th} ${styles.thHierarchy}`}>Code Hierarchy</th>

                    {/* 2. Task Name */}
                    <th className={`${styles.th} ${styles.thTaskName}`}>Task Name</th>

                    {/* 3. Status */}
                    <th className={`${styles.th} ${styles.thStatus}`}>Status</th>

                    {/* 4. Validator (PIC) Name */}
                    <th className={`${styles.th} ${styles.thValidator}`}>Validator</th>

                    {/* 5. Submitted At */}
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

                    {/* 6. Validated At */}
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

                    {/* 7. View Details Button */}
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
    </div>
  );
}
