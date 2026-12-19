# CodeZero (Code0) Architecture & Security Audit — Evidence & Triage

## Run Metadata

| Field | Value |
| --- | --- |
| **Extension** | `frigga.code0` — CodeZero AI IDE `v2.3.5` (Visual Studio Code) |
| **Repository** | `bugtrack` (local checkout, unindexed mode) |
| **AI Provider / Model** | OpenRouter · `Auto (free)` |
| **Lead Agent** | `Code-Zero` (`asks first` / `Auto`) |
| **Delegated Specialist** | `security-reviewer` (2 background helper runs) |
| **Session Metrics** | `2m 32s` · `191k tokens` · `77 tools` (`46 of 50` daily free-model requests used) |
| **Outcome** | Full end-to-end architecture review + 13 ranked risk/follow-up findings |

> **Note:** On the final follow-up, OpenRouter temporarily returned a `400 DEGRADED function cannot be invoked` error on the free tier after the audit report had already printed. All findings below come directly from the completed output captured in the screenshots.

---

## Screenshots

### 1. CodeZero Running Parallel Security Audit (`security-reviewer`)
![CodeZero running architecture and security audit](codezero-evidence/codezero-audit-running.jpg)

### 2. CodeZero Completed Findings Table
![CodeZero completed findings table](codezero-evidence/codezero-audit-findings.jpg)

---

## Manual Engineering Triage of All 13 CodeZero Findings

Every finding returned by CodeZero was verified directly against the source code rather than accepted blindly:

| # | CodeZero Finding | Triage | Actual Verification & Action Taken |
| --- | --- | --- | --- |
| 1 | Committed JWT secret (`server/.env:4`) | **False Positive** | `server/.env` is ignored by `.gitignore` and verified untracked via `git ls-files server/.env` (empty output). Exists only locally. |
| 2 | No token revocation (7d JWT) | **Known Trade-off** | Acknowledged in `README.md`. Deactivated accounts are already blocked on every request via live DB lookup in `auth.js`; Redis denylist / refresh tokens noted as future work. |
| 3 | `localStorage` JWT storage (XSS risk) | **Known Trade-off** | Acknowledged in `README.md` alongside the `HttpOnly` refresh cookie migration path for higher-security production setups. |
| 4 | Missing CSRF protection | **Accepted / Low Risk** | API reads `Authorization: Bearer <token>` headers rather than cookies, so classic browser CSRF attacks cannot automatically attach credentials. |
| 5 | CSP missing `frame-ancestors`/`object-src` | **Confirmed & Fixed** | Added `baseUri: ["'self'"]`, `objectSrc: ["'none'"]`, and `frameAncestors: ["'none'"]` in `server/src/app.js`. |
| 6 | Prototype pollution via `sanitizeObjectKeys` | **Confirmed & Fixed** | Blocked `__proto__`, `constructor`, and `prototype` keys (plus `Buffer.isBuffer` guard) in `server/src/utils/sanitize.js`. Added regression test in `server/tests/security.test.js`. |
| 7 | Error details leak schema info | **Low Risk (Checked)** | Duplicate-key handler only extracts the single conflicting field name string (e.g., `email`), never exposing raw `keyPattern` objects or stack traces in production. |
| 8 | `commentCount` denormalization race | **Accepted Trade-off** | Uses atomic `$inc`; acceptable without multi-document transactions for standalone local MongoDB compatibility. |
| 9 | Issue create not transactional | **Accepted Trade-off** | Atomic `Counter.findByIdAndUpdate` avoids duplicate keys; MongoDB transactions require a replica set and are documented as a future improvement. |
| 10 | No index on `User.email` alone | **False Positive** | `email` in `server/src/models/User.js` sets `unique: true`, which automatically creates a unique `{ email: 1 }` B-tree index in MongoDB. |
| 11 | Role logic duplicated across server/client | **Accepted Trade-off** | Intentional defense-in-depth: client `permissions.js` only controls UI visibility while server `authorize.js` and controller ownership checks enforce security. |
| 12 | SPA fallback regex too permissive (`/apifoo`) | **False Positive** | Regex `/^\/(?!api(?:\/|$)).*/` already excludes `/api` and `/api/*` so API 404s reach `notFoundHandler`. `/apifoo` is a frontend route and correctly renders the React 404 page. |
| 13 | CORS origin callback throws plain `Error` | **Confirmed & Fixed** | Updated `server/src/app.js` to pass `ApiError.forbidden(..., 'CORS_BLOCKED')` so disallowed origins receive a clean `403` JSON envelope instead of `500`. Added test in `server/tests/security.test.js`. |

---

## Summary of Fixes Verified After CodeZero Audit

- `server/src/utils/sanitize.js` — blocks `__proto__`, `constructor`, `prototype`, and skips `Buffer` values.
- `server/src/app.js` — tightened Helmet production CSP (`baseUri`, `objectSrc`, `frameAncestors`) and returns `403 CORS_BLOCKED` for disallowed CORS origins.
- `server/tests/security.test.js` — added automated Jest + Supertest tests for both fixes.
