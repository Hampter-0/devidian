// Dark text on light colours such as yellow, white text on the rest.
export function textColorFor(hex: string) {
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
  if (luminance > 0.65) {
    return "#1c1c1c";
  }
  return "#ffffff";
}
