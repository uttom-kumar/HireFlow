"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { useSendOtpMutation } from "@/features/auth/authApi";
import {
  SendOtpFormValues,
  sendOtpSchema,
} from "@/features/auth/auth.validation";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import { ControlledInputField } from "@/features/auth/components/FormField";
import { getApiErrorMessage } from "@/lib/apiClient";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [sendOtp, { isLoading }] = useSendOtpMutation();
  const [apiError, setApiError] = useState<string | null>(null);

  const form = useForm<SendOtpFormValues>({
    resolver: zodResolver(sendOtpSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (values: SendOtpFormValues) => {
    setApiError(null);

    try {
      await sendOtp(values).unwrap();
      toast.success("OTP sent to your email.");
      router.push(
        `/verify-otp?email=${encodeURIComponent(values.email)}&mode=reset`
      );
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to send OTP.");
      setApiError(message);
      toast.error(message);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Forgot password</CardTitle>
        <CardDescription>
          Enter your email to receive a 6-digit verification code
        </CardDescription>
      </CardHeader>

      <CardContent>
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

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading && <Spinner />}
              {isLoading ? "Sending OTP..." : "Send OTP"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Back to login
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}
