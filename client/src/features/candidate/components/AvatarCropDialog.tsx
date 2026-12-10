"use client";

import { Crop, Loader2, Maximize2, RotateCcw, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
import { MAX_AVATAR_SIZE_BYTES } from "@/features/candidate/candidate.validation";
import { cn } from "@/lib/utils";

type AspectMode = "square" | "free";
type DragMode = "move" | "nw" | "ne" | "sw" | "se";

interface NormalizedCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ImageDimensions {
  naturalWidth: number;
  naturalHeight: number;
  displayWidth: number;
  displayHeight: number;
}

interface DragSession {
  mode: DragMode;
  startX: number;
  startY: number;
  startCropPx: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  displayWidth: number;
  displayHeight: number;
}

interface AvatarCropDialogProps {
  file: File | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (croppedFile: File) => Promise<void>;
}

const MIN_CROP_DISPLAY_PX = 40;
const MAX_OUTPUT_DIMENSION = 1024;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getInitialCrop(
  displayWidth: number,
  displayHeight: number,
  aspectMode: AspectMode
): NormalizedCrop {
  if (displayWidth <= 0 || displayHeight <= 0) {
    return { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
  }

  if (aspectMode === "square") {
    const size = Math.min(displayWidth, displayHeight) * 0.8;
    const width = size / displayWidth;
    const height = size / displayHeight;
    return {
      x: (1 - width) / 2,
      y: (1 - height) / 2,
      width,
      height,
    };
  }

  return { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
}

function createBlobFromCanvas(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function exportCroppedAvatarFile(
  image: HTMLImageElement,
  crop: NormalizedCrop,
  sourceFile: File
): Promise<File> {
  const sx = Math.round(crop.x * image.naturalWidth);
  const sy = Math.round(crop.y * image.naturalHeight);
  const sw = Math.max(1, Math.round(crop.width * image.naturalWidth));
  const sh = Math.max(1, Math.round(crop.height * image.naturalHeight));

  const scale = Math.min(1, MAX_OUTPUT_DIMENSION / Math.max(sw, sh));
  const targetWidth = Math.max(1, Math.round(sw * scale));
  const targetHeight = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize image cropper canvas.");
  }

  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

  const preferredType =
    sourceFile.type === "image/png" || sourceFile.type === "image/webp"
      ? sourceFile.type
      : "image/jpeg";

  let blob = await createBlobFromCanvas(
    canvas,
    preferredType,
    preferredType === "image/png" ? undefined : 0.92
  );

  let finalType = preferredType;
  if (!blob || (blob.size > MAX_AVATAR_SIZE_BYTES && preferredType === "image/png")) {
    blob = await createBlobFromCanvas(canvas, "image/jpeg", 0.9);
    finalType = "image/jpeg";
  }

  if (blob && blob.size > MAX_AVATAR_SIZE_BYTES) {
    blob = await createBlobFromCanvas(canvas, "image/jpeg", 0.78);
    finalType = "image/jpeg";
  }

  if (!blob) {
    throw new Error("Failed to generate cropped image.");
  }

  const extMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const baseName = sourceFile.name.replace(/\.[^.]+$/, "") || "avatar";
  const ext = extMap[finalType] ?? "jpg";

  return new File([blob], `${baseName}-cropped.${ext}`, { type: finalType });
}

function AvatarCropBody({
  file,
  isSubmitting,
  onConfirm,
}: {
  file: File;
  isSubmitting: boolean;
  onConfirm: (croppedFile: File) => Promise<void>;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [aspectMode, setAspectMode] = useState<AspectMode>("square");
  const [crop, setCrop] = useState<NormalizedCrop>({
    x: 0.1,
    y: 0.1,
    width: 0.8,
    height: 0.8,
  });
  const [dimensions, setDimensions] = useState<ImageDimensions | null>(null);
  const [cropError, setCropError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragSessionRef = useRef<DragSession | null>(null);

  useEffect(() => {
    let cancelled = false;
    const reader = new FileReader();

    reader.onload = () => {
      if (cancelled) return;
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      } else {
        setCropError("Unable to read the selected image.");
      }
    };

    reader.onerror = () => {
      if (!cancelled) {
        setCropError("Failed to load image preview.");
      }
    };

    reader.readAsDataURL(file);

    return () => {
      cancelled = true;
      if (reader.readyState === FileReader.LOADING) {
        reader.abort();
      }
    };
  }, [file]);

  const handleImageLoad = () => {
    const img = imgRef.current;
    if (!img) return;
    const rect = img.getBoundingClientRect();
    setDimensions({
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      displayWidth: rect.width,
      displayHeight: rect.height,
    });
    setCrop(getInitialCrop(rect.width, rect.height, aspectMode));
  };

  const handleAspectChange = (nextMode: AspectMode) => {
    setAspectMode(nextMode);
    const img = imgRef.current;
    if (!img) return;
    const rect = img.getBoundingClientRect();
    setDimensions({
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      displayWidth: rect.width,
      displayHeight: rect.height,
    });
    setCrop(getInitialCrop(rect.width, rect.height, nextMode));
  };

  const handleReset = () => {
    const img = imgRef.current;
    if (!img) return;
    const rect = img.getBoundingClientRect();
    setCrop(getInitialCrop(rect.width, rect.height, aspectMode));
    setCropError(null);
  };

  const beginDrag = (
    mode: DragMode,
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (isSubmitting || isExporting) return;
    const img = imgRef.current;
    if (!img) return;

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    const rect = img.getBoundingClientRect();
    dragSessionRef.current = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      startCropPx: {
        x: crop.x * rect.width,
        y: crop.y * rect.height,
        width: crop.width * rect.width,
        height: crop.height * rect.height,
      },
      displayWidth: rect.width,
      displayHeight: rect.height,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current;
    if (!session) return;

    const dx = event.clientX - session.startX;
    const dy = event.clientY - session.startY;
    const { startCropPx, displayWidth, displayHeight, mode } = session;

    if (displayWidth <= 0 || displayHeight <= 0) return;
    const minPx = Math.min(MIN_CROP_DISPLAY_PX, displayWidth, displayHeight);

    let nextX = startCropPx.x;
    let nextY = startCropPx.y;
    let nextW = startCropPx.width;
    let nextH = startCropPx.height;

    const right = startCropPx.x + startCropPx.width;
    const bottom = startCropPx.y + startCropPx.height;

    if (mode === "move") {
      nextX = clamp(startCropPx.x + dx, 0, displayWidth - startCropPx.width);
      nextY = clamp(startCropPx.y + dy, 0, displayHeight - startCropPx.height);
    } else if (aspectMode === "square") {
      if (mode === "se") {
        const maxSize = Math.min(
          displayWidth - startCropPx.x,
          displayHeight - startCropPx.y
        );
        const candidate = Math.max(startCropPx.width + dx, startCropPx.height + dy);
        const size = clamp(candidate, minPx, maxSize);
        nextW = size;
        nextH = size;
      } else if (mode === "nw") {
        const maxSize = Math.min(right, bottom);
        const candidate = Math.max(startCropPx.width - dx, startCropPx.height - dy);
        const size = clamp(candidate, minPx, maxSize);
        nextX = right - size;
        nextY = bottom - size;
        nextW = size;
        nextH = size;
      } else if (mode === "ne") {
        const maxSize = Math.min(displayWidth - startCropPx.x, bottom);
        const candidate = Math.max(startCropPx.width + dx, startCropPx.height - dy);
        const size = clamp(candidate, minPx, maxSize);
        nextY = bottom - size;
        nextW = size;
        nextH = size;
      } else if (mode === "sw") {
        const maxSize = Math.min(right, displayHeight - startCropPx.y);
        const candidate = Math.max(startCropPx.width - dx, startCropPx.height + dy);
        const size = clamp(candidate, minPx, maxSize);
        nextX = right - size;
        nextW = size;
        nextH = size;
      }
    } else {
      if (mode === "se") {
        nextW = clamp(
          startCropPx.width + dx,
          minPx,
          displayWidth - startCropPx.x
        );
        nextH = clamp(
          startCropPx.height + dy,
          minPx,
          displayHeight - startCropPx.y
        );
      } else if (mode === "nw") {
        nextX = clamp(startCropPx.x + dx, 0, right - minPx);
        nextY = clamp(startCropPx.y + dy, 0, bottom - minPx);
        nextW = right - nextX;
        nextH = bottom - nextY;
      } else if (mode === "ne") {
        nextY = clamp(startCropPx.y + dy, 0, bottom - minPx);
        nextW = clamp(
          startCropPx.width + dx,
          minPx,
          displayWidth - startCropPx.x
        );
        nextH = bottom - nextY;
      } else if (mode === "sw") {
        nextX = clamp(startCropPx.x + dx, 0, right - minPx);
        nextW = right - nextX;
        nextH = clamp(
          startCropPx.height + dy,
          minPx,
          displayHeight - startCropPx.y
        );
      }
    }

    setCrop({
      x: nextX / displayWidth,
      y: nextY / displayHeight,
      width: nextW / displayWidth,
      height: nextH / displayHeight,
    });
  };

  const endDrag = () => {
    dragSessionRef.current = null;
  };

  const handleConfirmClick = async () => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    setCropError(null);
    setIsExporting(true);
    try {
      const croppedFile = await exportCroppedAvatarFile(img, crop, file);
      await onConfirm(croppedFile);
    } catch (err) {
      setCropError(
        err instanceof Error ? err.message : "Failed to crop selected image."
      );
    } finally {
      setIsExporting(false);
    }
  };

  const outputPixels = dimensions
    ? {
        width: Math.max(1, Math.round(crop.width * dimensions.naturalWidth)),
        height: Math.max(1, Math.round(crop.height * dimensions.naturalHeight)),
      }
    : null;

  const isBusy = isSubmitting || isExporting;
  const topPct = `${crop.y * 100}%`;
  const leftPct = `${crop.x * 100}%`;
  const widthPct = `${crop.width * 100}%`;
  const heightPct = `${crop.height * 100}%`;
  const bottomStartPct = `${(crop.y + crop.height) * 100}%`;
  const rightStartPct = `${(crop.x + crop.width) * 100}%`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={aspectMode === "square" ? "default" : "outline"}
            disabled={isBusy}
            onClick={() => handleAspectChange("square")}
          >
            <Square className="size-3.5" />
            1:1 Square
          </Button>
          <Button
            type="button"
            size="sm"
            variant={aspectMode === "free" ? "default" : "outline"}
            disabled={isBusy}
            onClick={() => handleAspectChange("free")}
          >
            <Maximize2 className="size-3.5" />
            Free Size
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={isBusy}
            onClick={handleReset}
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>

        {outputPixels && (
          <span className="text-xs font-medium text-muted-foreground">
            Output: {outputPixels.width} × {outputPixels.height} px
          </span>
        )}
      </div>

      <div className="flex min-h-[200px] items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40 p-3">
        {previewUrl ? (
          <div
            className="relative inline-block max-w-full select-none touch-none"
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={previewUrl}
              alt="Crop preview"
              onLoad={handleImageLoad}
              onError={() =>
                setCropError("Could not render preview for this image file.")
              }
              draggable={false}
              className="block max-h-[340px] max-w-full object-contain"
            />

            {dimensions && (
              <>
                <div
                  className="pointer-events-none absolute top-0 right-0 left-0 bg-background/70"
                  style={{ height: topPct }}
                />
                <div
                  className="pointer-events-none absolute right-0 bottom-0 left-0 bg-background/70"
                  style={{ top: bottomStartPct }}
                />
                <div
                  className="pointer-events-none absolute left-0 bg-background/70"
                  style={{ top: topPct, height: heightPct, width: leftPct }}
                />
                <div
                  className="pointer-events-none absolute right-0 bg-background/70"
                  style={{
                    top: topPct,
                    height: heightPct,
                    left: rightStartPct,
                  }}
                />

                <div
                  onPointerDown={(e) => beginDrag("move", e)}
                  style={{
                    top: topPct,
                    left: leftPct,
                    width: widthPct,
                    height: heightPct,
                  }}
                  className={cn(
                    "absolute cursor-move border-2 border-primary",
                    isBusy && "pointer-events-none"
                  )}
                >
                  <div
                    onPointerDown={(e) => beginDrag("nw", e)}
                    aria-label="Resize top-left corner"
                    className="absolute -top-1.5 -left-1.5 size-3.5 cursor-nwse-resize rounded-xs border border-primary-foreground bg-primary"
                  />
                  <div
                    onPointerDown={(e) => beginDrag("ne", e)}
                    aria-label="Resize top-right corner"
                    className="absolute -top-1.5 -right-1.5 size-3.5 cursor-nesw-resize rounded-xs border border-primary-foreground bg-primary"
                  />
                  <div
                    onPointerDown={(e) => beginDrag("sw", e)}
                    aria-label="Resize bottom-left corner"
                    className="absolute -bottom-1.5 -left-1.5 size-3.5 cursor-nesw-resize rounded-xs border border-primary-foreground bg-primary"
                  />
                  <div
                    onPointerDown={(e) => beginDrag("se", e)}
                    aria-label="Resize bottom-right corner"
                    className="absolute -right-1.5 -bottom-1.5 size-3.5 cursor-nwse-resize rounded-xs border border-primary-foreground bg-primary"
                  />
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            <span>Loading image preview...</span>
          </div>
        )}
      </div>

      {cropError && (
        <p className="text-xs font-medium text-destructive">{cropError}</p>
      )}

      <DialogFooter>
        <DialogClose
          render={<Button type="button" variant="outline" disabled={isBusy} />}
        >
          Cancel
        </DialogClose>
        <Button
          type="button"
          disabled={isBusy || !dimensions}
          onClick={handleConfirmClick}
        >
          {isBusy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Crop className="size-4" />
          )}
          <span>{isBusy ? "Uploading..." : "Crop & Upload"}</span>
        </Button>
      </DialogFooter>
    </div>
  );
}

export function AvatarCropDialog({
  file,
  isSubmitting,
  onOpenChange,
  onConfirm,
}: AvatarCropDialogProps) {
  return (
    <Dialog
      open={Boolean(file)}
      onOpenChange={(open) => {
        if (!isSubmitting) {
          onOpenChange(open);
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Crop Profile Photo</DialogTitle>
          <DialogDescription>
            Drag inside the box to move or pull the corner handles to adjust the
            size before uploading.
          </DialogDescription>
        </DialogHeader>

        {file && (
          <AvatarCropBody
            key={`${file.name}-${file.size}-${file.lastModified}`}
            file={file}
            isSubmitting={isSubmitting}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
