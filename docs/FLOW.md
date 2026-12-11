# HireFlow: Page o User Flow

## 1. Public pages (login lagbe na)
| Page | Route | Kaj |
|---|---|---|
| Home | `/` | Hero, job search box, featured job, top company |
| Job list | `/jobs` | Search, filter, pagination |
| Job details | `/jobs/[id]` | Description, Apply button |
| Company | `/companies/[slug]` | Profile, open job |
| Login / Register | `/login`, `/register` | Register e role choose: Candidate ba Employer |
| OTP | `/verify-otp` | Email verify |
| Forgot / Reset | `/forgot-password`, `/reset-password` | Password reset (resetToken diye) |

## 2. Candidate journey
1. Register (Candidate) -> OTP verify -> login
2. Profile complete kore CV upload (`/candidate/profile`)
3. `/jobs` e search ar filter -> job details
4. Apply (login na thakle login e pathabe, tarpor ei job e fire asbe)
5. `/candidate/applications` e status dekhbe
6. Notification ar chat (Phase 4)

| Page | Route |
|---|---|
| Dashboard | `/candidate` |
| Profile o CV | `/candidate/profile` |
| My applications | `/candidate/applications` |
| Saved jobs | `/candidate/saved` |

## 3. Employer journey
1. Register (Employer) -> OTP verify -> login
2. Company create (`/employer/company`); admin approve na korle job publish hobe na
3. Job create -> publish (`/employer/jobs/new`)
4. Applicant list -> CV dekhbe -> stage bodlabe
5. Pipeline board (drag-and-drop), interview schedule, chat

| Page | Route |
|---|---|
| Dashboard | `/employer` |
| Company profile | `/employer/company` |
| My jobs | `/employer/jobs` |
| Applicants | `/employer/jobs/[id]/applicants` |
| Pipeline | `/employer/jobs/[id]/pipeline` |
| Team | `/employer/team` |
| Analytics | `/employer/analytics` |

## 4. Admin journey
| Page | Route |
|---|---|
| Dashboard | `/admin` |
| Company verification | `/admin/companies` |
| Users (block/unblock) | `/admin/users` |
| Jobs moderation | `/admin/jobs` |
| Analytics | `/admin/analytics` |

## 5. Access rules
| Route | Kara dekhte pabe |
|---|---|
| `/candidate/*` | Shudhu CANDIDATE |
| `/employer/*` | Shudhu EMPLOYER |
| `/admin/*` | Shudhu SUPER_ADMIN |
| Login kora user `/login` e gele | Nijer dashboard e redirect |
| Onno role er page e gele | 403 page |

## 6. Status flow
- Company: PENDING -> APPROVED / REJECTED
- Job: DRAFT -> PUBLISHED -> CLOSED
- Application: APPLIED -> SCREENING -> INTERVIEW -> OFFER -> HIRED / REJECTED (candidate WITHDRAWN o korte pare)

## 7. Frontend rules
- Mobile first, sob page responsive
- Prottek page e loading, error, empty state
- shadcn/ui, ekta consistent theme
- Form validation (Zod) ar toast message
