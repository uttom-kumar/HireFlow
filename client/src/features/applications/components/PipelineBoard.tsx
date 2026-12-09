"use client";

import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/shared/StatusBadge";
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
import { ALLOWED_NEXT_STAGES } from "@/features/applications/application.validation";
import { useUpdateApplicationStageMutation } from "@/features/applications/applicationApi";
import { KanbanCard } from "@/features/applications/components/KanbanCard";
import { KanbanColumn } from "@/features/applications/components/KanbanColumn";
import { getApiErrorMessage } from "@/lib/apiClient";
import type {
  ApplicationStage,
  IApplication,
  IApplicationCandidateSummary,
} from "@/types/application.types";

const KANBAN_COLUMNS: ApplicationStage[] = [
  "APPLIED",
  "SCREENING",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
];

function getCandidateName(
  candidateId: string | IApplicationCandidateSummary
): string {
  if (typeof candidateId === "string") return "Candidate";
  return candidateId.name || "Candidate";
}

interface PipelineBoardProps {
  applications: IApplication[];
  onSelectApplication: (applicationId: string) => void;
}

export function PipelineBoard({
  applications,
  onSelectApplication,
}: PipelineBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pendingRejectApp, setPendingRejectApp] = useState<IApplication | null>(
    null
  );

  const [updateApplicationStage, { isLoading: isUpdatingStage }] =
    useUpdateApplicationStageMutation();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(KeyboardSensor)
  );

  const activeApplication = activeId
    ? applications.find((item) => item._id === activeId) ?? null
    : null;

  const allowedTargetsForActive = activeApplication
    ? ALLOWED_NEXT_STAGES[activeApplication.stage] ?? []
    : [];

  const withdrawnApps = applications.filter(
    (app) => app.stage === "WITHDRAWN"
  );

  const executeStageMove = async (
    application: IApplication,
    targetStage: ApplicationStage
  ) => {
    try {
      const res = await updateApplicationStage({
        id: application._id,
        stage: targetStage,
      }).unwrap();
      toast.success(
        res.message || `Moved ${getCandidateName(application.candidateId)} to ${targetStage}.`
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          "Stage update failed. Card returned to previous column."
        )
      );
    }
  };

  const requestStageTransition = (
    application: IApplication,
    targetStage: ApplicationStage
  ) => {
    if (targetStage === application.stage) return;

    const allowed = ALLOWED_NEXT_STAGES[application.stage] ?? [];
    if (!allowed.includes(targetStage)) {
      toast.error(
        `Invalid transition: cannot move from ${application.stage} to ${targetStage}.`
      );
      return;
    }

    if (targetStage === "REJECTED") {
      setPendingRejectApp(application);
      return;
    }

    void executeStageMove(application, targetStage);
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const movedApp = applications.find((item) => item._id === String(active.id));
    if (!movedApp) return;

    const targetStage = String(over.id) as ApplicationStage;
    if (!KANBAN_COLUMNS.includes(targetStage)) return;

    requestStageTransition(movedApp, targetStage);
  };

  const handleConfirmReject = async () => {
    if (!pendingRejectApp) return;
    const targetApp = pendingRejectApp;
    setPendingRejectApp(null);
    await executeStageMove(targetApp, "REJECTED");
  };

  return (
    <div className="min-w-0 space-y-6">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragCancel={() => setActiveId(null)}
        onDragEnd={handleDragEnd}
      >
        <div className="w-full overflow-x-auto pb-4">
          <div className="flex min-w-max gap-4">
            {KANBAN_COLUMNS.map((stage) => {
              const columnApps = applications.filter(
                (app) => app.stage === stage
              );
              const isDropAllowed =
                Boolean(activeApplication) &&
                allowedTargetsForActive.includes(stage);

              return (
                <KanbanColumn
                  key={stage}
                  stage={stage}
                  applications={columnApps}
                  isDragging={Boolean(activeApplication)}
                  isDropAllowed={isDropAllowed}
                  onSelectApplication={onSelectApplication}
                  onStageSelect={requestStageTransition}
                />
              );
            })}
          </div>
        </div>

        <DragOverlay>
          {activeApplication ? (
            <div className="w-64 sm:w-72">
              <KanbanCard
                application={activeApplication}
                isOverlay
                onSelect={onSelectApplication}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {withdrawnApps.length > 0 && (
        <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
          <div className="flex items-center gap-2">
            <StatusBadge status="WITHDRAWN" />
            <Badge variant="outline">{withdrawnApps.length}</Badge>
            <span className="text-xs text-muted-foreground">
              Withdrawn by candidate (locked)
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {withdrawnApps.map((app) => (
              <KanbanCard
                key={app._id}
                application={app}
                onSelect={onSelectApplication}
              />
            ))}
          </div>
        </div>
      )}

      <AlertDialog
        open={Boolean(pendingRejectApp)}
        onOpenChange={(open) => {
          if (!open) setPendingRejectApp(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Candidate Application</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingRejectApp
                ? `Reject "${getCandidateName(pendingRejectApp.candidateId)}"? Rejected applications cannot be moved back to an active hiring stage.`
                : "Confirm rejection."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdatingStage}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isUpdatingStage}
              onClick={handleConfirmReject}
            >
              {isUpdatingStage && <Loader2 className="size-4 animate-spin" />}
              Confirm Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
