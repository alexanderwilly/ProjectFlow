"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ListTodo,
  Users,
  ScrollText,
  Shield,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import styles from "./LeftNavigationBar.module.css";

export default function LeftNavigationBar() {
  const [isExpanded, setIsExpanded] = useState(true);
  const pathname = usePathname();
  const params = useParams();
  const projectId = params?.project_id as string || "";

  // Navigation menu items
  const menuItems = [
    {
      name: "Dashboard",
      path: `/user/dashboard/project/${projectId}`,
      icon: LayoutDashboard,
      exact: true,
    },
    {
      name: "List View",
      path: `/user/dashboard/project/${projectId}/list`,
      icon: ListTodo,
    },
    {
      name: "Team & Workload",
      path: `/user/dashboard/project/${projectId}/team`,
      icon: Users,
    },
    {
      name: "Logs",
      path: `/user/dashboard/project/${projectId}/logs`,
      icon: ScrollText,
    },
    {
      name: "Admin Panel",
      path: `/user/dashboard/project/${projectId}/admin`,
      icon: Shield,
    },
  ];

  // Toggle left navigation bar for collapse/expand
  const toggleSidebar = () => setIsExpanded((prev) => !prev);

  return (
    <aside className={`${styles.sidebar} ${isExpanded ? styles.expanded : styles.collapsed}`}>
      <div className={styles.sidebarContent}>
        <nav className={styles.nav}>
          {/* List of navigation links */}
          <ul className={styles.navList}>
            {menuItems.map((item) => {
              const isActive = item.exact
                ? pathname === item.path
                : pathname === item.path || pathname?.startsWith(`${item.path}/`);
              const Icon = item.icon;

              return (
                <li key={item.name} className={styles.navItem}>
                  <Link
                    href={item.path}
                    className={`${styles.navLink} ${isActive ? styles.active : ""}`}
                    title={!isExpanded ? item.name : undefined}
                  >
                    <Icon className={styles.navIcon} />
                    {isExpanded && <span className={styles.navText}>{item.name}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Collapse & Expand */}
        <div className={styles.footer}>
          <button
            onClick={toggleSidebar}
            className={styles.toggleBtn}
            title={isExpanded ? "Collapse Sidebar" : "Expand Sidebar"}
            aria-label={isExpanded ? "Collapse Sidebar" : "Expand Sidebar"}
          >
            {isExpanded ? (
              <>
                <PanelLeftClose className={styles.navIcon} />
                <span className={styles.navText}>Collapse</span>
              </>
            ) : (
              <PanelLeftOpen className={styles.navIcon} />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
