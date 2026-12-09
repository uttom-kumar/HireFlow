import Link from "next/link";
import { ArrowRight, Briefcase, Building2, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <main className="w-full max-w-3xl space-y-6">
        <Card>
          <CardHeader className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-lg font-semibold">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Briefcase className="size-5" />
                </span>
                <span>HireFlow</span>
              </div>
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
          <CardContent className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" render={<Link href="/register" />}>
              <span>Get Started</span>
              <ArrowRight />
            </Button>
            <Button
              size="lg"
              variant="outline"
              render={<Link href="/login" />}
            >
              Sign In
            </Button>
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
                Build your profile, upload your CV, apply to jobs, and track
                every stage in real time.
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
      </main>
    </div>
  );
}
