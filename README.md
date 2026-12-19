# BugTrack — Software Issue & Incident Management System

BugTrack is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) engineering workspace for tracking software bugs, production incidents, assignments, discussions, audit history, and team permissions.

---

## Features

- **Secure Authentication**: Registration, login, JWT Bearer authentication, `bcrypt` password hashing (cost 12), profile updates, password changes, and automatic deactivated-account blocking.
- **Role-Based Access Control (RBAC)**: Four roles (`admin`, `manager`, `developer`, `reporter`) strictly enforced on the server and reflected in the UI.
- **Dashboard Analytics**: Live MongoDB aggregation metrics — KPI cards, 14-day Created vs. Resolved trend, Status & Priority breakdowns, Type summary, Active Team Workload, and Recent Activity feed.
- **Issue & Incident Lifecycle**: Full CRUD with sequential human-readable keys (`BT-1`, `BT-2`, …), types (`bug`, `incident`, `task`, `enhancement`), priorities (`low`, `medium`, `high`, `critical`), severities (`sev1–sev4`), environments, labels, due dates, and automatic `resolvedAt` timestamps.
- **Search, Filtering & Pagination**: Debounced search across key/title/description/labels, multi-facet filters, priority-weighted sorting via MongoDB `$switch` aggregation, and server-side pagination.
- **Comments & Immutable Activity History**: Threaded issue discussions with inline edit/delete ownership enforcement, denormalized `commentCount`, and append-only audit timeline events per issue and globally.
- **Team Management**: Searchable directory with workload metrics and Admin-only role/status controls (guarded against self-deactivation and demoting the last active admin).
- **Production-Grade Backend**: MVC structure, centralized `enums.js`, `express-validator`, Helmet, CORS allowlist, rate limiting, NoSQL operator key stripping, `/api/health` endpoint, centralized error handler, and automated Jest + Supertest tests.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js, Express.js, Mongoose, MongoDB, JWT (`jsonwebtoken`), `bcrypt`, `express-validator`, Helmet, CORS, `express-rate-limit`, Morgan |
| **Frontend** | React 18, Vite, React Router v6, Axios, Tailwind CSS, Lucide Icons |
| **Testing** | Jest, Supertest, `mongodb-memory-server` |

---

## Project Structure

```text
bugtrack/
├── .gitignore
├── README.md
├── docs/
│   ├── API.md                  # REST API reference & curl examples
│   └── screenshots/            # Verified UI screenshots
├── server/                     # Express + Mongoose MVC API
│   ├── .env.example
│   ├── package.json
│   ├── jest.config.js
│   ├── src/
│   │   ├── app.js              # Express app factory (Supertest-friendly)
│   │   ├── server.js           # Startup, DB connect & graceful shutdown
│   │   ├── config/             # env.js, db.js
│   │   ├── constants/          # enums.js (shared RBAC & issue enums)
│   │   ├── models/             # User, Issue, Comment, Activity, Counter
│   │   ├── middleware/         # auth, authorize, validate, errorHandler, rateLimiter
│   │   ├── validators/         # express-validator chains
│   │   ├── controllers/        # health, auth, user, issue, comment, activity, analytics
│   │   ├── routes/             # Express routers
│   │   ├── utils/              # ApiError, asyncHandler, jwt, pagination, sanitize, activityLogger, findIssue
│   │   └── seeds/seed.js       # Idempotent dev seed script
│   └── tests/                  # Jest + Supertest automated test suites
└── client/                     # React + Vite + Tailwind SPA
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── context/            # AuthContext
        ├── services/           # Axios client & API service modules
        ├── layouts/            # AppLayout (sidebar + header), AuthLayout
        ├── components/         # Reusable UI primitives & feature components
        ├── pages/              # Login, Register, Dashboard, Issues, IssueDetail, Team, Activity, NotFound
        └── utils/              # formatters, permissions
```

---

## Local Setup & Installation

### Prerequisites
- **Node.js** `>= 20.x` (developed and tested on Node `v22.24.0`)
- **MongoDB** `>= 6.x` running locally or a MongoDB Atlas connection string

### 1. Configure Backend Environment

```bash
cd server
cp .env.example .env
```

Generate a strong `JWT_SECRET` and update `server/.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> **macOS note:** The backend defaults to `PORT=5001` because AirPlay Receiver occupies port `5000` on macOS.

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Seed Demo Data (Optional, Idempotent)

Ensure MongoDB is running, then run:

```bash
cd server
npm run seed
```

Running `npm run seed` multiple times will safely skip existing users and issues.

| Role | Email | Default Dev Password |
| --- | --- | --- |
| Admin | `admin@bugtrack.dev` | `BugTrack!2026` |
| Manager | `manager@bugtrack.dev` | `BugTrack!2026` |
| Developer | `developer@bugtrack.dev` | `BugTrack!2026` |
| Developer | `lucas@bugtrack.dev` | `BugTrack!2026` |
| Reporter | `reporter@bugtrack.dev` | `BugTrack!2026` |

> **Security**: `seed.js` refuses to use the default password when `NODE_ENV=production`. Set `SEED_DEMO_PASSWORD` explicitly if seeding a non-local environment.

### 4. Run the Application

Terminal 1 (Backend API):
```bash
cd server
npm run dev
# Listening on http://localhost:5001
# Health check: http://localhost:5001/api/health
```

Terminal 2 (Frontend SPA):
```bash
cd client
npm run dev
# Listening on http://localhost:5173 (proxies /api to http://localhost:5001)
```

---

## Screenshots

Verified screenshots captured from the running local application (`1280×900`):

- **Login**: `docs/screenshots/01-login.png`
- **Dashboard Analytics**: `docs/screenshots/02-dashboard.png`
- **Issues List & Filters**: `docs/screenshots/03-issues.png`
- **Issue Details, Comments & Timeline**: `docs/screenshots/04-issue-detail.png`
- **Team Management (Admin RBAC)**: `docs/screenshots/05-team.png`
- **Activity Audit Feed**: `docs/screenshots/06-activity.png`

---

## Automated Testing

The backend includes **6 Jest + Supertest test suites (16 tests)** running against an isolated `mongodb-memory-server` database — no local MongoDB instance is required to run tests:

```bash
cd server
npm test
```

Coverage includes:
- `GET /api/health` and standardized 404 envelope
- Registration (role-escalation prevention, duplicate email `409`, password validation `422`)
- Login, deactivated-user blocking, JWT verification, profile updates, password changes
- Issue CRUD, sequential `BT-#` keys, search/filter/priority sort/pagination, RBAC rules, cascade delete
- Comment lifecycle, ownership enforcement, `commentCount` accuracy
- Team management RBAC, last-admin guard, self-deactivation guard
- Analytics aggregation accuracy and 14-day trend series

---

## API Documentation

See [docs/API.md](./docs/API.md) for the complete endpoint reference, request/response envelopes, error codes, query parameters, and `curl` examples.

---

## Role-Based Permission Matrix

| Capability | Admin | Manager | Developer | Reporter |
| --- | :---: | :---: | :---: | :---: |
| View dashboard, issues, comments, activities | Yes | Yes | Yes | Yes |
| Create issue | Yes | Yes | Yes | Yes |
| Edit issue details | Any | Any | Own / assigned | Own (while `open`) |
| Change issue status | Any | Any | Own / assigned | No |
| Assign / reassign | Any | Any | Self-assign unassigned | No |
| Delete issue (+ cascade) | Yes | Yes | No | No |
| Edit / delete comment | Any | Own | Own | Own |
| Manage team roles & status | Yes | No | No | No |

---

## Architectural Notes & Security Trade-Offs

- **Separated `app.js` and `server.js`**: Allows Supertest to import the configured Express app without opening a TCP port.
- **Public Registration Least Privilege**: `POST /api/auth/register` ignores any client-supplied `role` field and assigns `reporter`.
- **Token Storage Trade-Off**: The SPA stores the JWT Bearer token in `localStorage` for simple cross-origin deployment compatibility. For stricter XSS resistance in high-security production deployments, migrate to short-lived in-memory access tokens paired with `HttpOnly; Secure; SameSite=Strict` refresh cookies.
- **NoSQL Injection Defense**: Express validators constrain parameter types, and incoming `req.body` / `req.query` keys starting with `$` or containing `.` are stripped before controllers execute.
- **Denormalized `commentCount`**: Stored on `Issue` for fast paginated table rendering without running `$lookup` per row.

---

## Known Limitations

- No file/screenshot attachments on issues yet (text description + comments only).
- No real-time WebSocket push updates (refresh/refetch updates UI after mutations).
- No email notifications / password reset flow via SMTP provider.
- JWT revocation relies on token expiration plus live `isActive` user lookup on every authenticated request (no Redis denylist yet).
- Automated tests cover the backend API; frontend end-to-end tests (Playwright/Cypress) are not yet added.

---

## Deployment Instructions

### Backend (Render / Railway / Fly.io / VM)
1. Provision a **MongoDB Atlas** cluster and obtain the `mongodb+srv://...` URI (restrict IP access rules appropriately).
2. Set environment variables on your host:
   - `NODE_ENV=production`
   - `PORT=5001` (or host-assigned port)
   - `MONGO_URI=<atlas-connection-string>`
   - `JWT_SECRET=<64-byte-hex-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://your-frontend-domain.com`
3. Build/start command: `cd server && npm install --omit=dev && npm start`
4. Verify `GET https://your-api-domain.com/api/health` returns `200` with `database.status: "connected"`.

### Frontend (Vercel / Netlify / Cloudflare Pages)
1. Root directory: `client`
2. Build command: `npm run build`
3. Output directory: `dist`
4. Environment variable: `VITE_API_URL=https://your-api-domain.com/api`
5. Configure SPA fallback rewrite (`/* -> /index.html`) so deep links like `/issues/BT-1` resolve on refresh.

---

## Public GitHub Submission Checklist

- Verify `.env` files are untracked (`git status --ignored`).
- Only `.env.example` placeholder files are committed.
- All automated tests pass (`cd server && npm test`).
- Frontend builds cleanly (`cd client && npm run build`).
