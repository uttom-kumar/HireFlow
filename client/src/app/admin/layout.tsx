"use client";

import {
  BarChart3,
  Briefcase,
  Building2,
  History,
  LayoutDashboard,
  Users,
} from "lucide-react";
import {
  DashboardNavItem,
  DashboardShell,
} from "@/components/shared/DashboardShell";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";

const ADMIN_NAV: DashboardNavItem[] = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    label: "Companies",
    href: "/admin/companies",
    icon: <Building2 className="h-4 w-4" />,
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: <Users className="h-4 w-4" />,
  },
  {
    label: "Jobs Moderation",
    href: "/admin/jobs",
    icon: <Briefcase className="h-4 w-4" />,
  },
  {
    label: "Analytics",
    href: "/admin/analytics",
    icon: <BarChart3 className="h-4 w-4" />,
  },
  {
    label: "Audit Logs",
    href: "/admin/audit-logs",
    icon: <History className="h-4 w-4" />,
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
      <DashboardShell roleLabel="Super Admin" navItems={ADMIN_NAV}>
        {children}
      </DashboardShell>
    </ProtectedRoute>
  );
}
