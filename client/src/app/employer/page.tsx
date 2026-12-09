import { DashboardOverview } from "@/components/shared/DashboardOverview";

export default function EmployerDashboardPage() {
  return (
    <DashboardOverview
      heading="Welcome"
      subtitle="Employer workspace — manage your company, job posts, and hiring pipeline"
      stats={[
        {
          label: "Company Status",
          value: "Not Created",
          helper: "Company profile & admin verification coming in Phase 2",
        },
        {
          label: "Active Jobs",
          value: "0",
          helper: "Published job openings will appear here",
        },
        {
          label: "Applicants",
          value: "0",
          helper: "Candidate applications across your jobs",
        },
      ]}
      emptyTitle="Your hiring workspace is ready"
      emptyDescription="In Phase 2 & 3 you will create your company profile, get verified, post jobs, and review applicants through the hiring pipeline."
    />
  );
}
