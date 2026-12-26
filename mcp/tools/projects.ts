import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { db } from "../../backend/db/mysql.ts";
import { ProjectService, weightedProgress } from "../../backend/services/project_service.ts";
import { getProject, type Job, readerId, type Task, tasksOf } from "../project.ts";
import { page, paging, projectId, readTool, UserFacingError } from "../tool.ts";

export const today = () => new Date().toISOString().slice(0, 10);
export const isOverdue = (t: Task) => !!t.end_date && t.end_date < today() && t.status !== "Completed";
const progress = (tasks: Task[]) => Math.round(weightedProgress(tasks));

function taskCounts(tasks: Task[]) {
  const by_status: Record<string, number> = {};
  for (const t of tasks) by_status[t.status] = (by_status[t.status] || 0) + 1;
  return { total: tasks.length, overdue: tasks.filter(isOverdue).length, by_status };
}

function jobSummary(job: Job) {
  const tasks = tasksOf([job]);
  return {
    id: job.id,
    code: job.job_code,
    title: job.title,
    type: job.type,
    pic: job.pic_name,
    minimal_level: job.minimal_job_level,
    billable_hours: job.estimated_hours,
    start_date: job.start_date,
    end_date: job.end_date,
    progress_percent: progress(tasks),
    tasks: taskCounts(tasks),
  };
}

const taskItem = (t: Task) => ({
  id: t.id,
  code: t.task_code,
  name: t.name,
  assignee: t.assignee_name,
  start_date: t.start_date,
  end_date: t.end_date,
  overdue: isOverdue(t),
  weight: t.weight,
  progress_percent: t.progress ?? 0,
  status: t.status,
});

export function registerProjectTools(server: McpServer): void {
  readTool(server, "list_projects", {
    title: "List projects",
    description: "Every project, with leader, dates and status. Start here to get project ids.",
    input: paging,
  }, async (args) => {
    const projects = await new ProjectService(db).getAssignedProjects(await readerId());
    return page(projects.map((p: any) => ({
      id: p.id,
      name: p.name,
      start_date: p.start_date,
      end_date: p.end_date,
      leader: p.project_leader_name,
      disabled: !!p.is_disabled,
      past_deadline: !!p.isOverdue,
    })), args);
  });

  readTool(server, "get_project_overview", {
    title: "Project overview",
    description: "Dates, leader, task counts and weighted progress per job.",
    input: { project_id: projectId },
  }, async (args) => {
    const project = await getProject(args.project_id);
    const { data: leader } = await db.from("users").select("full_name").eq("id", project.leader_uid).maybeSingle();
    const tasks = tasksOf(project.jobs);
    return {
      id: project.id,
      name: project.name,
      start_date: project.start_date,
      end_date: project.end_date,
      leader: leader?.full_name || "Unassigned",
      disabled: !!project.lock?.isDisabled,
      past_deadline: !!project.lock?.isOverdue,
      jobs: project.jobs.length,
      deliverables: project.jobs.reduce((n, j) => n + j.deliverables.length, 0),
      tasks: taskCounts(tasks),
      progress_percent: progress(tasks),
      progress_by_job: project.jobs.map((j) => ({ code: j.job_code, title: j.title, progress_percent: progress(tasksOf([j])) })),
    };
  });

  readTool(server, "list_jobs", {
    title: "List jobs",
    description: "Jobs in a project with PIC, dates, billable hours, progress and task counts.",
    input: { project_id: projectId, ...paging },
  }, async (args) => {
    const project = await getProject(args.project_id);
    return { ...page(project.jobs.map(jobSummary), args) };
  });

  readTool(server, "get_job", {
    title: "Job detail",
    description: "One job with its deliverables and tasks.",
    input: { project_id: projectId, job_id: z.uuid().describe("Job id, from list_jobs") },
  }, async (args) => {
    const project = await getProject(args.project_id);
    const job = project.jobs.find((j) => j.id === args.job_id);
    if (!job) throw new UserFacingError("Job not found in this project.");
    return {
      ...jobSummary(job),
      deliverables: job.deliverables.map((d) => ({
        code: d.deliverable_code,
        name: d.name,
        workload_weight_percent: d.workload_weight,
        progress_percent: progress(d.tasks),
        tasks: d.tasks.map(taskItem),
      })),
    };
  });

  readTool(server, "get_gantt", {
    title: "Timeline",
    description: "The project's timeline: start, end and progress of each job and task, for questions about schedule and overlap.",
    input: { project_id: projectId, ...paging },
  }, async (args) => {
    const project = await getProject(args.project_id);
    const bars = project.jobs.flatMap((j) => [
      { type: "job", code: j.job_code, name: j.title, who: j.pic_name, start_date: j.start_date, end_date: j.end_date, progress_percent: progress(tasksOf([j])) },
      ...j.deliverables.flatMap((d) => d.tasks.map((t) => ({
        type: "task",
        code: `${j.job_code}/${d.deliverable_code}/${t.task_code}`,
        name: t.name,
        who: t.assignee_name,
        start_date: t.start_date,
        end_date: t.end_date,
        progress_percent: t.progress ?? 0,
      }))),
    ]);
    return { today: today(), project_start: project.start_date, project_end: project.end_date, ...page(bars, args) };
  });

  readTool(server, "get_team", {
    title: "Team and workload",
    description: "People in a project: which jobs they are PIC of, their task counts and progress.",
    input: { project_id: projectId, ...paging },
  }, async (args) => {
    const project = await getProject(args.project_id);
    const people = new Map<string, { name: string; pic_of: string[]; tasks: Task[] }>();
    const person = (id: string, name: string) => {
      if (!people.has(id)) people.set(id, { name, pic_of: [], tasks: [] });
      return people.get(id)!;
    };

    const team = await new ProjectService(db).getProjectTeam(await readerId(), project.id);
    for (const m of team.teamMembers) person(m.id, m.fullName);
    for (const job of project.jobs) {
      if (job.pic_uid) person(job.pic_uid, job.pic_name).pic_of.push(job.job_code);
    }
    for (const t of tasksOf(project.jobs)) {
      if (t.assignee_uid) person(t.assignee_uid, t.assignee_name).tasks.push(t);
    }

    const list = [...people].map(([id, p]) => ({
      name: p.name,
      project_leader: id === project.leader_uid,
      pic_of: p.pic_of,
      tasks: taskCounts(p.tasks),
      progress_percent: progress(p.tasks),
    }));
    return { ...page(list, args) };
  });
}
