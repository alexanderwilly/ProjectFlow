import { redirect } from "next/navigation";

export default async function WorkspaceRedirectPage({
  params,
}: {
  params: Promise<{ project_id: string }>;
}) {
  const { project_id } = await params;
  redirect(`/user/dashboard/project/${project_id}`);
}
