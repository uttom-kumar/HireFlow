"use client";

import { Briefcase, LayoutDashboard, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardPathByRole } from "@/features/auth/auth.utils";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Find Jobs", href: "/jobs" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, isAuthInitialized } = useAppSelector(
    (state) => state.auth
  );

  const dashboardHref = user ? getDashboardPathByRole(user.role) : "/login";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Briefcase className="size-4" />
            </span>
            <span>HireFlow</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Button
                  key={item.href}
                  variant={active ? "secondary" : "ghost"}
                  size="sm"
                  nativeButton={false}
                  render={<Link href={item.href} />}
                  className={cn(
                    !active && "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                </Button>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {!isAuthInitialized ? (
            <Skeleton className="h-8 w-32" />
          ) : isAuthenticated && user ? (
            <>
              <NotificationBell />
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href={dashboardHref} />}
              >
                <LayoutDashboard className="size-4" />
                <span>Dashboard</span>
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={<Link href="/login" />}
              >
                Sign In
              </Button>
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href="/register" />}
              >
                Get Started
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {isAuthInitialized && isAuthenticated && user && <NotificationBell />}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Open navigation menu"
                />
              }
            >
              <Menu className="size-4" />
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>HireFlow</SheetTitle>
                <SheetDescription>
                  Browse open jobs or access your workspace.
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-col gap-2 px-4">
                {NAV_LINKS.map((item) => {
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <Button
                      key={item.href}
                      variant={active ? "secondary" : "ghost"}
                      className="justify-start"
                      nativeButton={false}
                      render={
                        <Link
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                        />
                      }
                    >
                      {item.label}
                    </Button>
                  );
                })}

                <Separator className="my-2" />

                {isAuthenticated && user ? (
                  <Button
                    nativeButton={false}
                    render={
                      <Link
                        href={dashboardHref}
                        onClick={() => setMobileOpen(false)}
                      />
                    }
                  >
                    <LayoutDashboard className="size-4" />
                    <span>Dashboard</span>
                  </Button>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Button
                      variant="outline"
                      nativeButton={false}
                      render={
                        <Link
                          href="/login"
                          onClick={() => setMobileOpen(false)}
                        />
                      }
                    >
                      Sign In
                    </Button>
                    <Button
                      nativeButton={false}
                      render={
                        <Link
                          href="/register"
                          onClick={() => setMobileOpen(false)}
                        />
                      }
                    >
                      Get Started
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
