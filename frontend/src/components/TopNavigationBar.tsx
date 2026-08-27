import { User, Mail } from 'lucide-react';
import Link from 'next/link';
import styles from './TopNavigationBar.module.css';

export default function TopNavigationBar() {
  return (
    <header className={styles.topbar}>
      <div className={styles.logoContainer}>
        <Link href="/user/dashboard" className={styles.logo}>
          <span className={styles.projectText}>Project</span>
          <span className={styles.flowText}>Flow</span>
        </Link>
      </div>
      <div className={styles.actionsContainer}>
        <button className={styles.iconButton} aria-label="Mail">
          <Mail size={20} />
        </button>
        <button className={styles.iconButton} aria-label="Profile">
          <User size={20} />
        </button>
      </div>
    </header>
  );
}
