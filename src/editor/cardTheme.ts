export const LEGACY_PRIMARY_COLOR = "#77bbdd";

export interface LegacyThemePalette {
  primary: string;
  tint: string;
  onPrimary: string;
}

export function normalizeHexColor(input: string): string | null {
  const match = /^#?([a-f\d]{3}|[a-f\d]{6})$/i.exec(input.trim());
  if (!match) return null;
  const hex = match[1].toLowerCase();
  return "#" + (hex.length === 3 ? hex.replace(/./g, "$&$&") : hex);
}

function linearChannel(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function deriveLegacyThemePalette(
  primaryColor: string,
): LegacyThemePalette {
  const primary = normalizeHexColor(primaryColor) ?? LEGACY_PRIMARY_COLOR;
  if (primary === LEGACY_PRIMARY_COLOR) {
    return { primary, tint: "#d8e8f2", onPrimary: "#ffffff" };
  }

  const channels = [1, 3, 5].map((i) => parseInt(primary.slice(i, i + 2), 16));
  const [red, green, blue] = channels.map(linearChannel);
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  const tint =
    "#" +
    channels
      .map((channel) => {
        const mixed = channel * 0.28 + 255 * 0.72;
        return Math.round(luminance > 0.9 ? mixed * 0.93 : mixed).toString(16);
      })
      .join("");

  return { primary, tint, onPrimary: luminance > 0.55 ? "#1f2937" : "#ffffff" };
}
