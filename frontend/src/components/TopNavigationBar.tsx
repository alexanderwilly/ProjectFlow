"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import {
  User,
  Mail,
  Menu,
  X,
  ChevronLeft,
  LayoutDashboard,
  ListTodo,
  Users,
  ScrollText,
  Shield,
} from 'lucide-react';
import mockData from '../app/user/dashboard/mockData.json';
import styles from './TopNavigationBar.module.css';

export default function TopNavigationBar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const params = useParams();
  const projectId = (params?.project_id as string) || '';

  // Get Project details
  const currentProject = mockData.find((p) => p.id === projectId);
  const projectName = currentProject ? currentProject.title : `Project ${projectId}`;

  // Show Menu
  const menuItems = [
    {
      name: 'Dashboard',
      path: `/user/dashboard/project/${projectId}`,
      icon: LayoutDashboard,
      exact: true,
    },
    {
      name: 'List View',
      path: `/user/dashboard/project/${projectId}/list`,
      icon: ListTodo,
    },
    {
      name: 'Team & Workload',
      path: `/user/dashboard/project/${projectId}/team`,
      icon: Users,
    },
    {
      name: 'Logs',
      path: `/user/dashboard/project/${projectId}/logs`,
      icon: ScrollText,
    },
    {
      name: 'Admin Panel',
      path: `/user/dashboard/project/${projectId}/admin`,
      icon: Shield,
    },
  ];

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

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

        {/* Inbox Mail & Profile */}
        <div className={styles.actionsContainer}>
          <button className={styles.iconButton} aria-label="Mail">
            <Mail size={20} />
          </button>
          <button className={styles.iconButton} aria-label="Profile">
            <User size={20} />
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
              const isActive = item.exact
                ? pathname === item.path
                : pathname === item.path || pathname?.startsWith(`${item.path}/`);
              const Icon = item.icon;

              return (
                <li key={item.name} className={styles.mobileNavItem}>
                  <Link
                    href={item.path}
                    className={`${styles.mobileNavLink} ${isActive ? styles.mobileNavActive : ''}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Icon className={styles.mobileNavIcon} />
                    <span className={styles.mobileNavText}>{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
