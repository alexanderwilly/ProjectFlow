import usersData from "@/db/users.json";
import projectsData from "@/db/projects.json";
import jobsData from "@/db/jobs.json";
import deliverablesData from "@/db/deliverables.json";
import tasksData from "@/db/tasks.json";

export interface GanttTaskItem {
  id: string;
  type: "task";
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  progress: number;
  status: string;
  assigneeId: string;
  assigneeName: string;
  deliverableId: string;
}

export interface GanttDeliverableItem {
  id: string;
  type: "deliverable";
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  progress: number;
  workloadWeight: number;
  jobId: string;
  tasks: GanttTaskItem[];
}

export interface GanttJobItem {
  id: string;
  type: "job";
  code: string;
  title: string;
  startDate: string;
  endDate: string;
  progress: number;
  workloadWeight: number;
  picId: string;
  picName: string;
  jobType: string;
  deliverables: GanttDeliverableItem[];
}

export interface TimelineDay {
  dateStr: string; // YYYY-MM-DD
  dayNumber: number;
  dayName: string;
  isWeekend: boolean;
  isToday: boolean;
  isMonthEnd: boolean;
}

export interface TimelineMonth {
  monthKey: string;
  label: string; // e.g. "AGU 2026"
  daysCount: number;
  startIndex: number;
}

export interface ProjectGanttData {
  projectId: string;
  projectName: string;
  jobs: GanttJobItem[];
  days: TimelineDay[];
  months: TimelineMonth[];
  minDateStr: string;
  maxDateStr: string;
  todayIndex: number;
}

const MONTH_NAMES_ID = [
  "JAN", "FEB", "MAR", "APR", "MEI", "JUN",
  "JUL", "AGU", "SEP", "OKT", "NOV", "DES"
];

const DAY_NAMES_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function formatISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Build hierarchical Gantt data with computed timeline boundaries and dates
 */
export function getProjectGanttData(projectId: string): ProjectGanttData | null {
  const project = projectsData.find((p) => p.id === projectId);
  if (!project) return null;

  const usersMap = new Map(usersData.map((u) => [u.id, u.full_name]));

  // Get project jobs
  const rawJobs = jobsData.filter((j) => j.project_id === projectId);
  const jobIds = new Set(rawJobs.map((j) => j.id));

  // Get project deliverables
  const rawDeliverables = deliverablesData.filter((d) => jobIds.has(d.job_id));
  const deliverableIds = new Set(rawDeliverables.map((d) => d.id));

  // Get project tasks
  const rawTasks = tasksData.filter((t) => deliverableIds.has(t.deliverable_id));

  // Build tree
  const jobs: GanttJobItem[] = [];
  const allDates: number[] = [];

  for (const rj of rawJobs) {
    const jobDelivs = rawDeliverables.filter((d) => d.job_id === rj.id);
    const deliverables: GanttDeliverableItem[] = [];

    for (const rd of jobDelivs) {
      const delivTasks = rawTasks.filter((t) => t.deliverable_id === rd.id);
      const tasks: GanttTaskItem[] = [];

      let delivTaskProgressSum = 0;

      for (const rt of delivTasks) {
        const taskProg = typeof rt.progress === "number" ? rt.progress : 0;
        delivTaskProgressSum += taskProg;

        if (rt.start_date) {
          const st = new Date(rt.start_date).getTime();
          if (!isNaN(st)) allDates.push(st);
        }
        if (rt.end_date) {
          const et = new Date(rt.end_date).getTime();
          if (!isNaN(et)) allDates.push(et);
        }

        tasks.push({
          id: rt.id,
          type: "task",
          code: rt.task_code || "TASK",
          name: rt.name,
          startDate: rt.start_date,
          endDate: rt.end_date,
          progress: taskProg,
          status: rt.status || "Pending Start",
          assigneeId: rt.assignee_uid,
          assigneeName: usersMap.get(rt.assignee_uid) || "Unassigned",
          deliverableId: rd.id,
        });
      }

      // Calculate deliverable progress from constituent tasks
      const delivProgress =
        tasks.length > 0 ? Math.round(delivTaskProgressSum / tasks.length) : 0;

      // Deliverable start/end
      const delivStartDate = rd.start_date || (tasks[0]?.startDate ?? "2026-08-10");
      const delivEndDate = rd.end_date || (tasks[tasks.length - 1]?.endDate ?? "2026-08-30");

      if (delivStartDate) {
        const dst = new Date(delivStartDate).getTime();
        if (!isNaN(dst)) allDates.push(dst);
      }
      if (delivEndDate) {
        const det = new Date(delivEndDate).getTime();
        if (!isNaN(det)) allDates.push(det);
      }

      const delivWeight = typeof rd.workload_weight === "number" ? rd.workload_weight : 0;

      deliverables.push({
        id: rd.id,
        type: "deliverable",
        code: rd.deliverable_code || "OUT",
        name: rd.name,
        startDate: delivStartDate,
        endDate: delivEndDate,
        progress: delivProgress,
        workloadWeight: delivWeight,
        jobId: rj.id,
        tasks,
      });
    }

    // Job progress and workload weight
    const jobProgress =
      deliverables.length > 0
        ? Math.round(
            deliverables.reduce((acc, d) => acc + d.progress, 0) / deliverables.length
          )
        : 0;

    const jobWorkloadWeight = deliverables.reduce((acc, d) => acc + d.workloadWeight, 0);

    const jobStartDate = rj.start_date || deliverables[0]?.startDate || "2026-08-10";
    const jobEndDate = rj.end_date || deliverables[deliverables.length - 1]?.endDate || "2026-08-30";

    if (jobStartDate) {
      const jst = new Date(jobStartDate).getTime();
      if (!isNaN(jst)) allDates.push(jst);
    }
    if (jobEndDate) {
      const jet = new Date(jobEndDate).getTime();
      if (!isNaN(jet)) allDates.push(jet);
    }

    jobs.push({
      id: rj.id,
      type: "job",
      code: rj.job_code || "JOB",
      title: rj.title,
      startDate: jobStartDate,
      endDate: jobEndDate,
      progress: jobProgress,
      workloadWeight: jobWorkloadWeight,
      picId: rj.pic_uid,
      picName: usersMap.get(rj.pic_uid) || "Unassigned",
      jobType: rj.type || "quantitative",
      deliverables,
    });
  }

  // Determine timeline window
  // Today's reference date in mock: default to late August 2026 or current active date
  const now = new Date();
  const mockReferenceToday = new Date("2026-08-28T00:00:00Z");
  const todayTime = !isNaN(mockReferenceToday.getTime()) ? mockReferenceToday : now;
  allDates.push(todayTime.getTime());

  if (allDates.length === 0) {
    allDates.push(new Date("2026-08-10").getTime());
    allDates.push(new Date("2026-09-15").getTime());
  }

  const minRaw = Math.min(...allDates);
  const maxRaw = Math.max(...allDates);

  // Add 3 days padding on left and 5 days on right
  const minDate = new Date(minRaw);
  minDate.setDate(minDate.getDate() - 3);

  const maxDate = new Date(maxRaw);
  maxDate.setDate(maxDate.getDate() + 5);

  const days: TimelineDay[] = [];
  const months: TimelineMonth[] = [];

  const todayStr = formatISODate(todayTime);
  let todayIndex = -1;

  const cur = new Date(minDate);
  cur.setHours(0, 0, 0, 0);

  let currentMonthKey = "";
  let monthStartIndex = 0;
  let monthDaysCount = 0;

  let idx = 0;
  while (cur <= maxDate) {
    const dStr = formatISODate(cur);
    const dayNum = cur.getDate();
    const dayOfWeek = cur.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isToday = dStr === todayStr;

    if (isToday) {
      todayIndex = idx;
    }

    const nextDay = new Date(cur);
    nextDay.setDate(nextDay.getDate() + 1);
    const isMonthEnd = nextDay.getMonth() !== cur.getMonth();

    days.push({
      dateStr: dStr,
      dayNumber: dayNum,
      dayName: DAY_NAMES_ID[dayOfWeek],
      isWeekend,
      isToday,
      isMonthEnd,
    });

    const mKey = `${cur.getFullYear()}-${cur.getMonth() + 1}`;
    if (mKey !== currentMonthKey) {
      if (currentMonthKey !== "") {
        const prevDate = new Date(cur);
        prevDate.setDate(prevDate.getDate() - 1);
        const mLabel = `${MONTH_NAMES_ID[prevDate.getMonth()]} ${prevDate.getFullYear()}`;
        months.push({
          monthKey: currentMonthKey,
          label: mLabel,
          daysCount: monthDaysCount,
          startIndex: monthStartIndex,
        });
      }
      currentMonthKey = mKey;
      monthStartIndex = idx;
      monthDaysCount = 1;
    } else {
      monthDaysCount++;
    }

    cur.setDate(cur.getDate() + 1);
    idx++;
  }

  // Push last month
  if (monthDaysCount > 0) {
    const lastD = new Date(maxDate);
    const mLabel = `${MONTH_NAMES_ID[lastD.getMonth()]} ${lastD.getFullYear()}`;
    months.push({
      monthKey: currentMonthKey,
      label: mLabel,
      daysCount: monthDaysCount,
      startIndex: monthStartIndex,
    });
  }

  return {
    projectId,
    projectName: project.name,
    jobs,
    days,
    months,
    minDateStr: formatISODate(minDate),
    maxDateStr: formatISODate(maxDate),
    todayIndex: todayIndex !== -1 ? todayIndex : Math.floor(days.length / 2),
  };
}
