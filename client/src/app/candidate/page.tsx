"use client";

import { Bookmark, Briefcase, FileText, UserCircle } from "lucide-react";
import Link from "next/link";
import { DashboardOverview } from "@/components/shared/DashboardOverview";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useGetMyApplicationsQuery,
  useGetSavedJobsQuery,
} from "@/features/applications/applicationApi";
import { calculateProfileCompletion } from "@/features/candidate/candidate.validation";
import { useGetMyCandidateProfileQuery } from "@/features/candidate/candidateApi";

export default function CandidateDashboardPage() {
  const { data: profileRes, isLoading: isProfileLoading } =
    useGetMyCandidateProfileQuery();
  const { data: applicationsRes, isLoading: isAppsLoading } =
    useGetMyApplicationsQuery({ page: 1, limit: 1 });
  const { data: savedJobsRes, isLoading: isSavedLoading } =
    useGetSavedJobsQuery({ page: 1, limit: 1 });

  const profile = profileRes?.data;
  const completion = calculateProfileCompletion(profile);
  const applicationsTotal = applicationsRes?.meta?.total ?? 0;
  const savedTotal = savedJobsRes?.meta?.total ?? 0;

  const applicationsValue = isAppsLoading
    ? "Loading..."
    : String(applicationsTotal);

  const savedValue = isSavedLoading ? "Loading..." : String(savedTotal);

  const profileValue = isProfileLoading
    ? "Loading..."
    : `${completion.percentage}% (${profile?.hasResume ? "CV Ready" : "No CV"})`;

  const profileHelper = isProfileLoading
    ? "Checking your profile and CV..."
    : completion.percentage === 100
      ? "Skills, experience, education, and CV complete"
      : `${completion.completedCount} of ${completion.totalCount} core sections complete`;

  return (
    <div className="space-y-6">
      <DashboardOverview
        heading="Welcome"
        subtitle="Candidate workspace — manage your profile, CV, and job applications"
        stats={[
          {
            label: "Applications",
            value: applicationsValue,
            helper: "Track submitted applications and stage history",
          },
          {
            label: "Saved Jobs",
            value: savedValue,
            helper: "Bookmarked jobs saved to apply later",
          },
          {
            label: "Profile & CV",
            value: profileValue,
            helper: profileHelper,
          },
        ]}
        emptyTitle={
          applicationsTotal > 0
            ? `You have ${applicationsTotal} submitted ${applicationsTotal === 1 ? "application" : "applications"}`
            : profile?.hasResume
              ? "Your CV is uploaded and ready"
              : "Complete your profile & upload CV"
        }
        emptyDescription={
          applicationsTotal > 0
            ? "Check your application timeline or browse more open roles."
            : profile?.hasResume
              ? "Browse active job openings and start applying."
              : "Upload your PDF resume and fill in skills, experience, and education before applying to jobs."
        }
      />

      <div className="mx-auto max-w-5xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button
              nativeButton={false}
              render={<Link href="/candidate/profile" />}
            >
              <UserCircle className="size-4" />
              <span>Manage Profile &amp; CV</span>
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/candidate/applications" />}
            >
              <FileText className="size-4" />
              <span>My Applications</span>
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/candidate/saved" />}
            >
              <Bookmark className="size-4" />
              <span>Saved Jobs</span>
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/jobs" />}
            >
              <Briefcase className="size-4" />
              <span>Browse Open Jobs</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
