import { redirect } from "next/navigation";
import LeftNavigationBar from "@/components/LeftNavigationBar";
import projects from "@/db/projects.json";
import projectEnrollments from "@/db/project_enrollments.json";
import currentUser from "@/db/current_user.json";
import styles from "./layout.module.css";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ project_id: string }>;
}) {
  const { project_id } = await params;
  const projectExists = projects.some((p) => p.id === project_id);

  if (!projectExists) {
    redirect("/user/dashboard");
  }

  // Check if current user is enrolled in this project
  const isEnrolled = projectEnrollments.some(
    (e) => e.project_id === project_id && e.user_id === currentUser.id
  );

  if (!isEnrolled) {
    redirect("/user/forbidden");
  }

  return (
    <div className={styles.projectLayout}>
      <LeftNavigationBar />
      <div className={styles.projectContent}>
        {children}
      </div>
    </div>
  );
}
