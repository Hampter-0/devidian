export type Brush = "pen" | "marker";

export function brushLook(brush: Brush, width: number) {
  if (brush === "marker") {
    return { strokeWidth: width * 7, opacity: 0.4 };
  }
  return { strokeWidth: width * 1.2, opacity: 1 };
}
