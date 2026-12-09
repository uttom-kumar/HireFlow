"use client";

import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Upload } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import { ControlledInputField } from "@/features/auth/components/FormField";
import {
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
} from "@/features/company/companyApi";
import {
  COMPANY_SIZE_OPTIONS,
  CompanyFormValues,
  companySchema,
  validateCompanyLogoFile,
} from "@/features/company/company.validation";
import { getApiErrorMessage } from "@/lib/apiClient";
import { ICompany } from "@/types/company.types";

interface CompanyFormProps {
  company?: ICompany;
  onCancel?: () => void;
  onSuccess?: (company: ICompany) => void;
}

export function CompanyForm({
  company,
  onCancel,
  onSuccess,
}: CompanyFormProps) {
  const isEditing = Boolean(company);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [createCompany, { isLoading: isCreating }] = useCreateCompanyMutation();
  const [updateCompany, { isLoading: isUpdating }] = useUpdateCompanyMutation();
  const isLoading = isCreating || isUpdating;

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [apiError, setApiError] = useState<string | null>(null);

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: company?.name ?? "",
      website: company?.website ?? "",
      industry: company?.industry ?? "",
      size: company?.size ?? "",
      location: company?.location ?? "",
      about: company?.about ?? "",
    },
  });

  useEffect(() => {
    return () => {
      if (logoPreviewUrl) {
        URL.revokeObjectURL(logoPreviewUrl);
      }
    };
  }, [logoPreviewUrl]);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setLogoError(null);

    if (!file) {
      return;
    }

    const validationError = validateCompanyLogoFile(file);
    if (validationError) {
      setLogoError(validationError);
      e.target.value = "";
      return;
    }

    if (logoPreviewUrl) {
      URL.revokeObjectURL(logoPreviewUrl);
    }

    setLogoFile(file);
    setLogoPreviewUrl(URL.createObjectURL(file));
  };

  const onSubmit = async (values: CompanyFormValues) => {
    setApiError(null);

    const formData = new FormData();
    formData.append("data", JSON.stringify(values));
    if (logoFile) {
      formData.append("logo", logoFile);
    }

    try {
      const res = company
        ? await updateCompany({ id: company._id, body: formData }).unwrap()
        : await createCompany(formData).unwrap();

      toast.success(
        isEditing
          ? "Company profile updated successfully."
          : "Company profile created and sent for admin verification."
      );
      setLogoFile(null);
      setFileInputKey((prev) => prev + 1);
      onSuccess?.(res.data);
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        isEditing ? "Failed to update company." : "Failed to create company."
      );
      setApiError(message);
      toast.error(message);
    }
  };

  const displayedLogo = logoPreviewUrl ?? (company?.logo || undefined);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isEditing ? "Edit Company Profile" : "Create Company Profile"}
        </CardTitle>
        <CardDescription>
          {isEditing
            ? "Keep your company information accurate for candidates and reviewers."
            : "Provide your company details. An admin will review and approve your profile."}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {apiError && <AuthAlert variant="error" message={apiError} />}

            <Field data-invalid={Boolean(logoError)}>
              <FieldLabel htmlFor="company-logo">Company Logo</FieldLabel>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Avatar size="lg" className="size-16 rounded-xl">
                  <AvatarImage
                    src={displayedLogo}
                    alt={company?.name ?? "Company logo"}
                    className="rounded-xl"
                  />
                  <AvatarFallback className="rounded-xl">
                    <Building2 className="size-6" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      key={fileInputKey}
                      ref={fileInputRef}
                      id="company-logo"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      disabled={isLoading}
                      onChange={handleLogoChange}
                      className="max-w-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isLoading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="size-4" />
                      <span>{displayedLogo ? "Change Logo" : "Upload Logo"}</span>
                    </Button>
                  </div>
                  <FieldDescription>
                    JPEG, PNG, or WEBP image only (max 2MB).
                  </FieldDescription>
                  {logoError && (
                    <FieldError errors={[{ message: logoError }]} />
                  )}
                </div>
              </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <ControlledInputField
                control={form.control}
                name="name"
                label="Company Name"
                placeholder="Acme Tech Ltd."
                disabled={isLoading}
              />

              <ControlledInputField
                control={form.control}
                name="industry"
                label="Industry"
                placeholder="Software & IT"
                disabled={isLoading}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ControlledInputField
                control={form.control}
                name="website"
                label="Website"
                type="url"
                placeholder="https://acmetech.com"
                disabled={isLoading}
              />

              <ControlledInputField
                control={form.control}
                name="location"
                label="Location"
                placeholder="Dhaka, Bangladesh"
                disabled={isLoading}
              />
            </div>

            <Controller
              name="size"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="company-size">Company Size</FieldLabel>
                  <Select
                    value={field.value || undefined}
                    onValueChange={field.onChange}
                    disabled={isLoading}
                  >
                    <SelectTrigger id="company-size" className="w-full">
                      <SelectValue placeholder="Select team size" />
                    </SelectTrigger>
                    <SelectContent>
                      {COMPANY_SIZE_OPTIONS.map((sizeOption) => (
                        <SelectItem key={sizeOption} value={sizeOption}>
                          {sizeOption} employees
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="about"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>About Company</FieldLabel>
                  <Textarea
                    {...field}
                    id={field.name}
                    rows={4}
                    placeholder="Tell candidates about your mission, culture, and what you build..."
                    disabled={isLoading}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldDescription>
                    Maximum 2000 characters.
                  </FieldDescription>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {onCancel && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isLoading}
                  onClick={onCancel}
                >
                  Cancel
                </Button>
              )}
              <Button type="submit" size="lg" disabled={isLoading}>
                {isLoading && <Spinner />}
                {isLoading
                  ? isEditing
                    ? "Saving changes..."
                    : "Creating company..."
                  : isEditing
                    ? "Save Changes"
                    : "Create Company"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
