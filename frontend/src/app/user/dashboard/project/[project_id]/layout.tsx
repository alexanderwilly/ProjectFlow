import LeftNavigationBar from "@/components/LeftNavigationBar";
import styles from "./layout.module.css";

export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.projectLayout}>
      <LeftNavigationBar />
      <div className={styles.projectContent}>
        {children}
      </div>
    </div>
  );
}
