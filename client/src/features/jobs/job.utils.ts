import type {
  IJob,
  IJobSalary,
  JobCompanySummary,
  JobType,
  WorkMode,
} from "@/types/job.types";

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  FULL_TIME: "Full Time",
  PART_TIME: "Part Time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  ONSITE: "Onsite",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
};

export function formatJobSalary(salary?: IJobSalary): string {
  if (!salary) return "Negotiable";
  if (salary.hidden) return "Salary hidden";

  const currency = salary.currency || "BDT";
  const hasMin = typeof salary.min === "number";
  const hasMax = typeof salary.max === "number";

  if (hasMin && hasMax) {
    return `${salary.min!.toLocaleString()} – ${salary.max!.toLocaleString()} ${currency}`;
  }
  if (hasMin) {
    return `From ${salary.min!.toLocaleString()} ${currency}`;
  }
  if (hasMax) {
    return `Up to ${salary.max!.toLocaleString()} ${currency}`;
  }

  return "Negotiable";
}

export function formatJobDate(isoDate?: string): string {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getJobCompanyInfo(
  companyId: IJob["companyId"]
): JobCompanySummary | null {
  if (!companyId || typeof companyId === "string") {
    return null;
  }
  return companyId;
}
