"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

// A simple daily bar chart for the admin overview: one or two series (same unit, one axis),
// thin bars with a 2px gap, hover for the day's numbers, and the same numbers as a table under
// "Show as table" (so nothing depends on colour or hover). Colours: chart tokens in globals.css.

export type ChartSeries = { label: string; values: number[] };
export type ChartUnit = "count" | "inr";

const seriesColors = ["bg-chart-1", "bg-chart-2"] as const;

function formatValue(value: number, unit: ChartUnit) {
  if (unit === "inr") return `₹${Math.round(value).toLocaleString("en-IN")}`;
  return value.toLocaleString("en-IN");
}

/** "2026-12-19" → "19 Dec". */
function formatDay(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year!, month! - 1, date!)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function DailyChart({
  title,
  days,
  series,
  unit,
}: {
  title: string;
  days: string[];
  /** One or two series (more would need another chart form). */
  series: ChartSeries[];
  unit: ChartUnit;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = series.slice(0, 2);
  const max = Math.max(1, ...shown.flatMap((item) => item.values));
  const total = (item: ChartSeries) => item.values.reduce((sum, value) => sum + value, 0);

  return (
    <figure className="rounded-2xl border border-border bg-surface p-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-heading font-semibold">{title}</span>
        {shown.length > 1 ? (
          <span className="flex gap-3 text-xs text-muted-foreground">
            {shown.map((item, index) => (
              <span key={item.label} className="flex items-center gap-1.5">
                <span aria-hidden className={cn("size-2.5 rounded-sm", seriesColors[index])} />
                {item.label} {formatValue(total(item), unit)}
              </span>
            ))}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground tabular-nums">
            {formatValue(total(shown[0]!), unit)} in {days.length} days
          </span>
        )}
      </figcaption>

      <div className="relative mt-4" aria-hidden>
        <span className="absolute -top-1 left-0 text-[11px] text-muted-foreground tabular-nums">
          {formatValue(max, unit)}
        </span>
        <div className="flex h-36 items-end gap-0.5 border-b border-border pt-4">
          {days.map((day, index) => (
            <div
              key={day}
              className="relative flex h-full flex-1 items-end justify-center gap-px"
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
            >
              {shown.map((item, seriesIndex) => {
                const value = item.values[index] ?? 0;
                return (
                  <div
                    key={item.label}
                    className={cn(
                      "w-full max-w-3 rounded-t-[4px] transition-opacity",
                      seriesColors[seriesIndex],
                      hovered !== null && hovered !== index && "opacity-40",
                    )}
                    style={{ height: value > 0 ? `max(2px, ${(value / max) * 100}%)` : 0 }}
                  />
                );
              })}
              {hovered === index && (
                <div className="pointer-events-none absolute bottom-full z-10 mb-2 rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg">
                  <p className="font-medium">{formatDay(day)}</p>
                  {shown.map((item, seriesIndex) => (
                    <p key={item.label} className="flex items-center gap-1.5 text-muted-foreground">
                      {shown.length > 1 && (
                        <span className={cn("size-2 rounded-sm", seriesColors[seriesIndex])} />
                      )}
                      {item.label}:{" "}
                      <span className="text-foreground tabular-nums">
                        {formatValue(item.values[index] ?? 0, unit)}
                      </span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
          <span>{days[0] ? formatDay(days[0]) : ""}</span>
          <span>{days.at(-1) ? formatDay(days.at(-1)!) : ""}</span>
        </div>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs text-muted-foreground touch:py-3.5">
          Show as table
        </summary>
        <div className="mt-2 max-h-60 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th scope="col" className="py-1 font-medium">
                  Day
                </th>
                {shown.map((item) => (
                  <th key={item.label} scope="col" className="py-1 text-right font-medium">
                    {item.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {days.map((day, index) => (
                <tr key={day} className="border-t border-border">
                  <td className="py-1">{formatDay(day)}</td>
                  {shown.map((item) => (
                    <td key={item.label} className="py-1 text-right">
                      {formatValue(item.values[index] ?? 0, unit)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
