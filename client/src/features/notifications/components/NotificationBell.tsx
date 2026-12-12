"use client";

import { Bell, CheckCheck, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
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
import type { INotification } from "@/types/notification.types";

const POLLING_INTERVAL_MS = 30_000;

function formatRelativeTime(isoDate: string): string {
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) return "";
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function getSafeInternalLink(link?: string): string {
  if (!link) return "/notifications";
  if (link.startsWith("/") && !link.startsWith("//")) {
    return link;
  }
  return "/notifications";
}

export function NotificationBell() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const canPoll = Boolean(isAuthenticated && user);

  const { data: unreadRes } = useGetUnreadNotificationCountQuery(undefined, {
    skip: !canPoll,
    pollingInterval: POLLING_INTERVAL_MS,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const {
    data: listRes,
    isLoading: isListLoading,
    isFetching: isListFetching,
  } = useGetMyNotificationsQuery(
    { page: 1, limit: 5 },
    {
      skip: !canPoll || !menuOpen,
      refetchOnMountOrArgChange: true,
    }
  );

  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] =
    useMarkAllNotificationsReadMutation();

  if (!canPoll) {
    return null;
  }

  const unreadCount = unreadRes?.data?.unreadCount ?? 0;
  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);
  const notifications = listRes?.data ?? [];

  const handleNotificationClick = async (notification: INotification) => {
    setMenuOpen(false);
    if (!notification.isRead) {
      try {
        await markRead(notification._id).unwrap();
      } catch {
        // Navigation still proceeds cleanly
      }
    }
    router.push(getSafeInternalLink(notification.link));
  };

  const handleMarkAllRead = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (unreadCount === 0 || isMarkingAll) return;

    try {
      await markAllRead().unwrap();
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to mark notifications read."));
    }
  };

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative"
          />
        }
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
            {badgeLabel}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 sm:w-96">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between gap-2 py-2">
            <span className="text-sm font-semibold text-foreground">
              Notifications
            </span>
            <div className="flex items-center gap-1.5">
              <NotificationSoundToggle compact />
              <DesktopPushToggle compact />
              {unreadCount > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={isMarkingAll}
                  onClick={handleMarkAllRead}
                >
                  {isMarkingAll ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <CheckCheck className="size-3" />
                  )}
                  <span>Mark all read</span>
                </Button>
              )}
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {isListLoading || (isListFetching && notifications.length === 0) ? (
          <div className="space-y-2 p-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            You have no notifications yet.
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {notifications.map((item) => (
              <DropdownMenuItem
                key={item._id}
                onClick={() => handleNotificationClick(item)}
                className={cn(
                  "flex cursor-pointer flex-col items-start gap-1 rounded-md px-3 py-2.5",
                  !item.isRead && "bg-primary/5"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {!item.isRead && (
                      <span className="size-2 shrink-0 rounded-full bg-primary" />
                    )}
                    <span
                      className={cn(
                        "line-clamp-1 text-xs",
                        !item.isRead
                          ? "font-semibold text-foreground"
                          : "font-medium text-foreground"
                      )}
                    >
                      {item.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {item.text}
                </p>
              </DropdownMenuItem>
            ))}
          </div>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          render={<Link href="/notifications" onClick={() => setMenuOpen(false)} />}
          className="justify-center text-xs font-medium text-primary"
        >
          View all notifications
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
