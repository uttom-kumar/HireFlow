"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useLoginMutation } from "@/features/auth/authApi";
import { getDashboardPathByRole } from "@/features/auth/auth.utils";
import {
  LoginFormValues,
  loginSchema,
} from "@/features/auth/auth.validation";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import { ControlledInputField } from "@/features/auth/components/FormField";
import { getApiErrorMessage } from "@/lib/apiClient";
import { useAppSelector } from "@/store/hooks";

const getSafeRedirect = (redirectParam: string | null): string | null => {
  if (!redirectParam) return null;
  if (redirectParam.startsWith("/") && !redirectParam.startsWith("//")) {
    return redirectParam;
  }
  return null;
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = getSafeRedirect(searchParams.get("redirect"));
  const resetSuccess = searchParams.get("reset") === "success";

  const { user, isAuthenticated, isAuthInitialized } = useAppSelector(
    (state) => state.auth
  );
  const [login, { isLoading }] = useLoginMutation();
  const [apiError, setApiError] = useState<string | null>(null);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (isAuthInitialized && isAuthenticated && user) {
      router.replace(redirectParam ?? getDashboardPathByRole(user.role));
    }
  }, [isAuthInitialized, isAuthenticated, user, redirectParam, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setApiError(null);

    try {
      const res = await login(values).unwrap();
      toast.success("Signed in successfully.");
      const target =
        redirectParam ?? getDashboardPathByRole(res.data.user.role);
      router.replace(target);
    } catch (err) {
      const message = getApiErrorMessage(err, "Login failed.");
      setApiError(message);
      toast.error(message);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Welcome back</CardTitle>
        <CardDescription>
          Sign in to your HireFlow account
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {resetSuccess && !apiError && (
              <AuthAlert
                variant="success"
                message="Password reset successful. Please log in with your new password."
              />
            )}
            {apiError && <AuthAlert variant="error" message={apiError} />}

            <ControlledInputField
              control={form.control}
              name="email"
              label="Email"
              type="email"
              placeholder="you@example.com"
              disabled={isLoading}
            />

            <ControlledInputField
              control={form.control}
              name="password"
              label="Password"
              type="password"
              placeholder="Enter your password"
              disabled={isLoading}
              enablePasswordToggle
            />

            <div className="flex justify-end">
              <Button
                variant="link"
                size="sm"
                className="h-auto px-0"
                render={<Link href="/forgot-password" />}
              >
                Forgot password?
              </Button>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
              {isLoading && <Spinner />}
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Create account
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Spinner className="size-5 text-muted-foreground" />
          </CardContent>
        </Card>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
