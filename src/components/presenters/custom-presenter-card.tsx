import { LockIcon, UserRoundPlusIcon } from "lucide-react";
import { customPresenters } from "@config/safety";
import { Badge } from "@/components/ui/badge";

// "Your own presenter": not offered yet (CLAUDE.md §7.5: a real person only with signed,
// verified consent). Shown on /app/presenters and in the create-ad wizard's presenter step.
// There is no upload anywhere: the database also refuses presenters added by users.

export function CustomPresenterCard() {
  return (
    <div
      aria-disabled="true"
      className="flex items-start gap-3 rounded-2xl border border-dashed border-border bg-surface/60 p-4"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
        <UserRoundPlusIcon aria-hidden className="size-5 text-muted-foreground" />
      </span>
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium">{customPresenters.title}</p>
          <Badge variant="secondary" className="gap-1">
            <LockIcon aria-hidden className="size-3" />
            {customPresenters.status}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">{customPresenters.description}</p>
      </div>
    </div>
  );
}
