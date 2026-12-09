"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ShieldAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { getDashboardPathByRole } from "@/features/auth/auth.utils";
import { useAppSelector } from "@/store/hooks";
import { Role } from "@/types/auth.types";

interface ProtectedRouteProps {
  allowedRoles: Role[];
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isAuthInitialized } = useAppSelector(
    (state) => state.auth
  );

  useEffect(() => {
    if (isAuthInitialized && (!isAuthenticated || !user)) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthInitialized, isAuthenticated, user, pathname, router]);

  if (!isAuthInitialized || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-muted/20 px-4">
        <Spinner className="size-6 text-primary" />
        <p className="text-sm text-muted-foreground">
          Checking your session...
        </p>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 px-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <ShieldAlert className="size-5" />
            </div>
            <CardTitle className="text-xl">403 — Access Denied</CardTitle>
            <CardDescription>
              You do not have permission to access this workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertDescription>
                Signed in as{" "}
                <span className="font-medium">{user.role}</span>. Only{" "}
                {allowedRoles.join(", ")} can view this route.
              </AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter>
            <Button
              className="w-full"
              render={<Link href={getDashboardPathByRole(user.role)} />}
            >
              Go to My Dashboard
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
