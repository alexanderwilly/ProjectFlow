"use client";

import { Ban, CalendarX } from "lucide-react";
import { useProjectLock } from "@/contexts/ProjectLockContext";
import { lockBannerText } from "@/lib/locks";
import styles from "./ProjectReadOnlyBanner.module.css";

export default function ProjectReadOnlyBanner() {
  const lock = useProjectLock();

  if (!lock.isReadOnly) return null;

  const { title, detail } = lockBannerText(lock);
  const Icon = lock.isDisabled ? Ban : CalendarX;

  return (
    <div
      className={`${styles.banner} ${lock.isDisabled ? styles.disabled : styles.overdue}`}
      role="status"
    >
      <Icon size={17} className={styles.icon} />
      <div className={styles.text}>
        <strong className={styles.title}>{title}</strong>
        <span className={styles.detail}>{detail}</span>
      </div>
      <span className={styles.pill}>View only</span>
    </div>
  );
}
