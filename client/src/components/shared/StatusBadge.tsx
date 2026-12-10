import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusStyleConfig = {
  variant: "default" | "secondary" | "outline" | "destructive";
  className?: string;
};

const STATUS_STYLES: Record<string, StatusStyleConfig> = {
  APPLIED: { variant: "secondary" },
  DRAFT: { variant: "secondary" },
  SCREENING: { variant: "outline" },
  INTERVIEW: { variant: "outline" },
  PENDING: { variant: "outline" },
  SCHEDULED: { variant: "outline" },
  INVITED: { variant: "outline" },
  RECRUITER: { variant: "secondary" },
  OWNER: { variant: "default" },
  OFFER: { variant: "default" },
  PUBLISHED: { variant: "default" },
  APPROVED: { variant: "default" },
  HIRED: {
    variant: "default",
    className: "bg-success text-success-foreground",
  },
  DONE: {
    variant: "default",
    className: "bg-success text-success-foreground",
  },
  ACTIVE: {
    variant: "default",
    className: "bg-success text-success-foreground",
  },
  HIDDEN: { variant: "destructive" },
  BLOCKED: { variant: "destructive" },
  CANCELLED: { variant: "destructive" },
  REJECTED: { variant: "destructive" },
  CLOSED: { variant: "secondary" },
  WITHDRAWN: { variant: "secondary" },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalized = status.toUpperCase();
  const style = STATUS_STYLES[normalized] ?? { variant: "outline" as const };

  return (
    <Badge
      variant={style.variant}
      className={cn(style.className, className)}
    >
      {normalized}
    </Badge>
  );
}
