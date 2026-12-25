import { useState } from "react";
import { plainDate } from "../../../../lib/due-date.js";
import { CHART, ChartGrid, ChartTable } from "./ChartFrame.js";
import { ticksFor, type Burndown, type Unit } from "./sprint-figures.js";
import { useWidth } from "./use-width.js";

interface BurndownChartProps {
  burndown: Burndown;
  unit: Unit;
  today: string;
}

const round = (value: number) => String(Math.round(value * 10) / 10);

// What was left at the end of every day, next to an even pace.
export function BurndownChart({ burndown, unit, today }: BurndownChartProps) {
  const { points, total } = burndown;
  const { ref, width } = useWidth();
  const [near, setNear] = useState<number>();
  const ticks = ticksFor(total);
  const top = ticks.at(-1) ?? 1;
  const inner = {
    width: width - CHART.left - CHART.right,
    height: CHART.height - CHART.top - CHART.bottom,
  };
  const x = (index: number) => CHART.left + (index / Math.max(1, points.length - 1)) * inner.width;
  const y = (value: number) => CHART.top + (1 - value / top) * inner.height;

  const known = points.flatMap(({ left }, index) => {
    if (left === undefined) {
      return [];
    }
    return [{ index, left }];
  });
  const last = known.at(-1);
  const line = known.map(({ index, left }) => `${String(x(index))},${String(y(left))}`).join(" ");
  const labelOf = (index: number) => {
    const day = points[index]?.day;
    if (index === 0 || !day) {
      return "Start";
    }
    return plainDate(day, today);
  };
  // As many days as fit without touching each other.
  const every = Math.max(1, Math.ceil((points.length * 56) / inner.width));
  const shown = near !== undefined && points[near];

  return (
    <div className="space-y-3">
      <ul aria-label="Legend" className="flex flex-wrap gap-4 text-xs text-text-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-5 rounded bg-obsidian-500" /> Left
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="w-5 border-t border-dashed border-text-muted" /> Even pace
        </li>
      </ul>
      <div ref={ref} className="relative">
        <svg
          role="img"
          aria-label={`Burndown: ${round(last?.left ?? total)} of ${round(total)} ${unit} left`}
          width={width}
          height={CHART.height}
          className="block"
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            const at =
              ((event.clientX - box.left - CHART.left) / inner.width) * (points.length - 1);
            setNear(Math.min(points.length - 1, Math.max(0, Math.round(at))));
          }}
          onPointerLeave={() => {
            setNear(undefined);
          }}
        >
          <ChartGrid ticks={ticks} width={width} y={y} />
          {points.map(({ day }, index) => {
            if (index % every !== 0) {
              return null;
            }
            return (
              <text
                key={day}
                x={x(index)}
                y={CHART.height - 8}
                textAnchor="middle"
                className="fill-text-muted text-[11px]"
              >
                {labelOf(index)}
              </text>
            );
          })}
          <line
            x1={x(0)}
            y1={y(total)}
            x2={x(points.length - 1)}
            y2={y(0)}
            strokeDasharray="6 4"
            className="stroke-text-muted stroke-[1.5]"
          />
          {near !== undefined && (
            <line
              x1={x(near)}
              x2={x(near)}
              y1={CHART.top}
              y2={CHART.height - CHART.bottom}
              className="stroke-text-muted/60"
            />
          )}
          <polyline
            points={line}
            className="fill-none stroke-obsidian-500 stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
          />
          {last && (
            <circle
              cx={x(last.index)}
              cy={y(last.left)}
              r={5}
              className="fill-obsidian-500 stroke-panel stroke-2"
            />
          )}
        </svg>
        {shown && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-md border border-border bg-panel-raised px-3 py-2 text-xs whitespace-nowrap shadow-lg"
            style={{ left: Math.min(x(near) + 10, width - 150) }}
          >
            <p className="font-medium">{labelOf(near)}</p>
            {shown.left !== undefined && (
              <p>
                {round(shown.left)} {unit} left
              </p>
            )}
            <p className="text-text-muted">Even pace: {round(shown.ideal)}</p>
          </div>
        )}
      </div>
      <ChartTable
        head={["Day", "Left", "Even pace"]}
        rows={points.map(({ day, left, ideal }, index) => ({
          key: day,
          cells: [labelOf(index), (left !== undefined && round(left)) || "–", round(ideal)],
        }))}
      />
    </div>
  );
}
