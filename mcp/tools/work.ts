import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { db } from "../../backend/db/mysql.ts";
import { ProjectService } from "../../backend/services/project_service.ts";
import { getProject, type Project, readerId } from "../project.ts";
import { page, paging, projectId, readTool } from "../tool.ts";
import { isOverdue } from "./projects.ts";

const optionalProject = projectId.optional().describe("Limit to one project; leave out for all projects");
const person = z.string().trim().min(1).optional();
const named = (filter: string | undefined, ...names: (string | null)[]) =>
  !filter || names.some((n) => n?.toLowerCase().includes(filter.toLowerCase()));
const status = z.enum(["pending", "approved", "rejected"]).optional().describe("Only items with this status");

const codeOf = (r: any) => [r.job_code, r.deliverable_code, r.task_code].filter(Boolean).join("/");

/** Name, type and size only: files and their storage paths stay in the app. */
const files = (list: any[]) => (list || []).map((a) => ({ name: a.file_name, type: a.mime_type, bytes: a.size_bytes }));

const claimItem = (c: any) => ({
  claim_no: c.claim_no,
  task: codeOf(c),
  task_name: c.task_name,
  assignee: c.assignee_name,
  claimed_progress_percent: c.claimed_progress,
  duration_minutes: c.claimed_duration,
  description: c.description || null,
  proof_link: c.proof_link,
  latest_validation_status: c.status,
  submitted_at: c.created_at,
  files: files(c.attachments),
});

const validationItem = (v: any) => ({
  validation_no: v.validation_no,
  task: codeOf(v),
  task_name: v.task_name,
  assignee: v.assignee_name,
  validator: v.validator_name,
  status: v.status,
  revised_progress_percent: v.revised_progress,
  note: v.reason,
  submitted_at: v.submitted_at,
  validated_at: v.validated_at,
  files: files(v.attachments),
});

export function registerWorkTools(server: McpServer): void {
  const service = new ProjectService(db);

  /** Runs `read` for one project, or for every project. */
  async function acrossProjects<T>(
    id: string | undefined,
    read: (project: Project) => Promise<T[]>
  ): Promise<(T & { project: string })[]> {
    const ids = id ? [id] : (await service.getAssignedProjects(await readerId())).map((p) => p.id);
    const result: (T & { project: string })[] = [];
    for (const one of ids) {
      const project = await getProject(one);
      result.push(...(await read(project)).map((item) => ({ project: project.name, ...item })));
    }
    return result;
  }

  readTool(server, "list_tasks", {
    title: "Tasks",
    description: "Tasks across all projects or one, with assignee, dates, progress and subtasks. Filter by person, status or overdue to answer who is working on what and what is late.",
    input: {
      project_id: optionalProject,
      assignee: person.describe("Part of the assignee's name"),
      status: z.enum(["Pending Start", "In Progress", "Pending Review", "Completed"]).optional(),
      overdue: z.boolean().optional().describe("true: only unfinished tasks past their end date"),
      ...paging,
    },
  }, async (args) => {
    const found = await acrossProjects(args.project_id, async (project) =>
      project.jobs.flatMap((j) => j.deliverables.flatMap((d) => d.tasks.map((t) => ({ job: j, deliverable: d, task: t }))))
    );
    const result = page(found.filter(({ task: t }) =>
      named(args.assignee, t.assignee_name) &&
      (!args.status || t.status === args.status) &&
      (args.overdue === undefined || isOverdue(t) === args.overdue)
    ), args);

    const { data: subtasks, error } = await db
      .from("subtasks")
      .select("task_id, name, is_completed")
      .in("task_id", result.items.map(({ task }) => task.id))
      .order("created_at");
    if (error) throw new Error(error.message);

    return {
      ...result,
      items: result.items.map(({ project, job, deliverable, task: t }) => ({
        project,
        code: `${job.job_code}/${deliverable.deliverable_code}/${t.task_code}`,
        name: t.name,
        assignee: t.assignee_name,
        pic: job.pic_name,
        start_date: t.start_date,
        end_date: t.end_date,
        overdue: isOverdue(t),
        weight: t.weight,
        progress_percent: t.progress ?? 0,
        status: t.status,
        subtasks: subtasks.filter((s) => s.task_id === t.id).map((s) => ({ name: s.name, done: !!s.is_completed })),
      })),
    };
  });

  readTool(server, "get_work_log", {
    title: "Work log",
    description: "Progress claims across all projects or one, newest first: who worked on what, for how long.",
    input: { project_id: optionalProject, assignee: person.describe("Part of the assignee's name"), status, ...paging },
  }, async (args) => {
    const items = await acrossProjects(args.project_id, async (project) =>
      ((await service.getDailyWorkLogs(await readerId(), project.id)).claims as any[]).map(claimItem)
    );
    return page(items
      .filter((c) => named(args.assignee, c.assignee) && (!args.status || c.latest_validation_status === args.status))
      .sort((a, b) => String(b.submitted_at).localeCompare(String(a.submitted_at))), args);
  });

  readTool(server, "list_validations", {
    title: "Validations",
    description: "Review requests and decisions across all projects or one, newest first. Use status 'pending' for what is waiting for review.",
    input: { project_id: optionalProject, person: person.describe("Part of the assignee's or validator's name"), status, ...paging },
  }, async (args) => {
    const items = await acrossProjects(args.project_id, async (project) =>
      ((await service.getValidatorLogs(await readerId(), project.id)).validations as any[]).map(validationItem)
    );
    return page(items
      .filter((v) => named(args.person, v.assignee, v.validator) && (!args.status || v.status === args.status))
      .sort((a, b) => String(b.submitted_at).localeCompare(String(a.submitted_at))), args);
  });

  readTool(server, "get_change_log", {
    title: "Change log",
    description: "Who created, changed, assigned or deleted jobs, deliverables and tasks in a project, and why.",
    input: { project_id: projectId, ...paging },
  }, async (args) => {
    const project = await getProject(args.project_id);
    const { logs } = await service.getChangeLogs(await readerId(), project.id);
    return page(logs.map((l) => ({
      no: l.transactionNumber,
      type: l.logType,
      change: l.changeLogText,
      reason: l.reason,
      by: l.actorName,
      at: l.createdAt,
    })), args);
  });
}
