import LeftNavigationBar from "@/components/LeftNavigationBar";
import ProjectGuard from "@/components/ProjectGuard";
import styles from "./layout.module.css";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ project_id: string }>;
}) {
  const { project_id } = await params;

  return (
    <ProjectGuard projectId={project_id}>
      <div className={styles.projectLayout}>
        <LeftNavigationBar />
        <div className={styles.projectContent}>{children}</div>
      </div>
    </ProjectGuard>
  );
}
