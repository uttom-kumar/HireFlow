"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Control, Controller, FieldPath, FieldValues } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ControlledInputFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  type?: React.HTMLInputTypeAttribute;
  placeholder?: string;
  hint?: string;
  disabled?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
  transformOnChange?: (value: string) => string;
  enablePasswordToggle?: boolean;
}

export function ControlledInputField<T extends FieldValues>({
  control,
  name,
  label,
  type = "text",
  placeholder,
  hint,
  disabled,
  inputMode,
  maxLength,
  transformOnChange,
  enablePasswordToggle = false,
}: ControlledInputFieldProps<T>) {
  const [showPassword, setShowPassword] = useState(false);
  const canTogglePassword = enablePasswordToggle && type === "password";
  const resolvedType = canTogglePassword && showPassword ? "text" : type;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
          <div className="relative">
            <Input
              {...field}
              id={field.name}
              type={resolvedType}
              placeholder={placeholder}
              disabled={disabled}
              inputMode={inputMode}
              maxLength={maxLength}
              aria-invalid={fieldState.invalid}
              className={cn(canTogglePassword && "pr-9")}
              onChange={(e) => {
                const nextValue = transformOnChange
                  ? transformOnChange(e.target.value)
                  : e.target.value;
                field.onChange(nextValue);
              }}
            />
            {canTogglePassword && (
              <div className="absolute inset-y-0 right-1.5 flex items-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={disabled}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-muted-foreground hover:text-foreground active:translate-y-0"
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            )}
          </div>
          {hint && !fieldState.invalid && (
            <FieldDescription>{hint}</FieldDescription>
          )}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}
