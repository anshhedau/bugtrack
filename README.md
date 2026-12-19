# BugTrack

BugTrack is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) issue and incident management system with JWT authentication, role-based access control, analytics dashboards, threaded comments, CSV export, and an immutable audit trail.

![CI](https://github.com/anshhedau/bugtrack/actions/workflows/ci.yml/badge.svg)

---

## Features

- **Authentication & Account Settings**: Registration, login, JWT Bearer authentication, `bcrypt` hashing (cost 12), profile editing, password changes (`/settings`), and immediate blocking of deactivated accounts.
- **Role-Based Access Control (RBAC)**: Four roles (`admin`, `manager`, `developer`, `reporter`) enforced on the API and reflected in the UI.
- **Dashboard Analytics**: Live MongoDB aggregation metrics — KPI cards, 14-day Created vs. Resolved trend, status & priority breakdowns, issue types, active team workload, and recent activity.
- **Issue & Incident Tracking**: Full CRUD with sequential keys (`BT-1`, `BT-2`, …), types (`bug`, `incident`, `task`, `enhancement`), priorities (`low`, `medium`, `high`, `critical`), severities (`sev1–sev4`), environments, labels, due dates, and automatic `resolvedAt` timestamps.
- **Search, Filters, Pagination & CSV Export**: Debounced search, multi-facet filters, priority-weighted sorting via MongoDB `$switch`, server-side pagination, and formula-safe RFC 4180 CSV export.
- **Comments & Activity History**: Issue discussion threads with ownership-enforced inline edit/delete, denormalized `commentCount`, and an append-only audit timeline per issue and globally.
- **Team Management**: Directory with open/reported issue counts and Admin-only role/status controls (guards against self-deactivation and demoting the last active admin).
- **Production Readiness**: Single-origin static SPA serving, multi-stage `Dockerfile`, Render blueprint (`render.yaml`), Vercel/Netlify SPA rewrites, GitHub Actions CI, React error boundary, Helmet CSP, CORS allowlist, rate limiting, and `/api/health`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js 22, Express 4, Mongoose 8, MongoDB, JWT, `bcrypt`, `express-validator`, Helmet, CORS, `express-rate-limit`, Morgan |
| **Frontend** | React 18, Vite 6, React Router 6, Axios, Tailwind CSS, Lucide Icons |
| **Testing & CI** | Jest, Supertest, `mongodb-memory-server`, GitHub Actions |
| **Deployment** | Docker (multi-stage Alpine), Render (`render.yaml`), Vercel (`vercel.json`), Netlify (`_redirects`) |

---

## Project Structure

```text
bugtrack/
├── .github/workflows/ci.yml    # Automated backend tests & frontend build
├── Dockerfile                  # Multi-stage production container build
├── render.yaml                 # One-click Render blueprint (API + SPA)
├── package.json                # Root orchestration scripts
├── docs/
│   ├── API.md                  # REST API reference & curl examples
│   └── screenshots/            # Application screenshots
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
│   └── tests/                  # Jest + Supertest API test suite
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

- **Login**: `docs/screenshots/01-login.png`
- **Dashboard**: `docs/screenshots/02-dashboard.png`
- **Issues & Filters**: `docs/screenshots/03-issues.png`
- **Issue Details, Comments & Timeline**: `docs/screenshots/04-issue-detail.png`
- **Team Management**: `docs/screenshots/05-team.png`
- **Activity Audit Feed**: `docs/screenshots/06-activity.png`
- **Account Settings**: `docs/screenshots/07-settings.png`

---

## Local Development

### Prerequisites
- Node.js `>= 20.x` (tested on Node `22.x`)
- MongoDB `>= 6.x` (local instance or MongoDB Atlas)

### Setup

```bash
npm run install:all
cp server/.env.example server/.env
```

Generate a strong `JWT_SECRET` and paste it into `server/.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> **macOS note:** The backend defaults to `PORT=5001` because macOS AirPlay Receiver occupies port `5000`.

### Run

Terminal 1 (API):
```bash
cd server && npm run dev
```

Terminal 2 (Frontend):
```bash
cd client && npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5001`.

### Bootstrapping an Admin Account

Public registration always assigns the `reporter` role. To create (or promote) an admin account in any environment:

```bash
cd server
ADMIN_NAME="Your Name" ADMIN_EMAIL="admin@yourdomain.com" ADMIN_PASSWORD="StrongPassword1" npm run create-admin
```

For local sample data (optional, idempotent):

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

---

## Automated Tests

Runs **6 Jest + Supertest suites (16 tests)** against an isolated `mongodb-memory-server` database:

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

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint** and select this repository (`render.yaml` is pre-configured to build `client/`, serve it from Express, auto-generate `JWT_SECRET`, and monitor `/api/health`).
3. Supply `MONGO_URI` (MongoDB Atlas) and `CLIENT_URL` (your assigned Render URL).
4. Once live, run `npm run create-admin` once from the Render Shell to create your admin user.

### Option 3: Split Hosting (Vercel / Netlify + Render / Railway)

- **Backend**: Deploy `server/` with `SERVE_STATIC=false`, `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL=https://your-frontend-domain.com`.
- **Frontend**: Deploy `client/` with build command `npm run build`, output directory `dist`, and `VITE_API_URL=https://your-api-domain.com/api`. Both `client/vercel.json` and `client/public/_redirects` handle SPA deep-link refreshes.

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
- Email notifications and password-reset links via SMTP are not configured.
- Token revocation relies on expiry plus live `isActive` database lookup rather than a Redis denylist.
- Automated tests cover the backend API; browser E2E tests (Playwright/Cypress) are not yet included.
