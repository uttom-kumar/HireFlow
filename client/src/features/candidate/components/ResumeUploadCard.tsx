"use client";

import { ExternalLink, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import { validateResumeFile } from "@/features/candidate/candidate.validation";
import {
  useDeleteCandidateResumeMutation,
  useLazyGetMyResumeSignedUrlQuery,
  useUploadCandidateResumeMutation,
} from "@/features/candidate/candidateApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import { getSafeHttpUrl } from "@/lib/utils";

interface ResumeUploadCardProps {
  hasResume: boolean;
}

export function ResumeUploadCard({ hasResume }: ResumeUploadCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [uploadResume, { isLoading: isUploading }] =
    useUploadCandidateResumeMutation();
  const [deleteResume, { isLoading: isDeleting }] =
    useDeleteCandidateResumeMutation();
  const [fetchSignedResume, { isFetching: isOpening }] =
    useLazyGetMyResumeSignedUrlQuery();
  const isBusy = isUploading || isDeleting;

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateResumeFile(file);
    if (validationError) {
      setUploadError(validationError);
      toast.error(validationError);
      return;
    }

    setUploadError(null);
    const formData = new FormData();
    formData.append("resume", file);

    try {
      const res = await uploadResume(formData).unwrap();
      toast.success(res.message || "CV uploaded successfully.");
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to upload CV.");
      setUploadError(message);
      toast.error(message);
    }
  };

  const handleViewResume = async () => {
    setUploadError(null);
    try {
      const res = await fetchSignedResume(undefined, false).unwrap();
      const safeUrl = getSafeHttpUrl(res.data?.url);
      if (!safeUrl) {
        throw new Error("Invalid resume link returned by server.");
      }
      window.open(safeUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Unable to generate a temporary link for your CV."
      );
      setUploadError(message);
      toast.error(message);
    }
  };

  const handleConfirmDelete = async () => {
    setUploadError(null);
    try {
      const res = await deleteResume().unwrap();
      toast.success(res.message || "CV deleted successfully.");
      setConfirmDeleteOpen(false);
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to delete CV.");
      setUploadError(message);
      toast.error(message);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="size-4 text-primary" />
                <span>Resume / CV (PDF)</span>
              </CardTitle>
              <Badge variant={hasResume ? "default" : "secondary"}>
                {hasResume ? "Uploaded" : "Not Uploaded"}
              </Badge>
            </div>
            <CardDescription>
              Private PDF document (max 5MB). Stored securely and accessed via
              short-lived signed links only.
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={handleFileChange}
              disabled={isBusy}
            />

            <Button
              type="button"
              variant={hasResume ? "outline" : "default"}
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              <span>
                {isUploading
                  ? "Uploading..."
                  : hasResume
                    ? "Replace CV"
                    : "Upload CV (PDF)"}
              </span>
            </Button>

            {hasResume && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isOpening || isBusy}
                  onClick={handleViewResume}
                >
                  {isOpening ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ExternalLink className="size-4" />
                  )}
                  <span>{isOpening ? "Opening..." : "View / Download CV"}</span>
                </Button>

                <Button
                  type="button"
                  variant="destructive"
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteOpen(true)}
                >
                  {isDeleting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                  <span>{isDeleting ? "Deleting..." : "Delete CV"}</span>
                </Button>
              </>
            )}
          </div>
        </CardHeader>

        {uploadError && (
          <CardContent className="pt-0">
            <AuthAlert variant="error" message={uploadError} />
          </CardContent>
        )}
      </Card>

      <AlertDialog
        open={confirmDeleteOpen}
        onOpenChange={(open) => {
          if (!isDeleting) setConfirmDeleteOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete CV / Resume</AlertDialogTitle>
            <AlertDialogDescription>
              This removes your current CV from your profile so you can upload a
              new one. Previously submitted job applications keep their own CV
              snapshot.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              Delete CV
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
