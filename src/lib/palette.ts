export type Palette = { name: "dawn" | "noon" | "dusk" | "night"; accent: string; highlight: string; sky: string; ink: string; fog: string; };

export const PALETTES: Record<Palette["name"], Palette> = {
  dawn:  { name: "dawn",  accent: "#ff6a45", highlight: "#ffa38c", sky: "#f48460", ink: "#ff8a52", fog: "#2a120c" },
  noon:  { name: "noon",  accent: "#36dbff", highlight: "#82e9ff", sky: "#b7e8ff", ink: "#5fd6f2", fog: "#07202b" },
  dusk:  { name: "dusk",  accent: "#ff3e28", highlight: "#ff877a", sky: "#fe5527", ink: "#ff8a52", fog: "#200806" },
  night: { name: "night", accent: "#7da1ff", highlight: "#afc5ff", sky: "#293a78", ink: "#9fa4ff", fog: "#050816" },
};

export const PRESET_MINUTES: Record<Palette["name"], number> = { dawn: 375, noon: 720, dusk: 1065, night: 1350 };

export function paletteForMinute(m: number): Palette {
  const h = ((m % 1440) + 1440) % 1440 / 60;
  if (h >= 4.5 && h < 9) return PALETTES.dawn;
  if (h >= 9 && h < 16) return PALETTES.noon;
  if (h >= 16 && h < 20) return PALETTES.dusk;
  return PALETTES.night;
}

export function fmtMinute(m: number) {
  const mm = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`;
}

export function applyPaletteVars(p: Palette) {
  const r = document.documentElement.style;
  r.setProperty("--accent", p.accent);
  r.setProperty("--highlight", p.highlight);
  r.setProperty("--sky", p.sky);
}
