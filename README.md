# BugTrack — Software Issue & Incident Management System

BugTrack is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) web application for tracking software bugs, production incidents, assignments, discussions, CSV exports, team permissions, and an immutable audit trail.

![CI](https://github.com/anshhedau/bugtrack/actions/workflows/ci.yml/badge.svg)

- **GitHub Repository:** https://github.com/anshhedau/bugtrack
- **Demo Status:** Verified locally with full screenshots below; production blueprints included (`render.yaml`, `Dockerfile`, `client/vercel.json`, `client/public/_redirects`).

---

## Features & Functionality

- **Authentication & Account Settings**: Registration, login, JWT Bearer auth, `bcrypt` password hashing (cost 12), profile editing and password updates (`/settings`), and immediate blocking of deactivated accounts.
- **Role-Based Access Control (RBAC)**: Four roles (`admin`, `manager`, `developer`, `reporter`) enforced on every protected API endpoint and mirrored in the UI.
- **Dashboard Analytics**: MongoDB aggregation KPIs — total/open/active/resolved counts, critical open count, unassigned count, average resolution time, 14-day Created vs. Resolved chart, status/priority/type breakdowns, active workload, and recent activity.
- **Issue & Incident Tracking**: Full CRUD with sequential keys (`BT-1`, `BT-2`, …), types (`bug`, `incident`, `task`, `enhancement`), priorities (`low`, `medium`, `high`, `critical`), severities (`sev1–sev4`), environments, normalized labels, due dates, and auto-managed `resolvedAt` timestamps.
- **Search, Filters, Pagination & CSV Export**: Debounced search, multi-facet filtering, priority-weighted sorting via MongoDB `$switch`, server-side pagination, and formula-safe RFC 4180 CSV export.
- **Comments & Activity History**: Threaded issue discussions with ownership-enforced edit/delete, denormalized `commentCount`, and an append-only audit timeline per issue and globally.
- **Team Management**: Searchable directory with assigned/reported counts and Admin-only role/status controls (guards against self-deactivation and demoting the last active admin).
- **Production Readiness**: Single-origin static SPA serving, multi-stage `Dockerfile`, Render blueprint, Vercel/Netlify SPA rewrites, GitHub Actions CI, React `ErrorBoundary`, hardened Helmet CSP, CORS allowlist, rate limiting, and `/api/health`.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js 22, Express 4, Mongoose 8, MongoDB, JWT (`jsonwebtoken`), `bcrypt`, `express-validator`, Helmet, CORS, `express-rate-limit`, Morgan |
| **Frontend** | React 18, Vite 6, React Router 6, Axios, Tailwind CSS, Lucide Icons |
| **Testing & CI** | Jest, Supertest, `mongodb-memory-server`, GitHub Actions |
| **Deployment & Tooling** | Docker (multi-stage Alpine), Render (`render.yaml`), Vercel (`vercel.json`), Netlify (`_redirects`), CodeZero (`frigga.code0` `v2.3.5`) |

---

## Application Architecture

```mermaid
flowchart LR
    UI["React + Vite + Tailwind\n(client/)"] -->|Axios + Bearer JWT| API["Express.js REST API\n(server/)"]
    API --> MW["Middleware\n(Helmet, CORS, Rate Limit,\nSanitize, Auth, RBAC, Validate)"]
    MW --> CTRL["MVC Controllers"]
    CTRL --> MDL["Mongoose Models\n(User · Issue · Comment · Activity · Counter)"]
    MDL --> DB[("MongoDB")]
```

```text
bugtrack/
├── .github/workflows/ci.yml    # Automated backend tests & frontend build
├── Dockerfile                  # Multi-stage production container build
├── render.yaml                 # One-click Render blueprint (API + SPA)
├── package.json                # Root orchestration scripts
├── docs/
│   ├── API.md                  # REST API reference & curl examples
│   ├── CODE0_ASSESSMENT.md     # Full Code0 / CodeZero audit evidence & triage
│   ├── codezero-evidence/      # Real CodeZero VS Code screenshots
│   └── screenshots/            # Verified UI screenshots
├── server/                     # Express + Mongoose MVC API
│   ├── .env.example
│   ├── src/
│   │   ├── app.js              # Express app factory & production SPA serving
│   │   ├── server.js           # Startup, DB connect & graceful shutdown
│   │   ├── config/             # env.js, db.js
│   │   ├── constants/          # enums.js
│   │   ├── models/             # User, Issue, Comment, Activity, Counter
│   │   ├── middleware/         # auth, authorize, validate, errorHandler, rateLimiter
│   │   ├── validators/         # express-validator chains
│   │   ├── controllers/        # health, auth, user, issue, comment, activity, analytics
│   │   ├── routes/             # Express routers
│   │   ├── utils/              # ApiError, asyncHandler, jwt, pagination, sanitize, activityLogger, findIssue
│   │   └── seeds/
│   │       ├── createAdmin.js  # Safe production admin bootstrap CLI
│   │       └── seed.js         # Optional idempotent local dev seed
│   └── tests/                  # Jest + Supertest API & security test suites
└── client/                     # React + Vite + Tailwind SPA
    ├── .env.example
    ├── vercel.json             # Vercel SPA fallback rewrite
    ├── public/_redirects       # Netlify SPA fallback rewrite
    └── src/
        ├── context/            # AuthContext
        ├── services/           # Axios client & API service modules
        ├── layouts/            # AppLayout, AuthLayout
        ├── components/         # ErrorBoundary, tables, filters, modals, UI primitives
        ├── pages/              # Login, Register, Dashboard, Issues, IssueDetail, Team, Activity, Settings, NotFound
        └── utils/              # formatters, permissions, exportCsv
```

---

## Screenshots

| Dashboard | Issues List & CSV Export |
| :---: | :---: |
| ![Dashboard](docs/screenshots/02-dashboard.png) | ![Issues](docs/screenshots/03-issues.png) |

| Issue Detail, Comments & Timeline | Team Management (Admin RBAC) |
| :---: | :---: |
| ![Issue Detail](docs/screenshots/04-issue-detail.png) | ![Team](docs/screenshots/05-team.png) |

| Account Settings | Login |
| :---: | :---: |
| ![Settings](docs/screenshots/07-settings.png) | ![Login](docs/screenshots/01-login.png) |

*(Additional screenshot: `docs/screenshots/06-activity.png`)*

---

## AI Development Experience (Code0 / CodeZero)

I used **CodeZero AI IDE (`frigga.code0` `v2.3.5`)** inside Visual Studio Code connected to **OpenRouter (`Auto (free)`)** to review and harden the finished BugTrack repository. Because the codebase was opened in local unindexed mode, CodeZero read files directly and delegated security checks in parallel to its built-in **`security-reviewer`** specialist (`2m 32s · 191k tokens · 77 tools`).

### Specific Tasks Performed With Code0
1. **End-to-End Backend MVC Flow Audit**: Mapped `routes → middleware → validators → controllers → Mongoose models → errorHandler` to inspect coupling, error handling, and middleware ordering.
2. **Parallel Security Audit (`security-reviewer`)**: Audited `server/src/app.js`, `auth.js`, `authorize.js`, `jwt.js`, `sanitize.js`, `errorHandler.js`, `rateLimiter.js`, and controllers for injection, CORS, CSP, and privilege-escalation risks.
3. **Database Schema & Concurrency Review**: Evaluated Mongoose schemas (`User`, `Issue`, `Comment`, `Activity`, `Counter`), indexes, sequential key generation, and `commentCount` denormalization trade-offs.
4. **Frontend Architecture & UX Review**: Audited `AuthContext.jsx`, `IssueDetailPage.jsx`, Axios request flows, state/error scoping, and loading behavior.
5. **Manual Triage & Remediation of Findings**: Reviewed all 13 CodeZero findings directly against the source code — **fixing 3 confirmed issues** (`__proto__`/`constructor`/`prototype` key stripping in `server/src/utils/sanitize.js`, tighter production CSP directives in `server/src/app.js`, and returning `403 CORS_BLOCKED` instead of a generic error for disallowed CORS origins) with automated regression tests in `server/tests/security.test.js`, while documenting accepted trade-offs and rejecting false positives (`server/.env` was never committed to git; `User.email` already has a unique index; SPA fallback regex already excludes `/api`).

See the complete audit breakdown, triage table, and original VS Code screenshots in [docs/CODE0_ASSESSMENT.md](./docs/CODE0_ASSESSMENT.md).

| CodeZero Parallel Security Review | CodeZero Audit Findings |
| :---: | :---: |
| ![CodeZero audit running](docs/codezero-evidence/codezero-audit-running.jpg) | ![CodeZero audit findings](docs/codezero-evidence/codezero-audit-findings.jpg) |

---

## Setup & Installation

### Prerequisites
- Node.js `>= 20.x` (tested on Node `22.x`)
- MongoDB `>= 6.x` (local instance or MongoDB Atlas)

### 1. Install Dependencies & Configure Environment

```bash
npm run install:all
cp server/.env.example server/.env
```

Generate a strong `JWT_SECRET` and paste it into `server/.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> **macOS note:** The backend defaults to `PORT=5001` because macOS AirPlay Receiver occupies port `5000`.

### 2. Optional Local Seed Data

```bash
cd server && npm run seed
```

Default local seed accounts (password for all: `BugTrack!2026`):

| Role | Email |
| --- | --- |
| Admin | `admin@bugtrack.dev` |
| Manager | `manager@bugtrack.dev` |
| Developer | `developer@bugtrack.dev` |
| Developer | `lucas@bugtrack.dev` |
| Reporter | `reporter@bugtrack.dev` |

> **Note:** `seed.js` refuses to use the default password when `NODE_ENV=production`. Set `SEED_DEMO_PASSWORD` explicitly if you ever seed a non-local database.

### 3. Bootstrap a Production Admin Account

Public registration always assigns the `reporter` role. To create (or promote) an admin account in any environment:

```bash
cd server
ADMIN_NAME="Your Name" ADMIN_EMAIL="admin@yourdomain.com" ADMIN_PASSWORD="StrongPassword1" npm run create-admin
```

---

## Running the Application

Terminal 1 (Backend API):
```bash
cd server && npm run dev
# http://localhost:5001 (health check: /api/health)
```

Terminal 2 (Frontend SPA):
```bash
cd client && npm run dev
# http://localhost:5173 (proxies /api to http://localhost:5001)
```

---

## Automated Tests

Runs **7 Jest + Supertest suites (18 tests)** against an isolated `mongodb-memory-server` database:

```bash
npm test
```

---

## Deployment

### Option 1: Docker (Single Container, API + Frontend)
```bash
docker build -t bugtrack:latest .
docker run -p 5001:5001 \
  -e MONGO_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/bugtrack" \
  -e JWT_SECRET="<64-byte-hex-secret>" \
  -e CLIENT_URL="https://bugtrack.yourdomain.com" \
  bugtrack:latest
```

### Option 2: Render (One-Click Blueprint)
1. Connect this GitHub repo in Render via **New → Blueprint** (`render.yaml` builds `client/`, serves it from Express, auto-generates `JWT_SECRET`, and checks `/api/health`).
2. Provide `MONGO_URI` (MongoDB Atlas) and `CLIENT_URL`.
3. Run `npm run create-admin` once from the Render Shell.

### Option 3: Split Hosting (Netlify / Vercel + Render / Railway)
- **Backend (`server/`)**: `SERVE_STATIC=false`, `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=https://<frontend-domain>`.
- **Frontend (`client/`)**: build command `npm run build`, publish/output directory `dist`, `VITE_API_URL=https://<backend-domain>/api` (SPA rewrites included in `client/vercel.json` and `client/public/_redirects`).

---

## Role-Based Permissions

| Action | Admin | Manager | Developer | Reporter |
| --- | :---: | :---: | :---: | :---: |
| View dashboard, issues, comments, activities | Yes | Yes | Yes | Yes |
| Create issue | Yes | Yes | Yes | Yes |
| Edit issue details | Any | Any | Own / assigned | Own (while `open`) |
| Change issue status | Any | Any | Own / assigned | No |
| Assign / reassign issue | Any | Any | Self-assign unassigned | No |
| Delete issue (cascades comments & issue history) | Yes | Yes | No | No |
| Edit / delete comment | Any | Own | Own | Own |
| Manage team roles & status | Yes | No | No | No |

---

## API Documentation

See [docs/API.md](./docs/API.md) for the full endpoint reference, query parameters, error codes, and `curl` examples.

---

## Known Limitations

- File attachments on issues are not supported yet.
- Updates use standard REST refetching rather than WebSockets.
- Email notifications and SMTP password-reset links are not configured.
- Token revocation relies on expiry plus live `isActive` database lookup rather than a Redis denylist.
- Automated tests cover backend API & security logic; browser E2E tests (Playwright/Cypress) are not yet added.
