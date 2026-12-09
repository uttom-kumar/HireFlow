import { Briefcase } from "lucide-react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2 font-medium text-foreground">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Briefcase className="size-3.5" />
          </span>
          <span>HireFlow</span>
          <span className="text-xs font-normal text-muted-foreground">
            — Job Portal &amp; ATS
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <Link href="/jobs" className="hover:text-foreground hover:underline">
            Browse Jobs
          </Link>
          <Link href="/login" className="hover:text-foreground hover:underline">
            Sign In
          </Link>
          <Link
            href="/register"
            className="hover:text-foreground hover:underline"
          >
            Create Account
          </Link>
        </div>
      </div>
    </footer>
  );
}
