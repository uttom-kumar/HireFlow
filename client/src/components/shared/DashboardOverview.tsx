"use client";

import { Inbox } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppSelector } from "@/store/hooks";
import { AccountStatus } from "@/types/auth.types";

const ACCOUNT_STATUS_STYLE: Record<
  AccountStatus,
  { variant: "default" | "secondary" | "destructive"; className?: string }
> = {
  ACTIVE: {
    variant: "default",
    className: "bg-success text-success-foreground",
  },
  INACTIVE: {
    variant: "secondary",
  },
  BLOCKED: {
    variant: "destructive",
  },
};

export interface DashboardStat {
  label: string;
  value: string;
  helper: string;
}

interface DashboardOverviewProps {
  heading: string;
  subtitle: string;
  stats: DashboardStat[];
  emptyTitle: string;
  emptyDescription: string;
}

export function DashboardOverview({
  heading,
  subtitle,
  stats,
  emptyTitle,
  emptyDescription,
}: DashboardOverviewProps) {
  const { user, isAuthInitialized } = useAppSelector((state) => state.auth);

  if (!isAuthInitialized) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {heading}
            {user ? `, ${user.name}` : ""}
          </h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        {user && (
          <Badge
            variant={ACCOUNT_STATUS_STYLE[user.accountStatus].variant}
            className={ACCOUNT_STATUS_STYLE[user.accountStatus].className}
          >
            Status: {user.accountStatus}
          </Badge>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl">{stat.value}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{stat.helper}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Alert>
        <Inbox />
        <AlertTitle>{emptyTitle}</AlertTitle>
        <AlertDescription>{emptyDescription}</AlertDescription>
      </Alert>
    </div>
  );
}
