"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { emailCategories, emailPreferencesContent, type EmailCategoryId } from "@config/emails";
import { saveEmailPreferences } from "@/app/(dashboard)/app/settings/actions";
import { Switch } from "@/components/ui/switch";

type Preferences = Record<EmailCategoryId, boolean>;

/** The "Email preferences" panel of /app/settings: one switch per kind of email, saved at once. */
export function EmailPreferences({ initial }: { initial: Preferences }) {
  const id = useId();
  const [preferences, setPreferences] = useState(initial);
  const [pending, startTransition] = useTransition();

  function change(category: EmailCategoryId, on: boolean) {
    const before = preferences;
    const next = { ...preferences, [category]: on };
    setPreferences(next);
    startTransition(async () => {
      const result = await saveEmailPreferences(next).catch(() => ({
        error: "Couldn't save. Check your connection and try again.",
      }));
      if ("error" in result) {
        setPreferences(before);
        toast.error(result.error);
      } else {
        toast.success(result.ok);
      }
    });
  }

  return (
    <div className="space-y-1" aria-busy={pending}>
      {emailCategories.map((category) => (
        <div key={category.id} className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p id={`${id}-${category.id}`} className="text-sm font-medium">
              {category.label}
            </p>
            <p id={`${id}-${category.id}-text`} className="text-sm text-muted-foreground">
              {category.description}
            </p>
          </div>
          <Switch
            checked={preferences[category.id]}
            disabled={pending}
            onCheckedChange={(on) => change(category.id, on)}
            aria-labelledby={`${id}-${category.id}`}
            aria-describedby={`${id}-${category.id}-text`}
          />
        </div>
      ))}
      <p className="pt-2 text-xs text-muted-foreground">{emailPreferencesContent.alwaysOn}</p>
    </div>
  );
}
