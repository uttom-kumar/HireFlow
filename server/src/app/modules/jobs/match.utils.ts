export const MATCH_FORMULA_VERSION = 1;

export type ExperienceMatchStatus = "MEETS" | "ONE_STEP_BELOW" | "BELOW";

export type MatchNullReason =
  | "NO_JOB_SKILLS"
  | "NO_PROFILE"
  | "MISSING_PROFILE_SKILLS";

export interface MatchJobInput {
  skills?: string[] | null;
  experienceLevel?: string | null;
}

export interface MatchExperienceInput {
  from: Date | string;
  to?: Date | string | null;
  current?: boolean;
}

export interface MatchProfileInput {
  skills?: string[] | null;
  experience?: MatchExperienceInput[] | null;
}

export interface IMatchBreakdown {
  version: number;
  skillScore: number | null;
  experienceScore: number | null;
  matchedSkillCount: number;
  totalJobSkills: number;
  experienceMatched: ExperienceMatchStatus | null;
  candidateYears: number;
  candidateStep: number;
  requiredStep: number;
  requiredLevel: string;
}

export interface IMatchResult {
  score: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  breakdown: IMatchBreakdown;
  suggestionOnly: true;
  reason?: MatchNullReason;
  message?: string;
}

const MS_PER_YEAR = 365 * 24 * 60 * 60 * 1000;

const SKILL_ALIAS_MAP: Record<string, string> = {
  js: "javascript",
  javascript: "javascript",
  ts: "typescript",
  typescript: "typescript",
  react: "react",
  reactjs: "react",
  "react.js": "react",
  "react js": "react",
  node: "node.js",
  nodejs: "node.js",
  "node.js": "node.js",
  "node js": "node.js",
  mongo: "mongodb",
  mongodb: "mongodb",
  "mongo db": "mongodb",
  next: "next.js",
  nextjs: "next.js",
  "next.js": "next.js",
  "next js": "next.js",
  express: "express",
  expressjs: "express",
  "express.js": "express",
  postgres: "postgresql",
  postgresql: "postgresql",
  tailwind: "tailwind css",
  tailwindcss: "tailwind css",
  "tailwind css": "tailwind css",
  py: "python",
};

export function normalizeSkill(rawSkill: string): string {
  const cleaned = rawSkill.trim().toLowerCase().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return SKILL_ALIAS_MAP[cleaned] ?? cleaned;
}

export function normalizeUniqueSkills(skills?: string[] | null): string[] {
  if (!Array.isArray(skills)) return [];
  const seen = new Set<string>();
  const normalizedList: string[] = [];

  for (const item of skills) {
    if (typeof item !== "string") continue;
    const normalized = normalizeSkill(item);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    normalizedList.push(normalized);
  }

  return normalizedList;
}

export function parseExperienceLevelStep(experienceLevel?: string | null): number {
  if (typeof experienceLevel !== "string") return 0;
  const text = experienceLevel.trim().toLowerCase();
  if (!text) return 0;

  if (
    text.includes("lead") ||
    text.includes("principal") ||
    text.includes("staff")
  ) {
    return 4;
  }
  if (text.includes("senior")) {
    return 3;
  }
  if (text.includes("mid")) {
    return 2;
  }
  if (text.includes("junior")) {
    return 1;
  }
  if (
    text.includes("entry") ||
    text.includes("fresher") ||
    text.includes("intern") ||
    text.includes("trainee")
  ) {
    return 0;
  }

  const yearsMatch = text.match(/(\d+(?:\.\d+)?)/);
  if (yearsMatch) {
    const years = Number(yearsMatch[1]);
    if (years >= 6) return 4;
    if (years >= 4) return 3;
    if (years >= 2) return 2;
    if (years >= 1) return 1;
  }

  return 0;
}

export function calculateCandidateExperienceYears(
  experiences?: MatchExperienceInput[] | null,
  now: Date = new Date()
): number {
  if (!Array.isArray(experiences) || experiences.length === 0) return 0;

  const nowMs = now.getTime();
  const intervals: Array<{ start: number; end: number }> = [];

  for (const exp of experiences) {
    if (!exp?.from) continue;
    const startMs = new Date(exp.from).getTime();
    if (Number.isNaN(startMs)) continue;

    const rawEndMs =
      exp.current || !exp.to ? nowMs : new Date(exp.to).getTime();
    if (Number.isNaN(rawEndMs)) continue;

    const endMs = Math.min(rawEndMs, nowMs);
    if (endMs <= startMs) continue;

    intervals.push({ start: startMs, end: endMs });
  }

  if (intervals.length === 0) return 0;

  intervals.sort((a, b) => a.start - b.start);

  const merged: Array<{ start: number; end: number }> = [intervals[0]];
  for (let i = 1; i < intervals.length; i += 1) {
    const current = intervals[i];
    const last = merged[merged.length - 1];
    if (current.start <= last.end) {
      last.end = Math.max(last.end, current.end);
    } else {
      merged.push({ ...current });
    }
  }

  const totalMs = merged.reduce((sum, item) => sum + (item.end - item.start), 0);
  const rawYears = totalMs / MS_PER_YEAR;
  return Number(rawYears.toFixed(1));
}

export function yearsToExperienceStep(years: number): number {
  if (years >= 6) return 4;
  if (years >= 4) return 3;
  if (years >= 2) return 2;
  if (years >= 1) return 1;
  return 0;
}

/**
 * Pure rule-based v1 match calculator (75 skills + 25 experience).
 * Intentionally excludes biased attributes (location, name, college, salary, etc.).
 */
export function calculateMatch(
  job: MatchJobInput,
  profile?: MatchProfileInput | null,
  now: Date = new Date()
): IMatchResult {
  const uniqueJobSkills = normalizeUniqueSkills(job.skills);
  const requiredLevel = job.experienceLevel?.trim() || "Entry Level";
  const requiredStep = parseExperienceLevelStep(requiredLevel);

  const candidateYears = calculateCandidateExperienceYears(
    profile?.experience,
    now
  );
  const candidateStep = yearsToExperienceStep(candidateYears);

  if (uniqueJobSkills.length === 0) {
    return {
      score: null,
      matchedSkills: [],
      missingSkills: [],
      breakdown: {
        version: MATCH_FORMULA_VERSION,
        skillScore: null,
        experienceScore: null,
        matchedSkillCount: 0,
        totalJobSkills: 0,
        experienceMatched: null,
        candidateYears,
        candidateStep,
        requiredStep,
        requiredLevel,
      },
      suggestionOnly: true,
      reason: "NO_JOB_SKILLS",
      message: "This job does not list required skills to calculate a match.",
    };
  }

  if (!profile) {
    return {
      score: null,
      matchedSkills: [],
      missingSkills: uniqueJobSkills,
      breakdown: {
        version: MATCH_FORMULA_VERSION,
        skillScore: null,
        experienceScore: null,
        matchedSkillCount: 0,
        totalJobSkills: uniqueJobSkills.length,
        experienceMatched: null,
        candidateYears: 0,
        candidateStep: 0,
        requiredStep,
        requiredLevel,
      },
      suggestionOnly: true,
      reason: "NO_PROFILE",
      message: "Create your candidate profile and add skills to see your match score.",
    };
  }

  const candidateSkillsList = normalizeUniqueSkills(profile.skills);
  if (candidateSkillsList.length === 0) {
    return {
      score: null,
      matchedSkills: [],
      missingSkills: uniqueJobSkills,
      breakdown: {
        version: MATCH_FORMULA_VERSION,
        skillScore: null,
        experienceScore: null,
        matchedSkillCount: 0,
        totalJobSkills: uniqueJobSkills.length,
        experienceMatched: null,
        candidateYears,
        candidateStep,
        requiredStep,
        requiredLevel,
      },
      suggestionOnly: true,
      reason: "MISSING_PROFILE_SKILLS",
      message: "Add skills to your profile to see your match score.",
    };
  }

  const candidateSkillSet = new Set(candidateSkillsList);
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const jobSkill of uniqueJobSkills) {
    if (candidateSkillSet.has(jobSkill)) {
      matchedSkills.push(jobSkill);
    } else {
      missingSkills.push(jobSkill);
    }
  }

  const rawSkillScore = (matchedSkills.length / uniqueJobSkills.length) * 75;
  const skillScore = Number(rawSkillScore.toFixed(1));

  let experienceScore = 0;
  let experienceMatched: ExperienceMatchStatus = "BELOW";

  if (candidateStep >= requiredStep) {
    experienceScore = 25;
    experienceMatched = "MEETS";
  } else if (requiredStep - candidateStep === 1) {
    experienceScore = 12;
    experienceMatched = "ONE_STEP_BELOW";
  }

  const score = Math.min(
    100,
    Math.max(0, Math.round(rawSkillScore + experienceScore))
  );

  return {
    score,
    matchedSkills,
    missingSkills,
    breakdown: {
      version: MATCH_FORMULA_VERSION,
      skillScore,
      experienceScore,
      matchedSkillCount: matchedSkills.length,
      totalJobSkills: uniqueJobSkills.length,
      experienceMatched,
      candidateYears,
      candidateStep,
      requiredStep,
      requiredLevel,
    },
    suggestionOnly: true,
  };
}
