# Graph Report - ProjectFlow  (2026-09-09)

## Corpus Check
- 58 files · ~75,114 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 317 nodes · 453 edges · 32 communities (19 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b589ee17`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [job_id]/page.tsx
- backend/package.json
- Frontend Runtime Dependencies
- compilerOptions
- Frontend Build & Lint Tooling
- User Dashboard & Project Modals
- dependencies
- assignment/page.tsx
- workspace.ts
- Next.js Build & Brand Assets
- Project Navigation & Sidebar Layout
- User Shell & Header Navigation
- Root Layout & Font Setup
- graphify Agent Rules & Workflows
- Agent Development Guidelines
- ESLint Configuration
- gantt.ts
- [project_id]/page.tsx
- claims.ts
- team/page.tsx
- admin-panel/page.tsx
- File Icon Asset
- Globe Icon Asset
- Login Graphic Asset
- Window Icon Asset

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `EnrichedValidation` - 10 edges
3. `getProjectEnrolledUsers()` - 9 edges
4. `getUserOverallWorkload()` - 9 edges
5. `getProjectValidations()` - 8 edges
6. `User` - 7 edges
7. `getTaskCalendarDays()` - 7 edges
8. `include` - 7 edges
9. `ProjectDashboardPage()` - 6 edges
10. `EnrichedClaim` - 6 edges

## Surprising Connections (you probably didn't know these)
- `Vercel Platform Deployment` --references--> `Vercel Logo SVG`  [INFERRED]
  frontend/README.md → frontend/public/vercel.svg
- `ProjectFlow Overview` --conceptually_related_to--> `Frontend Next.js App Readme`  [INFERRED]
  README.md → frontend/README.md
- `AdminPanelPage()` --calls--> `getUserOverallWorkload()`  [EXTRACTED]
  frontend/src/app/user/admin-panel/page.tsx → frontend/src/lib/data/team.ts
- `JobListPage()` --calls--> `getEnrichedJobsByProject()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/jobs/page.tsx → frontend/src/lib/data/jobs.ts
- `ValidatorLogPage()` --calls--> `getProjectValidations()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/logs/validator/page.tsx → frontend/src/lib/data/validations.ts

## Import Cycles
- None detected.

## Communities (32 total, 6 thin omitted)

### Community 0 - "[job_id]/page.tsx"
Cohesion: 0.09
Nodes (42): JobDetailPage(), JobListPage(), SortDirection, SortField, TypeFilter, ViewMode, EditDeliverableFormData, EditDeliverableModal() (+34 more)

### Community 1 - "backend/package.json"
Cohesion: 0.10
Nodes (20): author, description, devDependencies, @types/cors, @types/express, @types/node, typescript, @types/node (+12 more)

### Community 2 - "Frontend Runtime Dependencies"
Cohesion: 0.10
Nodes (19): dependencies, lucide-react, next, react, react-dom, react-toastify, name, private (+11 more)

### Community 3 - "compilerOptions"
Cohesion: 0.07
Nodes (28): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+20 more)

### Community 4 - "Frontend Build & Lint Tooling"
Cohesion: 0.13
Nodes (15): babel-plugin-react-compiler, eslint, eslint-config-next, devDependencies, babel-plugin-react-compiler, eslint, eslint-config-next, @types/node (+7 more)

### Community 5 - "User Dashboard & Project Modals"
Cohesion: 0.20
Nodes (12): DashboardPage(), DashboardProject, formatToIndonesianDate(), initialProjects, parseIndonesianDate(), SortDirection, SortField, userEnrolledProjectIds (+4 more)

### Community 6 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, body-parser, cors, dotenv, express, helmet, @supabase/supabase-js, body-parser (+5 more)

### Community 7 - "assignment/page.tsx"
Cohesion: 0.39
Nodes (6): AssignmentLogPage(), formatDateTime(), TabType, AssignmentHistoryRecord, EnrichedAssignmentHistory, getProjectAssignmentHistory()

### Community 8 - "workspace.ts"
Cohesion: 0.28
Nodes (10): MyTasksWorkspacePage(), SubmitClaimModal(), SubmitClaimModalProps, Subtask, getUserWorkspaceHierarchy(), UserWorkspaceData, WorkspaceDeliverable, WorkspaceJob (+2 more)

### Community 9 - "Next.js Build & Brand Assets"
Cohesion: 0.25
Nodes (7): nextConfig, Next.js Logo SVG, Vercel Logo SVG, Frontend Next.js App Readme, Geist Font Optimization, Vercel Platform Deployment, ProjectFlow Overview

### Community 10 - "Project Navigation & Sidebar Layout"
Cohesion: 0.40
Nodes (3): LeftNavigationBar(), MenuItem, SubMenuItem

### Community 11 - "User Shell & Header Navigation"
Cohesion: 0.40
Nodes (3): MenuItem, SubMenuItem, TopNavigationBar()

### Community 12 - "Root Layout & Font Setup"
Cohesion: 0.40
Nodes (3): geistMono, geistSans, metadata

### Community 13 - "graphify Agent Rules & Workflows"
Cohesion: 0.67
Nodes (3): graphify Rules, Knowledge Graph Integration, graphify Workflow

### Community 20 - "gantt.ts"
Cohesion: 0.21
Nodes (12): GanttChartPage(), PopoverState, DAY_NAMES_ID, formatISODate(), GanttDeliverableItem, GanttJobItem, GanttTaskItem, getProjectGanttData() (+4 more)

### Community 21 - "[project_id]/page.tsx"
Cohesion: 0.14
Nodes (24): SortOrder, StatusTabType, ValidationListPage(), SortOrder, StatusTabType, ValidatorLogPage(), formatDateTime(), formatToIndonesianDate() (+16 more)

### Community 23 - "claims.ts"
Cohesion: 0.25
Nodes (11): DailyWorkLogPage(), SortOrder, MyClaimsWorkspacePage(), SortOrder, ClaimDetailsModal(), ClaimDetailsModalProps, Claim, EnrichedClaim (+3 more)

### Community 24 - "team/page.tsx"
Cohesion: 0.31
Nodes (7): TeamWorkloadPage(), InviteMemberFormData, InviteMemberModal(), InviteMemberModalProps, User, getProjectTeamWorkload(), TeamMemberWorkload

### Community 30 - "admin-panel/page.tsx"
Cohesion: 0.25
Nodes (9): AdminPanelPage(), AdminUser, AdminUserWithWorkload, SortDirection, SortField, AddUserFormData, AddUserModal(), AddUserModalProps (+1 more)

## Knowledge Gaps
- **122 isolated node(s):** `name`, `version`, `description`, `main`, `dev` (+117 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 141 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getUserOverallWorkload()` connect `[job_id]/page.tsx` to `admin-panel/page.tsx`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **What connects `name`, `version`, `description` to the rest of the system?**
  _122 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[job_id]/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08597285067873303 - nodes in this community are weakly interconnected._
- **Should `backend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Should `Frontend Runtime Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `Frontend Build & Lint Tooling` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._