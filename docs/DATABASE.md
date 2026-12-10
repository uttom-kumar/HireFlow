# HireFlow: Database Design (MongoDB / Mongoose)

Sob collection e `timestamps: true, versionKey: false`. Email sobsomoy lowercase.

## Role update (age korte hobe)
Ekhon `Role` enum e `USER`, `SUPER_ADMIN` ache. Bodle koro: `CANDIDATE`, `EMPLOYER`, `SUPER_ADMIN`.
Register e `SUPER_ADMIN` choose kora jabe na.

## 1. users (existing)
name, slug, username (unique), email (unique), password (hash, select:false), phone, avatar, avatarPublicId (select:false), coverImage, coverImagePublicId (select:false), bio,
role, isEmailVerified, isBanned, isDeleted, accountStatus (ACTIVE | INACTIVE | BLOCKED), lastLoginAt

## 2. otps (existing)
email, otp, isVerified, resetTokenHash, attempts (number, default 0), expAt (TTL index)

## 3. candidateProfiles
| Field | Type | Note |
|---|---|---|
| userId | ObjectId -> users | unique |
| headline | String | |
| summary | String | max 1000 |
| skills | [String] | lowercase |
| experience | [{ company, title, from, to, current, description }] | |
| education | [{ institute, degree, from, to }] | |
| resumeUrl, resumePublicId | String | private access |
| location, expectedSalary | String, Number | |
| links | { github, linkedin, portfolio } | |

## 4. companies
| Field | Type | Note |
|---|---|---|
| name | String | required |
| slug | String | unique |
| logo, website, industry, size, location, about | String | |
| ownerId | ObjectId -> users | |
| verifyStatus | PENDING / APPROVED / REJECTED | default PENDING |
| rejectReason | String | |

## 5. memberships
companyId, userId, role (OWNER | RECRUITER), status (INVITED | ACTIVE), invitedBy (ObjectId -> users), joinedAt (Date).
Unique index: companyId + userId. Index: userId + status.

## 6. jobs
| Field | Type | Note |
|---|---|---|
| companyId | ObjectId -> companies | |
| createdBy | ObjectId -> users | |
| title, description | String | |
| skills | [String] | |
| type | FULL_TIME / PART_TIME / CONTRACT / INTERNSHIP | |
| workMode | ONSITE / REMOTE / HYBRID | |
| location | String | |
| salary | { min, max, currency, hidden } | |
| experienceLevel | String | |
| openings | Number | |
| status | DRAFT / PUBLISHED / CLOSED | |
| moderationStatus | ACTIVE / HIDDEN | default ACTIVE |
| moderationReason | String | HIDDEN hole required |
| moderatedBy | ObjectId -> users | |
| moderatedAt | Date | |
| deadline | Date | |
| viewCount | Number | |

Index: status + createdAt, moderationStatus + status + createdAt, text index (title, description, skills), companyId.

## 7. applications
| Field | Type | Note |
|---|---|---|
| jobId | ObjectId -> jobs | |
| candidateId | ObjectId -> users | |
| companyId | ObjectId -> companies | query er sujog |
| resumeUrl | String | apply er somoyer CV snapshot |
| coverLetter | String | |
| stage | APPLIED / SCREENING / INTERVIEW / OFFER / HIRED / REJECTED / WITHDRAWN | |
| history | [{ stage, by, note, at }] | |
| notes | [{ by, text, at }] | shudhu recruiter dekhbe |
| matchScore | Number | Phase 5B snapshot (`0-100` or `null`) |
| matchDetails | { version, skillScore, experienceScore, matchedSkills, missingSkills, experienceMatched, candidateYears, candidateStep, requiredStep, requiredLevel } | Phase 5B snapshot |

Unique index: jobId + candidateId (ek job e ekbar apply). Index: jobId + matchScore + createdAt.

## 8. savedJobs
userId, jobId. Unique: userId + jobId.

## 9. interviews
| Field | Type | Note |
|---|---|---|
| applicationId | ObjectId -> applications | required |
| companyId | ObjectId -> companies | required |
| candidateId | ObjectId -> users | required |
| createdBy | ObjectId -> users | required |
| scheduledAt | Date | required, future date on schedule/reschedule |
| mode | ONLINE / ONSITE | required |
| link | String | ONLINE e required (`http://` / `https://`) |
| location | String | ONSITE e required |
| status | SCHEDULED / DONE / CANCELLED | default SCHEDULED |
| note | String | optional, max 500 |

Index: applicationId + scheduledAt, candidateId + scheduledAt, companyId + scheduledAt.

## 10. messages
applicationId, senderId, text, readAt. Index: applicationId + createdAt.

## 11. notifications
| Field | Type | Note |
|---|---|---|
| userId | ObjectId -> users | required |
| type | APPLICATION_RECEIVED / STAGE_CHANGED / COMPANY_VERIFIED / JOB_MODERATED / TEAM_INVITED | required |
| title | String | max 120 |
| text | String | max 500 |
| link | String | internal route |
| isRead | Boolean | default false |

Index: userId + createdAt, userId + isRead + createdAt.

## 12. subscriptions
companyId, plan (FREE / PRO), status, jobLimit, expiresAt, providerRef.

## 13. auditLogs (P2)
actorId, action, targetType, targetId, meta, at.

## Relations
users 1-1 candidateProfiles; users 1-n memberships n-1 companies;
companies 1-n jobs; jobs 1-n applications n-1 users (candidate);
applications 1-n interviews, messages.

## Business rules
1. Apply shudhu PUBLISHED job e, deadline er age, CANDIDATE role e.
2. Job publish shudhu APPROVED company te.
3. Recruiter shudhu nijer company r job/application dekhbe (companyId check).
4. Stage change history te save hobe.
5. Candidate shudhu nijer application dekhbe.
6. CV link public na.
