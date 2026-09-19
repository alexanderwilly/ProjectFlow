"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import {
  User,
  Menu,
  X,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  LayoutDashboard,
  CheckSquare,
  ListTodo,
  ScrollText,
  CalendarRange,
  Users,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/app/api/axios';
import styles from './TopNavigationBar.module.css';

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

export default function TopNavigationBar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [projectName, setProjectName] = useState<string>('');
  const userMenuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();
  const { user, logout } = useAuth();
  const projectId = (params?.project_id as string) || '';

  const displayName = user?.full_name || user?.email || 'User';

  // Close user profile dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
      }
    };

    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isUserMenuOpen]);

  const handleLogout = async () => {
    await logout();
    router.push('/sign-in');
  };

  // Fetch Project details dynamically from backend
  useEffect(() => {
    if (!projectId) {
      setProjectName('');
      return;
    }

    let isMounted = true;
    api
      .get(`/projects/${projectId}`)
      .then((res) => {
        if (isMounted && res.data?.data?.name) {
          setProjectName(res.data.data.name);
        }
      })
      .catch((err) => {
        console.warn('Could not fetch project details for top bar:', err?.message);
      });

    return () => {
      isMounted = false;
    };
  }, [projectId]);

  const baseMenuItems: MenuItem[] = [
    {
      name: 'Dashboard',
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
      name: 'Project Jobs',
      path: `/user/dashboard/project/${projectId}/list`,
      icon: ListTodo,
      subMenus: [
        {
          name: 'Job List',
          path: `/user/dashboard/project/${projectId}/list/jobs`,
        },
        {
          name: 'Validation List',
          path: `/user/dashboard/project/${projectId}/list/validations`,
        },
      ],
    },
    {
      name: 'Logs',
      icon: ScrollText,
      subMenus: [
        {
          name: 'Daily Work Log',
          path: `/user/dashboard/project/${projectId}/logs/daily-work`,
        },
        {
          name: 'Validator Log',
          path: `/user/dashboard/project/${projectId}/logs/validator`,
        },
        {
          name: 'Assignment Log',
          path: `/user/dashboard/project/${projectId}/logs/assignment`,
        },
      ],
    },
    {
      name: 'Gantt Chart',
      path: `/user/dashboard/project/${projectId}/gantt`,
      icon: CalendarRange,
    },
    {
      name: 'Team & Workload',
      path: `/user/dashboard/project/${projectId}/team`,
      icon: Users,
    },
  ];

  const menuItems = user?.is_admin
    ? baseMenuItems.filter((item) => item.name !== "My Workspace")
    : baseMenuItems;

  const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>(() => {
    const initialState: { [key: string]: boolean } = {};
    menuItems.forEach((item) => {
      if (item.subMenus?.some((sub) => pathname.startsWith(sub.path))) {
        initialState[item.name] = true;
      }
    });
    return initialState;
  });

  // Close mobile menu on route change & keep active submenus open
  useEffect(() => {
    setIsMobileMenuOpen(false);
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
    <header className={styles.headerWrapper}>
      <div className={styles.topbar}>
        <div className={styles.logoContainer}>
          {/* Back button (mobile & tablet view only) */}
          {projectId && (
            <Link
              href="/user/dashboard"
              className={styles.backButton}
              aria-label="Back to main dashboard"
              title="Back to Projects"
            >
              <ChevronLeft size={20} />
            </Link>
          )}

          {/* Logo */}
          <Link href="/user/dashboard" className={styles.logo}>
            <span className={styles.projectText}>Project</span>
            <span className={styles.flowText}>Flow</span>
          </Link>

          {/* Show Project Name */}
          {projectId && (
            <div className={styles.breadcrumbWrapper}>
              <span className={styles.separator}>/</span>
              <span className={styles.projectName}>{projectName}</span>
            </div>
          )}
        </div>

        {/* Profile & Logout */}
        <div className={styles.actionsContainer}>
          <div className={styles.userMenuWrapper} ref={userMenuRef}>
            <button
              type="button"
              className={`${styles.userIconButton} ${isUserMenuOpen ? styles.userIconButtonActive : ''}`}
              onClick={() => setIsUserMenuOpen((prev) => !prev)}
              aria-label="User Profile"
              aria-expanded={isUserMenuOpen}
              aria-haspopup="true"
              title={displayName}
            >
              <User size={19} />
            </button>

            {isUserMenuOpen && (
              <div className={styles.userDropdown} role="menu">
                <div className={styles.userDropdownHeader}>
                  <div className={styles.userDropdownAvatar}>
                    <User size={20} />
                  </div>
                  <div className={styles.userDropdownInfo}>
                    <span className={styles.userDropdownLabel}>Logged in as</span>
                    <strong className={styles.userDropdownName}>{displayName}</strong>
                    {user?.email && user.full_name && (
                      <span className={styles.userDropdownEmail}>{user.email}</span>
                    )}
                    {user?.skill_level !== undefined && (
                      <span className={styles.userDropdownSkill}>
                        Skill Level: <strong>{user.skill_level}</strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className={styles.logoutButton}
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={18} />
          </button>

          {/* Three dashed line icon for navigation menu (mobile & tablet view only) */}
          {projectId && (
            <button
              className={styles.menuButton}
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          )}
        </div>
      </div>

      {/* Show navigation menu on mobile & tablet */}
      {projectId && isMobileMenuOpen && (
        <nav className={styles.mobileNav} aria-label="Mobile project navigation">
          <ul className={styles.mobileNavList}>
            {menuItems.map((item) => {
              const Icon = item.icon;
              const hasSubMenus = item.subMenus && item.subMenus.length > 0;
              const isOpen = openMenus[item.name];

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
                  <li key={item.name} className={styles.mobileNavItem}>
                    {/* Menu button with submenu */}
                    <button
                      type="button"
                      className={`${styles.mobileNavLink} ${styles.mobileParentBtn} ${isSubMenuActive ? styles.mobileNavActive : ''}`}
                      onClick={() => toggleSubMenu(item.name)}
                    >
                      <div className={styles.mobileParentTitle}>
                        <Icon className={styles.mobileNavIcon} />
                        <span className={styles.mobileNavText}>{item.name}</span>
                      </div>
                      {isOpen ? (
                        <ChevronUp className={styles.mobileChevronIcon} size={16} />
                      ) : (
                        <ChevronDown className={styles.mobileChevronIcon} size={16} />
                      )}
                    </button>

                    {/* Submenu */}
                    {isOpen && (
                      <ul className={styles.mobileSubmenuList}>
                        {item.subMenus?.map((subItem) => {
                          const isChildActive = pathname === subItem.path || pathname.startsWith(`${subItem.path}/`);
                          return (
                            <li key={subItem.name} className={styles.mobileSubmenuItem}>
                              <Link
                                href={subItem.path}
                                className={`${styles.mobileSubmenuLink} ${isChildActive ? styles.mobileSubmenuLinkActive : ''}`}
                                onClick={() => setIsMobileMenuOpen(false)}
                              >
                                <span className={styles.mobileSubmenuText}>{subItem.name}</span>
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
                <li key={item.name} className={styles.mobileNavItem}>
                  <Link
                    href={item.path || '#'}
                    className={`${styles.mobileNavLink} ${isActive ? styles.mobileNavActive : ''}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Icon className={styles.mobileNavIcon} />
                    <span className={styles.mobileNavText}>{item.name}</span>
                  </Link>
                </li>
              );
            })}

            <li className={styles.mobileNavItem}>
              <button
                type="button"
                className={styles.mobileNavLink}
                onClick={handleLogout}
                style={{ color: '#dc2626' }}
              >
                <LogOut className={styles.mobileNavIcon} />
                <span className={styles.mobileNavText}>Log Out</span>
              </button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
