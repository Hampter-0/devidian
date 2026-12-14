export interface Hsv {
  hue: number;
  saturation: number;
  value: number;
}

export function hexToHsv(hex: string): Hsv {
  const red = parseInt(hex.slice(1, 3), 16) / 255;
  const green = parseInt(hex.slice(3, 5), 16) / 255;
  const blue = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(red, green, blue);
  const delta = max - Math.min(red, green, blue);
  return {
    hue: hueOf(red, green, blue, max, delta),
    saturation: saturationOf(max, delta),
    value: max,
  };
}

function saturationOf(max: number, delta: number) {
  if (max === 0) {
    return 0;
  }
  return delta / max;
}

function hueOf(red: number, green: number, blue: number, max: number, delta: number) {
  if (delta === 0) {
    return 0;
  }
  if (max === red) {
    return (((green - blue) / delta + 6) % 6) * 60;
  }
  if (max === green) {
    return ((blue - red) / delta + 2) * 60;
  }
  return ((red - green) / delta + 4) * 60;
}

export function hsvToHex({ hue, saturation, value }: Hsv) {
  const channel = (offset: number) => {
    const k = (offset + hue / 60) % 6;
    const amount = value - value * saturation * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(amount * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

export function isHex(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}
