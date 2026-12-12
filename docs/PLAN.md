# HireFlow: Full Feature Plan

Multi-company **Job Portal + Applicant Tracking System (ATS)**.
Candidate job khuje apply kore, company hiring process manage kore.

## 1. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Redux Toolkit (RTK Query) |
| Backend | Node.js, Express, TypeScript, Zod |
| Database | MongoDB Atlas, Mongoose |
| Auth | JWT (access + refresh, httpOnly cookie), Google login |
| File, Email | Cloudinary, Multer, Nodemailer |
| Real-time, Queue | Socket.io, Redis, BullMQ |
| Test, Deploy | Jest, Supertest, Playwright, Docker, GitHub Actions, Vercel, Render |

## 2. User Roles

**Platform role** (`users.role`): `CANDIDATE`, `EMPLOYER`, `SUPER_ADMIN`
**Company role** (`memberships.role`): `OWNER`, `RECRUITER`

Existing `Role` enum ei onujayi update korte hobe.

## 3. Features

Priority: **P1** = obosshoi (MVP), **P2** = job er jonno strong, **P3** = bonus

### Auth o Account
- P1: Register, login, logout, refresh token
- P1: Email OTP verification, forgot/reset password, change password
- P1: Role-based route protection, profile update, avatar upload
- P2: Google login, login rate limit, sob device theke logout

### Candidate
- P1: Profile (skills, experience, education), CV upload (PDF)
- P1: Job search, filter, pagination, job details
- P1: Apply, withdraw, application status tracking
- P2: Saved jobs, job alert email, profile completion meter

### Company o Recruiter
- P1: Company profile create, admin verification
- P1: Job create, edit, publish, close
- P1: Applicant list, CV view, status change
- P2: Drag-and-drop pipeline: Applied → Screening → Interview → Offer → Hired / Rejected
- P2: Team member invite, notes on applicant, interview schedule
- P2: Analytics: job view, application count, conversion

### Admin
- P1: Company approve/reject, user block/unblock
- P2: Job moderation, platform dashboard, audit log

### Real-time o Pro
- P2: In-app notification, email notification (queue diye)
- P2: Recruiter-candidate chat
- P3: AI CV-job match score ar missing skill suggestion
- P3: Subscription (Stripe test mode ba SSLCommerz sandbox), plan onujayi job post limit

AI score shudhu suggestion hobe. Eta diye kauke auto reject kora jabe na.

## 4. Folder Architecture

```
hireflow/
├── client/src/
│   ├── app/            # (public), (auth), candidate, employer, admin
│   ├── components/     # ui, shared
│   ├── features/       # auth, jobs, applications, company, chat
│   ├── lib/            # api client, utils
│   ├── store/          # Redux
│   └── types/
└── server/src/
    ├── app/
    │   ├── config/  middleware/  errorHelpers/  utility/  routes/
    │   └── modules/
    │       └── auth/ users/ companies/ jobs/ applications/
    │           interviews/ notifications/ messages/ payments/
    ├── app.ts
    └── server.ts
```

Prottek module: `interface → model → validation → service → controller → route`

## 5. Database Collections

| Collection | Main fields | Index |
|---|---|---|
| users | name, email, password, role, accountStatus | email (unique) |
| candidateProfiles | userId, skills, experience, education, resumeUrl | userId (unique) |
| companies | name, slug, logo, ownerId, verifyStatus | slug (unique) |
| memberships | companyId, userId, role | companyId + userId (unique) |
| jobs | companyId, title, description, skills, type, location, salary, status, deadline | status + createdAt, text search |
| applications | jobId, candidateId, resumeUrl, stage, history | jobId + candidateId (unique) |
| savedJobs | userId, jobId | userId + jobId (unique) |
| interviews | applicationId, time, link, status | applicationId |
| messages | applicationId, senderId, text, readAt | applicationId + createdAt |
| notifications | userId, type, text, isRead | userId + createdAt |
| subscriptions | companyId, plan, status, expiresAt | companyId |
| otps | email, otp, resetTokenHash, expAt | expAt (TTL) |

## 6. API (base: `/api/v1`)

| Module | Endpoints |
|---|---|
| auth | `POST /auth/login`, `/logout`, `/refresh-token`, `/change-password`, `/send-otp`, `/otp-verified`, `/password-reset` |
| user | `POST /user/register`, `GET /user/getme`, `PATCH /user/update-profile` |
| companies | `POST /companies`, `GET /companies/:slug`, `PATCH /companies/:id`, `POST /companies/:id/members` |
| jobs | `GET /jobs`, `GET /jobs/:id`, `POST /jobs`, `PATCH /jobs/:id` |
| applications | `POST /jobs/:id/apply`, `GET /applications/me`, `GET /jobs/:id/applications`, `PATCH /applications/:id/stage` |
| admin | `PATCH /admin/companies/:id/verify`, `PATCH /admin/users/:id/status` |

## 7. Roadmap (10-12 week)

### Phase 0: Foundation fix (week 1)
- [☑️] Password reset one-time token
- [☑️] Login ar OTP rate limit, OTP attempt limit
- [☑️] Response theke password hash bad
- [☑️] Admin password `.env` e
- [☑️] Upload er age auth check
- [☑️] Request body log bondho
- [☑️] Refresh token route, logout cookie fix
- [☑️] Email sob jaygay lowercase

### Phase 1: Auth UI (week 2)
- [☑️] Redux ar API client setup
- [☑️] Register, login, OTP, reset page
- [☑️] Protected route, role onujayi dashboard

### Phase 2: Company o Job (week 3-4)
- [☑️] Company, membership, admin verification
- [☑️] Job CRUD, search, filter, pagination

### Phase 3: Application (week 5-6)
- [☑️] Candidate profile, CV upload
- [☑️] Apply, tracking, hiring pipeline

### Phase 4: Real-time (week 7-8)
- [☑️] Notification, email queue, chat, interview schedule

### Phase 5: Pro (week 9-10)
- [☑️] Analytics, AI match score, payment

### Phase 6: Production (week 11-12)
- [☑️] Test, Docker, CI/CD, deploy, README

**Week 6 er sheshe MVP deploy kore job e apply shuru korun.**

## 8. Security Checklist
- `.env` kokhono Git e jabe na
- Sob input Zod diye validate
- Role er sathe ownership check: ek company onno company r data dekhbe na
- Helmet, CORS allowlist, rate limit
- CV upload e file type ar size limit, CV private access
- Cookie based auth e CSRF protection
- Notun package ba onner code add korar age check

## 9. Prottek Feature er "Done" mane
- API kaj kore, validation ar permission check ache
- UI te loading, error, empty state ache
- Mobile e thik dekhay
- Test pass, code nije bujhechen, commit kora

## 10. Portfolio Checklist
- [ ] Live demo link ar demo login (shudhu sample data)
- [ ] README: screenshot, architecture diagram, setup guide
- [ ] API documentation
- [ ] 2-3 minute demo video
