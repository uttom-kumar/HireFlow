"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { Bookmark } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  useSaveJobMutation,
  useUnsaveJobMutation,
} from "@/features/applications/applicationApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";

interface SaveJobButtonProps {
  jobId: string;
  isSaved?: boolean;
  showLabel?: boolean;
  variant?: "ghost" | "outline" | "secondary";
  size?: "icon-sm" | "sm" | "lg";
  className?: string;
}

export function SaveJobButton({
  jobId,
  isSaved = false,
  showLabel = false,
  variant = "ghost",
  size = "icon-sm",
  className,
}: SaveJobButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isAuthInitialized } = useAppSelector(
    (state) => state.auth
  );

  const [saveJob, { isLoading: isSaving }] = useSaveJobMutation();
  const [unsaveJob, { isLoading: isUnsaving }] = useUnsaveJobMutation();

  if (!isAuthInitialized) {
    return null;
  }

  if (isAuthenticated && user && user.role !== "CANDIDATE") {
    return null;
  }

  const isMutating = isSaving || isUnsaving;

  const handleToggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated || !user) {
      const currentPath =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : pathname;
      router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
      return;
    }

    if (isMutating) return;

    try {
      if (isSaved) {
        const res = await unsaveJob(jobId).unwrap();
        toast.success(res.message || "Removed from saved jobs.");
      } else {
        const res = await saveJob(jobId).unwrap();
        toast.success(res.message || "Job saved.");
      }
    } catch (err) {
      const status = (err as FetchBaseQueryError | undefined)?.status;
      if (!isSaved && status === 409) {
        toast.info("This job is already in your saved list.");
        return;
      }

      toast.error(
        getApiErrorMessage(err, "Failed to update saved job status.")
      );
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={isMutating}
      onClick={handleToggle}
      aria-label={isSaved ? "Unsave job" : "Save job"}
      aria-pressed={isSaved}
      title={isSaved ? "Remove from saved jobs" : "Save job"}
      className={cn(isSaved && "text-primary", className)}
    >

      {showLabel && <span>{isSaved ? <Bookmark className={cn("size-4 cursor-pointer", isSaved && "fill-current")} /> : <Bookmark className={cn("size-4 cursor-pointer", isSaved && "fill-current")} />}</span>}
    </Button>
  );
}
