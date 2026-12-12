"use client";

import { AlertCircle, Loader2, Mail, RefreshCw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  useGetMyJobAlertQuery,
  useUpdateMyJobAlertMutation,
} from "@/features/candidate/candidateApi";
import { SkillsTagInput } from "@/features/candidate/components/SkillsTagInput";
import { getApiErrorMessage } from "@/lib/apiClient";
import type { JobType, WorkMode } from "@/types/job.types";

const JOB_TYPE_OPTIONS: Array<{ value: JobType; label: string }> = [
  { value: "FULL_TIME", label: "Full Time" },
  { value: "PART_TIME", label: "Part Time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERNSHIP", label: "Internship" },
];

const WORK_MODE_OPTIONS: Array<{ value: WorkMode; label: string }> = [
  { value: "REMOTE", label: "Remote" },
  { value: "HYBRID", label: "Hybrid" },
  { value: "ONSITE", label: "Onsite" },
];

function toggleArrayValue<T>(list: T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((entry) => entry !== item)
    : [...list, item];
}

export function JobAlertCard() {
  const {
    data: alertRes,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetMyJobAlertQuery();

  const [updateJobAlert, { isLoading: isSaving }] =
    useUpdateMyJobAlertMutation();

  const alertData = alertRes?.data;

  const [enabled, setEnabled] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [workModes, setWorkModes] = useState<WorkMode[]>([]);
  const [location, setLocation] = useState("");
  const [minSalaryInput, setMinSalaryInput] = useState("");

  useEffect(() => {
    if (!alertData) return;
    setEnabled(Boolean(alertData.enabled));
    setSkills(alertData.skills ?? []);
    setJobTypes(alertData.jobTypes ?? []);
    setWorkModes(alertData.workModes ?? []);
    setLocation(alertData.location ?? "");
    setMinSalaryInput(
      typeof alertData.minSalary === "number" ? String(alertData.minSalary) : ""
    );
  }, [alertData]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedSalary = minSalaryInput.trim();
    let minSalary: number | null = null;
    if (trimmedSalary !== "") {
      const parsed = Number(trimmedSalary);
      if (!Number.isFinite(parsed) || parsed < 0) {
        toast.error("Minimum salary must be a valid non-negative number.");
        return;
      }
      minSalary = parsed;
    }

    try {
      await updateJobAlert({
        enabled,
        skills,
        jobTypes,
        workModes,
        location: location.trim(),
        minSalary,
      }).unwrap();
      toast.success(
        enabled
          ? "Job alert emails enabled and preferences saved."
          : "Job alert preferences saved."
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save job alert settings."));
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (isError || !alertData) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="size-4" />
        <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {getApiErrorMessage(error, "Failed to load job alert preferences.")}
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw className="size-3" />
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const profileSkills = alertData.profileSkills ?? [];

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="size-4 text-primary" />
              Job Alert Emails
            </CardTitle>
            <CardDescription>
              Receive an email whenever a new job matching your skills and
              preferences is published.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Label
              htmlFor="job-alert-enabled"
              className="cursor-pointer text-xs font-medium text-muted-foreground"
            >
              {enabled ? "Alerts On" : "Alerts Off"}
            </Label>
            <Switch
              id="job-alert-enabled"
              checked={enabled}
              onCheckedChange={(checked) => setEnabled(Boolean(checked))}
              disabled={isSaving}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-sm font-medium">Alert Skills</Label>
              {skills.length === 0 && (
                <span className="text-xs text-muted-foreground">
                  {profileSkills.length > 0
                    ? `Using your ${profileSkills.length} saved profile skill(s)`
                    : "Add skills here or in your profile below"}
                </span>
              )}
            </div>

            <SkillsTagInput
              value={skills}
              onChange={setSkills}
              disabled={isSaving}
            />

            {skills.length === 0 && profileSkills.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-muted-foreground">
                  Active fallback:
                </span>
                {profileSkills.slice(0, 8).map((skill) => (
                  <Badge key={skill} variant="secondary" className="text-[11px]">
                    {skill}
                  </Badge>
                ))}
                {profileSkills.length > 8 && (
                  <span className="text-[11px] text-muted-foreground">
                    +{profileSkills.length - 8} more
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Preferred Job Types{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (any if empty)
                </span>
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {JOB_TYPE_OPTIONS.map((option) => {
                  const selected = jobTypes.includes(option.value);
                  return (
                    <Button
                      key={option.value}
                      type="button"
                      size="xs"
                      variant={selected ? "default" : "outline"}
                      disabled={isSaving}
                      onClick={() =>
                        setJobTypes((prev) =>
                          toggleArrayValue(prev, option.value)
                        )
                      }
                    >
                      {option.label}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Preferred Work Modes{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (any if empty)
                </span>
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {WORK_MODE_OPTIONS.map((option) => {
                  const selected = workModes.includes(option.value);
                  return (
                    <Button
                      key={option.value}
                      type="button"
                      size="xs"
                      variant={selected ? "default" : "outline"}
                      disabled={isSaving}
                      onClick={() =>
                        setWorkModes((prev) =>
                          toggleArrayValue(prev, option.value)
                        )
                      }
                    >
                      {option.label}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="job-alert-location" className="text-sm font-medium">
                Preferred Location (optional)
              </Label>
              <Input
                id="job-alert-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                maxLength={120}
                placeholder="e.g. Dhaka, Remote"
                disabled={isSaving}
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="job-alert-min-salary"
                className="text-sm font-medium"
              >
                Minimum Salary (optional)
              </Label>
              <Input
                id="job-alert-min-salary"
                type="number"
                min={0}
                value={minSalaryInput}
                onChange={(e) => setMinSalaryInput(e.target.value)}
                placeholder="e.g. 60000"
                disabled={isSaving}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              <span>Save Alert Preferences</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
