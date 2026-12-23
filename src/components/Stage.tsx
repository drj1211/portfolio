"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { siteData } from "@/lib/data";
import { PALETTES, applyPaletteVars, paletteForMinute, type Palette } from "@/lib/palette";
import { PROJECTS, TRACK_VH, chapterTarget, clamp01, compute, slideTarget, stage } from "@/lib/timeline";

type Stage = {
  index: number;        // active chapter
  total: number;
  returning: boolean;   // comet flight back to the top
  reduced: boolean;     // prefers-reduced-motion: plain flow layout
  isHome: boolean;
  goTo: (i: number) => void;
  nextStep: () => void;
  skipFlight: () => void;
  project: number;
  setProject: (i: number) => void;
  lock: (on: boolean) => void;
  palette: Palette;
  minute: number;
  live: boolean;
  setMinute: (m: number) => void;
  useLocalTime: () => void;
};

const Ctx = createContext<Stage | null>(null);
export const useStage = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStage outside StageProvider");
  return s;
};
export const pad = (n: number) => String(n).padStart(2, "0");

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (cb: () => void) => { const mq = window.matchMedia(REDUCE); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); };
const limit = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

export function StageProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const total = siteData.sections.length;
  const reduced = useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE).matches, () => false);
  const [index, setIndex] = useState(0);
  const [project, setProjectState] = useState(0);
  const [returning, setReturning] = useState(false);

  const lenis = useRef<Lenis | null>(null);
  const sections = useRef<HTMLElement[]>([]);
  const applied = useRef({ chapter: -1, card: -1 });
  const locks = useRef(0);
  const live$ = useRef({ index: 0, project: 0 });
  const lastN = useRef(0); // where you were on the home page, to come back to

  const nowMinute = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const [minute, setMinuteState] = useState(() => 17 * 60);
  const [live, setLive] = useState(true);
  const palette = useMemo(() => paletteForMinute(minute), [minute]);

  useEffect(() => {
    if (!live) return;
    const tick = () => setMinuteState(nowMinute());
    const t = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 30000);
    return () => { window.clearTimeout(t); window.clearInterval(id); };
  }, [live]);
  useEffect(() => { applyPaletteVars(palette); }, [palette]);

  /** Read scroll, derive the whole timeline, and write it straight to the DOM (no re-render per frame). */
  const update = useCallback(() => {
    const secs = sections.current;
    if (!secs.length || !secs[0].isConnected) return;
    const a = applied.current;
    const n = clamp01(window.scrollY / limit());
    compute(n);
    lastN.current = n;
    if (stage.reduced) {
      let c = 0;
      secs.forEach((el, i) => { if (el.getBoundingClientRect().top <= window.innerHeight * 0.42) c = i; });
      stage.chapter = c;
      stage.p = c;
      stage.slide = live$.current.project;
    }
    const c = stage.chapter;
    if (a.chapter !== c) {
      a.chapter = c;
      secs.forEach((el, i) => {
        el.inert = !stage.reduced && i !== c;
        el.style.visibility = stage.reduced ? "" : i === c ? "visible" : "hidden";
        el.style.opacity = "";
        el.style.removeProperty("--lift");
      });
      live$.current.index = c;
      setIndex(c);
    }
    if (!stage.reduced) {
      secs[c].style.opacity = stage.opacity.toFixed(3);
      secs[c].style.setProperty("--lift", `${stage.lift.toFixed(1)}px`);
      if (c === 3) secs[3].style.setProperty("--card", stage.cardOpacity.toFixed(3));
      if (a.card !== stage.card) { a.card = stage.card; live$.current.project = stage.card; setProjectState(stage.card); }
    }
    document.documentElement.style.setProperty("--progress", `${(n * 100).toFixed(2)}%`);
  }, []);

  const endFlight = useCallback(() => {
    if (!stage.flight) return;
    stage.flight = null;
    document.body.classList.remove("returning");
    setReturning(false);
    lenis.current?.scrollTo(0, { immediate: true, force: true });
    if (!lenis.current) window.scrollTo(0, 0);
    if (locks.current <= 0) lenis.current?.start();
    update();
  }, [update]);

  // scroll engine: Lenis smoothing + one rAF loop
  useEffect(() => {
    stage.reduced = reduced;
    applied.current = { chapter: -1, card: -1 };
    if (!isHome) {
      sections.current = [];
      compute(0);
      return;
    }
    sections.current = [...document.querySelectorAll<HTMLElement>("main section.chapter")];
    history.scrollRestoration = "manual";
    // already inside (back from a case study): return to the linked chapter, or to where you left off
    const hashed = siteData.sections.findIndex((s) => `#${s.id}` === window.location.hash);
    const resume = !stage.entered ? 0 : hashed === 3 ? slideTarget(live$.current.project) : hashed > 0 ? chapterTarget(hashed) : hashed === 0 ? 0 : lastN.current;
    window.scrollTo(0, 0);

    let l: Lenis | null = null;
    if (!reduced) {
      l = new Lenis({ lerp: 0.085, wheelMultiplier: 1.18 });
      l.on("scroll", update);
      if (!stage.entered || locks.current > 0) l.stop();
    }
    lenis.current = l;

    let raf = 0;
    let last = performance.now();
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      const f = stage.flight;
      if (f) {
        f.seconds += dt;
        const k = clamp01(f.seconds / 2.35);
        f.phase = 1.22 * k - 0.22 * k * k;
        f.power = clamp01(f.seconds / 0.19) * clamp01((3.31 - f.seconds) / 0.53);
        if (f.seconds >= 3.31) endFlight();
        else { l?.scrollTo(f.from * (1 - k * k * (3 - 2 * k)), { immediate: true, force: true }); update(); }
      }
      l?.raf(t);
    };
    raf = requestAnimationFrame(frame);

    const onEnter = () => {
      if (locks.current <= 0) l?.start();
      l?.resize();
      update();
      const i = siteData.sections.findIndex((s) => `#${s.id}` === window.location.hash);
      if (i > 0 && l) l.scrollTo(chapterTarget(i) * limit(), { duration: Math.min(2.8, 1.25 + i * 0.42) });
      else if (i > 0) sections.current[i]?.scrollIntoView();
    };
    window.addEventListener("stage:enter", onEnter);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const first = requestAnimationFrame(() => {
      if (resume > 0) {
        l?.resize();
        if (l) l.scrollTo(resume * limit(), { immediate: true, force: true });
        else window.scrollTo(0, resume * limit());
      }
      update();
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(raf);
      window.removeEventListener("stage:enter", onEnter);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      stage.flight = null;
      document.body.classList.remove("returning");
      l?.destroy();
      lenis.current = null;
    };
  }, [isHome, reduced, update, endFlight]);

  const lock = useCallback((on: boolean) => {
    locks.current = Math.max(0, locks.current + (on ? 1 : -1));
    if (locks.current > 0) lenis.current?.stop();
    else if (stage.entered && !stage.flight) lenis.current?.start();
  }, []);

  const goTo = useCallback((i: number) => {
    if (!isHome) { window.location.href = `/#${siteData.sections[i]?.id ?? ""}`; return; }
    endFlight();
    const l = lenis.current;
    const from = live$.current.index;
    if (!l) { sections.current[i]?.scrollIntoView(); return; }
    if (i === 0 && from > 0) {
      // ride the comet: a 3.3 s flight back through every chapter
      l.stop();
      stage.flight = { seconds: 0, phase: 0, power: 0, from: window.scrollY };
      document.body.classList.add("returning");
      setReturning(true);
      return;
    }
    l.scrollTo(chapterTarget(i) * limit(), { duration: Math.min(2.8, 1.25 + Math.abs(from - i) * 0.42) });
  }, [isHome, endFlight]);

  const setProject = useCallback((i: number) => {
    const k = ((i % PROJECTS) + PROJECTS) % PROJECTS;
    const l = lenis.current;
    if (l && isHome) l.scrollTo(slideTarget(k) * limit(), { duration: 1.15 });
    else { live$.current.project = k; stage.slide = k; setProjectState(k); }
  }, [isHome]);

  const nextStep = useCallback(() => {
    const { index: c, project: k } = live$.current;
    if (c === 3 && lenis.current && k < PROJECTS - 1) setProject(k + 1);
    else goTo((c + 1) % total);
  }, [goTo, setProject, total]);

  useEffect(() => {
    if (!returning) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); endFlight(); } };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [returning, endFlight]);

  const value = useMemo<Stage>(() => ({
    index, total, returning, reduced, isHome, goTo, nextStep, skipFlight: endFlight,
    project, setProject, lock,
    palette, minute, live,
    setMinute: (m) => { setLive(false); setMinuteState(m); },
    useLocalTime: () => { setLive(true); setMinuteState(nowMinute()); },
  }), [index, total, returning, reduced, isHome, goTo, nextStep, endFlight, project, setProject, lock, palette, minute, live]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** A chapter. Fixed to the viewport; the scroll engine shows exactly one at a time. */
export function Chapter({ id, children, className = "" }: { index?: number; id: string; children: React.ReactNode; className?: string }) {
  return <section id={id} className={className}>{children}</section>;
}

/** The empty scroll track that gives the page its length. */
export function StageTrack() {
  const { reduced } = useStage();
  if (reduced) return null;
  return <div aria-hidden style={{ height: `${(TRACK_VH + 1) * 100}svh` }} />;
}

export { PALETTES };
