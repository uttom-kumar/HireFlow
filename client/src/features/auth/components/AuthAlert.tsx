import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

interface AuthAlertProps {
  variant: "error" | "success";
  message: string;
}

export function AuthAlert({ variant, message }: AuthAlertProps) {
  const isError = variant === "error";

  return (
    <Alert
      variant={isError ? "destructive" : "default"}
      className={cn(
        !isError && "border-success/30 bg-success/10 text-success"
      )}
    >
      {isError ? <AlertCircle /> : <CheckCircle2 />}
      <AlertDescription className={cn(!isError && "text-success")}>
        {message}
      </AlertDescription>
    </Alert>
  );
}
