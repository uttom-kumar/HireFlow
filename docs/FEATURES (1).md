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

## Edge cases (test korbe)
- Login chara protected API -> 401
- Ekta role r API onno role dile -> 403
- Invalid ObjectId -> 400, crash na
- Khali, onek boro, ba script soho input
- Token expire hole auto refresh, na hole login e redirect

---

# Phase 3

## 3A: Candidate profile o CV
**Rules**
- Profile ekta, upsert
- CV: PDF only, max 5MB, MIME ar extension duto-i check
- CV **private**: public URL na, signed/short-lived link diye
- Skills lowercase, duplicate bad

**Acceptance**
- [ ] Profile save/edit kaj kore, refresh e data thake
- [ ] Non-PDF ba 5MB er boro file reject
- [ ] CV link onno user, login chara user dekhte pare na
- [ ] Profile completion meter (skills, experience, education, CV)
- [ ] EMPLOYER `/candidate/*` e gele 403

## 3B: Apply
**Rules**
- Shudhu CANDIDATE, shudhu PUBLISHED job, deadline age
- CV chara apply kora jabe na
- Ek job e ekbar (unique index jobId + candidateId)
- Apply er somoy CV ar companyId snapshot save hoy

**Acceptance**
- [ ] Apply korle `/candidate/applications` e APPLIED dekhay
- [ ] Dwitiyobar apply e error
- [ ] CLOSED/DRAFT/deadline pass job e apply error
- [ ] Login chara Apply click kore login, tarpor ei job e fire ashe
- [ ] CV chara apply e "CV upload korun" message ar profile link
- [ ] Withdraw kaj kore, HIRED/REJECTED hole withdraw error

## 3C: Hiring pipeline
**Rules**
- Stage transition shudhu allowed ta (API.md)
- Recruiter shudhu nijer company r application dekhbe
- Notes candidate dekhbe na
- Prottek stage change history te

**Acceptance**
- [ ] Applicant list e stage filter, pagination
- [ ] Stage bodle history te entry hoy
- [ ] Invalid transition (APPLIED -> HIRED) 400
- [ ] Onno company r application e 403
- [ ] Pipeline board e drag-and-drop stage bodlay ar fail hole card fire jay
- [ ] Candidate nijer application er stage ar history dekhe, notes na

## 3D: Saved jobs
- [ ] Save/unsave, duplicate hole error na, UI te toggle
- [ ] CLOSED hoye gele "no longer available" dekhay

## Edge cases
- Ek sathe duto apply request -> ekta-i hobe (unique index)
- Apply er por candidate CV bodlale purono application er CV bodlay na
- Job close howar por application stage bodlano jay


Phase 5A: Employer analytics

Rules

Owner ar Recruiter duijon-i nijer company r analytics dekhe, onno company r na
Funnel application history theke gona, current stage theke na
Range: 7d / 30d / 90d, default 30d
Data na thakle empty state, error na

Acceptance

[ ] /employer/analytics e stat card: jobs, views, applications, interviews, hired
[ ] Line chart: applicationsOverTime, khali din 0 diye
[ ] Funnel chart: Applied -> Screening -> Interview -> Offer -> Hired, REJECTED/WITHDRAWN alada
[ ] Job wise table, sort (applications/views/conversion), pagination
[ ] Range change e data bodlay
[ ] Conversion rate 0 job/0 view e 0 dekhay (NaN/Infinity na)
[ ] Onno company r data response e nei (2 company diye test)
[ ] CANDIDATE /employer/analytics e 403, logout e login
[ ] Phone e chart horizontal scroll chara dekha jay
[ ] Integration test: funnel history theke gone, permission 403

Optional (pore): /admin/analytics, daily view time-series (alada jobViewStats collection)


Phase 5B: AI match score (rule-based)

Rules

Shudhu suggestion, kono auto reject/hide/filter nei
Formula: skills 75 + experience 25, location/nam/lingo/salary use hobe na
Pure function (calculateMatch(job, profile)), DB chara test kora jay
Job e skill na thakle score null

Acceptance

[ ] /jobs/[id] e candidate er jonno "Your match: 72%", matched ar missing skill dekhay (Apply er age)
[ ] Profile e skill na thakle "Skill add korun" hint, score na
[ ] Apply korle score application e save hoy
[ ] Employer applicant list e score badge, sort by match score
[ ] "Suggestion only" label ache, kono candidate hide hoy na
[ ] Profile bodlale purono application er score bodlay na
[ ] Alias kaj kore (React.js = react), duplicate skill duibar gona hoy na
[ ] Onno candidate/onno company score dekhte pare na (403/404)
[ ] Unit test: full match = 100, no match = 0, alias, khali skill = null, experience step
[ ] Integration test: apply e score save, permission 403