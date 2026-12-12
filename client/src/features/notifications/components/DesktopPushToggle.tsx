"use client";

import { BellOff, BellRing, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDesktopPush } from "@/features/notifications/useDesktopPush";
import { cn } from "@/lib/utils";

interface DesktopPushToggleProps {
  compact?: boolean;
  className?: string;
}

export function DesktopPushToggle({
  compact = false,
  className,
}: DesktopPushToggleProps) {
  const {
    isSupported,
    isServerPushEnabled,
    permission,
    isSubscribed,
    isToggling,
    toggleDesktopPush,
  } = useDesktopPush();

  if (!isSupported || !isServerPushEnabled) {
    return null;
  }

  const isDenied = permission === "denied" && !isSubscribed;
  const label = compact
    ? isSubscribed
      ? "Alerts On"
      : isDenied
        ? "Blocked"
        : "Desktop Alerts"
    : isSubscribed
      ? "Desktop Alerts On"
      : isDenied
        ? "Desktop Alerts Blocked"
        : "Enable Desktop Alerts";

  return (
    <Button
      type="button"
      variant={isSubscribed ? "secondary" : "outline"}
      size={compact ? "xs" : "sm"}
      disabled={isToggling}
      title={
        isSubscribed
          ? "Click to disable background Windows/desktop alerts"
          : isDenied
            ? "Notifications are blocked in your browser site settings"
            : "Enable Windows/desktop alerts even when browser tabs are closed"
      }
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void toggleDesktopPush();
      }}
      className={cn(
        isSubscribed && "text-primary",
        isDenied && "text-muted-foreground",
        className
      )}
    >
      {isToggling ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : isDenied ? (
        <BellOff className="size-3.5" />
      ) : (
        <BellRing className="size-3.5" />
      )}
      <span>{label}</span>
    </Button>
  );
}
