import { siteData } from "@/lib/data";

/**
 * The scroll timeline. `u` is scroll progress in "reference units": 0..1 covers a
 * track with three project slides; every extra project adds one slide gap, so the
 * distance you scroll per slide and per chapter stays the same however many there are.
 */
export const PROJECTS = siteData.projects.length;
export const SLIDE_GAP = 0.056;
const EXTRA = (PROJECTS - 3) * SLIDE_GAP;
export const U_MAX = 1 + EXTRA;
/** Scrollable distance in viewport heights. */
export const TRACK_VH = 24 * U_MAX;

const late = (v: number, i: number) => (i >= 4 ? v + EXTRA : v);
/** Where the 3D scene is exactly "at" each chapter. */
export const STOPS = [0, 0.154, 0.282, 0.481, 0.74, 1].map(late);
/** Where the text of each chapter takes over from the previous one. */
export const EDGES = [0, 0.109, 0.211, 0.385, 0.619, 0.896, 1.1].map(late);
/** Where each project slide is centred. */
export const SLIDES = Array.from({ length: PROJECTS }, (_, k) => 0.425 + k * SLIDE_GAP);
const HOLD_START = 0.481;
const FADE = 0.024;
const LIFT = 34;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (x: number, a: number, b: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Scene progress 0..5. Holds at 3 while the extra project slides go by. */
function sceneProgress(u: number) {
  if (u <= 0) return 0;
  if (u < 0.154) return u / 0.154;
  if (u < 0.282) return 1 + (u - 0.154) / 0.128;
  if (u < HOLD_START) return 2 + (u - 0.282) / 0.199;
  if (u < HOLD_START + EXTRA) return 3;
  if (u < 0.74 + EXTRA) return 3 + (u - HOLD_START - EXTRA) / 0.259;
  if (u < U_MAX) return 4 + (u - 0.74 - EXTRA) / 0.26;
  return 5;
}

export type Flight = { seconds: number; phase: number; power: number; from: number };

/** Mutable, shared by the scroll engine (writer) and the WebGL scene (reader). No React re-renders. */
export const stage = {
  n: 0,            // raw scroll progress 0..1
  u: 0,
  p: 0,            // scene progress 0..5
  slide: 0,        // eased, fractional project position
  chapter: 0,      // active text chapter
  card: 0,         // active project card
  opacity: 1,      // active chapter text opacity
  lift: 0,         // active chapter text offset in px
  cardOpacity: 1,
  entered: false,  // the visitor has passed the gate
  entrance: 0,     // eased 0..1 after entering
  flight: null as Flight | null,
  reduced: false,
};

export function compute(n: number) {
  const u = clamp01(n) * U_MAX;
  let chapter = 0;
  for (let i = 0; i < 6; i++) if (u >= EDGES[i]) chapter = i;
  const sinceIn = chapter ? u - EDGES[chapter] : 1;
  const untilOut = EDGES[chapter + 1] - u;
  const f = clamp01(Math.min(sinceIn, untilOut) / FADE);
  const opacity = f * f * (3 - 2 * f);
  const entering = chapter > 0 && sinceIn < untilOut;

  const last = Math.max(1, PROJECTS - 1);
  const card = Math.round(clamp01((u - SLIDES[0]) / (last * SLIDE_GAP)) * (PROJECTS - 1));
  const e = (u - SLIDES[card]) / SLIDE_GAP;
  const hasNeighbour = e < 0 ? card > 0 : card < PROJECTS - 1;
  const raw = (u - SLIDES[0]) / SLIDE_GAP;

  stage.n = clamp01(n);
  stage.u = u;
  stage.p = sceneProgress(u);
  stage.slide = Math.min(PROJECTS - 1 + 0.13, Math.max(-0.13, raw - 0.105 * Math.sin(2 * Math.PI * raw)));
  stage.chapter = chapter;
  stage.card = card;
  stage.opacity = opacity;
  stage.lift = (entering ? 1 : -1) * LIFT * (1 - opacity);
  stage.cardOpacity = 1 - 0.85 * clamp01((Math.abs(e) - 0.3) * 5) * (hasNeighbour ? 1 : 0);
}

/** Scroll target (as a 0..1 fraction of the track) for a chapter or a project slide. */
export const chapterTarget = (i: number) => (i === 3 ? SLIDES[0] : STOPS[i]) / U_MAX;
export const slideTarget = (k: number) => SLIDES[k] / U_MAX;
