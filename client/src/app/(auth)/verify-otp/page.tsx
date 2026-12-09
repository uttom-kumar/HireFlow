"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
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
import {
  useSendOtpMutation,
  useVerifyOtpMutation,
} from "@/features/auth/authApi";
import { saveResetSession } from "@/features/auth/auth.utils";
import {
  VerifyOtpFormValues,
  verifyOtpSchema,
} from "@/features/auth/auth.validation";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import { ControlledInputField } from "@/features/auth/components/FormField";
import { getApiErrorMessage } from "@/lib/apiClient";

function VerifyOtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const mode = searchParams.get("mode") ?? "verify";

  const [verifyOtp, { isLoading: isVerifying }] = useVerifyOtpMutation();
  const [sendOtp, { isLoading: isSending }] = useSendOtpMutation();

  const [apiError, setApiError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(
    mode === "reset" && initialEmail
      ? `We sent a 6-digit OTP to ${initialEmail}.`
      : null
  );
  const [isVerifiedDone, setIsVerifiedDone] = useState(false);

  const form = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      email: initialEmail,
      otp: "",
    },
  });

  const isBusy = isVerifying || isSending;

  const handleResend = async () => {
    setApiError(null);
    setInfoMessage(null);

    const validEmail = await form.trigger("email");
    if (!validEmail) return;

    const normalizedEmail = form.getValues("email").trim().toLowerCase();

    try {
      await sendOtp({ email: normalizedEmail }).unwrap();
      const msg = `OTP sent to ${normalizedEmail}. Check your inbox.`;
      setInfoMessage(msg);
      toast.success("OTP sent to your email.");
    } catch (err) {
      const msg = getApiErrorMessage(err, "Could not send OTP.");
      setApiError(msg);
      toast.error(msg);
    }
  };

  const onSubmit = async (values: VerifyOtpFormValues) => {
    setApiError(null);
    setInfoMessage(null);

    try {
      const res = await verifyOtp({
        email: values.email,
        otp: Number(values.otp),
      }).unwrap();

      if (res.data?.resetToken) {
        saveResetSession({
          email: values.email,
          resetToken: res.data.resetToken,
        });
      }

      toast.success("OTP verified successfully.");

      if (mode === "reset" && res.data?.resetToken) {
        router.push(
          `/reset-password?email=${encodeURIComponent(values.email)}`
        );
        return;
      }

      setIsVerifiedDone(true);
      setInfoMessage("OTP verified successfully.");
    } catch (err) {
      const msg = getApiErrorMessage(err, "OTP verification failed.");
      setApiError(msg);
      toast.error(msg);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Verify OTP</CardTitle>
        <CardDescription>
          Enter the 6-digit code sent to your email address
        </CardDescription>
      </CardHeader>

      <CardContent>
        {isVerifiedDone ? (
          <div className="space-y-4">
            <AuthAlert
              variant="success"
              message={infoMessage ?? "OTP verified successfully."}
            />
            <div className="flex flex-col gap-2">
              <Button
                size="lg"
                className="w-full"
                render={<Link href="/login" />}
              >
                Continue to Login
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full"
                render={
                  <Link
                    href={`/reset-password?email=${encodeURIComponent(form.getValues("email").trim().toLowerCase())}`}
                  />
                }
              >
                Reset Password Instead
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              {apiError && <AuthAlert variant="error" message={apiError} />}
              {infoMessage && (
                <AuthAlert variant="success" message={infoMessage} />
              )}

              <ControlledInputField
                control={form.control}
                name="email"
                label="Email"
                type="email"
                placeholder="you@example.com"
                disabled={isBusy}
              />

              <ControlledInputField
                control={form.control}
                name="otp"
                label="6-Digit OTP"
                placeholder="123456"
                inputMode="numeric"
                maxLength={6}
                hint="Code expires in 5 minutes (max 5 attempts)"
                disabled={isBusy}
                transformOnChange={(val) => val.replace(/\D/g, "")}
              />

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={isBusy}
              >
                {isVerifying && <Spinner />}
                {isVerifying ? "Verifying..." : "Verify OTP"}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                disabled={isBusy}
                onClick={handleResend}
              >
                {isSending && <Spinner />}
                {isSending
                  ? "Sending..."
                  : mode === "verify"
                    ? "Send / Resend OTP"
                    : "Resend OTP"}
              </Button>
            </FieldGroup>
          </form>
        )}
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

export default function VerifyOtpPage() {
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
      <VerifyOtpForm />
    </Suspense>
  );
}
