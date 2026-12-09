"use client";

import { useDroppable } from "@dnd-kit/core";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { KanbanCard } from "@/features/applications/components/KanbanCard";
import { cn } from "@/lib/utils";
import type { ApplicationStage, IApplication } from "@/types/application.types";

interface KanbanColumnProps {
  stage: ApplicationStage;
  applications: IApplication[];
  isDragging: boolean;
  isDropAllowed: boolean;
  onSelectApplication: (applicationId: string) => void;
  onStageSelect: (
    application: IApplication,
    nextStage: ApplicationStage
  ) => void;
}

export function KanbanColumn({
  stage,
  applications,
  isDragging,
  isDropAllowed,
  onSelectApplication,
  onStageSelect,
}: KanbanColumnProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: stage,
    disabled: isDragging && !isDropAllowed,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-64 shrink-0 flex-col rounded-xl border border-border bg-muted/30 p-3 transition-colors sm:w-72",
        isDragging && isDropAllowed && "border-primary/50 bg-primary/5",
        isDragging &&
          isDropAllowed &&
          isOver &&
          "border-primary bg-primary/10 ring-2 ring-primary/30",
        isDragging && !isDropAllowed && "opacity-50"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StatusBadge status={stage} />
          <Badge variant="outline">{applications.length}</Badge>
        </div>

        {isDragging && !isDropAllowed && (
          <span className="text-[11px] font-medium text-muted-foreground">
            Disabled
          </span>
        )}
      </div>

      <div className="flex min-h-36 flex-1 flex-col gap-2.5">
        {applications.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            {isDragging && isDropAllowed
              ? "Drop candidate here"
              : "No applications"}
          </div>
        ) : (
          applications.map((application) => (
            <KanbanCard
              key={application._id}
              application={application}
              onSelect={onSelectApplication}
              onStageSelect={onStageSelect}
            />
          ))
        )}
      </div>
    </div>
  );
}
