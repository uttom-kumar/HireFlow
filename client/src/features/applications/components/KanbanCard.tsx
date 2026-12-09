"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Calendar, Eye, GripVertical, Lock } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALLOWED_NEXT_STAGES,
  TERMINAL_APPLICATION_STAGES,
} from "@/features/applications/application.validation";
import { cn } from "@/lib/utils";
import type {
  ApplicationStage,
  IApplication,
  IApplicationCandidateSummary,
} from "@/types/application.types";

const STAGE_LABELS: Record<ApplicationStage, string> = {
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

function getCandidateName(
  candidateId: string | IApplicationCandidateSummary
): string {
  if (typeof candidateId === "string") return "Candidate";
  return candidateId.name || "Candidate";
}

function formatAppliedDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface KanbanCardProps {
  application: IApplication;
  isOverlay?: boolean;
  onSelect: (applicationId: string) => void;
  onStageSelect?: (
    application: IApplication,
    nextStage: ApplicationStage
  ) => void;
}

export function KanbanCard({
  application,
  isOverlay = false,
  onSelect,
  onStageSelect,
}: KanbanCardProps) {
  const isTerminal = TERMINAL_APPLICATION_STAGES.includes(application.stage);
  const allowedNext = ALLOWED_NEXT_STAGES[application.stage] ?? [];
  const candidateName = getCandidateName(application.candidateId);

  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: application._id,
      disabled: isOverlay || isTerminal,
      data: { application },
    });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <Card
      ref={setNodeRef}
      style={style}
      size="sm"
      onClick={() => onSelect(application._id)}
      className={cn(
        "cursor-pointer transition-colors hover:border-primary/40",
        !isTerminal && "touch-none",
        isDragging && "opacity-40",
        isOverlay && "rotate-1 shadow-lg ring-2 ring-primary/30"
      )}
      {...(!isOverlay && !isTerminal ? { ...attributes, ...listeners } : {})}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate text-sm font-semibold text-foreground">
              {candidateName}
            </CardTitle>
            <div className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="size-3 shrink-0" />
              <span>{formatAppliedDate(application.createdAt)}</span>
            </div>
          </div>

          <span
            className="shrink-0 text-muted-foreground"
            title={
              isTerminal
                ? `${STAGE_LABELS[application.stage]} stage is locked`
                : "Drag to move stage"
            }
          >
            {isTerminal ? (
              <Lock className="size-3.5" />
            ) : (
              <GripVertical className="size-4" />
            )}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-2.5 pt-0">
        <div className="flex items-center justify-between gap-2">
          <StatusBadge status={application.stage} />

          <Button
            type="button"
            variant="ghost"
            size="xs"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(application._id);
            }}
          >
            <Eye className="size-3" />
            Details
          </Button>
        </div>

        {!isTerminal && !isOverlay && onStageSelect && allowedNext.length > 0 && (
          <div
            className="sm:hidden"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <Select
              value=""
              onValueChange={(value) => {
                if (value) {
                  onStageSelect(application, value as ApplicationStage);
                }
              }}
            >
              <SelectTrigger size="sm" className="w-full" aria-label="Move stage">
                <SelectValue placeholder="Move stage..." />
              </SelectTrigger>
              <SelectContent>
                {allowedNext.map((stage) => (
                  <SelectItem key={stage} value={stage}>
                    Move to {STAGE_LABELS[stage]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
