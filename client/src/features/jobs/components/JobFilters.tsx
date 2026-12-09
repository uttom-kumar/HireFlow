"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  JOB_TYPE_OPTIONS,
  WORK_MODE_OPTIONS,
} from "@/features/jobs/job.validation";
import type { JobType, WorkMode } from "@/types/job.types";

export interface JobFilterState {
  type: "ALL" | JobType;
  workMode: "ALL" | WorkMode;
  location: string;
  skills: string;
  salaryMin: string;
}

interface JobFiltersProps {
  filters: JobFilterState;
  hasActiveFilters: boolean;
  onChange: (patch: Partial<JobFilterState>) => void;
  onReset: () => void;
}

const TYPE_LABEL_MAP: Record<"ALL" | JobType, string> = {
  ALL: "All Job Types",
  FULL_TIME: "Full Time",
  PART_TIME: "Part Time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
};

const WORK_MODE_LABEL_MAP: Record<"ALL" | WorkMode, string> = {
  ALL: "All Work Modes",
  ONSITE: "Onsite",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
};

export function JobFilters({
  filters,
  hasActiveFilters,
  onChange,
  onReset,
}: JobFiltersProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">Filters</h2>
        {hasActiveFilters && (
          <Button variant="ghost" size="xs" onClick={onReset}>
            <RotateCcw className="size-3" />
            Reset
          </Button>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter-job-type">Job Type</Label>
        <Select
          value={filters.type}
          onValueChange={(value) => {
            if (value) {
              onChange({ type: value as JobFilterState["type"] });
            }
          }}
        >
          <SelectTrigger id="filter-job-type" className="w-full">
            <SelectValue>{TYPE_LABEL_MAP[filters.type]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Job Types</SelectItem>
            {JOB_TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter-work-mode">Work Mode</Label>
        <Select
          value={filters.workMode}
          onValueChange={(value) => {
            if (value) {
              onChange({ workMode: value as JobFilterState["workMode"] });
            }
          }}
        >
          <SelectTrigger id="filter-work-mode" className="w-full">
            <SelectValue>{WORK_MODE_LABEL_MAP[filters.workMode]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Work Modes</SelectItem>
            {WORK_MODE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter-location">Location</Label>
        <Input
          id="filter-location"
          value={filters.location}
          onChange={(e) => onChange({ location: e.target.value })}
          placeholder="e.g. Dhaka, Remote..."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter-skills">Skills</Label>
        <Input
          id="filter-skills"
          value={filters.skills}
          onChange={(e) => onChange({ skills: e.target.value })}
          placeholder="e.g. react, node.js"
        />
        <p className="text-xs text-muted-foreground">
          Comma-separated skills
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter-salary-min">Minimum Salary</Label>
        <Input
          id="filter-salary-min"
          type="number"
          inputMode="numeric"
          min={0}
          value={filters.salaryMin}
          onChange={(e) => onChange({ salaryMin: e.target.value })}
          placeholder="e.g. 50000"
        />
      </div>
    </div>
  );
}
