"use client";

import { TrendingUp } from "lucide-react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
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
} from "@/types/analytics.types";

interface ApplicationsTrendChartProps {
  days: AnalyticsDays;
  applicationsOverTime: AnalyticsDailyTrendPoint[];
  title?: string;
  description?: string;
  emptyDescription?: string;
}

const trendChartConfig = {
  applications: {
    label: "Applications",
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

export function ApplicationsTrendChart({
  days,
  applicationsOverTime,
  title = "Applications Over Time",
  description,
  emptyDescription = "Once candidates submit applications, daily trends will appear here.",
}: ApplicationsTrendChartProps) {
  const hasTrendApplications = applicationsOverTime.some(
    (point) => point.applications > 0
  );

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <TrendingUp className="size-4 text-muted-foreground" />
          <span>{title}</span>
        </CardTitle>
        <CardDescription>
          {description ?? `Daily candidate applications over the last ${days} days`}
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
              {emptyDescription}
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
  );
}
