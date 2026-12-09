"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SkillsTagInputProps {
  value: string[];
  onChange: (nextSkills: string[]) => void;
  disabled?: boolean;
}

export function SkillsTagInput({
  value,
  onChange,
  disabled = false,
}: SkillsTagInputProps) {
  const [inputValue, setInputValue] = useState("");
  const [helperError, setHelperError] = useState<string | null>(null);

  const addSkillsFromInput = () => {
    const parts = inputValue
      .split(",")
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);

    if (parts.length === 0) {
      setInputValue("");
      return;
    }

    const existing = new Set(value.map((s) => s.trim().toLowerCase()));
    const additions: string[] = [];

    for (const part of parts) {
      if (!existing.has(part)) {
        existing.add(part);
        additions.push(part);
      }
    }

    if (additions.length === 0) {
      setHelperError("Skill already added.");
      setInputValue("");
      return;
    }

    const next = [...value, ...additions];
    if (next.length > 50) {
      setHelperError("You can add up to 50 skills maximum.");
      return;
    }

    setHelperError(null);
    onChange(next);
    setInputValue("");
  };

  const removeSkill = (skillToRemove: string) => {
    setHelperError(null);
    onChange(value.filter((skill) => skill !== skillToRemove));
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            if (helperError) setHelperError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addSkillsFromInput();
            }
          }}
          placeholder="Type a skill (e.g. typescript, next.js) and press Enter"
          disabled={disabled}
          aria-label="Add skill"
        />
        <Button
          type="button"
          variant="outline"
          disabled={disabled || !inputValue.trim()}
          onClick={addSkillsFromInput}
        >
          <Plus className="size-4" />
          Add
        </Button>
      </div>

      {helperError && (
        <p className="text-xs text-destructive">{helperError}</p>
      )}

      {value.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No skills added yet. Add skills in lowercase (duplicates are skipped
          automatically).
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {value.map((skill) => (
            <Badge
              key={skill}
              variant="secondary"
              className="gap-1 pr-1 font-normal"
            >
              <span>{skill}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeSkill(skill)}
                aria-label={`Remove ${skill}`}
                className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
