"use client";

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  LayoutGrid,
  List as ListIcon,
  Plus,
  Calendar,
  User,
  Users,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ArrowRight,
} from 'lucide-react';
import projectsData from '@/db/projects.json';
import usersData from '@/db/users.json';
import currentUser from '@/db/current_user.json';
import projectEnrollmentsData from '@/db/project_enrollments.json';
import NewProjectModal, { NewProjectFormData } from '@/components/NewProjectModal';
import styles from './dashboard.module.css';

interface DashboardProject {
  id: string;
  name: string;
  title: string;
  startDate: string;
  endDate: string;
  projectLeader: string;
  project_leader_uid?: string;
}

const formatToIndonesianDate = (isoDateStr: string): string => {
  if (!isoDateStr) return "-";
  const months = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agt", "Sep", "Okt", "Nov", "Des"
  ];
  try {
    const parts = isoDateStr.split("-");
    if (parts.length === 3) {
      const day = parseInt(parts[2], 10);
      const monthIndex = parseInt(parts[1], 10) - 1;
      const year = parts[0];
      return `${day} ${months[monthIndex] || "Jan"} ${year}`;
    }
    const d = new Date(isoDateStr);
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return isoDateStr;
  }
};

const parseIndonesianDate = (dateStr: string) => {
  const months: { [key: string]: number } = {
    'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'Mei': 4, 'Jun': 5,
    'Jul': 6, 'Agt': 7, 'Sep': 8, 'Okt': 9, 'Nov': 10, 'Des': 11
  };
  const parts = dateStr.split(' ');
  if (parts.length !== 3) return 0;
  const day = parseInt(parts[0], 10);
  const month = months[parts[1]] || 0;
  const year = parseInt(parts[2], 10);
  return new Date(year, month, day).getTime();
};

const userEnrolledProjectIds = new Set(
  projectEnrollmentsData
    .filter((e) => e.user_id === currentUser.id)
    .map((e) => e.project_id)
);

const initialProjects: DashboardProject[] = projectsData
  .filter((project) => userEnrolledProjectIds.has(project.id) || project.project_leader_uid === currentUser.id)
  .map((project) => {
    const leaderUser = usersData.find((u) => u.id === project.project_leader_uid);
    return {
      ...project,
      title: project.name,
      startDate: formatToIndonesianDate(project.start_date),
      endDate: formatToIndonesianDate(project.end_date),
      projectLeader: leaderUser ? leaderUser.full_name : 'Unassigned',
    };
  });

type ViewMode = 'grid' | 'list';
type SortField = 'title' | 'projectLeader' | 'startDate' | 'endDate' | null;
type SortDirection = 'asc' | 'desc';

export default function DashboardPage() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [customProjects, setCustomProjects] = useState<DashboardProject[]>([]);

  // Combine initial projects and newly created projects
  const allProjects = useMemo(() => {
    return [...initialProjects, ...customProjects];
  }, [customProjects]);

  // Handle Project Creation
  const handleCreateProject = (formData: NewProjectFormData) => {
    const newProj: DashboardProject = {
      id: `p_new_${Date.now()}`,
      name: formData.name,
      title: formData.name,
      startDate: formatToIndonesianDate(formData.start_date),
      endDate: formatToIndonesianDate(formData.end_date),
      projectLeader: currentUser.full_name,
      project_leader_uid: currentUser.id,
    };

    setCustomProjects((prev) => [...prev, newProj]);
  };

  // Redirect to project dashboard
  const handleProjectClick = (projectId: string) => {
    router.push(`/user/dashboard/project/${projectId}`);
  };

  // Handle sorting logic
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Render Sort Icon helper
  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown size={13} className={styles.sortIconInactive} />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={13} className={styles.sortIconActive} />
    ) : (
      <ArrowDown size={13} className={styles.sortIconActive} />
    );
  };

  // Filter project
  const filteredProjects = allProjects.filter(project =>
    project.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Sort Project
  const sortedProjects = [...filteredProjects].sort((a, b) => {
    if (!sortField) return 0;

    if (sortField === 'startDate' || sortField === 'endDate') {
      const aTime = parseIndonesianDate(a[sortField]);
      const bTime = parseIndonesianDate(b[sortField]);
      return sortDirection === 'asc' ? aTime - bTime : bTime - aTime;
    }

    const aValue = a[sortField];
    const bValue = b[sortField];
    return sortDirection === 'asc'
      ? aValue.localeCompare(bValue)
      : bValue.localeCompare(aValue);
  });

  return (
    <div className={styles.container}>
      <h1 className={styles.pageTitle}>Projects</h1>

      {/* Toolbar: Search bar */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <div className={styles.searchBox}>
            <Search size={18} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search for a project"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>
        </div>

        {/* Toolbar: Toggle Grid/List */}
        <div className={styles.toolbarRight}>
          <div className={styles.viewToggles}>
            <button
              className={`${styles.toggleBtn} ${viewMode === 'grid' ? styles.activeToggle : ''}`}
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
            >
              <LayoutGrid size={18} />
            </button>
            <button
              className={`${styles.toggleBtn} ${viewMode === 'list' ? styles.activeToggle : ''}`}
              onClick={() => setViewMode('list')}
              aria-label="List view"
            >
              <ListIcon size={18} />
            </button>
          </div>

          {/* Admin Panel Button */}
          <Link
            href="/user/admin-panel"
            className={styles.adminPanelBtn}
            title="User Management & Admin Panel"
          >
            <Users size={16} />
            <span>Admin Panel</span>
          </Link>

          {/* New Project Button */}
          <button
            type="button"
            className={styles.newProjectBtn}
            onClick={() => setIsNewProjectModalOpen(true)}
          >
            <Plus size={18} />
            <span>New project</span>
          </button>
        </div>
      </div>

      {/* Display Grid View */}
      {viewMode === 'grid' ? (
        <div className={styles.gridView}>
          {/* Project card (Grid) */}
          {sortedProjects.map(project => (
            <div
              key={project.id}
              className={styles.gridCard}
              onClick={() => handleProjectClick(project.id)}
            >
              <h2 className={styles.cardTitle}>{project.title}</h2>
              <div className={styles.cardMeta}>
                <Calendar size={16} className={styles.metaIcon} />
                <span>{project.startDate} - {project.endDate}</span>
              </div>
              <div className={styles.cardBottom}>
                <div className={styles.cardLeader}>
                  <div className={styles.leaderAvatar}>
                    <User size={14} />
                  </div>
                  <div className={styles.leaderInfo}>
                    <span className={styles.leaderLabel}>LEADER</span>
                    <span className={styles.leaderName}>{project.projectLeader}</span>
                  </div>
                </div>

                <div className={styles.viewDetailsBtn}>
                  <span>View Project</span>
                  <ArrowRight size={13} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.listView}>
          {/* Display List View */}
          <div className={styles.listHeader}>
            {/* Interactive Headers */}
            <div
              className={`${styles.colTitle} ${styles.sortableHeader}`}
              onClick={() => handleSort('title')}
              title="Sort by Project Name"
            >
              <span>PROJECT</span>
              {renderSortIcon('title')}
            </div>
            <div
              className={`${styles.colLeader} ${styles.sortableHeader}`}
              onClick={() => handleSort('projectLeader')}
              title="Sort by Project Leader"
            >
              <span>PROJECT LEADER</span>
              {renderSortIcon('projectLeader')}
            </div>
            <div
              className={`${styles.colDate} ${styles.sortableHeader}`}
              onClick={() => handleSort('startDate')}
              title="Sort by Start Date"
            >
              <span>START DATE</span>
              {renderSortIcon('startDate')}
            </div>
            <div
              className={`${styles.colDate} ${styles.sortableHeader}`}
              onClick={() => handleSort('endDate')}
              title="Sort by End Date"
            >
              <span>END DATE</span>
              {renderSortIcon('endDate')}
            </div>
            <div className={styles.colAction}>
              <span>QUICK ACTIONS</span>
            </div>
          </div>
          {/* Project card (List view) */}
          {sortedProjects.map(project => (
            <div
              key={project.id}
              className={styles.listItem}
              onClick={() => handleProjectClick(project.id)}
            >
              <div className={styles.colTitle}>
                <span className={styles.itemTitle}>{project.title}</span>
              </div>
              <div className={styles.colLeader}>
                <div className={styles.listLeaderInfo}>
                  <div className={styles.leaderAvatarSmall}>
                    <User size={12} />
                  </div>
                  <span>{project.projectLeader}</span>
                </div>
              </div>
              <div className={styles.colDate}>
                <span>{project.startDate}</span>
              </div>
              <div className={styles.colDate}>
                <span>{project.endDate}</span>
              </div>
              <div className={styles.colAction}>
                <div className={styles.viewDetailsBtn}>
                  <span>View Project</span>
                  <ArrowRight size={13} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create New Project Modal */}
      <NewProjectModal
        isOpen={isNewProjectModalOpen}
        onClose={() => setIsNewProjectModalOpen(false)}
        onSubmit={handleCreateProject}
      />
    </div>
  );
}
