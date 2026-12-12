"use client";

import {
  BarChart3,
  Briefcase,
  Building2,
  CreditCard,
  LayoutDashboard,
  Users,
} from "lucide-react";
import {
  DashboardNavItem,
  DashboardShell,
} from "@/components/shared/DashboardShell";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";

const EMPLOYER_NAV: DashboardNavItem[] = [
  {
    label: "Dashboard",
    href: "/employer",
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    label: "Company Profile",
    href: "/employer/company",
    icon: <Building2 className="h-4 w-4" />,
  },
  {
    label: "My Jobs",
    href: "/employer/jobs",
    icon: <Briefcase className="h-4 w-4" />,
  },
  {
    label: "Team",
    href: "/employer/team",
    icon: <Users className="h-4 w-4" />,
  },
  {
    label: "Analytics",
    href: "/employer/analytics",
    icon: <BarChart3 className="h-4 w-4" />,
  },
  {
    label: "Billing & Plan",
    href: "/employer/billing",
    icon: <CreditCard className="h-4 w-4" />,
  },
];

export default function EmployerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={["EMPLOYER"]}>
      <DashboardShell roleLabel="Employer" navItems={EMPLOYER_NAV}>
        {children}
      </DashboardShell>
    </ProtectedRoute>
  );
}
