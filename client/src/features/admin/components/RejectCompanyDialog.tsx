"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { AdminCompanyItem } from "@/types/admin.types";

const rejectCompanySchema = z.object({
  rejectReason: z
    .string()
    .trim()
    .min(1, "Rejection reason is required")
    .max(500, "Rejection reason must be at most 500 characters"),
});

type RejectCompanyFormValues = z.infer<typeof rejectCompanySchema>;

interface RejectCompanyDialogProps {
  company: AdminCompanyItem | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (companyId: string, rejectReason: string) => Promise<void>;
}

interface RejectCompanyFormProps {
  company: AdminCompanyItem;
  isSubmitting: boolean;
  onConfirm: (companyId: string, rejectReason: string) => Promise<void>;
}

function RejectCompanyForm({
  company,
  isSubmitting,
  onConfirm,
}: RejectCompanyFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RejectCompanyFormValues>({
    resolver: zodResolver(rejectCompanySchema),
    defaultValues: {
      rejectReason: "",
    },
  });

  const handleFormSubmit = async (values: RejectCompanyFormValues) => {
    await onConfirm(company._id, values.rejectReason);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <FieldGroup>
        <Field data-invalid={Boolean(errors.rejectReason)}>
          <FieldLabel htmlFor="rejectReason">Rejection Reason</FieldLabel>
          <Textarea
            id="rejectReason"
            rows={4}
            placeholder="Explain why this company verification is rejected (e.g., invalid website or missing details)..."
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.rejectReason)}
            {...register("rejectReason")}
          />
          <FieldError errors={[errors.rejectReason]} />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose
          render={<Button type="button" variant="outline" disabled={isSubmitting} />}
        >
          Cancel
        </DialogClose>
        <Button type="submit" variant="destructive" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          Reject Company
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RejectCompanyDialog({
  company,
  isSubmitting,
  onOpenChange,
  onConfirm,
}: RejectCompanyDialogProps) {
  return (
    <Dialog open={Boolean(company)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reject Company Verification</DialogTitle>
          <DialogDescription>
            {company
              ? `Provide a clear reason for rejecting "${company.name}". The employer will see this reason.`
              : "Provide a reason for rejecting this company."}
          </DialogDescription>
        </DialogHeader>

        {company && (
          <RejectCompanyForm
            key={company._id}
            company={company}
            isSubmitting={isSubmitting}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
