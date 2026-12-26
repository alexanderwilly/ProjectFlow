import { db } from "../backend/db/mysql.ts";
import { ProjectService, type ProjectLock } from "../backend/services/project_service.ts";
import { UserFacingError } from "./tool.ts";

export interface Task {
  id: string;
  deliverable_id: string;
  task_code: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  weight: number | null;
  progress: number | null;
  status: string;
  assignee_uid: string | null;
  assignee_name: string;
}

export interface Deliverable {
  id: string;
  job_id: string;
  deliverable_code: string;
  name: string;
  workload_weight: number | null;
  tasks: Task[];
}

export interface Job {
  id: string;
  job_code: string;
  title: string;
  type: string;
  minimal_job_level: number | null;
  estimated_hours: number | null;
  start_date: string | null;
  end_date: string | null;
  pic_uid: string | null;
  pic_name: string;
  deliverables: Deliverable[];
}

export interface Project {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  leader_uid: string;
  lock?: ProjectLock;
  jobs: Job[];
}

/** Query builder results carry errors instead of throwing; surface them. */
function rows(result: { data: any[] | null; error: { message: string } | null }): any[] {
  if (result.error) throw new Error(result.error.message);
  return result.data || [];
}

/**
 * The app's services answer on behalf of a user. Reading as an administrator,
 * the role that already sees every project, makes them return everything.
 */
export async function readerId(): Promise<string> {
  const [admins] = await db.query("SELECT id FROM users WHERE is_admin = 1 ORDER BY created_at LIMIT 1");
  if (!admins[0]) throw new UserFacingError("ProjectFlow has no administrator account, which this server reads through.");
  return admins[0].id;
}

/** One project with all its jobs, deliverables and tasks. */
export async function getProject(projectId: string): Promise<Project> {
  const access = await new ProjectService(db).checkProjectAccess(await readerId(), projectId);
  if (!access.projectExists || !access.project) throw new UserFacingError("Project not found.");
  const project = access.project;

  const jobs = rows(
    await db
      .from("jobs")
      .select("id, job_code, title, type, minimal_job_level, estimated_hours, start_date, end_date, pic_uid, pic:users (full_name)")
      .eq("project_id", projectId)
      .order("job_code")
  );
  const deliverables = rows(
    await db
      .from("deliverables")
      .select("id, job_id, deliverable_code, name, workload_weight")
      .in("job_id", jobs.map((j) => j.id))
      .order("deliverable_code")
  );
  const tasks = rows(
    await db
      .from("tasks")
      .select("id, deliverable_id, task_code, name, start_date, end_date, weight, progress, status, assignee_uid, assignee_name, assignee:users (full_name)")
      .in("deliverable_id", deliverables.map((d) => d.id))
      .order("task_code")
  );

  return {
    id: project.id,
    name: project.name,
    start_date: project.start_date ?? null,
    end_date: project.end_date ?? null,
    leader_uid: project.project_leader_uid,
    lock: access.lock,
    jobs: jobs.map(({ pic, ...job }) => ({
      ...job,
      pic_name: pic?.full_name || "Unassigned",
      deliverables: deliverables
        .filter((d) => d.job_id === job.id)
        .map((d) => ({
          ...d,
          tasks: tasks
            .filter((t) => t.deliverable_id === d.id)
            .map(({ assignee, ...t }) => ({ ...t, assignee_name: assignee?.full_name || t.assignee_name || "Unassigned" })),
        })),
    })),
  };
}

export function tasksOf(jobs: Job[]): Task[] {
  return jobs.flatMap((j) => j.deliverables.flatMap((d) => d.tasks));
}
