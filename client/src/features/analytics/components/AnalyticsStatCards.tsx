"use client";

import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileText,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  AnalyticsOutcomes,
  AnalyticsOverview,
} from "@/types/analytics.types";

interface AnalyticsStatCardsProps {
  overview: AnalyticsOverview;
  outcomes: AnalyticsOutcomes;
}

export function AnalyticsStatCards({
  overview,
  outcomes,
}: AnalyticsStatCardsProps) {
  const cards = [
    {
      label: "Total Jobs",
      value: overview.totalJobs.toLocaleString(),
      helper: `${overview.publishedJobs} published · ${overview.draftJobs} draft · ${overview.closedJobs} closed`,
      icon: Briefcase,
    },
    {
      label: "Total Views",
      value: overview.totalViews.toLocaleString(),
      helper: `${overview.viewToApplyRate}% view-to-apply rate`,
      icon: Eye,
    },
    {
      label: "Applications",
      value: overview.totalApplications.toLocaleString(),
      helper: `${overview.applyToHireRate}% apply-to-hire rate`,
      icon: FileText,
    },
    {
      label: "Upcoming Interviews",
      value: overview.upcomingInterviews.toLocaleString(),
      helper: "Scheduled from now onward",
      icon: CalendarClock,
    },
    {
      label: "Hired",
      value: overview.hiredCount.toLocaleString(),
      helper: `${outcomes.rejected} rejected · ${outcomes.withdrawn} withdrawn`,
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="min-w-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {item.label}
              </CardTitle>
              <Icon className="size-4 shrink-0 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight text-foreground">
                {item.value}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{item.helper}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
