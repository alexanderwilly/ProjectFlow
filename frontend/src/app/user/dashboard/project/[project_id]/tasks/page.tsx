import { redirect } from "next/navigation";

export default async function TasksRedirectPage({
  params,
}: {
  params: Promise<{ project_id: string }>;
}) {
  const { project_id } = await params;
  redirect(`/user/dashboard/project/${project_id}`);
}
