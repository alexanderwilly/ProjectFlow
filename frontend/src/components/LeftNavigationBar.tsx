"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  ListTodo,
  ScrollText,
  CalendarRange,
  Users,
  Settings,
  Shield,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import styles from "./LeftNavigationBar.module.css";

interface SubMenuItem {
  name: string;
  path: string;
}

interface MenuItem {
  name: string;
  path?: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  exact?: boolean;
  subMenus?: SubMenuItem[];
}

export default function LeftNavigationBar() {
  const pathname = usePathname();
  const params = useParams();
  const projectId = (params?.project_id as string) || "";

  const menuItems: MenuItem[] = [
    {
      name: "Dashboard",
      path: `/user/dashboard/project/${projectId}`,
      icon: LayoutDashboard,
      exact: true,
    },
    {
      name: "My Workspace",
      path: `/user/dashboard/project/${projectId}/workspace`,
      icon: CheckSquare,
      subMenus: [
        {
          name: "My Tasks",
          path: `/user/dashboard/project/${projectId}/workspace/tasks`,
        },
        {
          name: "My Claims",
          path: `/user/dashboard/project/${projectId}/workspace/claims`,
        },
        {
          name: "My Validations",
          path: `/user/dashboard/project/${projectId}/workspace/validations`,
        },
      ],
    },
    {
      name: "Project Jobs",
      path: `/user/dashboard/project/${projectId}/list`,
      icon: ListTodo,
      subMenus: [
        {
          name: "Job List",
          path: `/user/dashboard/project/${projectId}/list/jobs`,
        },
        {
          name: "Validation List",
          path: `/user/dashboard/project/${projectId}/list/validations`,
        },
      ],
    },
    {
      name: "Logs",
      icon: ScrollText,
      subMenus: [
        {
          name: "Daily Work Log",
          path: `/user/dashboard/project/${projectId}/logs/daily-work`,
        },
        {
          name: "Validator Log",
          path: `/user/dashboard/project/${projectId}/logs/validator`,
        },
        {
          name: "Assignment Log",
          path: `/user/dashboard/project/${projectId}/logs/assignment`,
        },
      ],
    },
    {
      name: "Gantt Chart",
      path: `/user/dashboard/project/${projectId}/gantt`,
      icon: CalendarRange,
    },
    {
      name: "Team & Workload",
      path: `/user/dashboard/project/${projectId}/team`,
      icon: Users,
    },
    {
      name: "Project Settings",
      path: `/user/dashboard/project/${projectId}/settings`,
      icon: Settings,
    },
    {
      name: "Admin Panel",
      path: `/user/dashboard/project/${projectId}/admin-panel`,
      icon: Shield,
    },
  ];

  const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>(() => {
    const initialState: { [key: string]: boolean } = {};
    menuItems.forEach((item) => {
      if (item.subMenus?.some((sub) => pathname.startsWith(sub.path))) {
        initialState[item.name] = true;
      }
    });
    return initialState;
  });

  // Automatically keep submenus open if navigating to a child subroute
  useEffect(() => {
    menuItems.forEach((item) => {
      if (item.subMenus?.some((sub) => pathname.startsWith(sub.path))) {
        setOpenMenus((prev) => ({ ...prev, [item.name]: true }));
      }
    });
  }, [pathname]);

  const toggleSubMenu = (menuName: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [menuName]: !prev[menuName],
    }));
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarContent}>
        <nav className={styles.nav}>
          <ul className={styles.navList}>
            {/* Display Primary Menu */}
            {menuItems.map((item) => {
              const Icon = item.icon;
              const hasSubMenus = item.subMenus && item.subMenus.length > 0;
              const isOpen = openMenus[item.name];

              // Check if parent or any submenu is active
              const isSubMenuActive = hasSubMenus
                ? item.subMenus?.some((sub) => pathname === sub.path || pathname.startsWith(`${sub.path}/`))
                : false;
              const isActive = item.exact
                ? pathname === item.path
                : item.path
                  ? pathname === item.path || pathname.startsWith(`${item.path}/`)
                  : isSubMenuActive;

              if (hasSubMenus) {
                return (
                  <li key={item.name} className={styles.navItem}>
                    {/* Parent Menu Item */}
                    <button
                      type="button"
                      className={`${styles.navLink} ${styles.parentBtn} ${isSubMenuActive ? styles.active : ""}`}
                      onClick={() => toggleSubMenu(item.name)}
                    >
                      <div className={styles.parentTitle}>
                        <Icon className={styles.navIcon} />
                        <span className={styles.navText}>{item.name}</span>
                      </div>
                      {isOpen ? (
                        <ChevronUp className={styles.chevronIcon} size={16} />
                      ) : (
                        <ChevronDown className={styles.chevronIcon} size={16} />
                      )}
                    </button>

                    {/* Submenu List */}
                    {isOpen && (
                      <ul className={styles.submenuList}>
                        {item.subMenus?.map((subItem) => {
                          const isChildActive = pathname === subItem.path || pathname.startsWith(`${subItem.path}/`);
                          return (
                            <li key={subItem.name} className={styles.submenuItem}>
                              <Link
                                href={subItem.path}
                                className={`${styles.submenuLink} ${isChildActive ? styles.submenuLinkActive : ""}`}
                              >
                                <span className={styles.submenuText}>{subItem.name}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              }

              return (
                <li key={item.name} className={styles.navItem}>
                  <Link
                    href={item.path || "#"}
                    className={`${styles.navLink} ${isActive ? styles.active : ""}`}
                  >
                    <Icon className={styles.navIcon} />
                    <span className={styles.navText}>{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </aside>
  );
}
