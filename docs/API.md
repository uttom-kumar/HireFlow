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
| PATCH | `/user/update-profile` | Login | name, username, phone, bio; files: avatar, coverImage (multipart, image only, max 2MB) | role, status, email bodlano jabe na; purono image Cloudinary ID diye delete hoy |
| DELETE | `/user/avatar` | Login | | nijer profile image Cloudinary ID diye delete kore |

## 2. Companies (Phase 2)
| Method | Path | Access | Body / Query | Note |
|---|---|---|---|---|
| POST | `/companies` | EMPLOYER | name, website?, industry?, size?, location?, about?; logo (file) | ekjon employer ekta company. Creator = OWNER, verifyStatus = PENDING |
| GET | `/companies/me` | EMPLOYER | | nijer company + verifyStatus + `myRole` (OWNER / RECRUITER) |
| PATCH | `/companies/:id` | OWNER | same fields | onno company hole 403 |
| GET | `/companies/:slug` | Public | | shudhu APPROVED company, sathe `openJobCount` o `openJobs` (max 20, newest, PUBLISHED + deadline future, salary sanitized, `CANDIDATE` hole `isSaved`; private field chara) |
| GET | `/companies` | Public | page, limit, search | shudhu APPROVED |
| GET | `/companies/me/members` | EMPLOYER (member) | | nijer company r team member list |
| POST | `/companies/:id/members` | OWNER | email, role=RECRUITER | shudhu EMPLOYER account invite kora jabe; status = INVITED |
| DELETE | `/companies/:id/members/:memberId` | OWNER | | invite revoke ba recruiter remove (owner nije noy) |
| GET | `/companies/invitations/me` | EMPLOYER | | nijer pending (`INVITED`) company invitations |
| PATCH | `/companies/invitations/:id/respond` | EMPLOYER | action: ACCEPT / DECLINE | ACCEPT korle `ACTIVE` + `joinedAt`; DECLINE korle delete |

## 3. Jobs (Phase 2)
| Method | Path | Access | Body / Query | Note |
|---|---|---|---|---|
| POST | `/jobs` | EMPLOYER (member) | title, description, skills[], type, workMode, location, salary {min,max,currency,hidden}, experienceLevel, openings, deadline | status = DRAFT |
| GET | `/jobs` | Public | page, limit, search, type, workMode, location, skills, salaryMin, sort (newest / salary) | shudhu PUBLISHED, deadline pass hoyni (`CANDIDATE` token thakle `isSaved`) |
| GET | `/jobs/:id` | Public | | PUBLISHED hole viewCount +1 (unique per device). DRAFT shudhu nijer company dekhbe. Token thakle `hasApplied` (WITHDRAWN soho) o `applicationStage` dey; `CANDIDATE` hole `isSaved` |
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
| GET | `/admin/jobs` | SUPER_ADMIN | page, limit, status, moderationStatus (ACTIVE / HIDDEN), search |
| PATCH | `/admin/jobs/:id/moderate` | SUPER_ADMIN | moderationStatus: ACTIVE / HIDDEN, moderationReason? (HIDDEN e dorkar) |

## 5. Candidate profile (Phase 3)
| Method | Path | Access | Body | Note |
|---|---|---|---|---|
| GET | `/candidate/profile` | CANDIDATE | | nijer profile, na thakle khali |
| PUT | `/candidate/profile` | CANDIDATE | headline, summary, skills[], experience[], education[], location, expectedSalary, links | upsert |
| POST | `/candidate/resume` | CANDIDATE | file: resume (multipart) | PDF only, max 5MB, purono CV replace |
| GET | `/candidate/resume` | CANDIDATE | | nijer CV er short-lived signed link |
| DELETE | `/candidate/resume` | CANDIDATE | | profile theke CV clear ar unused hole Cloudinary ID diye delete |

## 6. Applications (Phase 3)
| Method | Path | Access | Body / Query | Note |
|---|---|---|---|---|
| POST | `/jobs/:id/apply` | CANDIDATE | coverLetter? (max 1000) | CV na thakle 400. PUBLISHED job, deadline age. Duplicate hole 409. CV snapshot save hoy |
| GET | `/applications/me` | CANDIDATE | page, limit, stage | nijer application, sathe job + company |
| PATCH | `/applications/:id/withdraw` | CANDIDATE (owner) | | shudhu HIRED/REJECTED na hole |
| GET | `/jobs/:id/applications` | Company member | page, limit, stage | shudhu nijer company r job |
| GET | `/applications/:id` | Candidate (owner) / company member | | details + history (+ company member hole `notes` o `candidateProfile`, CV private) |
| PATCH | `/applications/:id/stage` | Company member | stage, note? | allowed transition niche |
| POST | `/applications/:id/notes` | Company member | text | candidate dekhbe na |
| GET | `/applications/:id/resume` | Company member / owner candidate | | signed link, public na |
| GET | `/saved-jobs` | CANDIDATE | page, limit | DRAFT bad, salary sanitized, company private field chara |
| POST | `/saved-jobs/:jobId` | CANDIDATE | | duplicate hole 409 |
| DELETE | `/saved-jobs/:jobId` | CANDIDATE | | |

## 7. Notifications (Phase 4)
| Method | Path | Access | Body / Query | Note |
|---|---|---|---|---|
| GET | `/notifications` | Login | page, limit, isRead? (`true`/`false`) | nijer notifications list, newest first |
| GET | `/notifications/unread-count` | Login | | `{ unreadCount }` |
| PATCH | `/notifications/read-all` | Login | | nijer sob unread notifications read kore |
| PATCH | `/notifications/:id/read` | Login (owner) | | onno user er hole 403 |

## 8. Interviews (Phase 4)
| Method | Path | Access | Body / Query | Note |
|---|---|---|---|---|
| POST | `/applications/:id/interviews` | EMPLOYER (company member) | scheduledAt (future), mode (ONLINE/ONSITE), link?, location?, note? | shudhu `INTERVIEW` stage e; link shudhu http/https; candidate ke notification |
| GET | `/applications/:id/interviews` | CANDIDATE (owner) / EMPLOYER (company member) | | onno user/company hole 403 |
| GET | `/interviews/me` | CANDIDATE | upcoming? (`true`), status? | nijer upcoming/all interviews |
| PATCH | `/interviews/:id` | EMPLOYER (company member) | scheduledAt?, mode?, link?, location?, note? | shudhu `SCHEDULED` interview reschedule; candidate ke notification |
| PATCH | `/interviews/:id/status` | EMPLOYER (company member) | status: DONE / CANCELLED, note? | `CANCELLED` hole candidate ke notification |

## 9. Analytics (Phase 5A)
| Method | Path | Access | Body / Query | Note |
|---|---|---|---|---|
| GET | `/analytics/employer` | EMPLOYER (company member) | days? (`7` / `30` / `90`, default `30`), sort? (`applications` / `views` / `conversion`), page?, limit? | company-scoped aggregation: overview, funnel (`history.stage` theke), outcomes (`rejected`/`withdrawn`), `applicationsOverTime`, `jobPerformance` + `jobsMeta` |
| GET | `/analytics/admin/overview` | SUPER_ADMIN | days? (`7` / `30` / `90`, default `30`) ba range? (`7d`/`30d`/`90d`) | platform totals: `users` (byRole, byStatus), `companies` (byStatus), `jobs` (byStatus + byModeration `ACTIVE`/`HIDDEN`), `applications.total`, zero-filled `applicationsOverTime` |

### Stage transition
APPLIED -> SCREENING / REJECTED
SCREENING -> INTERVIEW / REJECTED
INTERVIEW -> OFFER / REJECTED
OFFER -> HIRED / REJECTED
HIRED, REJECTED, WITHDRAWN -> (shesh, bodlano jabe na)
Je transition list e nei, 400. Prottek change `history` e `{stage, by, note, at}` hishebe jabe.

## Common rules
- Validation Zod diye, error format uporer moto
- List API sob jaygay `page` (default 1), `limit` (default 10, max 50)
- Search/filter value sanitize korbe (regex injection ar NoSQL operator block)
- Permission check: role + ownership (companyId)


8. Analytics (Phase 5A)
Method	Path	Access	Query	Response
GET	/analytics/company/overview	Company member (OWNER, RECRUITER)	range = 7d / 30d / 90d (default 30d)	totals, applicationsOverTime, funnel, rates
GET	/analytics/company/jobs	Company member	range, page, limit, sort (applications / views / conversion / newest)	job wise table
GET	/analytics/admin/overview	SUPER_ADMIN	range	platform totals (users by role, companies by status, jobs by status, applicationsOverTime)

/analytics/company/overview response:

json
{
  "range": "30d",
  "totals": { "jobs": 0, "publishedJobs": 0, "views": 0, "applications": 0, "interviews": 0, "hired": 0 },
  "applicationsOverTime": [{ "date": "2026-12-01", "count": 0 }],
  "funnel": [{ "stage": "APPLIED", "count": 0 }, { "stage": "SCREENING", "count": 0 }],
  "rates": { "viewToApply": 0, "applyToInterview": 0, "applyToHired": 0 }
}

/analytics/company/jobs row: { jobId, title, status, views, applications, conversion, stageCounts }.

Rules:

Sob query nijer companyId diye scope, client theke companyId nibe na (membership theke)
Funnel history theke: ekta application jodi SCREENING e giye pore REJECTED hoy, tobe SCREENING count e dhorbe (shudhu current stage dhorle bhul). REJECTED/WITHDRAWN funnel e na, alada number
Rate: 0 bhag korle 0 return, NaN/Infinity na
applicationsOverTime: khali din o 0 diye bhorbe, date UTC (ba Asia/Dhaka, ekta ke fixed rakho)
Aggregation e index use korbe, response cache chara 1-2 second er moddhe
Common rules
Validation Zod diye, error format uporer moto
List API sob jaygay page (default 1), limit (default 10, max 50)
Search/filter value sanitize korbe (regex injection ar NoSQL operator block)
Permission check: role + ownership (companyId)

9. Match score (Phase 5B)
Method	Path	Access	Response
GET	/jobs/:id/match	CANDIDATE	{ score, matchedSkills, missingSkills, breakdown }. Profile na thakle / job e skill na thakle score: null + message
(existing) POST	/jobs/:id/apply	CANDIDATE	apply er somoy score save hoy (matchScore, matchDetails)
(existing) GET	/jobs/:id/applications	Company member	prottek application e matchScore, matchDetails; query sort=matchScore add

Score formula (v1, rule-based, version = 1):

Skills: 75 point = (matched job skills / total job skills) x 75
Experience: 25 point, candidate er total years (profile er experience date theke) vs job er experienceLevel. Meet kore = 25, ek step kom = 12, tar kom = 0
Score 0-100, integer. Job e skill na thakle score null (0 na)
Skill normalize: lowercase, trim, choto alias map (js=javascript, reactjs/react.js=react, node/nodejs/node.js, ts=typescript, mongo=mongodb)
Location, nam, lingo, college, photo, salary score e use hobe na (bias ar fairness)

Rules:

Score shudhu suggestion. Kono application auto reject/hide/filter hobe na. UI te "Suggestion only" label
Apply er somoy snapshot, pore profile bodlale purono score bodlay na
Candidate nijer score dekhte pare (/jobs/:id/match), onno candidate er na
Recruiter shudhu nijer company r applicant er score dekhe
Common rules
Validation Zod diye, error format uporer moto
List API sob jaygay page (default 1), limit (default 10, max 50)
Search/filter value sanitize korbe (regex injection ar NoSQL operator block)
Permission check: role + ownership (companyId)