"use client";

import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { switchWorkspace } from "@/app/(dashboard)/app/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Workspace = { id: string; name: string; role: string };

/** Initials tile, e.g. "Glow Botanicals" → "GB". */
export function WorkspaceAvatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      aria-hidden
      className="grid size-7 shrink-0 place-items-center rounded-md bg-brand-gradient text-xs font-bold text-primary-foreground"
    >
      {initials || "W"}
    </span>
  );
}

/** Top-bar dropdown: current workspace (brand) and a list to switch to another one. */
export function WorkspaceSwitcher({
  current,
  workspaces,
}: {
  current: Workspace;
  workspaces: Workspace[];
}) {
  const [pending, startTransition] = useTransition();

  function choose({ id, name }: Workspace) {
    if (id === current.id) return;
    startTransition(async () => {
      const result = await switchWorkspace(id);
      if (result?.error) toast.error(result.error);
      else toast.success(`Switched to ${name}.`);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Workspace: ${current.name}. Switch workspace`}
        disabled={pending}
        className="flex h-10 max-w-56 min-w-0 items-center gap-2 rounded-lg px-2 text-sm font-medium outline-none hover:bg-white/5 focus-visible:ring-3 focus-visible:ring-ring/60 disabled:opacity-60 touch:h-11"
      >
        <WorkspaceAvatar name={current.name} />
        <span className="truncate">{current.name}</span>
        <ChevronsUpDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
          {workspaces.map((workspace) => (
            <DropdownMenuItem key={workspace.id} onClick={() => choose(workspace)}>
              <WorkspaceAvatar name={workspace.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{workspace.name}</span>
                <span className="block text-xs text-muted-foreground capitalize">
                  {workspace.role}
                </span>
              </span>
              {workspace.id === current.id && (
                <CheckIcon aria-label="Current workspace" className="text-brand-cyan" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        {workspaces.length === 1 && (
          <p className="px-2 py-2 text-xs text-muted-foreground">
            Workspaces you&apos;re invited to will show up here.
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
