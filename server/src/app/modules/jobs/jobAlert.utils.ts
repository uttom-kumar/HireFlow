import { ICandidateJobAlert } from "../candidates/candidate.interface";
import { IJobSalary, JobType, WorkMode } from "./job.interface";
import { normalizeSkill, normalizeUniqueSkills } from "./match.utils";

export interface JobAlertJobInput {
  title: string;
  skills?: string[] | null;
  type: JobType;
  workMode: WorkMode;
  location: string;
  salary?: IJobSalary | null;
  deadline: Date | string;
}

export interface JobAlertProfileInput {
  skills?: string[] | null;
  jobAlert?: Partial<ICandidateJobAlert> | null;
}

export interface JobAlertMatchResult {
  matched: boolean;
  matchedSkills: string[];
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function doesJobMatchAlert(
  job: JobAlertJobInput,
  profile: JobAlertProfileInput
): JobAlertMatchResult {
  const alert = profile.jobAlert;
  if (!alert?.enabled) {
    return { matched: false, matchedSkills: [] };
  }

  const jobSkillsRaw = Array.isArray(job.skills) ? job.skills : [];
  if (jobSkillsRaw.length === 0) {
    return { matched: false, matchedSkills: [] };
  }

  const rawCandidateSkills =
    alert.skills && alert.skills.length > 0 ? alert.skills : profile.skills;
  const candidateSkillSet = new Set(normalizeUniqueSkills(rawCandidateSkills));

  if (candidateSkillSet.size === 0) {
    return { matched: false, matchedSkills: [] };
  }

  const matchedSkills: string[] = [];
  const seenMatched = new Set<string>();
  for (const rawJobSkill of jobSkillsRaw) {
    if (typeof rawJobSkill !== "string") continue;
    const normalized = normalizeSkill(rawJobSkill);
    if (!normalized || seenMatched.has(normalized)) continue;
    if (candidateSkillSet.has(normalized)) {
      seenMatched.add(normalized);
      matchedSkills.push(rawJobSkill.trim());
    }
  }

  if (matchedSkills.length === 0) {
    return { matched: false, matchedSkills: [] };
  }

  if (alert.jobTypes && alert.jobTypes.length > 0) {
    if (!alert.jobTypes.includes(job.type)) {
      return { matched: false, matchedSkills: [] };
    }
  }

  if (alert.workModes && alert.workModes.length > 0) {
    if (!alert.workModes.includes(job.workMode)) {
      return { matched: false, matchedSkills: [] };
    }
  }

  const preferredLocation = alert.location?.trim().toLowerCase() ?? "";
  if (preferredLocation) {
    const jobLocation = (job.location ?? "").trim().toLowerCase();
    if (!jobLocation.includes(preferredLocation)) {
      return { matched: false, matchedSkills: [] };
    }
  }

  if (typeof alert.minSalary === "number" && alert.minSalary > 0) {
    const salary = job.salary;
    if (salary && !salary.hidden) {
      const upperComp = salary.max ?? salary.min;
      if (typeof upperComp === "number" && upperComp < alert.minSalary) {
        return { matched: false, matchedSkills: [] };
      }
    }
  }

  return {
    matched: true,
    matchedSkills,
  };
}

export function buildJobAlertEmailHtml({
  candidateName,
  job,
  companyName,
  matchedSkills,
  jobUrl,
}: {
  candidateName: string;
  job: JobAlertJobInput;
  companyName: string;
  matchedSkills: string[];
  jobUrl: string;
}): string {
  const safeCandidate = escapeHtml(candidateName || "Candidate");
  const safeTitle = escapeHtml(job.title);
  const safeCompany = escapeHtml(companyName);
  const safeLocation = escapeHtml(job.location);
  const safeType = escapeHtml(job.type.replace("_", " "));
  const safeWorkMode = escapeHtml(job.workMode);
  const safeSkills = matchedSkills.map(escapeHtml).join(", ");
  const deadlineStr = new Date(job.deadline).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const safeUrl = escapeHtml(jobUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New Job Match on HireFlow</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f4f4f5; margin: 0; padding: 24px; color: #18181b;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; border: 1px solid #e4e4e7;">
    <div style="background-color: #18181b; color: #ffffff; padding: 20px 24px;">
      <h1 style="margin: 0; font-size: 20px;">HireFlow Job Alert</h1>
    </div>
    <div style="padding: 24px;">
      <p style="margin-top: 0;">Hi ${safeCandidate},</p>
      <p>A new job matching your saved alert preferences has just been published:</p>
      <div style="background-color: #f9fafb; border: 1px solid #e4e4e7; border-radius: 6px; padding: 16px; margin: 16px 0;">
        <h2 style="margin: 0 0 8px 0; font-size: 18px; color: #18181b;">${safeTitle}</h2>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Company:</strong> ${safeCompany}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Location:</strong> ${safeLocation} (${safeWorkMode} &bull; ${safeType})</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Matched Skills:</strong> ${safeSkills}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Deadline:</strong> ${escapeHtml(deadlineStr)}</p>
      </div>
      <p style="margin: 24px 0; text-align: center;">
        <a href="${safeUrl}" style="display: inline-block; background-color: #18181b; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">View Job &amp; Apply</a>
      </p>
      <p style="font-size: 12px; color: #71717a; margin-bottom: 0;">You received this alert because Job Alert Emails are enabled on your HireFlow candidate profile.</p>
    </div>
  </div>
</body>
</html>`;
}
