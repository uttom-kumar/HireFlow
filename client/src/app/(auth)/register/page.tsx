"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, UserCheck } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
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
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { useRegisterMutation } from "@/features/auth/authApi";
import { getDashboardPathByRole } from "@/features/auth/auth.utils";
import {
  RegisterFormValues,
  registerSchema,
} from "@/features/auth/auth.validation";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import { ControlledInputField } from "@/features/auth/components/FormField";
import { getApiErrorMessage } from "@/lib/apiClient";
import { useAppSelector } from "@/store/hooks";
import { RegisterRole } from "@/types/auth.types";

const ROLE_OPTIONS: {
  value: RegisterRole;
  title: string;
  description: string;
  icon: typeof UserCheck;
}[] = [
    {
      value: "CANDIDATE",
      title: "Candidate",
      description: "Find jobs & apply",
      icon: UserCheck,
    },
    {
      value: "EMPLOYER",
      title: "Employer",
      description: "Hire for company",
      icon: Building2,
    },
  ];

export default function RegisterPage() {
  const router = useRouter();
  const { user, isAuthenticated, isAuthInitialized } = useAppSelector(
    (state) => state.auth
  );
  const [registerUser, { isLoading }] = useRegisterMutation();

  const [apiError, setApiError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      phone: "",
      password: "",
      role: "CANDIDATE",
    },
  });

  useEffect(() => {
    if (isAuthInitialized && isAuthenticated && user) {
      router.replace(getDashboardPathByRole(user.role));
    }
  }, [isAuthInitialized, isAuthenticated, user, router]);

  const onSubmit = async (values: RegisterFormValues) => {
    setApiError(null);
    setSuccessMessage(null);

    try {
      const payload = {
        ...values,
        phone: values.phone ? values.phone : undefined,
      };
      const res = await registerUser(payload).unwrap();
      const message =
        res.message || "Account created! Redirecting to OTP verification...";
      setSuccessMessage(message);
      toast.success("Account created successfully.");
      router.push(
        `/verify-otp?email=${encodeURIComponent(values.email)}&mode=verify`
      );
    } catch (err) {
      const message = getApiErrorMessage(err, "Registration failed.");
      setApiError(message);
      toast.error(message);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create an account</CardTitle>
        <CardDescription>
          Choose your role and start using HireFlow
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {apiError && <AuthAlert variant="error" message={apiError} />}
            {successMessage && (
              <AuthAlert variant="success" message={successMessage} />
            )}

            <Controller
              name="role"
              control={form.control}
              render={({ field, fieldState }) => (
                <FieldSet data-invalid={fieldState.invalid}>
                  <FieldLabel>I want to join as</FieldLabel>
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="grid grid-cols-2 gap-3"
                    disabled={isLoading}
                  >
                    {ROLE_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const radioId = `role-${option.value.toLowerCase()}`;
                      return (
                        <FieldLabel key={option.value} htmlFor={radioId}>
                          <Field orientation="horizontal">
                            <FieldContent>
                              <FieldTitle>
                                <Icon className="size-4 text-primary" />
                                <span>{option.title}</span>
                              </FieldTitle>
                              <FieldDescription className="text-xs">
                                {option.description}
                              </FieldDescription>
                            </FieldContent>
                            <RadioGroupItem
                              value={option.value}
                              id={radioId}
                            />
                          </Field>
                        </FieldLabel>
                      );
                    })}
                  </RadioGroup>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </FieldSet>
              )}
            />

            <ControlledInputField
              control={form.control}
              name="name"
              label="Full Name"
              placeholder="Uttom Kumar"
              disabled={isLoading}
            />

            <ControlledInputField
              control={form.control}
              name="username"
              label="Username"
              placeholder="uttom_kumar"
              hint="Letters, numbers, and underscores only"
              disabled={isLoading}
            />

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
              name="phone"
              label="Phone (Optional)"
              type="tel"
              placeholder="01712345678"
              disabled={isLoading}
            />

            <ControlledInputField
              control={form.control}
              name="password"
              label="Password"
              type="password"
              placeholder="At least 8 characters"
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
              {isLoading ? "Creating account..." : "Create Account"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Log in
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}
