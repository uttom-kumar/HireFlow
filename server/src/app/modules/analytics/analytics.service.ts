import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelpers/appError";
import { buildMeta, parsePagination } from "../../utility/queryHelper";
import { ApplicationStage } from "../applications/application.interface";
import { Application } from "../applications/application.model";
import { Company } from "../companies/company.model";
import { MembershipStatus } from "../companies/membership.interface";
import { Membership } from "../companies/membership.model";
import { InterviewStatus } from "../interviews/interview.interface";
import { Interview } from "../interviews/interview.model";
import { JobStatus } from "../jobs/job.interface";
import { Job } from "../jobs/job.model";

const ALLOWED_DAYS = new Set([7, 30, 90]);
const ALLOWED_JOB_SORTS = new Set(["applications", "views", "conversion"]);

const FUNNEL_STAGES: ApplicationStage[] = [
  ApplicationStage.APPLIED,
  ApplicationStage.SCREENING,
  ApplicationStage.INTERVIEW,
  ApplicationStage.OFFER,
  ApplicationStage.HIRED,
];

function parseDaysParam(rawDays: unknown): number {
  if (rawDays === undefined || rawDays === "") return 30;
  const parsed = Number(rawDays);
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

const getEmployerAnalytics = async (
  userId: string,
  query: Record<string, unknown>
) => {
  const days = parseDaysParam(query.days);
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

  const dailyMap = new Map<string, number>();
  for (const row of appFacet.dailyTrend as Array<{
    _id: string;
    count: number;
  }>) {
    dailyMap.set(row._id, row.count);
  }

  const applicationsOverTime = dateKeys.map((date) => ({
    date,
    applications: dailyMap.get(date) ?? 0,
  }));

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

export const AnalyticsServices = {
  getEmployerAnalytics,
};
