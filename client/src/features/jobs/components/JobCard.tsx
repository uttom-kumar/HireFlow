import {
  Briefcase,
  Building2,
  Calendar,
  MapPin,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SaveJobButton } from "@/features/jobs/components/SaveJobButton";
import {
  formatJobDate,
  formatJobSalary,
  getJobCompanyInfo,
  JOB_TYPE_LABELS,
  WORK_MODE_LABELS,
} from "@/features/jobs/job.utils";
import type { IJob } from "@/types/job.types";

interface JobCardProps {
  job: IJob;
  isUnavailable?: boolean;
  showSaveButton?: boolean;
  showSaveLabel?: boolean;
}

export function JobCard({
  job,
  isUnavailable = false,
  showSaveButton = true,
  showSaveLabel = false,
}: JobCardProps) {
  const company = getJobCompanyInfo(job.companyId);
  const skills = job.skills ?? [];
  const visibleSkills = skills.slice(0, 4);
  const remainingSkills = skills.length - visibleSkills.length;

  return (
    <Card className="flex flex-col justify-between transition-colors hover:border-primary/40">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-lg leading-snug">
              <Link
                href={`/jobs/${job._id}`}
                className="hover:text-primary hover:underline"
              >
                {job.title}
              </Link>
            </CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-1.5 text-sm">
              <Building2 className="size-3.5 shrink-0" />
              {company?.slug ? (
                <Link
                  href={`/companies/${company.slug}`}
                  className="font-medium text-foreground hover:text-primary hover:underline"
                >
                  {company.name}
                </Link>
              ) : (
                <span>{company?.name ?? "Verified Company"}</span>
              )}
            </CardDescription>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {isUnavailable && (
              <Badge variant="destructive">No longer available</Badge>
            )}
            <Badge variant="secondary">
              {JOB_TYPE_LABELS[job.type] ?? job.type}
            </Badge>
            <Badge variant="outline">
              {WORK_MODE_LABELS[job.workMode] ?? job.workMode}
            </Badge>
            {showSaveButton && (
              <SaveJobButton
                jobId={job._id}
                isSaved={job.isSaved}
                showLabel={showSaveLabel}
              />
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pb-4 text-sm">
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Wallet className="size-3.5" />
            {formatJobSalary(job.salary)}
          </span>
          {job.experienceLevel && (
            <span className="inline-flex items-center gap-1">
              <Briefcase className="size-3.5" />
              {job.experienceLevel}
            </span>
          )}
        </div>

        {visibleSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibleSkills.map((skill) => (
              <Badge key={skill} variant="secondary" className="font-normal">
                {skill}
              </Badge>
            ))}
            {remainingSkills > 0 && (
              <Badge variant="outline" className="font-normal">
                +{remainingSkills} more
              </Badge>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-2 border-t border-border pt-3">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="size-3.5" />
          Deadline: {formatJobDate(job.deadline)}
        </span>

        {isUnavailable ? (
          <Button size="sm" variant="secondary" disabled>
            Applications closed
          </Button>
        ) : (
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href={`/jobs/${job._id}`} />}
          >
            View Details
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
