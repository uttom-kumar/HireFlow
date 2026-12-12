"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  Loader2,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDashboardPathByRole } from "@/features/auth/auth.utils";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { DesktopPushToggle } from "@/features/notifications/components/DesktopPushToggle";
import { NotificationSoundToggle } from "@/features/notifications/components/NotificationSoundToggle";
import {
  useGetMyNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/features/notifications/notificationApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import type {
  INotification,
  NotificationType,
} from "@/types/notification.types";

type NotificationFilterTab = "ALL" | "UNREAD";

const PAGE_LIMIT = 10;

const TYPE_LABELS: Record<NotificationType, string> = {
  APPLICATION_RECEIVED: "Application",
  STAGE_CHANGED: "Stage Update",
  COMPANY_VERIFIED: "Company",
  JOB_MODERATED: "Moderation",
  TEAM_INVITED: "Team",
  INTERVIEW_SCHEDULED: "Interview",
  INTERVIEW_RESCHEDULED: "Interview Update",
  INTERVIEW_CANCELLED: "Interview Cancelled",
  MESSAGE_RECEIVED: "Message",
};

function isFilterTab(value: unknown): value is NotificationFilterTab {
  return value === "ALL" || value === "UNREAD";
}

function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getSafeInternalLink(link?: string): string | null {
  if (!link) return null;
  if (link.startsWith("/") && !link.startsWith("//")) {
    return link;
  }
  return null;
}

function NotificationsContent() {
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const [filterTab, setFilterTab] = useState<NotificationFilterTab>("ALL");
  const [page, setPage] = useState(1);

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetMyNotificationsQuery(
    {
      page,
      limit: PAGE_LIMIT,
      isRead: filterTab === "UNREAD" ? false : undefined,
    },
    {
      pollingInterval: 30_000,
      refetchOnFocus: true,
    }
  );

  const { data: unreadRes } = useGetUnreadNotificationCountQuery(undefined, {
    pollingInterval: 30_000,
  });

  const [markRead, { isLoading: isMarkingOne }] =
    useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] =
    useMarkAllNotificationsReadMutation();

  const notifications = response?.data ?? [];
  const meta = response?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const totalCount = meta?.total ?? notifications.length;
  const unreadCount = unreadRes?.data?.unreadCount ?? 0;
  const dashboardHref = user ? getDashboardPathByRole(user.role) : "/";

  const handleTabChange = (value: unknown) => {
    if (!isFilterTab(value)) return;
    setFilterTab(value);
    setPage(1);
  };

  const handleMarkOneRead = async (notification: INotification) => {
    if (notification.isRead) return;
    try {
      await markRead(notification._id).unwrap();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to mark as read."));
    }
  };

  const handleOpenNotification = async (notification: INotification) => {
    if (!notification.isRead) {
      try {
        await markRead(notification._id).unwrap();
      } catch {
        // Proceed with navigation even if mark read fails
      }
    }
    const target = getSafeInternalLink(notification.link);
    if (target) {
      router.push(target);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    try {
      await markAllRead().unwrap();
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Failed to mark all notifications read.")
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-muted/20">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Button
              variant="ghost"
              size="sm"
              className="mb-2 -ml-2 text-muted-foreground"
              nativeButton={false}
              render={<Link href={dashboardHref} />}
            >
              <ArrowLeft className="size-4" />
              Back to Dashboard
            </Button>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Notifications
              </h1>
              {unreadCount > 0 && (
                <Badge variant="default">{unreadCount} unread</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Stay updated on applications, hiring stage changes, company
              verification, and team invites.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <NotificationSoundToggle />
            <DesktopPushToggle />

            <Tabs value={filterTab} onValueChange={handleTabChange}>
              <TabsList>
                <TabsTrigger value="ALL">All</TabsTrigger>
                <TabsTrigger value="UNREAD">Unread</TabsTrigger>
              </TabsList>
            </Tabs>

            <Button
              variant="outline"
              size="sm"
              disabled={unreadCount === 0 || isMarkingAll}
              onClick={handleMarkAllRead}
            >
              {isMarkingAll ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <CheckCheck className="size-3.5" />
              )}
              <span>Mark all read</span>
            </Button>
          </div>
        </div>

        {isLoading ? (
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-4 w-72" />
            </CardHeader>
            <CardContent className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-20 w-full" />
              ))}
            </CardContent>
          </Card>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Unable to load notifications</AlertTitle>
            <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>
                {getApiErrorMessage(error, "Failed to fetch notifications.")}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={isFetching}
                onClick={() => refetch()}
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : notifications.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Bell className="size-6" />
              </div>
              <CardTitle className="text-base">
                {filterTab === "UNREAD"
                  ? "You are all caught up"
                  : "No notifications yet"}
              </CardTitle>
              <CardDescription className="mt-1 max-w-md">
                {filterTab === "UNREAD"
                  ? "You have no unread notifications right now."
                  : "Notifications about applications, verification, and team updates will appear here."}
              </CardDescription>
              {filterTab === "UNREAD" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => setFilterTab("ALL")}
                >
                  View all notifications
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="space-y-3">
              {notifications.map((item) => {
                const targetLink = getSafeInternalLink(item.link);

                return (
                  <Card
                    key={item._id}
                    className={cn(
                      "transition-colors",
                      !item.isRead && "border-primary/30 bg-primary/5"
                    )}
                  >
                    <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {!item.isRead && (
                            <span
                              className="size-2 shrink-0 rounded-full bg-primary"
                              aria-label="Unread"
                            />
                          )}
                          <span className="font-semibold text-foreground">
                            {item.title}
                          </span>
                          <Badge variant="secondary">
                            {TYPE_LABELS[item.type] ?? item.type}
                          </Badge>
                        </div>

                        <p className="text-sm text-muted-foreground">
                          {item.text}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(item.createdAt)}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {!item.isRead && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isMarkingOne}
                            onClick={() => handleMarkOneRead(item)}
                          >
                            <Check className="size-3.5" />
                            <span>Mark read</span>
                          </Button>
                        )}
                        {targetLink && (
                          <Button
                            size="sm"
                            variant={item.isRead ? "outline" : "default"}
                            onClick={() => handleOpenNotification(item)}
                          >
                            <span>Open</span>
                            <ArrowUpRight className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Page {meta?.page ?? page} of {totalPages} ({totalCount} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || isFetching}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || isFetching}
                  onClick={() => setPage((prev) => prev + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <ProtectedRoute allowedRoles={["CANDIDATE", "EMPLOYER", "SUPER_ADMIN"]}>
      <NotificationsContent />
    </ProtectedRoute>
  );
}
