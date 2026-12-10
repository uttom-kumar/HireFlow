"use client";

import { Camera, Loader2, Trash2, Upload } from "lucide-react";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  useDeleteAvatarMutation,
  useUpdateProfileMutation,
} from "@/features/auth/authApi";
import { AuthAlert } from "@/features/auth/components/AuthAlert";
import {
  validateAvatarFile,
  validateAvatarSelection,
} from "@/features/candidate/candidate.validation";
import { AvatarCropDialog } from "@/features/candidate/components/AvatarCropDialog";
import { getApiErrorMessage } from "@/lib/apiClient";
import { getSafeHttpUrl } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";

function getInitials(name?: string): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileAvatarCard() {
  const user = useAppSelector((state) => state.auth.user);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [updateProfile, { isLoading: isUploading }] =
    useUpdateProfileMutation();
  const [deleteAvatar, { isLoading: isDeleting }] = useDeleteAvatarMutation();

  const safeAvatarUrl = getSafeHttpUrl(user?.avatar);
  const hasAvatar = Boolean(safeAvatarUrl);
  const isBusy = isUploading || isDeleting;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateAvatarSelection(file);
    if (validationError) {
      setAvatarError(validationError);
      toast.error(validationError);
      return;
    }

    setAvatarError(null);
    setPendingCropFile(file);
  };

  const handleConfirmCropUpload = async (croppedFile: File) => {
    const validationError = validateAvatarFile(croppedFile);
    if (validationError) {
      setAvatarError(validationError);
      toast.error(validationError);
      return;
    }

    setAvatarError(null);
    const formData = new FormData();
    formData.append("avatar", croppedFile);

    try {
      const res = await updateProfile(formData).unwrap();
      toast.success(res.message || "Profile photo updated successfully.");
      setPendingCropFile(null);
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Failed to upload profile photo."
      );
      setAvatarError(message);
      toast.error(message);
    }
  };

  const handleConfirmDelete = async () => {
    setAvatarError(null);
    try {
      const res = await deleteAvatar().unwrap();
      toast.success(res.message || "Profile photo deleted successfully.");
      setConfirmDeleteOpen(false);
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Failed to delete profile photo."
      );
      setAvatarError(message);
      toast.error(message);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="size-16 shrink-0">
              {safeAvatarUrl && (
                <AvatarImage
                  src={safeAvatarUrl}
                  alt={user?.name || "Profile photo"}
                />
              )}
              <AvatarFallback className="text-base font-semibold">
                {getInitials(user?.name)}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Camera className="size-4 text-primary" />
                  <span>Profile Photo</span>
                </CardTitle>
                <Badge variant={hasAvatar ? "default" : "secondary"}>
                  {hasAvatar ? "Uploaded" : "No Photo"}
                </Badge>
              </div>
              <CardDescription>
                JPEG, PNG, or WEBP image (max 2MB). Uploading a new photo or
                deleting removes the previous file from storage.
              </CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
              disabled={isBusy}
            />

            <Button
              type="button"
              variant={hasAvatar ? "outline" : "default"}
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
                  : hasAvatar
                    ? "Change Photo"
                    : "Upload Photo"}
              </span>
            </Button>

            {hasAvatar && (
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
                <span>{isDeleting ? "Deleting..." : "Delete Photo"}</span>
              </Button>
            )}
          </div>
        </CardHeader>

        {avatarError && (
          <CardContent className="pt-0">
            <AuthAlert variant="error" message={avatarError} />
          </CardContent>
        )}
      </Card>

      <AvatarCropDialog
        file={pendingCropFile}
        isSubmitting={isUploading}
        onOpenChange={(open) => {
          if (!open && !isUploading) {
            setPendingCropFile(null);
          }
        }}
        onConfirm={handleConfirmCropUpload}
      />

      <AlertDialog
        open={confirmDeleteOpen}
        onOpenChange={(open) => {
          if (!isDeleting) setConfirmDeleteOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Profile Photo</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove your current profile photo from
              storage. You can upload a new photo anytime afterward.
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
              Delete Photo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
