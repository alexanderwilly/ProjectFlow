# ProjectFlow

**ProjectFlow** is a project management and progress tracking platform built with **Next.js**, **TypeScript**, and **Vanilla CSS Modules**. It provides granular tracking of projects through a structured hierarchical breakdown (**Jobs $\rightarrow$ Deliverables $\rightarrow$ Tasks**), automated workload-weighted progress calculations, an interactive Gantt chart timeline, validation claims workflows, and platform-wide administrative controls.

---

## 🌟 Key Features

### 1. Hierarchical Work Breakdown Structure (WBS)
- **3-Tier Hierarchy**: Organizes project execution into **Jobs**, **Deliverables**, and **Tasks** with systematic code identifiers (e.g. `JOB1/OUT1/TASK1`).
- **Workload Weighting**: Supports custom workload weights and both quantitative and qualitative job specifications.

### 2. Project Dashboard & Progress Analytics
- **Executive KPI Cards**: Real-time summary of active Jobs, Deliverables, and Tasks.
- **Overall Project Progress Matrix**: Tabular hierarchical breakdown displaying `% Complete`, task weights, **% Weight (Target)**, **% Weight (Actual)**, and automated grand total contribution.
- **Validator Notifications**: Immediate visibility into pending validation claims for Project Leaders and PICs.
- **Team Workload Distribution**: Workload gauges (Low, Moderate, High) with task completion ratios.

### 3. Interactive Gantt Chart Timeline
- **Multi-Level Timeline**: Visualize Jobs, Deliverables, and Tasks mapped across daily and monthly calendar grids.
- **Dynamic Controls**: Expand/collapse all nodes, search filter, interactive inspect popovers, and an automated "Today" position indicator.

### 4. Quality Validation & Review Workflow
- **Claim & Verify Workflow**: Team members submit task progress for verification by the designated Job PIC / Project Leader.
- **Decision Tracking**: Detailed validation modals with status badges (`Approved`, `Pending`, `Rejected` with revised progress) and audit notes.

### 5. Platform Admin Panel & User Directory
- **User Directory**: Centralized user database showing User ID, Full Name, Email, and Skill Level qualifications.
- **Search & Sort**: Filter by name, email, ID, or skill level; sortable column headers.
- **Add User Modal**: Quick-action modal for registering new users.

---

## 🚀 Getting Started (Local Development)

### Prerequisites
- **Node.js**: `v18.17.0` or later (Node.js `v20+` recommended)
- **npm**, **yarn**, **pnpm**, or **bun**

### Step 1: Clone and install
```bash
git clone https://github.com/alexanderwilly/ProjectFlow.git
cd ProjectFlow
npm install          # API dependencies (repo root)
cd frontend && npm install && cd ..
```

### Step 2: Configure environment
Copy `.env.example` to `.env` (API) and `frontend/.env.example` to `frontend/.env.local`,
then fill in the Supabase credentials.

### Step 3: Run both servers
```bash
npm run dev          # API on http://localhost:8000 (repo root)
cd frontend && npm run dev   # UI on http://localhost:3000
```

The UI calls the API through a same-origin `/api/*` rewrite, so the auth cookie stays
first-party in every environment.

---

## ☁️ Deployment

| Piece | Platform | URL |
| :--- | :--- | :--- |
| Frontend (Next.js) | Vercel | https://projectflow-inky.vercel.app |
| API (Express on Deno) | Supabase Edge Function | [REDACTED] |

## 📂 Project Structure

```text
ProjectFlow/
├── README.md                     # Project overview and setup documentation
├── package.json                  # API dependencies and dev script
├── supabase/
│   ├── config.toml               # Edge Function configuration (verify_jwt, project ref)
│   └── functions/api/            # The Express API, deployed as one Edge Function
│       ├── index.ts              # Routes and middleware wiring
│       ├── deno.json             # Import map pinning npm dependencies
│       ├── db/                   # Supabase client
│       ├── middleware/           # requireAuth, requireProjectLeader
│       └── services/             # Auth, user, and project business logic
└── frontend/
    ├── public/                   # Static assets
    ├── src/
    │   ├── app/                  # Next.js App Router pages and layouts
    │   │   ├── user/
    │   │   │   ├── admin-panel/  # Platform User Directory & Admin Panel
    │   │   │   └── dashboard/    # Main Projects Dashboard
    │   │   │       └── project/[project_id]/
    │   │   │           ├── gantt/          # Gantt Chart timeline view
    │   │   │           ├── list/           # Jobs & Deliverables list
    │   │   │           ├── team/           # Team Workload & Members
    │   │   │           └── workspace/      # Task workspace & claims
    │   ├── components/           # Shared UI components & modals
    │   │   ├── AddUserModal.tsx
    │   │   ├── EditProjectModal.tsx
    │   │   ├── ValidationDetailsModal.tsx
    │   │   └── ...
    │   ├── db/                   # JSON mock database & records
    │   │   ├── projects.json
    │   │   ├── jobs.json
    │   │   ├── deliverables.json
    │   │   ├── tasks.json
    │   │   └── users.json
    │   └── lib/                  # Helper utilities, data transformers, and types
    ├── next.config.ts            # /api/* rewrite to the backend
    ├── vercel.json               # Vercel function region (sin1)
    ├── package.json              # Project dependencies and npm scripts
    └── tsconfig.json             # TypeScript configuration
```

---

## 📦 Available Scripts

Inside the `frontend/` directory, you can run:

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the development server with Next.js Turbopack at `localhost:3000` |
| `npm run build` | Builds the optimized production bundle |
| `npm run start` | Runs the built production server |
| `npm run lint` | Runs ESLint to check code quality |

---

## 📝 License

This project is licensed under the MIT License.