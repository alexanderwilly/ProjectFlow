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
} from "lucide-react";
import {
  ChangeLogEntry,
  LogCategory,
  LOG_TYPE_LABEL,
  isInCategory,
  logTypeTone,
} from "@/lib/data/logs";
import { api } from "@/app/api/axios";
import styles from "./change-log.module.css";

const ITEMS_PER_PAGE = 5;

const TABS: { key: LogCategory; label: string }[] = [
  { key: "all", label: "All Changes" },
  { key: "job", label: "Jobs" },
  { key: "deliverable", label: "Deliverables" },
  { key: "task", label: "Tasks" },
  { key: "assignment", label: "Assignments" },
];

const TONE_CLASS = {
  created: styles.typeCreated,
  updated: styles.typeUpdated,
  deleted: styles.typeDeleted,
  assigned: styles.typeAssigned,
} as const;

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

export default function ChangeLogPage() {
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  // Data and loading states
  const [allLogs, setAllLogs] = useState<ChangeLogEntry[]>([]);
  const [projectName, setProjectName] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Category tab state
  const [activeTab, setActiveTab] = useState<LogCategory>("all");

  // Search and pagination state
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Load the project change log from the backend API
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (!projectId) return;
      setIsLoading(true);
      setFetchError(null);
      try {
        const res = await api.get(`/projects/${projectId}/logs/change`);
        if (isMounted && res.data?.data) {
          setAllLogs(res.data.data.logs || []);
          setProjectName(res.data.data.projectName || `Project ${projectId}`);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error("Failed to load change logs:", err);
          setFetchError(err.response?.data?.message || "Failed to load change logs");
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

  // Per-tab record counts
  const tabCounts = useMemo(() => {
    const counts = {} as Record<LogCategory, number>;
    TABS.forEach(({ key }) => {
      counts[key] = allLogs.filter((item) => isInCategory(item.logType, key)).length;
    });
    return counts;
  }, [allLogs]);

  // Switch tab handler
  const handleTabChange = (tab: LogCategory) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  // Filtered list by active tab and search query. The log text already contains
  // every code and name involved, so searching it covers what the old per-field
  // search did.
  const filteredList = useMemo(() => {
    let list = allLogs.filter((item) => isInCategory(item.logType, activeTab));

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (item) =>
          item.changeLogText.toLowerCase().includes(q) ||
          item.actorName.toLowerCase().includes(q) ||
          (item.reason?.toLowerCase().includes(q) ?? false) ||
          LOG_TYPE_LABEL[item.logType].toLowerCase().includes(q)
      );
    }

    return list;
  }, [allLogs, activeTab, searchQuery]);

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

  const activeTabLabel =
    TABS.find((t) => t.key === activeTab)?.label.toLowerCase() ?? "change";

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <ScrollText size={26} color="#0d6efd" />
            <span>Change Log</span>
            <span className={styles.countBadge}>{allLogs.length} Records</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Audit history of job, deliverable and task changes and personnel allocations in <strong>{projectName || `Project ${projectId}`}</strong>
          </p>
        </div>
      </div>

      {/* Controls Bar: Segmented Tabs & Search Box */}
      <div className={styles.controlsBar}>
        {/* Segmented Tabs Switcher */}
        <div className={styles.tabsGroup}>
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={`${styles.tabBtn} ${activeTab === key ? styles.tabBtnActive : ""
                }`}
              onClick={() => handleTabChange(key)}
            >
              <span>{label}</span>
              <span className={styles.tabCount}>{tabCounts[key] ?? 0}</span>
            </button>
          ))}
        </div>

        {/* Search Box */}
        <div className={styles.searchWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by code, name, user, or reason..."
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
          <p className={styles.loadingText}>Loading Change Logs...</p>
          <p className={styles.loadingSubtext}>Fetching structural change and allocation records</p>
        </div>
      ) : fetchError ? (
        <div className={styles.emptyState}>
          <AlertCircle size={36} className={styles.emptyIcon} style={{ color: "#ef4444" }} />
          <h3 className={styles.emptyTitle}>Failed to Load Change Log</h3>
          <p className={styles.emptySubtitle}>{fetchError}</p>
        </div>
      ) : (
        <div className={styles.tableCard}>
          {filteredList.length === 0 ? (
            <div className={styles.emptyState}>
              <AlertCircle size={36} className={styles.emptyIcon} />
              <h3 className={styles.emptyTitle}>No Change Records Found</h3>
              <p className={styles.emptySubtitle}>
                {searchQuery
                  ? `No logs match "${searchQuery}" in ${activeTabLabel}.`
                  : `No ${activeTabLabel} recorded yet for this project.`}
              </p>
            </div>
          ) : (
            <>
              <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={`${styles.th} ${styles.colTrx}`}>TRX #</th>
                    <th className={`${styles.th} ${styles.colDate}`}>DATE</th>
                    <th className={`${styles.th} ${styles.colType}`}>TYPE</th>
                    <th className={`${styles.th} ${styles.colNote}`}>CHANGE</th>
                    <th className={`${styles.th} ${styles.colReason}`}>REASON</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedList.map((record: ChangeLogEntry) => (
                    <tr key={record.logId} className={styles.tr}>
                      {/* 1. Transaction Number */}
                      <td className={`${styles.td} ${styles.colTrx}`}>
                        <span className={styles.trxNumber}>
                          #{record.transactionNumber}
                        </span>
                      </td>

                      {/* 2. Date */}
                      <td className={styles.td}>
                        <div className={styles.dateCell}>
                          <Calendar size={14} color="#94a3b8" />
                          <span>{formatDateTime(record.createdAt)}</span>
                        </div>
                      </td>

                      {/* 3. Log Type */}
                      <td className={styles.td}>
                        <span
                          className={`${styles.typeBadge} ${TONE_CLASS[logTypeTone(record.logType)]}`}
                        >
                          {LOG_TYPE_LABEL[record.logType]}
                        </span>
                      </td>

                      {/* 4. Change text, pre-rendered by the API */}
                      <td className={styles.td}>
                        <div className={styles.noteContent}>
                          <div className={styles.noteMainText}>
                            {record.changeLogText}
                          </div>
                          <div className={styles.actorLine}>
                            by <span className={styles.actorName}>{record.actorName}</span>
                          </div>
                        </div>
                      </td>

                      {/* 5. Reason — creations and deletions have none */}
                      <td className={styles.td}>
                        {record.reason ? (
                          <div className={styles.reasonText}>{record.reason}</div>
                        ) : (
                          <span className={styles.reasonEmpty}>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className={styles.paginationFooter}>
              <div className={styles.paginationInfo}>
                Showing <strong>{startRecord}</strong> to{" "}
                <strong>{endRecord}</strong> of{" "}
                <strong>{filteredList.length}</strong> records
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
