import type { ReactNode } from "react";

export const CHART = { height: 240, left: 40, right: 36, top: 16, bottom: 28 };

interface ChartGridProps {
  ticks: number[];
  width: number;
  y: (value: number) => number;
}

// The quiet lines behind a chart, with what they stand for.
export function ChartGrid({ ticks, width, y }: ChartGridProps) {
  return ticks.map((tick) => (
    <g key={tick}>
      <line
        x1={CHART.left}
        x2={width - CHART.right}
        y1={y(tick)}
        y2={y(tick)}
        className="stroke-border"
      />
      <text
        x={CHART.left - 8}
        y={y(tick)}
        textAnchor="end"
        dominantBaseline="middle"
        className="fill-text-muted text-[11px] tabular-nums"
      >
        {tick}
      </text>
    </g>
  ));
}

interface ChartTableProps {
  head: string[];
  rows: { key: string; cells: ReactNode[] }[];
}

// The same numbers as a table, for who can't or doesn't want to read the chart.
export function ChartTable({ head, rows }: ChartTableProps) {
  return (
    <details data-screen-only className="text-sm">
      <summary className="w-fit cursor-pointer text-text-muted hover:text-text">
        Show as a table
      </summary>
      <div className="mt-2 max-h-72 overflow-auto">
        <table className="w-full text-left tabular-nums">
          <thead className="text-xs text-text-muted">
            <tr>
              {head.map((name) => (
                <th key={name} scope="col" className="border-b border-border py-1.5 pr-4">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, cells }) => (
              <tr key={key}>
                {cells.map((cell, index) => (
                  <td key={index} className="border-b border-border/50 py-1.5 pr-4">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
