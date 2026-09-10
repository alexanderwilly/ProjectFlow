import TopNavigationBar from '@/components/TopNavigationBar';
import AuthGuard from '@/components/AuthGuard';
import styles from './layout.module.css';

export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <div className={styles.layoutContainer}>
        <TopNavigationBar />

        {/* Main Content Area */}
        <main className={styles.mainContent}>
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
