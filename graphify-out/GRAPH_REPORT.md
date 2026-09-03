# Graph Report - ProjectFlow  (2026-09-03)

## Corpus Check
- 56 files · ~71,349 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 303 nodes · 414 edges · 31 communities (18 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `30767436`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [job_id]/page.tsx
- Backend Package Configuration
- Frontend Runtime Dependencies
- compilerOptions
- Frontend Build & Lint Tooling
- User Dashboard & Project Modals
- Backend Server Dependencies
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
- File Icon Asset
- Globe Icon Asset
- Login Graphic Asset
- Window Icon Asset

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `EnrichedValidation` - 10 edges
3. `getProjectEnrolledUsers()` - 9 edges
4. `getProjectValidations()` - 8 edges
5. `User` - 7 edges
6. `include` - 7 edges
7. `ProjectDashboardPage()` - 6 edges
8. `EnrichedClaim` - 6 edges
9. `getProjectTeamWorkload()` - 6 edges
10. `getValidatorProjectValidations()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `Vercel Platform Deployment` --references--> `Vercel Logo SVG`  [INFERRED]
  frontend/README.md → frontend/public/vercel.svg
- `ProjectFlow Overview` --conceptually_related_to--> `Frontend Next.js App Readme`  [INFERRED]
  README.md → frontend/README.md
- `JobListPage()` --calls--> `getEnrichedJobsByProject()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/jobs/page.tsx → frontend/src/lib/data/jobs.ts
- `ValidatorLogPage()` --calls--> `getProjectValidations()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/logs/validator/page.tsx → frontend/src/lib/data/validations.ts
- `ProjectDashboardPage()` --calls--> `getProjectTeamWorkload()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/page.tsx → frontend/src/lib/data/team.ts

## Import Cycles
- None detected.

## Communities (31 total, 6 thin omitted)

### Community 0 - "[job_id]/page.tsx"
Cohesion: 0.09
Nodes (38): JobDetailPage(), JobListPage(), SortDirection, SortField, TypeFilter, ViewMode, EditDeliverableFormData, EditDeliverableModal() (+30 more)

### Community 1 - "Backend Package Configuration"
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

### Community 6 - "Backend Server Dependencies"
Cohesion: 0.15
Nodes (13): dependencies, body-parser, cors, dotenv, express, helmet, @supabase/supabase-js, body-parser (+5 more)

### Community 7 - "assignment/page.tsx"
Cohesion: 0.39
Nodes (6): AssignmentLogPage(), formatDateTime(), TabType, AssignmentHistoryRecord, EnrichedAssignmentHistory, getProjectAssignmentHistory()

### Community 8 - "workspace.ts"
Cohesion: 0.32
Nodes (9): MyTasksWorkspacePage(), SubmitClaimModal(), SubmitClaimModalProps, getUserWorkspaceHierarchy(), UserWorkspaceData, WorkspaceDeliverable, WorkspaceJob, WorkspaceSubtask (+1 more)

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

### Community 30 - "team/page.tsx"
Cohesion: 0.26
Nodes (9): TeamWorkloadPage(), InviteMemberFormData, InviteMemberModal(), InviteMemberModalProps, User, getProjectTeamWorkload(), getTaskCalendarDays(), TeamMemberWorkload (+1 more)

## Knowledge Gaps
- **120 isolated node(s):** `name`, `version`, `description`, `main`, `dev` (+115 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 139 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `devDependencies` connect `Frontend Build & Lint Tooling` to `Frontend Runtime Dependencies`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Why does `dependencies` connect `Backend Server Dependencies` to `Backend Package Configuration`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `name`, `version`, `description` to the rest of the system?**
  _120 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `[job_id]/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08603145235892692 - nodes in this community are weakly interconnected._
- **Should `Backend Package Configuration` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Should `Frontend Runtime Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._