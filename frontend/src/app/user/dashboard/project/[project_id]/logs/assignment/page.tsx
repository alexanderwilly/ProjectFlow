"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  ScrollText,
  Search,
  Calendar,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  CheckCircle2,
} from "lucide-react";
import { EnrichedAssignmentHistory } from "@/lib/data/assignments";
import { api } from "@/app/api/axios";
import styles from "./assignment-log.module.css";

type TabType = "pic" | "task";
const ITEMS_PER_PAGE = 5;

// Format timestamp to e.g. "10 Aug 2026, 08:00"
function formatDateTime(isoString: string): string {
  if (!isoString) return "-";
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;

    const day = d.getDate();
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");

    return `${day} ${month} ${year}, ${hours}:${minutes}`;
  } catch {
    return isoString;
  }
}

export default function AssignmentLogPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Data and loading states
  const [allHistory, setAllHistory] = useState<EnrichedAssignmentHistory[]>([]);
  const [projectName, setProjectName] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Tabs state: "pic" vs "task"
  const [activeTab, setActiveTab] = useState<TabType>("pic");

  // Search and pagination state
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Load all assignment history records for this project from backend API
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (!projectId) return;
      setIsLoading(true);
      setFetchError(null);
      try {
        const res = await api.get(`/projects/${projectId}/logs/assignment`);
        if (isMounted && res.data?.data) {
          setAllHistory(res.data.data.assignments || []);
          setProjectName(res.data.data.projectName || `Project ${projectId}`);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error("Failed to load assignment logs:", err);
          setFetchError(err.response?.data?.message || "Failed to load assignment logs");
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

  // Counts for tabs
  const picCount = useMemo(() => {
    return allHistory.filter((item) => item.type === "pic").length;
  }, [allHistory]);

  const taskCount = useMemo(() => {
    return allHistory.filter((item) => item.type === "task").length;
  }, [allHistory]);

  // Switch tab handler
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  // Filtered list by active tab and search query
  const filteredList = useMemo(() => {
    let list = allHistory.filter((item) => item.type === activeTab);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((item) => {
        const matchesUser = item.userName.toLowerCase().includes(q);
        const matchesJobCode = item.jobCode?.toLowerCase().includes(q) ?? false;
        const matchesJobTitle = item.jobTitle?.toLowerCase().includes(q) ?? false;
        const matchesTaskCode = item.taskCode?.toLowerCase().includes(q) ?? false;
        const matchesTaskName = item.taskName?.toLowerCase().includes(q) ?? false;
        const matchesDeliverable =
          item.deliverableCode?.toLowerCase().includes(q) ?? false;

        return (
          matchesUser ||
          matchesJobCode ||
          matchesJobTitle ||
          matchesTaskCode ||
          matchesTaskName ||
          matchesDeliverable
        );
      });
    }

    return list;
  }, [allHistory, activeTab, searchQuery]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredList.length / ITEMS_PER_PAGE));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (validCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedList = filteredList.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );

  const startRecord = filteredList.length > 0 ? startIndex + 1 : 0;
  const endRecord = Math.min(startIndex + ITEMS_PER_PAGE, filteredList.length);

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <ScrollText size={26} color="#0d6efd" />
            <span>Assignment Log</span>
            <span className={styles.countBadge}>{allHistory.length} Records</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Audit history of PIC and task personnel allocations and level compatibility in <strong>{projectName || `Project ${projectId}`}</strong>
          </p>
        </div>
      </div>

      {/* Controls Bar: Segmented Tabs & Search Box */}
      <div className={styles.controlsBar}>
        {/* Segmented Tabs Switcher */}
        <div className={styles.tabsGroup}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === "pic" ? styles.tabBtnActive : ""
              }`}
            onClick={() => handleTabChange("pic")}
          >
            <span>PIC Assignment Log</span>
            <span className={styles.tabCount}>{picCount}</span>
          </button>

          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === "task" ? styles.tabBtnActive : ""
              }`}
            onClick={() => handleTabChange("task")}
          >
            <span>Task Assignment Log</span>
            <span className={styles.tabCount}>{taskCount}</span>
          </button>
        </div>

        {/* Search Box */}
        <div className={styles.searchWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by user, code, or title..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* Main Table Card */}
      {isLoading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading Assignment Logs...</p>
          <p className={styles.loadingSubtext}>Fetching personnel allocation and audit records</p>
        </div>
      ) : fetchError ? (
        <div className={styles.emptyState}>
          <AlertCircle size={36} className={styles.emptyIcon} style={{ color: "#ef4444" }} />
          <h3 className={styles.emptyTitle}>Failed to Load Assignments</h3>
          <p className={styles.emptySubtitle}>{fetchError}</p>
        </div>
      ) : (
        <div className={styles.tableCard}>
          {filteredList.length === 0 ? (
            <div className={styles.emptyState}>
              <AlertCircle size={36} className={styles.emptyIcon} />
              <h3 className={styles.emptyTitle}>No Assignment Records Found</h3>
              <p className={styles.emptySubtitle}>
                {searchQuery
                  ? `No logs match "${searchQuery}" in ${activeTab === "pic" ? "PIC" : "Task"} assignments.`
                  : `No ${activeTab === "pic" ? "PIC" : "task"} assignment history recorded yet for this project.`}
              </p>
            </div>
          ) : (
            <>
              <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={`${styles.th} ${styles.colDate}`}>DATE</th>
                    <th className={`${styles.th} ${styles.colNote}`}>NOTE</th>
                    <th className={`${styles.th} ${styles.colUserLevel}`}>USER LEVEL</th>
                    <th className={`${styles.th} ${styles.colJobLevel}`}>JOB LEVEL</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedList.map((record: EnrichedAssignmentHistory) => {
                    const isPic = record.type === "pic";

                    return (
                      <tr key={record.id} className={styles.tr}>
                        {/* 1. Date */}
                        <td className={styles.td}>
                          <div className={styles.dateCell}>
                            <Calendar size={14} color="#94a3b8" />
                            <span>{formatDateTime(record.createdAt)}</span>
                          </div>
                        </td>

                        {/* 2. Note */}
                        <td className={styles.td}>
                          <div className={styles.noteContent}>
                            <div className={styles.noteMainText}>
                              {isPic ? (
                                <>
                                  <span className={styles.userNameHighlight}>
                                    {record.userName}
                                  </span>{" "}
                                  is the new{" "}
                                  <span className={styles.roleHighlight}>
                                    PIC
                                  </span>{" "}
                                  of Job{" "}
                                  <span className={styles.codeBadge}>
                                    {record.jobCode}
                                  </span>
                                  :{" "}
                                  <span className={styles.targetHighlight}>
                                    {record.jobTitle}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className={styles.userNameHighlight}>
                                    {record.userName}
                                  </span>{" "}
                                  is the new{" "}
                                  <span className={styles.roleHighlight}>
                                    Assignee
                                  </span>{" "}
                                  of Task{" "}
                                  <span className={styles.codeBadge}>
                                    {record.jobCode && record.deliverableCode
                                      ? `${record.jobCode}/${record.deliverableCode}/${record.taskCode}`
                                      : record.taskCode}
                                  </span>
                                  :{" "}
                                  <span className={styles.targetHighlight}>
                                    {record.taskName}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 3. User Level */}
                        <td className={`${styles.td} ${styles.colUserLevel}`}>
                          <span
                            className={`${styles.levelBadge} ${styles.levelUserBadge}`}
                          >
                            Level {record.userSkillLevel}
                          </span>
                        </td>

                        {/* 4. Job Level */}
                        <td className={`${styles.td} ${styles.colJobLevel}`}>
                          <span
                            className={`${styles.levelBadge} ${record.isCompatible
                                ? styles.levelJobBadge
                                : styles.levelWarningBadge
                              }`}
                            title={record.compatibilityStatus}
                          >
                            Level {record.jobMinimalLevel ?? 1}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className={styles.paginationFooter}>
              <div className={styles.paginationInfo}>
                Showing <strong>{startRecord}</strong> to{" "}
                <strong>{endRecord}</strong> of{" "}
                <strong>{filteredList.length}</strong> assignments
              </div>

              {totalPages > 1 && (
                <div className={styles.paginationControls}>
                  <button
                    type="button"
                    className={styles.pageBtn}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={validCurrentPage === 1}
                    aria-label="Previous Page"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        className={`${styles.pageBtn} ${pageNum === validCurrentPage
                            ? styles.pageBtnActive
                            : ""
                          }`}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    className={styles.pageBtn}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={validCurrentPage === totalPages}
                    aria-label="Next Page"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      )}
    </div>
  );
}
