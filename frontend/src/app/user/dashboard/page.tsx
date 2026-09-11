"use client";

import { useState, useEffect, useCallback } from 'react';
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
  FolderPlus,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/app/api/axios';
import { useAuth } from '@/contexts/AuthContext';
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

type ViewMode = 'grid' | 'list';
type SortField = 'title' | 'projectLeader' | 'startDate' | 'endDate' | null;
type SortDirection = 'asc' | 'desc';

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch assigned projects from backend API
  const fetchProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get('/projects');
      const rawList = res.data?.data || [];
      const mapped: DashboardProject[] = rawList.map((p: any) => ({
        id: p.id,
        name: p.name,
        title: p.name,
        startDate: formatToIndonesianDate(p.start_date),
        endDate: formatToIndonesianDate(p.end_date),
        projectLeader: p.project_leader_name || 'Unassigned',
        project_leader_uid: p.project_leader_uid,
      }));
      setProjects(mapped);
    } catch (err: any) {
      console.error('Failed to load projects:', err);
      setError(
        err.response?.data?.message || 'Failed to load projects. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchProjects();
    }
  }, [user, fetchProjects]);

  // Handle Project Creation via backend API
  const handleCreateProject = async (formData: NewProjectFormData) => {
    await api.post('/projects', formData);
    await fetchProjects();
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
  const filteredProjects = projects.filter((project) =>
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

      {/* Loading State */}
      {isLoading ? (
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner} />
          <p className={styles.loadingText}>Loading assigned projects...</p>
        </div>
      ) : error ? (
        /* Error State */
        <div className={styles.errorContainer}>
          <AlertCircle size={32} color="#dc2626" />
          <p className={styles.errorText}>{error}</p>
          <button
            type="button"
            className={styles.retryBtn}
            onClick={fetchProjects}
          >
            Retry
          </button>
        </div>
      ) : sortedProjects.length === 0 ? (
        /* Empty State */
        <div className={styles.emptyState}>
          <div className={styles.emptyIconWrapper}>
            <FolderPlus size={32} />
          </div>
          <h3 className={styles.emptyTitle}>
            {searchQuery
              ? "No matching projects found"
              : "No projects assigned yet"}
          </h3>
          <p className={styles.emptySubtitle}>
            {searchQuery
              ? `No projects matched "${searchQuery}". Try a different search term.`
              : "You are not enrolled in any projects yet. Create your first project to get started."}
          </p>
          {!searchQuery && (
            <button
              type="button"
              className={styles.emptyActionBtn}
              onClick={() => setIsNewProjectModalOpen(true)}
            >
              <Plus size={16} />
              <span>Create new project</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* Display Grid View */
        <div className={styles.gridView}>
          {sortedProjects.map((project) => (
            <div
              key={project.id}
              className={styles.gridCard}
              onClick={() => handleProjectClick(project.id)}
            >
              <h2 className={styles.cardTitle}>{project.title}</h2>
              <div className={styles.cardMeta}>
                <Calendar size={16} className={styles.metaIcon} />
                <span>
                  {project.startDate} - {project.endDate}
                </span>
              </div>
              <div className={styles.cardBottom}>
                <div className={styles.cardLeader}>
                  <div className={styles.leaderAvatar}>
                    <User size={14} />
                  </div>
                  <div className={styles.leaderInfo}>
                    <span className={styles.leaderLabel}>LEADER</span>
                    <span className={styles.leaderName}>
                      {project.projectLeader}
                    </span>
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
        /* Display List View */
        <div className={styles.listView}>
          <div className={styles.listHeader}>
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

          {sortedProjects.map((project) => (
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
