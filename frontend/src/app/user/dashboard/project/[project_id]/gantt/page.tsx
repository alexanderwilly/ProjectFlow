"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  Search,
  ChevronRight,
  Briefcase,
  Layers,
  ChevronDown,
  ChevronsUpDown,
  AlertCircle,
  Plus,
} from "lucide-react";
import { api } from "@/app/api/axios";
import {
  ProjectGanttData,
  GanttJobItem,
  GanttDeliverableItem,
  GanttTaskItem,
} from "@/lib/data/gantt";
import styles from "./gantt.module.css";

const DAY_CELL_WIDTH = 36; // px per day cell

interface PopoverState {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  progress: number;
  workloadWeight?: number;
  personRole?: "PIC" | "Assignee";
  personName?: string;
  x: number;
  y: number;
}

export default function GanttChartPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = (params?.project_id as string) || "";

  // Data fetching state
  const [ganttData, setGanttData] = useState<ProjectGanttData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  // Expand / Collapse state
  const [expandedJobs, setExpandedJobs] = useState<Record<string, boolean>>({});
  const [expandedDeliverables, setExpandedDeliverables] = useState<Record<string, boolean>>({});

  // Popover state
  const [popover, setPopover] = useState<PopoverState | null>(null);

  // Timeline scroll container ref
  const timelinePanelRef = useRef<HTMLDivElement>(null);

  // Fetch Gantt Data from backend API
  const fetchGanttData = useCallback(async () => {
    if (!projectId) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/projects/${projectId}/gantt`);
      setGanttData(res.data?.data || null);
    } catch (err: any) {
      console.error("Failed to load Gantt data:", err);
      if (err.response?.status === 403 || err.response?.status === 404) {
        router.replace("/user/forbidden");
        return;
      }
      setError(err.response?.data?.message || "Failed to load Gantt chart data.");
    } finally {
      setIsLoading(false);
    }
  }, [projectId, router]);

  useEffect(() => {
    fetchGanttData();
  }, [fetchGanttData]);

  // Initialize all jobs and deliverables as expanded by default
  useEffect(() => {
    if (ganttData) {
      const jobExp: Record<string, boolean> = {};
      const delivExp: Record<string, boolean> = {};

      for (const j of ganttData.jobs) {
        jobExp[j.id] = true;
        for (const d of j.deliverables) {
          delivExp[d.id] = true;
        }
      }

      setExpandedJobs(jobExp);
      setExpandedDeliverables(delivExp);
    }
  }, [ganttData]);

  // Center timeline on "Today" marker on initial render
  useEffect(() => {
    if (ganttData && timelinePanelRef.current) {
      const todayPx = ganttData.todayIndex * DAY_CELL_WIDTH;
      const containerWidth = timelinePanelRef.current.clientWidth;
      timelinePanelRef.current.scrollLeft = Math.max(0, todayPx - containerWidth / 2 + 100);
    }
  }, [ganttData]);

  const toggleJob = (jobId: string) => {
    setExpandedJobs((prev) => ({ ...prev, [jobId]: !prev[jobId] }));
  };

  const toggleDeliverable = (delivId: string) => {
    setExpandedDeliverables((prev) => ({ ...prev, [delivId]: !prev[delivId] }));
  };

  const expandAll = () => {
    if (!ganttData) return;
    const jobExp: Record<string, boolean> = {};
    const delivExp: Record<string, boolean> = {};
    for (const j of ganttData.jobs) {
      jobExp[j.id] = true;
      for (const d of j.deliverables) {
        delivExp[d.id] = true;
      }
    }
    setExpandedJobs(jobExp);
    setExpandedDeliverables(delivExp);
  };

  const collapseAll = () => {
    setExpandedJobs({});
    setExpandedDeliverables({});
  };

  // Date positioning calculation
  const getBarLayout = (startStr: string, endStr: string) => {
    if (!ganttData || !startStr || !endStr) return { left: 0, width: 0 };
    const minTime = new Date(ganttData.minDateStr).getTime();
    const startTime = new Date(startStr).getTime();
    const endTime = new Date(endStr).getTime();

    const startDiffDays = Math.max(0, Math.round((startTime - minTime) / (1000 * 60 * 60 * 24)));
    const durationDays = Math.max(1, Math.round((endTime - startTime) / (1000 * 60 * 60 * 24)) + 1);

    return {
      left: startDiffDays * DAY_CELL_WIDTH,
      width: durationDays * DAY_CELL_WIDTH,
    };
  };

  const handleBarClick = (
    e: React.MouseEvent,
    item: {
      code: string;
      name: string;
      startDate: string;
      endDate: string;
      progress: number;
      workloadWeight?: number;
      personRole?: "PIC" | "Assignee";
      personName?: string;
    }
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setPopover({
      code: item.code,
      name: item.name,
      startDate: item.startDate,
      endDate: item.endDate,
      progress: item.progress,
      workloadWeight: item.workloadWeight,
      personRole: item.personRole,
      personName: item.personName,
      x: rect.left + rect.width / 2,
      y: rect.top - 8,
    });
  };

  // Filter jobs based on search query
  const filteredJobs = useMemo(() => {
    if (!ganttData) return [];
    if (!searchQuery.trim()) return ganttData.jobs;
    const q = searchQuery.toLowerCase();

    return ganttData.jobs
      .map((job) => {
        const jobMatches =
          job.code.toLowerCase().includes(q) ||
          job.title.toLowerCase().includes(q) ||
          job.picName.toLowerCase().includes(q);

        const matchingDeliverables = job.deliverables
          .map((deliv) => {
            const delivMatches =
              deliv.code.toLowerCase().includes(q) || deliv.name.toLowerCase().includes(q);

            const matchingTasks = deliv.tasks.filter(
              (t) =>
                t.code.toLowerCase().includes(q) ||
                t.name.toLowerCase().includes(q) ||
                t.assigneeName.toLowerCase().includes(q) ||
                t.status.toLowerCase().includes(q)
            );

            if (delivMatches || matchingTasks.length > 0) {
              return {
                ...deliv,
                tasks: delivMatches ? deliv.tasks : matchingTasks,
              };
            }
            return null;
          })
          .filter(Boolean) as GanttDeliverableItem[];

        if (jobMatches || matchingDeliverables.length > 0) {
          return {
            ...job,
            deliverables: jobMatches ? job.deliverables : matchingDeliverables,
          };
        }
        return null;
      })
      .filter(Boolean) as GanttJobItem[];
  }, [ganttData, searchQuery]);

  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <div className={styles.spinner} />
          <p className={styles.loadingText}>Loading Gantt chart timeline...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.errorContainer}>
          <AlertCircle size={38} className={styles.errorIcon} />
          <h2 className={styles.errorTitle}>Failed to Load Gantt Chart</h2>
          <p className={styles.errorText}>{error}</p>
          <button onClick={fetchGanttData} className={styles.retryBtn}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!ganttData) {
    return (
      <div className={styles.container}>
        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>Project not found</h1>
        </div>
      </div>
    );
  }

  if (ganttData.jobs.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.pageHeader}>
          <div className={styles.headerLeft}>
            <h1 className={styles.pageTitle}>
              <CalendarIcon size={26} color="#0d6efd" />
              <span>Gantt Chart</span>
              <span className={styles.countBadge}>0 Jobs</span>
            </h1>
            <p className={styles.pageSubtitle}>
              Timeline and progress view for <strong>{ganttData.projectName}</strong>
            </p>
          </div>
        </div>

        <div className={styles.emptyContainer}>
          <Briefcase size={44} color="#94a3b8" />
          <h2 className={styles.emptyTitle}>No Jobs in this Project Yet</h2>
          <p className={styles.emptyText}>
            This project currently has no jobs or deliverables scheduled. Create your first job to visualize its timeline in the Gantt chart.
          </p>
          <Link
            href={`/user/dashboard/project/${projectId}/list/jobs`}
            className={styles.retryBtn}
          >
            Go to Job List
          </Link>
        </div>
      </div>
    );
  }

  const todayPositionPx = ganttData.todayIndex * DAY_CELL_WIDTH + DAY_CELL_WIDTH / 2;

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>
            <CalendarIcon size={26} color="#0d6efd" />
            <span>Gantt Chart</span>
            <span className={styles.countBadge}>{ganttData.jobs.length} Jobs</span>
          </h1>
          <p className={styles.pageSubtitle}>
            Timeline and progress view for <strong>{ganttData.projectName}</strong>
          </p>
        </div>
      </div>

      {/* Top Controls Bar */}
      <div className={styles.controlsBar}>
        <div className={styles.controlsLeft}>
          <div className={styles.searchWrapper}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search job, deliverable, task, or assignee..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className={styles.controlsRight}>
          <button className={styles.controlBtn} onClick={expandAll} title="Expand All">
            <ChevronDown size={15} />
            <span>Expand All</span>
          </button>
          <button className={styles.controlBtn} onClick={collapseAll} title="Collapse All">
            <ChevronsUpDown size={15} />
            <span>Collapse All</span>
          </button>
        </div>
      </div>

      {/* Main Gantt Split Container */}
      <div className={styles.ganttWrapper}>
        {/* 1. Left Hierarchy Panel */}
        <div className={styles.leftPanel}>
          <div className={styles.leftPanelHeader}>
            <div className={styles.headerInfoCol}>
              <span>Task Information</span>
            </div>
          </div>

          <div className={styles.leftPanelBody}>
            {filteredJobs.map((job) => {
              const isJobExpanded = !!expandedJobs[job.id];

              return (
                <React.Fragment key={job.id}>
                  {/* Job Row */}
                  <div className={styles.jobRow} onClick={() => toggleJob(job.id)}>
                    <div className={styles.jobInfoCol}>
                      <ChevronRight
                        size={16}
                        className={`${styles.chevron} ${isJobExpanded ? styles.chevronExpanded : ""
                          }`}
                      />
                      <Briefcase size={16} color="#38bdf8" />
                      <span className={styles.jobCodeBadge}>{job.code}</span>
                      <span className={styles.jobTitleText} title={job.title}>
                        {job.title}
                      </span>
                    </div>
                  </div>

                  {/* Deliverables under Job */}
                  {isJobExpanded &&
                    job.deliverables.map((deliv) => {
                      const isDelivExpanded = !!expandedDeliverables[deliv.id];

                      return (
                        <React.Fragment key={deliv.id}>
                          {/* Deliverable Row */}
                          <div
                            className={styles.deliverableRow}
                            onClick={() => toggleDeliverable(deliv.id)}
                          >
                            <div className={styles.deliverableInfoCol}>
                              <ChevronRight
                                size={15}
                                className={`${styles.chevron} ${isDelivExpanded ? styles.chevronExpanded : ""
                                  }`}
                              />
                              <Layers size={15} color="#ffffff" />
                              <span className={styles.deliverableCodeBadge}>{deliv.code}</span>
                              <span className={styles.deliverableTitleText} title={deliv.name}>
                                {deliv.name}
                              </span>
                            </div>
                          </div>

                          {/* Tasks under Deliverable */}
                          {isDelivExpanded &&
                            deliv.tasks.map((task: GanttTaskItem) => {
                              return (
                                <div key={task.id} className={styles.taskRow}>
                                  <div className={styles.taskInfoCol}>
                                    <span className={styles.treeBranch}>—</span>
                                    <span className={styles.taskCodeBadge}>{task.code}</span>
                                    <span className={styles.taskTitleText} title={task.name}>
                                      {task.name}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                        </React.Fragment>
                      );
                    })}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* 2. Right Timeline Panel */}
        <div className={styles.timelinePanel} ref={timelinePanelRef}>
          <div className={styles.timelineInner}>
            {/* Timeline Header (Months & Days) */}
            <div className={styles.timelineHeader}>
              {/* Months Row */}
              <div className={styles.monthsRow}>
                {ganttData.months.map((m) => (
                  <div
                    key={m.monthKey}
                    className={styles.monthCell}
                    style={{ width: m.daysCount * DAY_CELL_WIDTH }}
                  >
                    {m.label}
                  </div>
                ))}
              </div>

              {/* Days Row */}
              <div className={styles.daysRow}>
                {ganttData.days.map((d, i) => (
                  <div
                    key={i}
                    className={`${styles.dayCell} ${d.isWeekend ? styles.dayWeekend : ""} ${d.isToday ? styles.dayToday : ""
                      } ${d.isMonthEnd ? styles.dayCellMonthEnd : ""}`}
                  >
                    {d.dayNumber}
                  </div>
                ))}
              </div>
            </div>

            {/* Timeline Body (Tracks & Bars) */}
            <div className={styles.timelineBody}>
              {/* "Today" Marker Line & Stamp */}
              <div
                className={styles.todayMarkerLine}
                style={{ left: `${todayPositionPx}px` }}
              />
              <div
                className={styles.todayStamp}
                style={{ left: `${todayPositionPx}px` }}
              >
                Today
              </div>

              {filteredJobs.map((job) => {
                const isJobExpanded = !!expandedJobs[job.id];
                const jobLayout = getBarLayout(job.startDate, job.endDate);

                return (
                  <React.Fragment key={job.id}>
                    {/* Job Track */}
                    <div className={`${styles.trackRow} ${styles.trackRowJob}`}>
                      {/* Grid Columns */}
                      {ganttData.days.map((d, i) => (
                        <div
                          key={i}
                          className={`${styles.gridColumn} ${styles.gridColumnDark} ${d.isWeekend ? styles.gridColumnWeekendDark : ""
                            } ${d.isMonthEnd ? styles.gridColumnMonthEndDark : ""}`}
                        />
                      ))}

                      {/* Job Gantt Bar (Blue Progress Fill Tier) */}
                      <div
                        className={`${styles.ganttBar} ${styles.ganttBarJob}`}
                        style={{
                          left: `${jobLayout.left}px`,
                          width: `${jobLayout.width}px`,
                        }}
                        onClick={(e) =>
                          handleBarClick(e, {
                            code: job.code,
                            name: job.title,
                            startDate: job.startDate,
                            endDate: job.endDate,
                            progress: job.progress,
                            workloadWeight: job.workloadWeight,
                            personRole: "PIC",
                            personName: job.picName,
                          })
                        }
                      >
                        <div
                          className={styles.jobProgressFill}
                          style={{ width: `${job.progress}%` }}
                        />
                        {jobLayout.width >= 50 && (
                          <span className={styles.jobProgressText}>
                            {job.progress}%
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Deliverable Tracks under Job */}
                    {isJobExpanded &&
                      job.deliverables.map((deliv) => {
                        const isDelivExpanded = !!expandedDeliverables[deliv.id];
                        const delivLayout = getBarLayout(deliv.startDate, deliv.endDate);

                        return (
                          <React.Fragment key={deliv.id}>
                            {/* Deliverable Track */}
                            <div className={`${styles.trackRow} ${styles.trackRowDeliverable}`}>
                              {ganttData.days.map((d, i) => (
                                <div
                                  key={i}
                                  className={`${styles.gridColumn} ${styles.gridColumnBlue} ${d.isWeekend ? styles.gridColumnWeekendBlue : ""
                                    } ${d.isMonthEnd ? styles.gridColumnMonthEndBlue : ""}`}
                                />
                              ))}

                              {/* Deliverable Gantt Bar (Yellow Progress Fill Tier) */}
                              <div
                                className={`${styles.ganttBar} ${styles.ganttBarDeliverable}`}
                                style={{
                                  left: `${delivLayout.left}px`,
                                  width: `${delivLayout.width}px`,
                                }}
                                onClick={(e) =>
                                  handleBarClick(e, {
                                    code: deliv.code,
                                    name: deliv.name,
                                    startDate: deliv.startDate,
                                    endDate: deliv.endDate,
                                    progress: deliv.progress,
                                    workloadWeight: deliv.workloadWeight,
                                  })
                                }
                              >
                                <div
                                  className={styles.deliverableProgressFill}
                                  style={{ width: `${deliv.progress}%` }}
                                />
                                {delivLayout.width >= 50 && (
                                  <span className={styles.deliverableProgressText}>
                                    {deliv.progress}%
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Task Tracks under Deliverable */}
                            {isDelivExpanded &&
                              deliv.tasks.map((task: GanttTaskItem) => {
                                const taskLayout = getBarLayout(task.startDate, task.endDate);

                                return (
                                  <div
                                    key={task.id}
                                    className={`${styles.trackRow} ${styles.trackRowTask}`}
                                  >
                                    {ganttData.days.map((d, i) => (
                                      <div
                                        key={i}
                                        className={`${styles.gridColumn} ${d.isWeekend ? styles.gridColumnWeekend : ""
                                          } ${d.isMonthEnd ? styles.gridColumnMonthEnd : ""}`}
                                      />
                                    ))}

                                    {/* Task Gantt Bar (Soft Slate Tier with Progress Fill) */}
                                    <div
                                      className={`${styles.ganttBar} ${styles.ganttBarTask}`}
                                      style={{
                                        left: `${taskLayout.left}px`,
                                        width: `${taskLayout.width}px`,
                                      }}
                                      onClick={(e) =>
                                        handleBarClick(e, {
                                          code: task.code,
                                          name: task.name,
                                          startDate: task.startDate,
                                          endDate: task.endDate,
                                          progress: task.progress,
                                          personRole: "Assignee",
                                          personName: task.assigneeName,
                                        })
                                      }
                                    >
                                      <div
                                        className={styles.taskProgressFill}
                                        style={{ width: `${task.progress}%` }}
                                      />
                                      {taskLayout.width >= 50 && (
                                        <span className={styles.taskProgressText}>
                                          {task.progress}%
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                          </React.Fragment>
                        );
                      })}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Popover Dialog on Bar Click */}
      {popover && (
        <>
          <div className={styles.popoverOverlay} onClick={() => setPopover(null)} />
          <div
            className={styles.popoverCard}
            style={{
              left: `${Math.min(window.innerWidth - 320, Math.max(20, popover.x - 140))}px`,
              top: `${Math.max(80, popover.y - 95)}px`,
            }}
          >
            <h4 className={styles.popoverTitle}>
              {popover.code}: {popover.name}
            </h4>
            <div className={styles.popoverDateRow}>
              <CalendarIcon size={13} color="#94a3b8" />
              <span>
                {popover.startDate} → {popover.endDate}
              </span>
            </div>

            {/* Person Row (PIC / Assignee) */}
            {popover.personName && (
              <div className={styles.popoverPersonRow}>
                <span className={styles.popoverAvatarDot}>
                  {popover.personName
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <span>
                  {popover.personRole}: <strong>{popover.personName}</strong>
                </span>
              </div>
            )}

            {/* Weight Estimate Row */}
            {typeof popover.workloadWeight === "number" && popover.workloadWeight > 0 && (
              <p className={styles.popoverWeight}>
                Weight Estimate: <strong>{popover.workloadWeight}%</strong>
              </p>
            )}

            <p className={styles.popoverProgress}>Progress: {popover.progress}%</p>
          </div>
        </>
      )}
    </div>
  );
}
