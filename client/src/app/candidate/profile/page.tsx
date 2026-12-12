"use client";

import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  RefreshCw,
} from "lucide-react";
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
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateProfileCompletion } from "@/features/candidate/candidate.validation";
import { useGetMyCandidateProfileQuery } from "@/features/candidate/candidateApi";
import { CandidateProfileForm } from "@/features/candidate/components/CandidateProfileForm";
import { JobAlertCard } from "@/features/candidate/components/JobAlertCard";
import { ProfileAvatarCard } from "@/features/candidate/components/ProfileAvatarCard";
import { ResumeUploadCard } from "@/features/candidate/components/ResumeUploadCard";
import { getApiErrorMessage } from "@/lib/apiClient";

export default function CandidateProfilePage() {
  const {
    data: profileRes,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetMyCandidateProfileQuery();

  const profile = profileRes?.data;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load candidate profile</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {getApiErrorMessage(
                error,
                "Failed to fetch your candidate profile."
              )}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const completion = calculateProfileCompletion(profile);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Profile &amp; CV
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Build your candidate profile and upload your PDF CV for job
            applications.
          </p>
        </div>

        {isFetching && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            Syncing
          </span>
        )}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Profile Completion</CardTitle>
              <CardDescription>
                {completion.completedCount === completion.totalCount
                  ? "Your profile is ready for job applications."
                  : "Complete all 4 core sections (skills, experience, education, CV) to stand out."}
              </CardDescription>
            </div>
            <Badge
              variant={
                completion.percentage === 100 ? "default" : "secondary"
              }
            >
              {completion.completedCount} / {completion.totalCount} Complete
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={completion.percentage}>
            <ProgressLabel>Completion</ProgressLabel>
            <ProgressValue />
          </Progress>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {completion.items.map((item) => (
              <div
                key={item.key}
                className="flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2 text-sm"
              >
                {item.completed ? (
                  <CheckCircle2 className="size-4 shrink-0 text-success" />
                ) : (
                  <Circle className="size-4 shrink-0 text-muted-foreground" />
                )}
                <span
                  className={
                    item.completed
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                  }
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {completion.completedCount === 0 && (
        <Alert>
          <AlertCircle className="size-4" />
          <AlertTitle>Your profile is still empty</AlertTitle>
          <AlertDescription>
            Start by uploading your PDF CV and adding your skills, work
            experience, and education below.
          </AlertDescription>
        </Alert>
      )}

      <ProfileAvatarCard />

      <ResumeUploadCard hasResume={Boolean(profile.hasResume)} />

      <JobAlertCard />

      <CandidateProfileForm
        key={profile._id ?? "new-candidate-profile"}
        profile={profile}
      />
    </div>
  );
}
