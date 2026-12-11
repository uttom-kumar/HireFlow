import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelpers/appError";
import { buildMeta, parsePagination } from "../../utility/queryHelper";
import { ApplicationStage } from "../applications/application.interface";
import { Application } from "../applications/application.model";
import { VerifyStatus } from "../companies/company.interface";
import { Company } from "../companies/company.model";
import { MembershipStatus } from "../companies/membership.interface";
import { Membership } from "../companies/membership.model";
import { InterviewStatus } from "../interviews/interview.interface";
import { Interview } from "../interviews/interview.model";
import { JobModerationStatus, JobStatus } from "../jobs/job.interface";
import { Job } from "../jobs/job.model";
import { AccountStatus, Role } from "../users/user.interface";
import { User } from "../users/user.model";

const ALLOWED_DAYS = new Set([7, 30, 90]);
const ALLOWED_JOB_SORTS = new Set(["applications", "views", "conversion"]);

const FUNNEL_STAGES: ApplicationStage[] = [
  ApplicationStage.APPLIED,
  ApplicationStage.SCREENING,
  ApplicationStage.INTERVIEW,
  ApplicationStage.OFFER,
  ApplicationStage.HIRED,
];

function parseDaysParam(rawDays: unknown, rawRange?: unknown): number {
  const candidateValue =
    rawDays !== undefined && rawDays !== ""
      ? rawDays
      : typeof rawRange === "string" && rawRange.trim()
        ? rawRange.trim().toLowerCase().replace(/d$/, "")
        : undefined;

  if (candidateValue === undefined || candidateValue === "") return 30;
  const parsed = Number(candidateValue);
  if (!Number.isInteger(parsed) || !ALLOWED_DAYS.has(parsed)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Invalid days filter. Allowed values are 7, 30, or 90."
    );
  }
  return parsed;
}

function parseJobSortParam(
  rawSort: unknown
): "applications" | "views" | "conversion" {
  if (typeof rawSort !== "string" || !rawSort.trim()) return "applications";
  const normalized = rawSort.trim().toLowerCase();
  if (!ALLOWED_JOB_SORTS.has(normalized)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Invalid sort filter. Allowed values are applications, views, or conversion."
    );
  }
  return normalized as "applications" | "views" | "conversion";
}

function buildDailyDateRange(days: number): {
  startDate: Date;
  dateKeys: string[];
} {
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const startDate = new Date(todayUtc);
  startDate.setUTCDate(todayUtc.getUTCDate() - (days - 1));

  const dateKeys: string[] = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(startDate);
    d.setUTCDate(startDate.getUTCDate() + i);
    dateKeys.push(d.toISOString().slice(0, 10));
  }

  return { startDate, dateKeys };
}

function toPercent(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Number(((numerator / denominator) * 100).toFixed(1));
}

function toCountMap(rows: Array<{ _id: string; count: number }>): Map<string, number> {
  const map = new Map<string, number>();
  for (const row of rows) {
    if (row._id) {
      map.set(row._id, row.count);
    }
  }
  return map;
}

function buildZeroFilledDailyTrend(
  dateKeys: string[],
  rows: Array<{ _id: string; count: number }>
) {
  const dailyMap = toCountMap(rows);
  return dateKeys.map((date) => ({
    date,
    applications: dailyMap.get(date) ?? 0,
  }));
}

const getEmployerAnalytics = async (
  userId: string,
  query: Record<string, unknown>
) => {
  const days = parseDaysParam(query.days, query.range);
  const sortBy = parseJobSortParam(query.sort);
  const { page: jobPage, limit: jobLimit, skip: jobSkip } = parsePagination(query);

  const membership = await Membership.findOne({
    userId,
    status: MembershipStatus.ACTIVE,
  })
    .select("companyId")
    .lean();

  const company = membership
    ? await Company.findById(membership.companyId)
        .select("name slug verifyStatus")
        .lean()
    : await Company.findOne({ ownerId: userId })
        .select("name slug verifyStatus")
        .lean();

  if (!company) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Company not found. Create or join a company first."
    );
  }

  const companyObjectId = new Types.ObjectId(company._id.toString());
  const { startDate, dateKeys } = buildDailyDateRange(days);

  const [jobAggResult, appAggResult, upcomingInterviews] = await Promise.all([
    Job.aggregate([
      { $match: { companyId: companyObjectId } },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalJobs: { $sum: 1 },
                publishedJobs: {
                  $sum: {
                    $cond: [{ $eq: ["$status", JobStatus.PUBLISHED] }, 1, 0],
                  },
                },
                draftJobs: {
                  $sum: {
                    $cond: [{ $eq: ["$status", JobStatus.DRAFT] }, 1, 0],
                  },
                },
                closedJobs: {
                  $sum: {
                    $cond: [{ $eq: ["$status", JobStatus.CLOSED] }, 1, 0],
                  },
                },
                totalViews: { $sum: { $ifNull: ["$viewCount", 0] } },
              },
            },
          ],
          allJobs: [
            {
              $project: {
                title: 1,
                status: 1,
                viewCount: { $ifNull: ["$viewCount", 0] },
                deadline: 1,
                createdAt: 1,
              },
            },
          ],
        },
      },
    ]),
    Application.aggregate([
      { $match: { companyId: companyObjectId } },
      {
        $facet: {
          total: [{ $count: "count" }],
          currentByStage: [{ $group: { _id: "$stage", count: { $sum: 1 } } }],
          funnelFromHistory: [
            {
              $unwind: {
                path: "$history",
                preserveNullAndEmptyArrays: false,
              },
            },
            {
              $group: {
                _id: {
                  appId: "$_id",
                  stage: "$history.stage",
                },
              },
            },
            {
              $group: {
                _id: "$_id.stage",
                count: { $sum: 1 },
              },
            },
          ],
          perJob: [
            {
              $group: {
                _id: "$jobId",
                applications: { $sum: 1 },
                hired: {
                  $sum: {
                    $cond: [{ $eq: ["$stage", ApplicationStage.HIRED] }, 1, 0],
                  },
                },
              },
            },
          ],
          dailyTrend: [
            { $match: { createdAt: { $gte: startDate } } },
            {
              $group: {
                _id: {
                  $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]),
    Interview.countDocuments({
      companyId: companyObjectId,
      status: InterviewStatus.SCHEDULED,
      scheduledAt: { $gte: new Date() },
    }),
  ]);

  const jobFacet = jobAggResult[0] ?? { summary: [], allJobs: [] };
  const jobSummary = jobFacet.summary[0] ?? {
    totalJobs: 0,
    publishedJobs: 0,
    draftJobs: 0,
    closedJobs: 0,
    totalViews: 0,
  };

  const appFacet = appAggResult[0] ?? {
    total: [],
    currentByStage: [],
    funnelFromHistory: [],
    perJob: [],
    dailyTrend: [],
  };

  const totalApplications: number = appFacet.total[0]?.count ?? 0;

  const currentStageMap = new Map<string, number>();
  for (const row of appFacet.currentByStage as Array<{
    _id: string;
    count: number;
  }>) {
    currentStageMap.set(row._id, row.count);
  }

  const historyStageMap = new Map<string, number>();
  for (const row of appFacet.funnelFromHistory as Array<{
    _id: string;
    count: number;
  }>) {
    historyStageMap.set(row._id, row.count);
  }

  const funnel = FUNNEL_STAGES.map((stage) => ({
    stage,
    count: historyStageMap.get(stage) ?? 0,
  }));

  const outcomes = {
    rejected: currentStageMap.get(ApplicationStage.REJECTED) ?? 0,
    withdrawn: currentStageMap.get(ApplicationStage.WITHDRAWN) ?? 0,
  };

  const hiredCount = currentStageMap.get(ApplicationStage.HIRED) ?? 0;

  const perJobMap = new Map<
    string,
    { applications: number; hired: number }
  >();
  for (const row of appFacet.perJob as Array<{
    _id: Types.ObjectId;
    applications: number;
    hired: number;
  }>) {
    perJobMap.set(row._id.toString(), {
      applications: row.applications,
      hired: row.hired,
    });
  }

  const enrichedJobs = (
    jobFacet.allJobs as Array<{
      _id: Types.ObjectId;
      title: string;
      status: JobStatus;
      viewCount: number;
      deadline: Date;
      createdAt: Date;
    }>
  ).map((job) => {
    const jobStats = perJobMap.get(job._id.toString()) ?? {
      applications: 0,
      hired: 0,
    };
    const views = job.viewCount ?? 0;

    return {
      _id: job._id.toString(),
      title: job.title,
      status: job.status,
      viewCount: views,
      applications: jobStats.applications,
      hired: jobStats.hired,
      conversionRate: toPercent(jobStats.applications, views),
      deadline: job.deadline,
      createdAt: job.createdAt,
    };
  });

  enrichedJobs.sort((a, b) => {
    if (sortBy === "views") {
      return b.viewCount - a.viewCount || b.applications - a.applications;
    }
    if (sortBy === "conversion") {
      return b.conversionRate - a.conversionRate || b.applications - a.applications;
    }
    return b.applications - a.applications || b.viewCount - a.viewCount;
  });

  const jobPerformance = enrichedJobs.slice(jobSkip, jobSkip + jobLimit);
  const jobsMeta = buildMeta(jobPage, jobLimit, enrichedJobs.length);

  const applicationsOverTime = buildZeroFilledDailyTrend(
    dateKeys,
    appFacet.dailyTrend as Array<{ _id: string; count: number }>
  );

  return {
    company: {
      _id: company._id.toString(),
      name: company.name,
      slug: company.slug,
      verifyStatus: company.verifyStatus,
    },
    days,
    sort: sortBy,
    overview: {
      totalJobs: jobSummary.totalJobs,
      publishedJobs: jobSummary.publishedJobs,
      draftJobs: jobSummary.draftJobs,
      closedJobs: jobSummary.closedJobs,
      totalViews: jobSummary.totalViews,
      totalApplications,
      hiredCount,
      upcomingInterviews,
      viewToApplyRate: toPercent(totalApplications, jobSummary.totalViews),
      applyToHireRate: toPercent(hiredCount, totalApplications),
    },
    funnel,
    outcomes,
    applicationsOverTime,
    jobPerformance,
    jobsMeta,
  };
};

const getAdminOverviewAnalytics = async (query: Record<string, unknown>) => {
  const days = parseDaysParam(query.days, query.range);
  const { startDate, dateKeys } = buildDailyDateRange(days);

  const [userAggResult, companyRows, jobAggResult, appAggResult] =
    await Promise.all([
      User.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        {
          $facet: {
            byRole: [{ $group: { _id: "$role", count: { $sum: 1 } } }],
            byStatus: [{ $group: { _id: "$accountStatus", count: { $sum: 1 } } }],
          },
        },
      ]),
      Company.aggregate([
        { $group: { _id: "$verifyStatus", count: { $sum: 1 } } },
      ]),
      Job.aggregate([
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalJobs: { $sum: 1 },
                  totalViews: { $sum: { $ifNull: ["$viewCount", 0] } },
                },
              },
            ],
            byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
            byModeration: [
              {
                $group: {
                  _id: {
                    $ifNull: ["$moderationStatus", JobModerationStatus.ACTIVE],
                  },
                  count: { $sum: 1 },
                },
              },
            ],
          },
        },
      ]),
      Application.aggregate([
        {
          $facet: {
            total: [{ $count: "count" }],
            dailyTrend: [
              { $match: { createdAt: { $gte: startDate } } },
              {
                $group: {
                  _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                  },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
          },
        },
      ]),
    ]);

  const userFacet = userAggResult[0] ?? { byRole: [], byStatus: [] };
  const userRoleMap = toCountMap(
    userFacet.byRole as Array<{ _id: string; count: number }>
  );
  const userStatusMap = toCountMap(
    userFacet.byStatus as Array<{ _id: string; count: number }>
  );

  const candidateCount = userRoleMap.get(Role.CANDIDATE) ?? 0;
  const employerCount = userRoleMap.get(Role.EMPLOYER) ?? 0;
  const superAdminCount = userRoleMap.get(Role.SUPER_ADMIN) ?? 0;
  const totalUsers = candidateCount + employerCount + superAdminCount;

  const companyStatusMap = toCountMap(
    companyRows as Array<{ _id: string; count: number }>
  );
  const pendingCompanies = companyStatusMap.get(VerifyStatus.PENDING) ?? 0;
  const approvedCompanies = companyStatusMap.get(VerifyStatus.APPROVED) ?? 0;
  const rejectedCompanies = companyStatusMap.get(VerifyStatus.REJECTED) ?? 0;
  const totalCompanies =
    pendingCompanies + approvedCompanies + rejectedCompanies;

  const jobFacet = jobAggResult[0] ?? {
    summary: [],
    byStatus: [],
    byModeration: [],
  };
  const jobSummary = jobFacet.summary[0] ?? { totalJobs: 0, totalViews: 0 };
  const jobStatusMap = toCountMap(
    jobFacet.byStatus as Array<{ _id: string; count: number }>
  );
  const jobModerationMap = toCountMap(
    jobFacet.byModeration as Array<{ _id: string; count: number }>
  );

  const appFacet = appAggResult[0] ?? { total: [], dailyTrend: [] };
  const totalApplications: number = appFacet.total[0]?.count ?? 0;
  const applicationsOverTime = buildZeroFilledDailyTrend(
    dateKeys,
    appFacet.dailyTrend as Array<{ _id: string; count: number }>
  );

  return {
    days,
    range: `${days}d`,
    users: {
      total: totalUsers,
      byRole: {
        CANDIDATE: candidateCount,
        EMPLOYER: employerCount,
        SUPER_ADMIN: superAdminCount,
      },
      byStatus: {
        ACTIVE: userStatusMap.get(AccountStatus.ACTIVE) ?? 0,
        INACTIVE: userStatusMap.get(AccountStatus.INACTIVE) ?? 0,
        BLOCKED: userStatusMap.get(AccountStatus.BLOCKED) ?? 0,
      },
    },
    companies: {
      total: totalCompanies,
      byStatus: {
        PENDING: pendingCompanies,
        APPROVED: approvedCompanies,
        REJECTED: rejectedCompanies,
      },
    },
    jobs: {
      total: jobSummary.totalJobs ?? 0,
      totalViews: jobSummary.totalViews ?? 0,
      byStatus: {
        DRAFT: jobStatusMap.get(JobStatus.DRAFT) ?? 0,
        PUBLISHED: jobStatusMap.get(JobStatus.PUBLISHED) ?? 0,
        CLOSED: jobStatusMap.get(JobStatus.CLOSED) ?? 0,
      },
      byModeration: {
        ACTIVE: jobModerationMap.get(JobModerationStatus.ACTIVE) ?? 0,
        HIDDEN: jobModerationMap.get(JobModerationStatus.HIDDEN) ?? 0,
      },
    },
    applications: {
      total: totalApplications,
    },
    applicationsOverTime,
  };
};

export const AnalyticsServices = {
  getEmployerAnalytics,
  getAdminOverviewAnalytics,
};
