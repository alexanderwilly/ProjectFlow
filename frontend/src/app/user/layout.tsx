import TopNavigationBar from '@/components/TopNavigationBar';
import styles from './layout.module.css';

export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.layoutContainer}>
      <TopNavigationBar />

      {/* Main Content Area */}
      <main className={styles.mainContent}>
        {children}
      </main>
    </div>
  );
}
