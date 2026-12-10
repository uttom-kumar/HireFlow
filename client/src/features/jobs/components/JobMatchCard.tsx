"use client";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Info,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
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
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetJobMatchQuery } from "@/features/jobs/jobApi";
import { getApiErrorMessage } from "@/lib/apiClient";

interface JobMatchCardProps {
  jobId: string;
}

const EXPERIENCE_STATUS_LABELS: Record<string, string> = {
  MEETS: "Meets requirement",
  ONE_STEP_BELOW: "One level below",
  BELOW: "Below requirement",
};

export function JobMatchCard({ jobId }: JobMatchCardProps) {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useGetJobMatchQuery(jobId, {
      skip: !jobId,
      refetchOnMountOrArgChange: true,
    });

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-2 w-full" />
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-6 w-20" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="size-4" />
        <AlertTitle>Unable to load match score</AlertTitle>
        <AlertDescription className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <span>
            {getApiErrorMessage(error, "Could not calculate job match.")}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw className="size-3.5" />
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const match = data?.data;
  if (!match) return null;

  if (match.score === null) {
    const needsSkillsHint =
      match.reason === "NO_PROFILE" ||
      match.reason === "MISSING_PROFILE_SKILLS";

    return (
      <Card className="border-dashed bg-muted/20">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-primary" />
              <span>Skill Match Check</span>
            </CardTitle>
            <Badge variant="outline">Suggestion only</Badge>
          </div>
          <CardDescription>
            {needsSkillsHint
              ? "Skill add korun — Add skills to your candidate profile to see your match score for this role."
              : match.message ||
                "Match score is unavailable because this job does not specify required skills."}
          </CardDescription>
        </CardHeader>
        {needsSkillsHint && (
          <CardContent className="pt-0">
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<Link href="/candidate/profile" />}
            >
              <span>Skill add korun</span>
              <ArrowRight className="size-3.5" />
            </Button>
          </CardContent>
        )}
      </Card>
    );
  }

  const totalSkills = match.matchedSkills.length + match.missingSkills.length;
  const experienceStatusText = match.breakdown.experienceMatched
    ? (EXPERIENCE_STATUS_LABELS[match.breakdown.experienceMatched] ?? "")
    : "";

  return (
    <Card className="bg-muted/20">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-primary" />
            <span>Your match: {match.score}%</span>
          </CardTitle>
          <Badge variant="outline">Suggestion only</Badge>
        </div>
        <CardDescription>
          Skills ({match.breakdown.skillScore ?? 0}/75) · Experience (
          {match.breakdown.experienceScore ?? 0}/25
          {experienceStatusText ? ` · ${experienceStatusText}` : ""})
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <Progress value={match.score} aria-label="Job match score" />

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <CheckCircle2 className="size-3.5 text-success" />
              <span>
                Matched skills ({match.matchedSkills.length}/{totalSkills})
              </span>
            </div>
            {match.matchedSkills.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No matching skills yet
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {match.matchedSkills.map((skill) => (
                  <Badge
                    key={skill}
                    className="bg-success text-success-foreground"
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <XCircle className="size-3.5 text-muted-foreground" />
              <span>Missing skills ({match.missingSkills.length})</span>
            </div>
            {match.missingSkills.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                All required skills matched
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {match.missingSkills.map((skill) => (
                  <Badge key={skill} variant="outline">
                    {skill}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Info className="size-3.5 shrink-0" />
          <span>
            Suggestion only — you can still apply regardless of your match score
            ({match.breakdown.candidateYears} yrs profile experience vs{" "}
            {match.breakdown.requiredLevel}).
          </span>
        </p>
      </CardContent>
    </Card>
  );
}
