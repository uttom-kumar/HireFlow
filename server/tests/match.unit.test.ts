import {
  calculateCandidateExperienceYears,
  calculateMatch,
  MATCH_FORMULA_VERSION,
  normalizeSkill,
  parseExperienceLevelStep,
} from "../src/app/modules/jobs/match.utils";

const FIXED_NOW = new Date("2026-06-01T00:00:00.000Z");

describe("calculateMatch (pure unit tests)", () => {
  it("returns 100 when all skills match and candidate meets experience level", () => {
    const result = calculateMatch(
      {
        skills: ["React", "TypeScript", "Node.js"],
        experienceLevel: "Mid-Level (2-4 years)",
      },
      {
        skills: ["react", "typescript", "node.js", "docker"],
        experience: [
          {
            from: "2023-01-01T00:00:00.000Z",
            to: "2025-06-01T00:00:00.000Z",
            current: false,
          },
        ],
      },
      FIXED_NOW
    );

    expect(result.score).toBe(100);
    expect(result.matchedSkills).toEqual(["react", "typescript", "node.js"]);
    expect(result.missingSkills).toEqual([]);
    expect(result.suggestionOnly).toBe(true);
    expect(result.breakdown).toEqual({
      version: MATCH_FORMULA_VERSION,
      skillScore: 75,
      experienceScore: 25,
      matchedSkillCount: 3,
      totalJobSkills: 3,
      experienceMatched: "MEETS",
      candidateYears: 2.4,
      candidateStep: 2,
      requiredStep: 2,
      requiredLevel: "Mid-Level (2-4 years)",
    });
  });

  it("returns 0 when no skills match and experience is 2+ steps below", () => {
    const result = calculateMatch(
      {
        skills: ["React", "TypeScript", "GraphQL"],
        experienceLevel: "Mid-Level (2-4 years)",
      },
      {
        skills: ["Python", "Django"],
        experience: [],
      },
      FIXED_NOW
    );

    expect(result.score).toBe(0);
    expect(result.matchedSkills).toEqual([]);
    expect(result.missingSkills).toEqual(["react", "typescript", "graphql"]);
    expect(result.breakdown.skillScore).toBe(0);
    expect(result.breakdown.experienceScore).toBe(0);
    expect(result.breakdown.experienceMatched).toBe("BELOW");
  });

  it("normalizes aliases and deduplicates duplicate job/candidate skills", () => {
    expect(normalizeSkill("React.js")).toBe("react");
    expect(normalizeSkill("JS")).toBe("javascript");
    expect(normalizeSkill("NodeJS")).toBe("node.js");
    expect(normalizeSkill("TS")).toBe("typescript");
    expect(normalizeSkill("Mongo")).toBe("mongodb");

    const result = calculateMatch(
      {
        skills: ["React.js", "react", "NodeJS", "TS", "MongoDB"],
        experienceLevel: "Entry Level",
      },
      {
        skills: ["reactjs", "REACT", "node", "TypeScript", "mongo", "js"],
        experience: [],
      },
      FIXED_NOW
    );

    // 4 unique normalized job skills matched out of 4
    expect(result.matchedSkills).toEqual([
      "react",
      "node.js",
      "typescript",
      "mongodb",
    ]);
    expect(result.missingSkills).toEqual([]);
    expect(result.breakdown.totalJobSkills).toBe(4);
    expect(result.breakdown.matchedSkillCount).toBe(4);
    expect(result.score).toBe(100);
  });

  it("returns score null when job skills are empty or profile/profile skills are missing", () => {
    const noJobSkills = calculateMatch(
      { skills: [], experienceLevel: "Mid-Level (2-4 years)" },
      { skills: ["react"], experience: [] },
      FIXED_NOW
    );
    expect(noJobSkills.score).toBeNull();
    expect(noJobSkills.reason).toBe("NO_JOB_SKILLS");

    const noProfile = calculateMatch(
      { skills: ["react"], experienceLevel: "Entry Level" },
      null,
      FIXED_NOW
    );
    expect(noProfile.score).toBeNull();
    expect(noProfile.reason).toBe("NO_PROFILE");
    expect(noProfile.missingSkills).toEqual(["react"]);

    const emptyProfileSkills = calculateMatch(
      { skills: ["react", "node.js"], experienceLevel: "Entry Level" },
      { skills: [], experience: [] },
      FIXED_NOW
    );
    expect(emptyProfileSkills.score).toBeNull();
    expect(emptyProfileSkills.reason).toBe("MISSING_PROFILE_SKILLS");
    expect(emptyProfileSkills.message).toContain("Add skills");
  });

  it("scores experience steps accurately: meets=25, one step below=12, two+ steps below=0", () => {
    expect(parseExperienceLevelStep("Entry Level")).toBe(0);
    expect(parseExperienceLevelStep("Junior (1-2 years)")).toBe(1);
    expect(parseExperienceLevelStep("Mid-Level (2-4 years)")).toBe(2);
    expect(parseExperienceLevelStep("Senior (4+ years)")).toBe(3);
    expect(parseExperienceLevelStep("Lead / Principal")).toBe(4);

    // Senior requires step 3 (4+ yrs). Candidate has 2.0 yrs -> step 2 (1 step below -> 12 pts)
    const oneStepBelow = calculateMatch(
      {
        skills: ["react"],
        experienceLevel: "Senior (4+ years)",
      },
      {
        skills: ["react"],
        experience: [
          {
            from: "2024-06-01T00:00:00.000Z",
            to: "2026-06-01T00:00:00.000Z",
            current: false,
          },
        ],
      },
      FIXED_NOW
    );

    expect(oneStepBelow.breakdown.candidateStep).toBe(2);
    expect(oneStepBelow.breakdown.experienceScore).toBe(12);
    expect(oneStepBelow.breakdown.experienceMatched).toBe("ONE_STEP_BELOW");
    expect(oneStepBelow.score).toBe(87); // 75 + 12

    // Lead requires step 4 (6+ yrs). Candidate has 2.0 yrs -> step 2 (2 steps below -> 0 pts)
    const twoStepsBelow = calculateMatch(
      {
        skills: ["react"],
        experienceLevel: "Lead / Principal",
      },
      {
        skills: ["react"],
        experience: [
          {
            from: "2024-06-01T00:00:00.000Z",
            to: "2026-06-01T00:00:00.000Z",
            current: false,
          },
        ],
      },
      FIXED_NOW
    );

    expect(twoStepsBelow.breakdown.experienceScore).toBe(0);
    expect(twoStepsBelow.breakdown.experienceMatched).toBe("BELOW");
    expect(twoStepsBelow.score).toBe(75);
  });

  it("merges overlapping experience intervals instead of double-counting", () => {
    const years = calculateCandidateExperienceYears(
      [
        {
          from: "2022-06-01T00:00:00.000Z",
          to: "2024-06-01T00:00:00.000Z",
          current: false,
        },
        {
          from: "2023-06-01T00:00:00.000Z",
          to: "2025-06-01T00:00:00.000Z",
          current: false,
        },
      ],
      FIXED_NOW
    );

    // Merged span is 2022-06-01 to 2025-06-01 = 3.0 years (not 4.0)
    expect(years).toBe(3);

    const withCurrent = calculateCandidateExperienceYears(
      [
        {
          from: "2025-06-01T00:00:00.000Z",
          current: true,
        },
      ],
      FIXED_NOW
    );
    expect(withCurrent).toBe(1);
  });

  it("ignores location, name, and salary attributes for fairness", () => {
    const jobA = {
      skills: ["react", "node.js"],
      experienceLevel: "Junior (1-2 years)",
      location: "Dhaka",
      salary: { min: 50000, max: 80000 },
    };
    const profileA = {
      skills: ["react"],
      experience: [
        { from: "2024-06-01T00:00:00.000Z", to: "2025-06-01T00:00:00.000Z" },
      ],
      location: "Chattogram",
      expectedSalary: 200000,
    };
    const profileB = {
      skills: ["react"],
      experience: [
        { from: "2024-06-01T00:00:00.000Z", to: "2025-06-01T00:00:00.000Z" },
      ],
      location: "Dhaka",
      expectedSalary: 30000,
    };

    const resA = calculateMatch(jobA, profileA, FIXED_NOW);
    const resB = calculateMatch(jobA, profileB, FIXED_NOW);
    expect(resA).toEqual(resB);
  });
});
