import { DashboardOverview } from "@/components/shared/DashboardOverview";

export default function AdminDashboardPage() {
  return (
    <DashboardOverview
      heading="Welcome"
      subtitle="Platform administration — verify companies, manage users, and moderate jobs"
      stats={[
        {
          label: "Pending Companies",
          value: "0",
          helper: "Company verification queue coming in Phase 2",
        },
        {
          label: "Platform Users",
          value: "—",
          helper: "User block/unblock controls coming in Phase 2",
        },
        {
          label: "Jobs Moderation",
          value: "0",
          helper: "Flagged or pending jobs will appear here",
        },
      ]}
      emptyTitle="Admin control center is active"
      emptyDescription="Company approval, user moderation, and platform analytics will connect here as Phase 2+ endpoints are added."
    />
  );
}
