# HireFlow: API Contract

Base URL: `/api/v1`
Auth: httpOnly cookie (`accessToken`, `refreshToken`). Frontend e `credentials: "include"`.

## Response format
Success:
```json
{ "success": true, "message": "...", "data": {}, "meta": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 } }
```
`meta` shudhu list API te.
Error:
```json
{ "success": false, "message": "...", "errorSources": [{ "path": "email", "message": "..." }] }
```
Status code: 200 OK, 201 Created, 400 Bad request/validation, 401 Login nei, 403 Permission nei, 404 Not found, 409 Conflict, 429 Too many requests.

## 1. Auth (existing, Phase 0-1)
| Method | Path | Access | Body | Note |
|---|---|---|---|---|
| POST | `/user/register` | Public | name, username, email, password, phone?, role (CANDIDATE / EMPLOYER) | SUPER_ADMIN dile 400/403 |
| POST | `/auth/login` | Public | email, password | cookie set hoy, rate limited |
| POST | `/auth/logout` | Any | none | cookie clear |
| POST | `/auth/refresh-token` | Cookie | none | notun access token |
| POST | `/auth/send-otp` | Public | email | rate limited |
| POST | `/auth/otp-verified` | Public | email, otp | response: `{ resetToken }` |
| POST | `/auth/password-reset` | Public | email, resetToken, newPassword, confirmPassword | token ekbar use |
| POST | `/auth/change-password` | Login | oldPassword, newPassword | |
| GET | `/user/getme` | Login | | password hash thakbe na |
| PATCH | `/user/update-profile` | Login | name, username, phone, bio; files: avatar, coverImage (multipart) | role, status, email bodlano jabe na |

## 2. Companies (Phase 2)
| Method | Path | Access | Body / Query | Note |
|---|---|---|---|---|
| POST | `/companies` | EMPLOYER | name, website?, industry?, size?, location?, about?; logo (file) | ekjon employer ekta company. Creator = OWNER, verifyStatus = PENDING |
| GET | `/companies/me` | EMPLOYER | | nijer company + verifyStatus |
| PATCH | `/companies/:id` | OWNER | same fields | onno company hole 403 |
| GET | `/companies/:slug` | Public | | shudhu APPROVED company, sathe open job count |
| GET | `/companies` | Public | page, limit, search | shudhu APPROVED |
| POST | `/companies/:id/members` | OWNER | email, role=RECRUITER | Phase 4 e |

## 3. Jobs (Phase 2)
| Method | Path | Access | Body / Query | Note |
|---|---|---|---|---|
| POST | `/jobs` | EMPLOYER (member) | title, description, skills[], type, workMode, location, salary {min,max,currency,hidden}, experienceLevel, openings, deadline | status = DRAFT |
| GET | `/jobs` | Public | page, limit, search, type, workMode, location, skills, salaryMin, sort (newest / salary) | shudhu PUBLISHED, deadline pass hoyni |
| GET | `/jobs/:id` | Public | | PUBLISHED hole viewCount +1. DRAFT shudhu nijer company dekhbe |
| PATCH | `/jobs/:id` | Company member | job fields | |
| PATCH | `/jobs/:id/status` | Company member | status: PUBLISHED / CLOSED | PUBLISHED shudhu APPROVED company te |
| DELETE | `/jobs/:id` | OWNER | | shudhu DRAFT, application thakle 409 |
| GET | `/jobs/company/me` | EMPLOYER | page, limit, status | nijer company r sob job |

## 4. Admin (Phase 2)
| Method | Path | Access | Body / Query |
|---|---|---|---|
| GET | `/admin/companies` | SUPER_ADMIN | page, limit, verifyStatus |
| PATCH | `/admin/companies/:id/verify` | SUPER_ADMIN | status: APPROVED / REJECTED, rejectReason? (REJECTED e dorkar) |
| GET | `/admin/users` | SUPER_ADMIN | page, limit, role, search |
| PATCH | `/admin/users/:id/status` | SUPER_ADMIN | accountStatus: ACTIVE / BLOCKED |

## 5. Applications (Phase 3, pore details)
`POST /jobs/:id/apply`, `GET /applications/me`, `GET /jobs/:id/applications`, `PATCH /applications/:id/stage`, `PATCH /applications/:id/withdraw`

## Common rules
- Validation Zod diye, error format uporer moto
- List API sob jaygay `page` (default 1), `limit` (default 10, max 50)
- Search/filter value sanitize korbe (regex injection ar NoSQL operator block)
- Permission check: role + ownership (companyId)
