import { describe, expect, it } from "vitest";
import {
  deriveLegacyThemePalette,
  normalizeHexColor,
} from "@/editor/cardTheme";

describe("legacy theme colors", () => {
  it.each([
    ["  #7BD ", "#77bbdd"],
    ["abc", "#aabbcc"],
    ["A1b2C3", "#a1b2c3"],
    ["#123456", "#123456"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeHexColor(input)).toBe(expected);
  });

  it.each(["", "#", "##abc", "#12", "abcd", "ff00ff88", "red", "xyz"])(
    "rejects %s",
    (input) => expect(normalizeHexColor(input)).toBeNull(),
  );

  it.each(["#7bd", "#77BBDD", "invalid"])(
    "restores original colors for %s",
    (input) => {
      expect(deriveLegacyThemePalette(input)).toEqual({
        primary: "#77bbdd",
        tint: "#d8e8f2",
        onPrimary: "#ffffff",
      });
    },
  );

  it("mixes in sRGB and switches the title for bright backgrounds", () => {
    expect(deriveLegacyThemePalette("#000")).toEqual({
      primary: "#000000",
      tint: "#b8b8b8",
      onPrimary: "#ffffff",
    });
    expect(deriveLegacyThemePalette("#ffdd00")).toEqual({
      primary: "#ffdd00",
      tint: "#fff5b8",
      onPrimary: "#1f2937",
    });
  });

  it.each(["#ffffff", "#fefefe"])("keeps the tint visible for %s", (color) => {
    const { tint, onPrimary } = deriveLegacyThemePalette(color);
    expect(parseInt(tint.slice(1, 3), 16)).toBeLessThan(245);
    expect(onPrimary).toBe("#1f2937");
  });
});
