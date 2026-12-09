"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, useSyncExternalStore } from "react";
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
import { useResetPasswordMutation } from "@/features/auth/authApi";
import {
  clearResetSession,
  parseResetSession,
  readResetSessionRaw,
} from "@/features/auth/auth.utils";
import {
  ResetPasswordFormValues,
  resetPasswordSchema,
} from "@/features/auth/auth.validation";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import { ControlledInputField } from "@/features/auth/components/FormField";
import { getApiErrorMessage } from "@/lib/apiClient";

const subscribeNoop = () => () => { };

function ResetPasswordInner({
  initialEmail,
  initialToken,
  hasStoredToken,
}: {
  initialEmail: string;
  initialToken: string;
  hasStoredToken: boolean;
}) {
  const router = useRouter();
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const [apiError, setApiError] = useState<string | null>(null);

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: initialEmail,
      resetToken: initialToken,
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setApiError(null);

    try {
      await resetPassword(values).unwrap();
      clearResetSession();
      toast.success("Password reset successfully.");
      router.replace("/login?reset=success");
    } catch (err) {
      const msg = getApiErrorMessage(err, "Password reset failed.");
      setApiError(msg);
      toast.error(msg);
    }
  };

  if (!hasStoredToken) {
    return (
      <div className="space-y-4">
        <AuthAlert
          variant="error"
          message="No active reset token found. Please verify your OTP first."
        />
        <Button
          size="lg"
          className="w-full"
          render={<Link href="/forgot-password" />}
        >
          Go to Forgot Password
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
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
          name="newPassword"
          label="New Password"
          type="password"
          placeholder="At least 8 characters"
          disabled={isLoading}
          enablePasswordToggle
        />

        <ControlledInputField
          control={form.control}
          name="confirmPassword"
          label="Confirm Password"
          type="password"
          placeholder="Repeat new password"
          disabled={isLoading}
          enablePasswordToggle
        />

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isLoading}
        >
          {isLoading && <Spinner />}
          {isLoading ? "Resetting password..." : "Reset Password"}
        </Button>
      </FieldGroup>
    </form>
  );
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const rawSession = useSyncExternalStore(
    subscribeNoop,
    readResetSessionRaw,
    () => null
  );
  const session = parseResetSession(rawSession);

  const initialEmail = searchParams.get("email") ?? session?.email ?? "";
  const initialToken = session?.resetToken ?? "";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Reset password</CardTitle>
        <CardDescription>
          Choose a strong new password for your account
        </CardDescription>
      </CardHeader>

      <CardContent>
        <ResetPasswordInner
          key={initialToken || "none"}
          initialEmail={initialEmail}
          initialToken={initialToken}
          hasStoredToken={Boolean(initialToken)}
        />
      </CardContent>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Back to login
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function ResetPasswordPage() {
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
      <ResetPasswordForm />
    </Suspense>
  );
}
