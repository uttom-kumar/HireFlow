"use client";

import { BarChart3, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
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

const trendChartConfig = {
  applications: {
    label: "Applications",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

const funnelChartConfig = {
  count: {
    label: "Candidates",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

function formatShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function AnalyticsCharts({
  days,
  applicationsOverTime,
  funnel,
  outcomes,
}: AnalyticsChartsProps) {
  const hasTrendApplications = applicationsOverTime.some(
    (point) => point.applications > 0
  );
  const hasFunnelActivity =
    funnel.some((item) => item.count > 0) ||
    outcomes.rejected > 0 ||
    outcomes.withdrawn > 0;

  const funnelData = funnel.map((item) => ({
    stage: item.stage,
    label: STAGE_LABELS[item.stage] ?? item.stage,
    count: item.count,
  }));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="size-4 text-muted-foreground" />
            <span>Applications Over Time</span>
          </CardTitle>
          <CardDescription>
            Daily candidate applications over the last {days} days
          </CardDescription>
        </CardHeader>
        <CardContent className="min-w-0">
          {!hasTrendApplications ? (
            <div className="flex h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
              <TrendingUp className="mb-2 size-8 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                No applications in the last {days} days
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Once candidates apply to your published jobs, daily trends will
                appear here.
              </p>
            </div>
          ) : (
            <ChartContainer
              config={trendChartConfig}
              className="aspect-auto h-[260px] w-full"
            >
              <LineChart
                accessibilityLayer
                data={applicationsOverTime}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={24}
                  tickFormatter={formatShortDate}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(value) => formatShortDate(String(value))}
                    />
                  }
                />
                <Line
                  dataKey="applications"
                  type="monotone"
                  stroke="var(--color-applications)"
                  strokeWidth={2}
                  dot={days <= 30}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="size-4 text-muted-foreground" />
            <span>Hiring Funnel</span>
          </CardTitle>
          <CardDescription>
            Applications reaching each stage across your pipeline history
          </CardDescription>
        </CardHeader>
        <CardContent className="min-w-0">
          {!hasFunnelActivity ? (
            <div className="flex h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
              <BarChart3 className="mb-2 size-8 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                No pipeline data yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Stage progression from Applied through Hired will display here
                once applications arrive.
              </p>
            </div>
          ) : (
            <ChartContainer
              config={funnelChartConfig}
              className="aspect-auto h-[260px] w-full"
            >
              <BarChart
                accessibilityLayer
                data={funnelData}
                layout="vertical"
                margin={{ top: 4, right: 28, left: 4, bottom: 4 }}
              >
                <CartesianGrid horizontal={false} />
                <YAxis
                  dataKey="label"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={76}
                />
                <XAxis
                  dataKey="count"
                  type="number"
                  allowDecimals={false}
                  hide
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Bar
                  dataKey="count"
                  fill="var(--color-count)"
                  radius={6}
                  barSize={26}
                >
                  <LabelList
                    dataKey="count"
                    position="right"
                    offset={8}
                    className="fill-foreground text-xs font-medium"
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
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
        </CardFooter>
      </Card>
    </div>
  );
}
