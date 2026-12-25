import { useState } from "react";
import { cn } from "../../../../lib/cn.js";
import { CHART, ChartGrid, ChartTable } from "./ChartFrame.js";
import { averageOf, ticksFor, type SprintResult, type Unit } from "./sprint-figures.js";
import { useWidth } from "./use-width.js";

interface VelocityChartProps {
  results: SprintResult[];
  unit: Unit;
}

const WIDEST = 24;

const round = (value: number) => String(Math.round(value * 10) / 10);

function columnPath(left: number, top: number, width: number, bottom: number) {
  const radius = Math.min(4, bottom - top);
  const corner = `${String(radius)} ${String(radius)} 0 0 1`;
  return [
    `M${String(left)} ${String(bottom)}V${String(top + radius)}`,
    `A${corner} ${String(left + radius)} ${String(top)}`,
    `H${String(left + width - radius)}`,
    `A${corner} ${String(left + width)} ${String(top + radius)}`,
    `V${String(bottom)}Z`,
  ].join("");
}

function shortened(name: string, room: number) {
  const fits = Math.max(3, Math.floor(room / 6.5));
  if (name.length <= fits) {
    return name;
  }
  return `${name.slice(0, fits - 1)}…`;
}

// What every sprint got done, with a line across for what it started with.
export function VelocityChart({ results, unit }: VelocityChartProps) {
  const { ref, width } = useWidth();
  const [near, setNear] = useState<string>();
  const average = averageOf(results);
  const ticks = ticksFor(
    Math.max(1, ...results.flatMap(({ done, planned }) => [done, planned ?? 0])),
  );
  const top = ticks.at(-1) ?? 1;
  const band = (width - CHART.left - CHART.right) / results.length;
  const column = Math.min(WIDEST, band * 0.6);
  const bottom = CHART.height - CHART.bottom;
  const y = (value: number) => bottom - (value / top) * (bottom - CHART.top);
  const middle = (index: number) => CHART.left + (index + 0.5) * band;
  const shownAt = results.findIndex(({ id }) => id === near);
  const shown = results[shownAt];

  return (
    <div className="space-y-3">
      <ul aria-label="Legend" className="flex flex-wrap gap-4 text-xs text-text-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-sm bg-obsidian-500" /> Done
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-5 bg-text" /> Planned at the start
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="w-5 border-t border-dashed border-text-muted" /> Average (
          {round(average)})
        </li>
      </ul>
      <div ref={ref} className="relative">
        <svg
          role="img"
          aria-label={`Velocity: ${round(average)} ${unit} a sprint on average`}
          width={width}
          height={CHART.height}
          className="block"
          onPointerLeave={() => {
            setNear(undefined);
          }}
        >
          <ChartGrid ticks={ticks} width={width} y={y} />
          {results.map(({ id, name, done, planned }, index) => (
            <g
              key={id}
              data-sprint={name}
              onPointerEnter={() => {
                setNear(id);
              }}
            >
              <rect
                x={middle(index) - band / 2}
                y={CHART.top}
                width={band}
                height={bottom - CHART.top}
                className={cn("fill-transparent", near === id && "fill-white/4")}
              />
              {done > 0 && (
                <path
                  d={columnPath(middle(index) - column / 2, y(done), column, bottom)}
                  className="fill-obsidian-500"
                />
              )}
              {planned !== null && (
                <line
                  x1={middle(index) - column / 2 - 5}
                  x2={middle(index) + column / 2 + 5}
                  y1={y(planned)}
                  y2={y(planned)}
                  className="stroke-text stroke-2"
                />
              )}
              <text
                x={middle(index)}
                y={CHART.height - 8}
                textAnchor="middle"
                className="fill-text-muted text-[11px]"
              >
                {shortened(name, band)}
              </text>
            </g>
          ))}
          <line
            x1={CHART.left}
            x2={width - CHART.right}
            y1={y(average)}
            y2={y(average)}
            strokeDasharray="6 4"
            className="pointer-events-none stroke-text-muted stroke-[1.5]"
          />
        </svg>
        {shown && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-md border border-border bg-panel-raised px-3 py-2 text-xs whitespace-nowrap shadow-lg"
            style={{ left: Math.min(middle(shownAt) + 18, width - 150) }}
          >
            <p className="font-medium">{shown.name}</p>
            <p>
              {round(shown.done)} {unit} done
            </p>
            {shown.planned !== null && (
              <p className="text-text-muted">{round(shown.planned)} planned</p>
            )}
          </div>
        )}
      </div>
      <ChartTable
        head={["Sprint", "Planned", "Done"]}
        rows={results.map(({ id, name, done, planned }) => ({
          key: id,
          cells: [name, planned ?? "–", done],
        }))}
      />
    </div>
  );
}
