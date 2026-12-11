"use client";

import { StatusBadge } from "@/components/shared/StatusBadge";
import { ApplicationsTrendChart } from "@/features/analytics/components/ApplicationsTrendChart";
import { CategoryDistributionChart } from "@/features/analytics/components/CategoryDistributionChart";
import type {
  AnalyticsDailyTrendPoint,
  AnalyticsDays,
  AnalyticsFunnelItem,
  AnalyticsOutcomes,
} from "@/types/analytics.types";

interface AnalyticsChartsProps {
  days: AnalyticsDays;
  applicationsOverTime: AnalyticsDailyTrendPoint[];
  funnel: AnalyticsFunnelItem[];
  outcomes: AnalyticsOutcomes;
}

const STAGE_LABELS: Record<string, string> = {
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
};

export function AnalyticsCharts({
  days,
  applicationsOverTime,
  funnel,
  outcomes,
}: AnalyticsChartsProps) {
  const funnelItems = funnel.map((item) => ({
    label: STAGE_LABELS[item.stage] ?? item.stage,
    count: item.count,
  }));

  const hasOutcomes = outcomes.rejected > 0 || outcomes.withdrawn > 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ApplicationsTrendChart
        days={days}
        applicationsOverTime={applicationsOverTime}
        description={`Daily candidate applications over the last ${days} days`}
        emptyDescription="Once candidates apply to your published jobs, daily trends will appear here."
      />

      <CategoryDistributionChart
        title="Hiring Funnel"
        description="Applications reaching each stage across your pipeline history"
        items={
          funnelItems.some((item) => item.count > 0) || hasOutcomes
            ? funnelItems
            : []
        }
        seriesLabel="Candidates"
        emptyTitle="No pipeline data yet"
        emptyDescription="Stage progression from Applied through Hired will display here once applications arrive."
        footer={
          <>
            <span>Closed outcomes (excluded from funnel):</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <StatusBadge status="REJECTED" />
                <span className="font-semibold text-foreground">
                  {outcomes.rejected}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <StatusBadge status="WITHDRAWN" />
                <span className="font-semibold text-foreground">
                  {outcomes.withdrawn}
                </span>
              </span>
            </div>
          </>
        }
      />
    </div>
  );
}
