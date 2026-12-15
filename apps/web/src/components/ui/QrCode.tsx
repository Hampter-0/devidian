import { encode } from "uqr";

interface QrCodeProps {
  value: string;
  label: string;
}

function darkModulesPath(modules: boolean[][]) {
  return modules
    .flatMap((row, y) =>
      row.flatMap((dark, x) => {
        if (!dark) {
          return [];
        }
        return [`M${String(x)} ${String(y)}h1v1h-1z`];
      }),
    )
    .join("");
}

export function QrCode({ value, label }: QrCodeProps) {
  const { data, size } = encode(value, { border: 2 });

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      shapeRendering="crispEdges"
      className="size-44 rounded-lg bg-white"
    >
      <path d={darkModulesPath(data)} fill="#000" />
    </svg>
  );
}
