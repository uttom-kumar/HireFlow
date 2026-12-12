"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  isNotificationSoundEnabled,
  NOTIFICATION_SOUND_SYNC_EVENT,
  playNotificationSound,
  setNotificationSoundEnabled,
} from "@/lib/notificationSound";
import { cn } from "@/lib/utils";

interface NotificationSoundToggleProps {
  compact?: boolean;
  className?: string;
}

export function NotificationSoundToggle({
  compact = false,
  className,
}: NotificationSoundToggleProps) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSoundEnabled(isNotificationSoundEnabled());
    };

    sync();
    setMounted(true);

    window.addEventListener(NOTIFICATION_SOUND_SYNC_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(NOTIFICATION_SOUND_SYNC_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!mounted) {
    return null;
  }

  const handleToggle = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    const nextEnabled = !soundEnabled;
    setNotificationSoundEnabled(nextEnabled);
    setSoundEnabled(nextEnabled);

    if (nextEnabled) {
      await playNotificationSound(undefined, { force: true });
      toast.success("Notification sound enabled.");
    } else {
      toast.info("Notification sound muted.");
    }
  };

  return (
    <Button
      type="button"
      variant={soundEnabled ? "secondary" : "outline"}
      size={compact ? "icon-xs" : "sm"}
      aria-label={
        soundEnabled ? "Mute notification sound" : "Enable notification sound"
      }
      title={
        soundEnabled
          ? "Notification sound is on (click to mute)"
          : "Notification sound is muted (click to turn on)"
      }
      onClick={handleToggle}
      className={cn(
        soundEnabled ? "text-primary" : "text-muted-foreground",
        className
      )}
    >
      {soundEnabled ? (
        <Volume2 className="size-3.5" />
      ) : (
        <VolumeX className="size-3.5" />
      )}
      {!compact && (
        <span>{soundEnabled ? "Sound On" : "Sound Muted"}</span>
      )}
    </Button>
  );
}
