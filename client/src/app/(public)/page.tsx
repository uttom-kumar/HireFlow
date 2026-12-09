"use client";

import { ArrowRight, Building2, Search, UserCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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

export default function HomePage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    router.push(
      trimmed ? `/jobs?search=${encodeURIComponent(trimmed)}` : "/jobs"
    );
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="space-y-8">
        <Card>
          <CardHeader className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="secondary">Job Portal &amp; ATS</Badge>
            </div>
            <CardTitle className="text-2xl sm:text-3xl">
              Find your next role or manage hiring in one place
            </CardTitle>
            <CardDescription className="text-base">
              Multi-company job portal and applicant tracking system for
              candidates, employers, and platform admins.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by job title, skill, or location..."
                  className="h-10 pl-9"
                  aria-label="Search jobs"
                />
              </div>
              <Button type="submit" size="lg">
                <span>Search Jobs</span>
                <ArrowRight className="size-4" />
              </Button>
            </form>

            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href="/jobs" />}
              >
                Browse All Open Jobs
              </Button>
              <Button
                variant="ghost"
                nativeButton={false}
                render={<Link href="/register" />}
              >
                Create Account
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="size-4 text-primary" />
                <span>For Candidates</span>
              </CardTitle>
              <CardDescription>
                Search verified openings, build your profile, upload your CV,
                and track every application stage in real time.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="size-4 text-primary" />
                <span>For Employers</span>
              </CardTitle>
              <CardDescription>
                Create your company workspace, publish jobs, and move
                applicants through your hiring pipeline.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    </div>
  );
}
