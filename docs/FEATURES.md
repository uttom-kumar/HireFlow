# HireFlow: Feature Rules o Acceptance Criteria

"Done" mane: sob criteria pass, UI te loading/error/empty state, mobile e thik, nije test kora.

## Phase 2A: Company
**Rules**
- EMPLOYER ekta-i company banate parbe
- Notun company PENDING thake, admin approve korle APPROVED
- Slug nam theke auto, duplicate hole `-2`, `-3`
- Logo: image only, max 2MB (Cloudinary)

**Acceptance**
- [ ] Employer company create form submit korle PENDING dekhay
- [ ] Dwitiyobar create korte gele error
- [ ] PENDING company r page public e dekha jay na (404)
- [ ] Onno company r company edit korte gele 403
- [ ] CANDIDATE `/employer/*` e gele 403 page
- [ ] Company profile e verifyStatus badge, REJECTED hole karon dekhay

## Phase 2B: Admin verification
**Rules**
- Shudhu SUPER_ADMIN approve/reject kore
- Reject e karon dite hobe
- User block korle login ar token duto-i bondho (checkAuth e ache)

**Acceptance**
- [ ] Admin list e PENDING company filter kora jay
- [ ] Approve korle company public hoy
- [ ] Reject e karon chara submit hoy na
- [ ] Block kora user login korte pare na
- [ ] Admin nijeke block korte pare na

## Phase 2C: Job
**Rules**
- Job DRAFT -> PUBLISHED -> CLOSED
- Publish shudhu APPROVED company, deadline future e
- Salary min <= max
- Deadline pass hole job list theke bad (CLOSED na korleo)
- Job e applicant thakle delete kora jabe na, shudhu close

**Acceptance**
- [ ] Employer job create kore DRAFT dekhe
- [ ] PENDING company te publish korte gele error
- [ ] Publish korle `/jobs` e dekhay, close korle dekhay na
- [ ] DRAFT job er URL public e 404
- [ ] Onno company r job edit korte gele 403
- [ ] Search (title/skill), filter (type, workMode, location, salary), sort kaj kore
- [ ] Pagination: page 2, last page, empty result thik
- [ ] Job details e company info ar Apply button (login na thakle login e pathay)
- [ ] `/jobs?search=` e special character dile crash kore na

## Phase 2D: Admin job moderation
**Rules**
- Shudhu SUPER_ADMIN job moderate (`ACTIVE` / `HIDDEN`) korbe
- `HIDDEN` korte gele `moderationReason` dite hobe
- `HIDDEN` job public `/jobs`, `/jobs/:id`, `/companies/:slug`, saved list, ar apply e dekha/apply kora jabe na
- `HIDDEN` job employer abar `PUBLISHED` korte parbe na (admin `ACTIVE` kore restore na kora porjonto)

**Acceptance**
- [ ] Admin `/admin/jobs` e status (`DRAFT` / `PUBLISHED` / `CLOSED`), moderationStatus (`ACTIVE` / `HIDDEN`), ar search filter kaj kore
- [ ] Hide korte gele reason chara submit hoy na
- [ ] Hide korle public job list/details/company profile theke job gayeb hoy
- [ ] Hidden job employer abar publish korte gele 403/error dey
- [ ] Restore (`ACTIVE`) korle PUBLISHED job abar public hoy

## Phase 2E: Employer team
**Rules**
- Shudhu company `OWNER` recruiter invite (`POST /companies/:id/members`) o member remove/revoke (`DELETE /companies/:id/members/:memberId`) korte parbe
- Shudhu registered `EMPLOYER` account invite kora jabe (`CANDIDATE`/`SUPER_ADMIN` hole 400); nijeke invite kora jabe na; already company owner/active member hole 409
- Invited user accept korle `ACTIVE` `RECRUITER` hoye company-r jobs o applicants manage korte parbe, kintu company update (`PATCH /companies/:id`), job delete (`DELETE /jobs/:id`), ar team invite/remove korte parbe na (`403`)
- Decline korle ba owner remove korle membership delete hobe (access sathe sathe bondho)

**Acceptance**
- [ ] Owner team e valid EMPLOYER invite korle `INVITED` dekhay, CANDIDATE email dile 400
- [ ] Invited employer `/employer/team` e invitation dekhe ACCEPT/DECLINE korte pare
- [ ] Accept korar por recruiter `/employer/jobs` o applicants manage korte pare, kintu company edit / job delete / team invite/remove korte gele 403 / disabled
- [ ] Owner member remove korle recruiter-er company access sathe sathe bondho hoy

## Phase 4: Interviews
**Rules**
- Shudhu `INTERVIEW` stage er application e company member (`OWNER`/`RECRUITER`) interview schedule korte parbe
- `scheduledAt` future e hote hobe; `ONLINE` hole valid `http/https` link ar `ONSITE` hole location dite hobe
- Reschedule/cancel shudhu `SCHEDULED` interview e; schedule, reschedule, ar cancel e candidate notification pay
- Onno company r employer `403`, candidate onno candidate-er interview dekhte parbe na (`403`)

**Acceptance**
- [ ] `APPLIED`/`SCREENING` application e interview schedule korte gele `400` dey
- [ ] `javascript:` link ba past date dile validation fail (`400`)
- [ ] Schedule, reschedule, ar cancel korle candidate notification ar `/candidate/applications` e upcoming interview update hoy
- [ ] Onno company r employer interview create/reschedule/status update/view korle `403`, ar onno candidate view korle `403`

## Edge cases (test korbe)
- Login chara protected API -> 401
- Ekta role r API onno role dile -> 403
- Invalid ObjectId -> 400, crash na
- Khali, onek boro, ba script soho input
- Token expire hole auto refresh, na hole login e redirect
