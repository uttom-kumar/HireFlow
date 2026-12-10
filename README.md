# HireFlow — Multi-Company Job Portal & Applicant Tracking System (ATS)

A full-stack multi-company job portal and Applicant Tracking System where candidates discover jobs and track applications, employers manage company profiles and drag-and-drop hiring pipelines, and administrators moderate companies and users.

**Live Demo:** `<LIVE_URL>`

---

## Demo Accounts

> **Note:** An admin (`SUPER_ADMIN`) demo account is intentionally omitted for security.

| Role | Email | Password |
|---|---|---|
| Candidate | `candidate@example.com` | `<CANDIDATE_DEMO_PASSWORD>` |
| Employer | `employer@example.com` | `<EMPLOYER_DEMO_PASSWORD>` |

---

## Key Features

### Public
- Browse, search, filter (job type, work mode, location, skills, minimum salary), and sort (`newest` / `salary`) published jobs with URL-synced query parameters and pagination (`/jobs`)
- View full job details with unique-per-device view tracking and application status awareness (`/jobs/[id]`)
- View approved company public profiles and their active open roles (`/companies/[slug]`)
- Featured latest jobs and top approved companies on the landing page (`/`)

### Authentication & Account
- Email/password registration (`CANDIDATE` or `EMPLOYER`), login, logout, and silent access-token refresh via `httpOnly` cookies
- Email OTP verification, forgot-password / one-time token password reset, and authenticated password change
- Role-based route guards and workspace layouts (`/candidate`, `/employer`, `/admin`)

### Candidate (`/candidate`)
- Structured profile builder (headline, summary, skills tags, experience, education, location, expected salary, external links) with live profile completion meter (`/candidate/profile`)
- Private PDF resume upload (max 5 MB) with short-lived signed URL preview
- Apply to published jobs with optional cover letter, track application stage history timeline, and withdraw active applications (`/candidate/applications`)
- Save and unsave jobs with optimistic UI updates (`/candidate/saved`)

### Employer (`/employer`)
- Create and update company profile with logo upload (max 2 MB) and live admin verification status (`PENDING`, `APPROVED`, `REJECTED` with rejection reason) (`/employer/company`)
- Full job lifecycle management: create `DRAFT`, edit, `PUBLISHED` (requires `APPROVED` company & future deadline), `CLOSED`, or delete unapplied drafts (`/employer/jobs`, `/employer/jobs/new`, `/employer/jobs/[id]/edit`)
- Applicant review workspace with candidate profile details, cover letter, private CV signed link, private recruiter notes, and validated stage transitions (`/employer/jobs/[id]/applicants`)
- Interactive drag-and-drop Kanban hiring pipeline (`APPLIED → SCREENING → INTERVIEW → OFFER → HIRED / REJECTED`) with keyboard/touch support (`/employer/jobs/[id]/pipeline`)

### Admin (`/admin`)
- Platform administration dashboard (`/admin`)
- Company verification queue: filter by verification status, approve companies, or reject with a required reason (`/admin/companies`)
- User management: search/filter accounts and toggle `ACTIVE` / `BLOCKED` status (`/admin/users`)

---

## Tech Stack

### Frontend (`client/package.json`)
- **Framework:** Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`, TypeScript `^5`
- **Styling & UI:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), shadcn `^4.24.1` (`@base-ui/react` `^1.9.0`), Lucide React `^1.89.0`, Sonner `^2.0.8`
- **State & Data Fetching:** Redux Toolkit `^2.16.0` (RTK Query), React Redux `^9.3.1`
- **Forms & Validation:** React Hook Form `^7.93.0`, Zod `^4.6.7`, `@hookform/resolvers` `^7.0.12`
- **Drag & Drop:** `@dnd-kit/core` `^6.3.1`, `@dnd-kit/utilities` `^3.2.2`

### Backend (`server/package.json`)
- **Runtime & Framework:** Node.js, Express `^5.2.1`, TypeScript `^7.0.2`
- **Database & ODM:** MongoDB, Mongoose `^9.9.1`
- **Validation & Security:** Zod `^4.4.3`, `jsonwebtoken` `^9.0.3`, `bcryptjs` `^3.0.3`, `cookie-parser` `^1.4.7`, `cors` `^2.8.6`, `express-rate-limit` `^8.7.5`
- **File Storage & Email:** Cloudinary `^1.41.3`, Multer `^2.2.0` (`multer-storage-cloudinary` `^4.0.0`), Nodemailer `^9.0.5`

---

## Architecture

### Folder Structure

```text
hireflow/
├── client/
│   ├── next.config.ts            # Next.js config & optional /api/v1 rewrite proxy
│   └── src/
│       ├── app/                  # App Router pages: (public), (auth), candidate, employer, admin
│       ├── components/           # layout/, shared/, ui/ (shadcn components)
│       ├── features/             # Domain RTK Query APIs & feature components
│       │   ├── admin/
│       │   ├── applications/
│       │   ├── auth/
│       │   ├── candidate/
│       │   ├── company/
│       │   └── jobs/
│       ├── hooks/                # Custom React hooks
│       ├── lib/                  # RTK Query baseQueryWithReauth & utilities
│       ├── store/                # Redux store & typed hooks
│       └── types/                # Shared TypeScript interfaces
├── server/
│   └── src/
│       ├── app.ts                # Express app, CORS, cookies, global error & 404 handlers
│       ├── server.ts             # MongoDB connection, admin seeding, HTTP server bootstrap
│       └── app/
│           ├── config/           # env.ts, cloudinary.config.ts, multer.config.ts
│           ├── errorHelpers/     # AppError, Mongoose, and Zod error formatters
│           ├── interfaces/       # Express Request augmentation & error types
│           ├── middleware/       # checkAuth, optionalAuth, rateLimiter, validateRequest, globalErrorHandler
│           ├── modules/          # interface -> model -> validation -> service -> controller -> route
│           │   ├── admin/
│           │   ├── applications/
│           │   ├── auth/
│           │   ├── candidates/
│           │   ├── companies/
│           │   ├── jobs/
│           │   └── users/
│           ├── routes/           # Central /api/v1 router
│           └── utility/          # ApiResponse, CatchAsyncHandler, jwt, setCookie, queryHelper, EmailSend
└── docs/                         # PLAN.md, API.md, DATABASE.md, FLOW.md, FEATURES.md, UI-GUIDELINES.md
```

### Request Flow

```text
Client (RTK Query + credentials: "include")
  │
  ▼
Express Router (/api/v1/*)
  │
  ├──► rateLimiter (login, OTP send/verify routes)
  ├──► checkAuth / optionalAuth (JWT verification & user status check)
  ├──► multer (optional file upload validation)
  ├──► validateRequest (Zod schema validation)
  │
  ▼
Controller (catchAsyncHandler)
  │
  ▼
Service (business rules, ownership checks, sanitized queries)
  │
  ▼
Mongoose Model (MongoDB) ──► Standardized JSON Response (sendResponse / globalErrorHandler)
```

---

## Security Highlights

- **JWT `httpOnly` Cookie Auth & Refresh Flow:** `accessToken` and `refreshToken` are stored in `httpOnly` cookies (`secure: true`, `sameSite: "none"` in production) with silent refresh handling in `baseQueryWithReauth`.
- **Rate Limiting & Brute-Force Protection:** `express-rate-limit` guards login (`10` req / 15 min), OTP send (`5` req / 15 min), and OTP verification (`10` req / 15 min), alongside per-OTP failed attempt limits.
- **One-Time Password Reset Tokens:** Verified OTPs issue a `crypto.randomBytes(32)` token stored as a hash and atomically consumed (`findOneAndDelete`) on password reset.
- **Private CV Storage & Signed Access:** Candidate resumes must pass PDF MIME and `%PDF-` magic-byte checks (max 5 MB), are stored privately on Cloudinary, and are served exclusively via short-lived (300 s) signed URLs to authorized candidates or hiring company members.
- **Role & Ownership Enforcement:** Every protected endpoint validates platform role (`checkAuth`), enforces company ownership (`companyId`), prevents admins from blocking themselves, and strips password hashes from API responses.
- **Input Validation & Query Sanitization:** Request payloads are validated with Zod (`validateRequest`), and search/filter queries are sanitized against regex injection and NoSQL operators (`queryHelper`).

---

## Local Setup

### Prerequisites
- Node.js 20+ and npm
- MongoDB Atlas (or local MongoDB instance)
- Cloudinary account (for company logos & private PDF resumes)
- SMTP credentials (for OTP emails via Nodemailer)

### 1. Clone the repository

```bash
git clone <REPO_URL>
cd hireflow
```

### 2. Backend Setup (`server/`)

```bash
cd server
npm install
```

Create `server/.env` from `server/.env.example` (variables defined in `server/src/app/config/env.ts`):

```env
PORT=
DB_URI=
NODE_ENV=
FRONTEND_URL=
JWT_ACCESS_SECRET=
JWT_ACCESS_EXPIRES=
JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRES=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
EMAIL_HOST=
EMAIL_PASS=
EMAIL_PORT=
EMAIL_SECURITY=
EMAIL_USER=
SUPER_ADMIN_EMAIL=
SUPER_ADMIN_PASSWORD=
```

Start the backend development server:

```bash
npm run dev
```

### 3. Frontend Setup (`client/`)

```bash
cd ../client
npm install
```

Create `client/.env` from `client/.env.example`:

```env
NEXT_PUBLIC_API_URL=
# Optional: set on Vercel when using NEXT_PUBLIC_API_URL=/api/v1 for same-origin proxy rewrites
BACKEND_URL=
```

Start the frontend development server:

```bash
npm run dev
```

---

## Run with Docker

> **Database Note:** The `mongo` service inside `docker-compose.yml` is strictly for **local development**. Production deployments use **MongoDB Atlas** via `DB_URI`.

### 1. Prepare environment files (never baked into images)

Copy the example templates and fill in your local values:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`docker-compose.yml` passes secrets at runtime using `env_file`. By default, the `server` container connects to the local `mongo` container (`mongodb://mongo:27017`). To test against another MongoDB URI (such as Atlas) from Compose, set `DOCKER_DB_URI` when starting.

### 2. Start all services (MongoDB + Server + Client)

```bash
docker compose up --build
```

Services start in health-checked dependency order (`mongo` → `server` → `client`):
- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:5000/api/v1`
- **Healthcheck:** `http://localhost:5000/health`
- **Local MongoDB:** `mongodb://localhost:27017`

To stop containers (`-v` also deletes local MongoDB volume data):

```bash
docker compose down
```

### 3. Build standalone production images (with MongoDB Atlas)

```bash
docker build -t hireflow-server ./server
docker build --build-arg NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1 -t hireflow-client ./client
```

---

## Available Scripts

### Server (`server/package.json`)
| Script | Command | Description |
|---|---|---|
| `dev` | `tsx watch src/server.ts` | Start backend in watch mode |
| `build` | `tsc` | Compile TypeScript to `dist/` |
| `start` | `node dist/server.js` | Run compiled production server |

### Client (`client/package.json`)
| Script | Command | Description |
|---|---|---|
| `dev` | `next dev` | Start Next.js development server |
| `build` | `next build` | Create production build |
| `start` | `next start` | Serve production build |
| `lint` | `eslint` | Run ESLint checks |

---

## API Overview

Base path: `/api/v1` (see [docs/API.md](docs/API.md) for full request/response schemas).

| Module | Endpoints | Access |
|---|---|---|
| **Auth** | `POST /auth/login`, `/logout`, `/refresh-token`, `/send-otp`, `/otp-verified`, `/password-reset`, `/change-password` | Public / Cookie / Authenticated |
| **Users** | `POST /user/register`, `GET /user/getme`, `PATCH /user/update-profile` | Public / Authenticated |
| **Companies** | `POST /companies`, `GET /companies/me`, `PATCH /companies/:id`, `GET /companies`, `GET /companies/:slug` | Employer / Owner / Public (`APPROVED` only) |
| **Jobs** | `POST /jobs`, `GET /jobs/company/me`, `GET /jobs`, `GET /jobs/:id`, `PATCH /jobs/:id`, `PATCH /jobs/:id/status`, `DELETE /jobs/:id` | Employer / Public (`PUBLISHED` only) |
| **Candidate** | `GET /candidate/profile`, `PUT /candidate/profile`, `POST /candidate/resume`, `GET /candidate/resume` | `CANDIDATE` |
| **Applications** | `POST /jobs/:id/apply`, `GET /applications/me`, `PATCH /applications/:id/withdraw`, `GET /jobs/:id/applications`, `GET /applications/:id`, `PATCH /applications/:id/stage`, `POST /applications/:id/notes`, `GET /applications/:id/resume` | `CANDIDATE` / Hiring Company Member |
| **Saved Jobs** | `GET /saved-jobs`, `POST /saved-jobs/:jobId`, `DELETE /saved-jobs/:jobId` | `CANDIDATE` |
| **Admin** | `GET /admin/companies`, `PATCH /admin/companies/:id/verify`, `GET /admin/users`, `PATCH /admin/users/:id/status` | `SUPER_ADMIN` |

---

## Screenshots

| Public Jobs & Filtering | Job Details & Apply Flow |
|---|---|
| `![Jobs Listing](<SCREENSHOT_JOBS_URL>)` | `![Job Details](<SCREENSHOT_JOB_DETAILS_URL>)` |

| Employer Kanban Hiring Pipeline | Candidate Profile & Applications |
|---|---|
| `![Kanban Pipeline](<SCREENSHOT_PIPELINE_URL>)` | `![Candidate Applications](<SCREENSHOT_CANDIDATE_URL>)` |

---

## Roadmap

Core MVP phases (**Phase 0 – Phase 3**) are implemented. Planned upcoming phases from `docs/PLAN.md`:

- **Phase 4 — Real-Time & Collaboration:** In-app notifications, background email queue, recruiter-candidate chat, interview scheduling, and company recruiter team invites
- **Phase 5 — Pro Features:** Employer hiring analytics, AI CV-job match score suggestions, and company subscription billing
- **Phase 6 — Production Hardening:** Automated unit/integration/E2E tests (Jest, Supertest, Playwright), Docker containerization, and CI/CD pipelines
