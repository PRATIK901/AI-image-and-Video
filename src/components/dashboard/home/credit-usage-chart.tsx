"use client";

import { LiveCredits } from "@/components/dashboard/live-credits";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { UsageDay } from "@/server/dashboard";

const format = (credits: number) => credits.toLocaleString("en-IN");

/**
 * Mini bar chart: credits used per day (one series → one colour, no legend). Each bar has a
 * hover / focus tooltip; screen readers get the same numbers as a table.
 */
export function CreditUsageChart({
  days,
  balance,
  workspaceId,
}: {
  days: UsageDay[];
  balance: number;
  workspaceId: string;
}) {
  const total = days.reduce((sum, day) => sum + day.used, 0);
  const max = Math.max(...days.map((day) => day.used), 1);

  return (
    <section aria-labelledby="usage-title" className="flex h-full flex-col rounded-2xl glass p-5">
      <h2 id="usage-title" className="text-sm font-medium text-muted-foreground">
        Credits used, last {days.length} days
      </h2>
      <p className="mt-1 font-heading text-3xl font-bold tabular-nums">{format(total)}</p>
      <p className="text-xs text-muted-foreground">
        <LiveCredits workspaceId={workspaceId} initial={balance} name="usage" /> credits left
      </p>

      <div aria-hidden className="mt-5 flex h-28 items-end gap-0.5">
        {days.map((day) => (
          <Tooltip key={day.date}>
            <TooltipTrigger
              render={<div tabIndex={-1} />}
              className="flex h-full min-w-0 flex-1 items-end"
            >
              {day.used > 0 ? (
                <span
                  className="w-full rounded-t-[4px] bg-brand-cyan transition-opacity hover:opacity-80"
                  style={{ height: `${Math.max((day.used / max) * 100, 4)}%` }}
                />
              ) : (
                <span className="h-0.5 w-full rounded-full bg-white/10" />
              )}
            </TooltipTrigger>
            <TooltipContent>
              {day.label}: {format(day.used)} credits
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
      <div aria-hidden className="mt-2 flex justify-between text-[11px] text-muted-foreground">
        <span>{days[0]?.label}</span>
        <span>Today</span>
      </div>
      {total === 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          No credits used yet — your first ad will show up here.
        </p>
      )}

      <table className="sr-only">
        <caption>Credits used per day</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Credits used</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <td>{day.label}</td>
              <td>{day.used}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
