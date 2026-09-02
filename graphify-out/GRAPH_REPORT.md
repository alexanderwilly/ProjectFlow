# Graph Report - ProjectFlow  (2026-09-02)

## Corpus Check
- 51 files · ~64,303 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 276 nodes · 349 edges · 34 communities (18 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c9dd194a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- jobs.ts
- Backend Package Configuration
- Frontend Runtime Dependencies
- compilerOptions
- Frontend Build & Lint Tooling
- User Dashboard & Project Modals
- Backend Server Dependencies
- include
- workspace.ts
- Next.js Build & Brand Assets
- Project Navigation & Sidebar Layout
- User Shell & Header Navigation
- Root Layout & Font Setup
- graphify Agent Rules & Workflows
- Agent Development Guidelines
- ESLint Configuration
- gantt.ts
- validations.ts
- claims.ts
- team.ts
- File Icon Asset
- Globe Icon Asset
- Login Graphic Asset
- Window Icon Asset

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `EnrichedValidation` - 9 edges
3. `include` - 7 edges
4. `EnrichedClaim` - 6 edges
5. `scripts` - 5 edges
6. `User` - 5 edges
7. `calculateValidatedProgress()` - 5 edges
8. `getEnrichedJobsByProject()` - 5 edges
9. `getEnrichedJobDetail()` - 5 edges
10. `getProjectEnrolledUsers()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `Vercel Platform Deployment` --references--> `Vercel Logo SVG`  [INFERRED]
  frontend/README.md → frontend/public/vercel.svg
- `ProjectFlow Overview` --conceptually_related_to--> `Frontend Next.js App Readme`  [INFERRED]
  README.md → frontend/README.md
- `JobListPage()` --calls--> `getEnrichedJobsByProject()`  [EXTRACTED]
  frontend/src/app/user/dashboard/project/[project_id]/list/jobs/page.tsx → frontend/src/lib/data/jobs.ts
- `ClaimDetailsModalProps` --references--> `EnrichedClaim`  [EXTRACTED]
  frontend/src/components/ClaimDetailsModal.tsx → frontend/src/lib/data/claims.ts
- `ValidateTaskModalProps` --references--> `EnrichedValidation`  [EXTRACTED]
  frontend/src/components/ValidateTaskModal.tsx → frontend/src/lib/data/validations.ts

## Import Cycles
- None detected.

## Communities (34 total, 6 thin omitted)

### Community 0 - "jobs.ts"
Cohesion: 0.11
Nodes (29): JobDetailPage(), JobListPage(), SortDirection, SortField, TypeFilter, ViewMode, NewDeliverableFormData, NewDeliverableModal() (+21 more)

### Community 1 - "Backend Package Configuration"
Cohesion: 0.10
Nodes (20): author, description, devDependencies, @types/cors, @types/express, @types/node, typescript, @types/node (+12 more)

### Community 2 - "Frontend Runtime Dependencies"
Cohesion: 0.10
Nodes (19): dependencies, lucide-react, next, react, react-dom, react-toastify, name, private (+11 more)

### Community 3 - "compilerOptions"
Cohesion: 0.11
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 4 - "Frontend Build & Lint Tooling"
Cohesion: 0.13
Nodes (15): babel-plugin-react-compiler, eslint, eslint-config-next, devDependencies, babel-plugin-react-compiler, eslint, eslint-config-next, @types/node (+7 more)

### Community 5 - "User Dashboard & Project Modals"
Cohesion: 0.19
Nodes (12): DashboardPage(), DashboardProject, formatToIndonesianDate(), initialProjects, parseIndonesianDate(), SortDirection, SortField, userEnrolledProjectIds (+4 more)

### Community 6 - "Backend Server Dependencies"
Cohesion: 0.15
Nodes (13): dependencies, body-parser, cors, dotenv, express, helmet, @supabase/supabase-js, body-parser (+5 more)

### Community 7 - "include"
Cohesion: 0.20
Nodes (9): exclude, include, **/*.mts, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules, **/*.ts (+1 more)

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

### Community 21 - "validations.ts"
Cohesion: 0.17
Nodes (18): SortOrder, StatusTabType, ValidationListPage(), SortOrder, StatusTabType, ValidatorLogPage(), MyValidationsWorkspacePage(), SortOrder (+10 more)

### Community 23 - "claims.ts"
Cohesion: 0.25
Nodes (11): DailyWorkLogPage(), SortOrder, MyClaimsWorkspacePage(), SortOrder, ClaimDetailsModal(), ClaimDetailsModalProps, Claim, EnrichedClaim (+3 more)

### Community 30 - "team.ts"
Cohesion: 0.48
Nodes (5): TeamWorkloadPage(), getProjectTeamWorkload(), getTaskCalendarDays(), TeamMemberWorkload, WorkloadLevel

## Knowledge Gaps
- **113 isolated node(s):** `name`, `version`, `description`, `main`, `dev` (+108 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 138 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `devDependencies` connect `Frontend Build & Lint Tooling` to `Frontend Runtime Dependencies`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Why does `compilerOptions` connect `compilerOptions` to `include`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Why does `dependencies` connect `Backend Server Dependencies` to `Backend Package Configuration`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **What connects `name`, `version`, `description` to the rest of the system?**
  _113 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `jobs.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11260504201680673 - nodes in this community are weakly interconnected._
- **Should `Backend Package Configuration` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Should `Frontend Runtime Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._