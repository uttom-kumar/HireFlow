import { DashboardOverview } from "@/components/shared/DashboardOverview";

export default function CandidateDashboardPage() {
  return (
    <DashboardOverview
      heading="Welcome"
      subtitle="Candidate workspace — manage your profile, CV, and job applications"
      stats={[
        {
          label: "Applications",
          value: "0",
          helper: "Submitted applications will appear here",
        },
        {
          label: "Saved Jobs",
          value: "0",
          helper: "Bookmark jobs you want to apply to later",
        },
        {
          label: "Profile & CV",
          value: "Setup Pending",
          helper: "Candidate profile & PDF upload coming in Phase 3",
        },
      ]}
      emptyTitle="No applications yet"
      emptyDescription="Once jobs and candidate profiles are ready in Phase 2 & 3, you will be able to search jobs, upload your CV, and track application stages right here."
    />
  );
}
