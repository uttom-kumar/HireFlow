import { ArrowLeft, Building2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";

export default function CompanyNotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Building2 className="size-6" />
          </div>
          <CardTitle className="text-xl">404 — Company Not Found</CardTitle>
          <CardDescription className="mt-2 max-w-md">
            This company profile does not exist or is not publicly available
            yet.
          </CardDescription>
          <Button
            className="mt-6"
            nativeButton={false}
            render={<Link href="/jobs" />}
          >
            <ArrowLeft className="size-4" />
            Browse Open Jobs
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
