"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { stage } from "@/lib/timeline";
import { AnimatePresence, motion } from "framer-motion";

/**
 * "Signal Radio": a small generative ambient player. Everything is synthesised
 * with the Web Audio API (no audio files, nothing to license). Four "sides",
 * each a different scale, tempo and texture.
 */
type Side = { title: string; by: string; root: number; scale: number[]; bpm: number; cutoff: number; density: number; length: number };

const SIDES: Side[] = [
  { title: "Night Build", by: "Generated live in your browser", root: 110, scale: [0, 3, 5, 7, 10], bpm: 62, cutoff: 900, density: 0.45, length: 200 },
  { title: "Cold Start", by: "Signal Radio", root: 130.81, scale: [0, 2, 4, 7, 9], bpm: 74, cutoff: 1400, density: 0.55, length: 185 },
  { title: "Deploy Window", by: "Signal Radio", root: 98, scale: [0, 2, 3, 7, 8], bpm: 56, cutoff: 700, density: 0.35, length: 215 },
  { title: "Green Lights", by: "Signal Radio", root: 146.83, scale: [0, 4, 5, 7, 11], bpm: 80, cutoff: 1800, density: 0.6, length: 190 },
];

type Radio = {
  open: boolean;
  playing: boolean;
  gated: boolean;
  side: number;
  track: Side;
  elapsed: number;
  volume: number;
  auto: boolean;
  enter: (withSound: boolean, quiet?: boolean) => void;
  toggleOpen: () => void;
  toggleSound: () => void;
  next: () => void;
  prev: () => void;
  select: (i: number) => void;
  setVolume: (v: number) => void;
  setAuto: (v: boolean) => void;
  seek: (sec: number) => void;
};

const Ctx = createContext<Radio | null>(null);
export const useRadio = () => {
  const r = useContext(Ctx);
  if (!r) throw new Error("useRadio outside RadioProvider");
  return r;
};

class Synth {
  ctx: AudioContext;
  master: GainNode;
  filter: BiquadFilterNode;
  delay: DelayNode;
  fb: GainNode;
  pads: OscillatorNode[] = [];
  padGain: GainNode;
  timer: number | null = null;
  side: Side = SIDES[0];
  step = 0;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.Q.value = 0.7;
    this.delay = this.ctx.createDelay(2);
    this.delay.delayTime.value = 0.42;
    this.fb = this.ctx.createGain();
    this.fb.gain.value = 0.38;
    this.delay.connect(this.fb).connect(this.delay);
    this.filter.connect(this.master);
    this.filter.connect(this.delay);
    this.delay.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = 0.09;
    this.padGain.connect(this.filter);
  }

  load(side: Side) {
    this.side = side;
    this.step = 0;
    this.filter.frequency.setTargetAtTime(side.cutoff, this.ctx.currentTime, 0.5);
    this.pads.forEach((o) => { try { o.stop(); } catch { /* already stopped */ } });
    this.pads = [];
    const detunes = [-7, 0, 7, 1200 - 5, 1200 + 5];
    for (const d of detunes) {
      const o = this.ctx.createOscillator();
      o.type = d >= 1200 ? "triangle" : "sawtooth";
      o.frequency.value = side.root;
      o.detune.value = d;
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.05 + Math.random() * 0.08;
      const lg = this.ctx.createGain();
      lg.gain.value = 4;
      lfo.connect(lg).connect(o.detune);
      lfo.start();
      o.connect(this.padGain);
      o.start();
      this.pads.push(o);
    }
    this.schedule();
  }

  pluck(freq: number, when: number, vel: number) {
    const o = this.ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = freq;
    const o2 = this.ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = freq * 2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vel, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 1.8);
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.25;
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.filter);
    o.start(when); o2.start(when);
    o.stop(when + 2); o2.stop(when + 2);
  }

  schedule() {
    if (this.timer) window.clearInterval(this.timer);
    const beat = 60 / this.side.bpm;
    let nextTime = this.ctx.currentTime + 0.1;
    const tick = () => {
      while (nextTime < this.ctx.currentTime + 0.5) {
        const s = this.side;
        if (Math.random() < s.density) {
          const deg = s.scale[Math.floor(Math.random() * s.scale.length)];
          const oct = Math.random() < 0.3 ? 4 : Math.random() < 0.6 ? 2 : 1;
          this.pluck(s.root * oct * Math.pow(2, deg / 12), nextTime, 0.12 + Math.random() * 0.1);
        }
        if (this.step % 8 === 0 && Math.random() < 0.7) {
          this.pluck(s.root * 0.5, nextTime, 0.18);
        }
        this.step++;
        nextTime += beat / (Math.random() < 0.25 ? 2 : 1);
      }
    };
    this.timer = window.setInterval(tick, 120);
  }

  fade(to: number, time = 0.8) {
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(to, this.ctx.currentTime, time / 3);
  }

  async resume() { if (this.ctx.state !== "running") await this.ctx.resume(); }
  async suspend() { if (this.ctx.state === "running") await this.ctx.suspend(); }

  dispose() {
    if (this.timer) window.clearInterval(this.timer);
    this.pads.forEach((o) => { try { o.stop(); } catch { /* noop */ } });
    void this.ctx.close();
  }
}

export function RadioProvider({ children }: { children: React.ReactNode }) {
  const [gated, setGated] = useState(true);
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [side, setSide] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [volume, setVolumeState] = useState(0.45);
  const [auto, setAuto] = useState(true);
  const synth = useRef<Synth | null>(null);

  const ensure = useCallback(() => {
    if (!synth.current) {
      synth.current = new Synth();
      synth.current.load(SIDES[side]);
    }
    return synth.current;
  }, [side]);

  const play = useCallback(async () => {
    const s = ensure();
    await s.resume();
    s.fade(volume);
    setPlaying(true);
  }, [ensure, volume]);

  const pause = useCallback(() => {
    const s = synth.current;
    if (!s) return;
    s.fade(0, 0.5);
    window.setTimeout(() => void s.suspend(), 600);
    setPlaying(false);
  }, []);

  const toggleSound = useCallback(() => { if (playing) pause(); else void play(); }, [playing, play, pause]);

  const change = useCallback((i: number) => {
    const n = (i + SIDES.length) % SIDES.length;
    setSide(n);
    setElapsed(0);
    if (synth.current) synth.current.load(SIDES[n]);
  }, []);

  const next = useCallback(() => change(side + 1), [change, side]);
  const prev = useCallback(() => change(side - 1), [change, side]);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    if (synth.current && playing) synth.current.fade(v, 0.2);
  }, [playing]);

  const enter = useCallback((withSound: boolean, quiet = false) => {
    setGated(false);
    stage.entered = true;
    try { sessionStorage.setItem("entered", "1"); } catch { /* private mode */ }
    document.body.classList.add("entered");
    window.dispatchEvent(new Event("stage:enter"));
    if (withSound) void play();
    if (!quiet && window.innerWidth >= 1200 && window.innerHeight >= 650 && !window.location.hash) {
      // shown on arrival, then gets out of the way as soon as you scroll on
      setOpen(true);
      const onScroll = () => { if (window.scrollY > window.innerHeight * 0.4) { setOpen(false); window.removeEventListener("scroll", onScroll); } };
      window.addEventListener("scroll", onScroll, { passive: true });
    }
  }, [play]);

  // elapsed clock + auto-advance
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setElapsed((e) => {
        if (e + 1 >= SIDES[side].length) {
          if (auto) window.setTimeout(() => change(side + 1), 0);
          return 0;
        }
        return e + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, side, auto, change]);

  useEffect(() => () => synth.current?.dispose(), []);

  const value = useMemo<Radio>(() => ({
    open, playing, gated, side, track: SIDES[side], elapsed, volume, auto,
    enter, toggleOpen: () => setOpen((v) => !v), toggleSound, next, prev, select: change, setVolume, setAuto,
    seek: (sec: number) => setElapsed(Math.max(0, Math.min(SIDES[side].length - 1, Math.floor(sec)))),
  }), [open, playing, gated, side, elapsed, volume, auto, enter, toggleSound, next, prev, change, setVolume]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function RadioGate() {
  const { gated, enter } = useRadio();
  const isHome = usePathname() === "/";
  // The gate belongs to the home page, once per visit: coming back from a case study, or reloading, goes straight in.
  useEffect(() => {
    if (!gated || !isHome) return;
    let seen = false;
    try { seen = sessionStorage.getItem("entered") === "1"; } catch { /* private mode */ }
    if (!seen) return;
    const t = window.setTimeout(() => enter(false, true), 0);
    return () => window.clearTimeout(t);
  }, [gated, isHome, enter]);
  return (
    <AnimatePresence>
      {gated && isHome && (
        <motion.div key="gate" id="entry" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }} aria-label="Enter portfolio">
          <div>
            <p>Best with headphones</p>
            <div className="wave" aria-hidden="true"><i /><i /><i /><i /><i /></div>
            <button id="listen" type="button" onClick={() => enter(true)}>Enter with sound</button>
            <button id="muted" type="button" onClick={() => enter(false)}>Enter muted</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function RadioCard() {
  const r = useRadio();
  const [queue, setQueue] = useState(false);
  if (!r.open) return null;
  const pct = (r.elapsed / r.track.length) * 100;
  return (
    <aside id="player" data-lenis-prevent aria-label="Signal soundtrack" data-track={r.side}>
      <div className="deck-top">
        <strong>
          <svg viewBox="0 0 28 20" width="26" height="18" aria-hidden="true"><path d="M2 8v4m4-9v14m4-12v10m4-14v18m4-14v10m4-12v14m4-9v4" /></svg>
          Signal Radio
        </strong>
        <span id="layer">Synth</span>
        <button id="fold" type="button" aria-label="Collapse player" onClick={r.toggleOpen}>×</button>
      </div>
      <div className="track-grid">
        <div className="cover" aria-hidden="true">
          <div className="disc" data-spin={r.playing}><span className="lbl">{String(r.side + 1).padStart(2, "0")}</span></div>
        </div>
        <div>
          <span className="side">Side {String(r.side + 1).padStart(2, "0")} / {String(SIDES.length).padStart(2, "0")}</span>
          <b>{r.track.title}</b>
          <em>{r.track.by}</em>
          <hr />
        </div>
      </div>
      <div className="timeline">
        <span>{fmt(r.elapsed)}</span>
        <input type="range" min={0} max={r.track.length - 1} value={r.elapsed} onChange={(e) => r.seek(Number(e.target.value))} aria-label="Seek" style={{ ["--played" as string]: `${pct}%` }} />
        <span>–{fmt(r.track.length - r.elapsed)}</span>
      </div>
      <div className="transport">
        <button id="follow" type="button" aria-pressed={r.auto} title="Auto-advance" onClick={() => r.setAuto(!r.auto)}>Auto</button>
        <button id="prev-song" type="button" aria-label="Previous track" onClick={r.prev}><svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z" /></svg></button>
        <button id="play-song" type="button" aria-label={r.playing ? "Pause music" : "Play music"} onClick={r.toggleSound}>
          {r.playing ? <svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg> : <svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5v14l11-7z" /></svg>}
        </button>
        <button id="next-song" type="button" aria-label="Next track" onClick={r.next}><svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg></button>
        <button id="list-songs" type="button" aria-label="Show track list" aria-expanded={queue} aria-controls="queue" onClick={() => setQueue((v) => !v)}><svg viewBox="0 0 24 24"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z" /></svg></button>
      </div>
      <div className="gain">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /></svg>
        <input id="volume" type="range" aria-label="Music volume" min={0} max={100} value={Math.round(r.volume * 100)} onChange={(e) => r.setVolume(Number(e.target.value) / 100)} style={{ ["--played" as string]: `${r.volume * 100}%` }} />
        <output htmlFor="volume">{Math.round(r.volume * 100)}%</output>
      </div>
      {queue && (
        <div id="queue">
          {SIDES.map((t, i) => (
            <button key={t.title} type="button" aria-pressed={i === r.side} onClick={() => { r.select(i); setQueue(false); }}>
              <small>{String(i + 1).padStart(2, "0")}</small><span><b>{t.title}</b><em>{t.by}</em></span>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}
