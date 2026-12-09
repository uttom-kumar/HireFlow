"use client";

import {
  Bookmark,
  Briefcase,
  FileText,
  LayoutDashboard,
  UserCircle,
} from "lucide-react";
import {
  DashboardNavItem,
  DashboardShell,
} from "@/components/shared/DashboardShell";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";

const CANDIDATE_NAV: DashboardNavItem[] = [
  {
    label: "Dashboard",
    href: "/candidate",
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    label: "Browse Jobs",
    href: "/jobs",
    icon: <Briefcase className="h-4 w-4" />,
    badge: "Soon",
  },
  {
    label: "Profile & CV",
    href: "/candidate/profile",
    icon: <UserCircle className="h-4 w-4" />,
    badge: "Soon",
  },
  {
    label: "My Applications",
    href: "/candidate/applications",
    icon: <FileText className="h-4 w-4" />,
    badge: "Soon",
  },
  {
    label: "Saved Jobs",
    href: "/candidate/saved",
    icon: <Bookmark className="h-4 w-4" />,
    badge: "Soon",
  },
];

export default function CandidateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={["CANDIDATE"]}>
      <DashboardShell roleLabel="Candidate" navItems={CANDIDATE_NAV}>
        {children}
      </DashboardShell>
    </ProtectedRoute>
  );
}
