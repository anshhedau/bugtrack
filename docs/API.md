# BugTrack REST API Documentation

**Base URL**: `http://localhost:5001/api` (development)

## Authentication

All endpoints except `/api/health`, `/api/auth/register`, and `/api/auth/login` require a valid JWT Bearer token:

```http
Authorization: Bearer <your_jwt_token>
```

Tokens are issued on login/registration and signed using HS256 with `JWT_SECRET` (expires per `JWT_EXPIRES_IN`, default `7d`).

## Response Envelopes

### Success (single resource)
```json
{
  "success": true,
  "data": { }
}
```

### Success (paginated list)
```json
{
  "success": true,
  "data": [ ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 14,
    "totalPages": 2,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [{ "field": "email", "message": "Please provide a valid email address" }]
  }
}
```

### Common Error Codes
| HTTP Status | Code | Meaning |
| --- | --- | --- |
| `400` | `BAD_REQUEST` / `INVALID_ID` / `LAST_ADMIN_REQUIRED` | Malformed request or violated domain rule |
| `401` | `TOKEN_MISSING` / `TOKEN_INVALID` / `TOKEN_EXPIRED` / `INVALID_CREDENTIALS` | Authentication failure |
| `403` | `FORBIDDEN` / `INSUFFICIENT_ROLE` / `ACCOUNT_INACTIVE` | Authenticated, but lacking permission |
| `404` | `NOT_FOUND` / `ISSUE_NOT_FOUND` / `ROUTE_NOT_FOUND` | Requested record or route does not exist |
| `409` | `EMAIL_IN_USE` / `DUPLICATE_KEY` | Unique constraint conflict |
| `422` | `VALIDATION_ERROR` | Server-side input validation failed |
| `429` | `RATE_LIMITED` / `AUTH_RATE_LIMITED` | Rate limit threshold exceeded |

---

## Endpoints

### 1. Health

#### `GET /api/health` (Public)
Reports API uptime and MongoDB connection state. Returns `200` when healthy and `503` if MongoDB is disconnected.

```bash
curl http://localhost:5001/api/health
```

---

### 2. Auth (`/api/auth`)

| Method | Path | Auth | Body / Notes |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public (rate limited) | `{ name, email, password, department?, jobTitle? }` — always assigns `role: "reporter"` |
| `POST` | `/api/auth/login` | Public (rate limited) | `{ email, password }` — returns `{ user, token }` |
| `GET` | `/api/auth/me` | Protected | Returns authenticated user profile |
| `PATCH` | `/api/auth/me` | Protected | `{ name?, department?, jobTitle? }` — ignores `role`/`isActive` |
| `PATCH` | `/api/auth/password` | Protected | `{ currentPassword, newPassword }` |

**Password Policy**: Minimum 8 characters, containing at least one lowercase letter, one uppercase letter, and one digit.

---

### 3. Issues (`/api/issues`)

All issue routes accept either MongoDB `_id` or human-readable key (e.g., `BT-1`).

| Method | Path | RBAC | Description |
| --- | --- | --- | --- |
| `GET` | `/api/issues` | All authenticated | List issues with search, filtering, priority-weighted sorting, and pagination |
| `POST` | `/api/issues` | All authenticated | Create issue (`201`), generates sequential `BT-#` key, logs `issue_created` |
| `GET` | `/api/issues/:id` | All authenticated | Retrieve single issue with populated `reporter` & `assignee` |
| `PATCH` | `/api/issues/:id` | Role/ownership enforced | Update details/status/priority; logs granular activity entries |
| `PATCH` | `/api/issues/:id/assign` | `admin`/`manager`, or `developer` self-assigning unassigned | `{ assigneeId: string \| null }` |
| `DELETE` | `/api/issues/:id` | `admin`, `manager` | Deletes issue and cascades comments & issue-scoped activities |

#### Query Parameters for `GET /api/issues`
- `search`: case-insensitive match against `key`, `title`, `description`, or `labels`
- `status`: `open` \| `in_progress` \| `in_review` \| `resolved` \| `closed`
- `priority`: `low` \| `medium` \| `high` \| `critical`
- `type`: `bug` \| `incident` \| `task` \| `enhancement`
- `severity`: `sev1` \| `sev2` \| `sev3` \| `sev4`
- `environment`: `production` \| `staging` \| `development` \| `other`
- `assignee`: user ObjectId or `unassigned`
- `reporter`: user ObjectId
- `label`: exact lowercase label tag
- `sortBy`: `createdAt` \| `updatedAt` \| `priority` \| `status` \| `dueDate` \| `title` \| `key` \| `commentCount`
- `sortOrder`: `asc` \| `desc`
- `page`: positive integer (default `1`)
- `limit`: `1–100` (default `10`)

Example:
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5001/api/issues?status=open&priority=critical&sortBy=priority&sortOrder=desc&page=1&limit=10"
```

---

### 4. Comments

| Method | Path | RBAC | Description |
| --- | --- | --- | --- |
| `GET` | `/api/issues/:issueId/comments` | All authenticated | Paginated chronological comments for an issue |
| `POST` | `/api/issues/:issueId/comments` | All authenticated | `{ body }` — increments `commentCount` & logs `comment_added` |
| `PATCH` | `/api/comments/:commentId` | Author or `admin` | `{ body }` — sets `isEdited: true`, `editedAt` |
| `DELETE` | `/api/comments/:commentId` | Author or `admin` | Deletes comment & decrements `commentCount` |

---

### 5. Activities

| Method | Path | RBAC | Description |
| --- | --- | --- | --- |
| `GET` | `/api/activities` | All authenticated | Global paginated audit log (filters: `action`, `actor`, `issueId`, `page`, `limit`) |
| `GET` | `/api/issues/:issueId/activities` | All authenticated | Paginated timeline for a single issue |

---

### 6. Team Management (`/api/users`)

| Method | Path | RBAC | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users` | All authenticated | Paginated directory with `openAssignedCount` and `reportedCount` (filters: `search`, `role`, `isActive`) |
| `GET` | `/api/users/assignable` | All authenticated | Lightweight active user list for assignee dropdowns |
| `GET` | `/api/users/:id` | All authenticated | Individual member summary |
| `PATCH` | `/api/users/:id/role` | `admin` | `{ role }` — blocks demoting the last active `admin` |
| `PATCH` | `/api/users/:id/status` | `admin` | `{ isActive: boolean }` — blocks self-deactivation & last active `admin` |

---

### 7. Dashboard Analytics (`/api/analytics`)

#### `GET /api/analytics/summary`
Returns live MongoDB aggregation metrics:
- `totals`: `total`, `open`, `inProgress`, `resolved`, `criticalOpen`, `unassigned`, `avgResolutionHours`
- `breakdowns`: `status[]`, `priority[]`, `type[]`
- `trend`: 14-day UTC series `{ date, created, resolved }[]`
- `workload`: top 6 active assignees sorted by `openCount`
- `recentActivities`: 8 most recent audit entries with populated actor & issue
