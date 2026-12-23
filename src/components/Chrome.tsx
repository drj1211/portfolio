"use client";

import { useEffect, useRef, useState } from "react";
import { siteData } from "@/lib/data";
import { pad, useStage } from "@/components/Stage";
import { useRadio } from "@/components/Radio";
import { PRESET_MINUTES, fmtMinute } from "@/lib/palette";

function Brand() {
  const [a, b] = siteData.name.split(" ").map((s) => s[0]);
  const { goTo } = useStage();
  return (
    <a className="brand" href="#intro" aria-label={`${siteData.name}, back to the start`} onClick={(e) => { e.preventDefault(); goTo(0); }}>
      <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="var(--accent)" /><text x="20" y="25" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="15" fill="#100502">{a}{b}</text></svg>
      <span>{siteData.name}</span>
    </a>
  );
}

function TimePanel({ onDone }: { onDone: () => void }) {
  const { minute, setMinute, live, useLocalTime } = useStage();
  return (
    <div id="time-panel" role="group" aria-label="Time of day">
      <div className="time-row"><label htmlFor="hour">{live ? "Local time" : "Preview time"}</label><output htmlFor="hour">{fmtMinute(minute)}</output></div>
      <input type="range" id="hour" min={0} max={1439} step={1} value={minute} onChange={(e) => setMinute(Number(e.target.value))} aria-label="Preview time in minutes" aria-valuetext={fmtMinute(minute)} />
      <div className="presets">
        {(["dawn", "noon", "dusk", "night"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setMinute(PRESET_MINUTES[k])}>{k[0].toUpperCase() + k.slice(1)}</button>
        ))}
      </div>
      <div className="time-row">
        <button id="live" type="button" disabled={live} onClick={useLocalTime}>Use local time</button>
        <button id="done" type="button" onClick={onDone}>Done</button>
      </div>
    </div>
  );
}

export function Header({ onToggleChapters, chaptersOpen }: { onToggleChapters: () => void; chaptersOpen: boolean }) {
  const { index, total, isHome, minute } = useStage();
  const radio = useRadio();
  const [timeOpen, setTimeOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // the time panel, the player and the chat share the top-right corner: only one is open at a time
  const closeOthers = (keep: "time" | "player" | "chat") => {
    if (keep !== "time") setTimeOpen(false);
    if (keep !== "player" && radio.open) radio.toggleOpen();
    if (keep !== "chat") window.dispatchEvent(new CustomEvent("close-chat"));
  };
  useEffect(() => {
    if (!timeOpen) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setTimeOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [timeOpen]);

  return (
    <header className="bar">
      <Brand />
      {isHome && (
        <button className="count" type="button" aria-controls="chapters" aria-expanded={chaptersOpen} aria-label={`Chapter ${index + 1} of ${total}, open index`} onClick={onToggleChapters}>
          <b>{pad(index + 1)}</b> <span>/ &nbsp;{pad(total)}</span>
        </button>
      )}
      <div className="tools" ref={ref} style={{ position: "relative" }}>
        <button id="clock" type="button" aria-label="Preview time of day" aria-controls="time-panel" aria-expanded={timeOpen} onClick={() => { if (!timeOpen) closeOthers("time"); setTimeOpen((v) => !v); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></svg>
          <time>{fmtMinute(minute)}</time>
        </button>
        <button id="mix" type="button" aria-controls="player" aria-expanded={radio.open} aria-label={radio.open ? "Close music player" : "Open music player"} onClick={() => { if (!radio.open) closeOthers("player"); radio.toggleOpen(); }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 15v-3a9 9 0 0 1 18 0v3" /><rect x="3" y="12" width="5" height="9" rx="2" /><rect x="16" y="12" width="5" height="9" rx="2" /></svg>
          <span className="hidden sm:inline">{radio.track.title}</span>
        </button>
        <button id="sound" type="button" aria-pressed={radio.playing} onClick={radio.toggleSound}>
          <span className="wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
          Sound <span>{radio.playing ? "on" : "off"}</span>
        </button>
        <button type="button" className="ask hidden md:inline-block" onClick={() => { closeOthers("chat"); window.dispatchEvent(new CustomEvent("toggle-chat")); }}>Ask AI</button>
        {timeOpen && <TimePanel onDone={() => setTimeOpen(false)} />}
      </div>
    </header>
  );
}

export function Chapters({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { index, goTo, isHome } = useStage();
  const radio = useRadio();
  if (!isHome) return null;
  return (
    <nav id="chapters" aria-label="Chapters" data-lenis-prevent className={open ? "open" : ""} data-player={radio.open}>
      <ol>
        {siteData.sections.map((s, i) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={i === index ? "step" : undefined} onClick={(e) => { e.preventDefault(); goTo(i); onClose(); }}>{s.label}</a>
          </li>
        ))}
      </ol>
      <div className="progress" aria-hidden><i /></div>
    </nav>
  );
}

export function ScrollHint() {
  const { isHome, index, project, nextStep, total, returning, skipFlight, reduced } = useStage();
  if (!isHome) return null;
  const nextProject = index === 3 && !reduced && project < siteData.projects.length - 1;
  const label = nextProject ? "Next project" : `Scroll to ${siteData.sections[(index + 1) % total].label}`;
  return (
    <>
      {index < total - 1 && <button id="scroll" type="button" aria-label={label} onClick={nextStep}>Scroll</button>}
      {returning && <button id="skip-flight" type="button" autoFocus onClick={skipFlight}>Skip</button>}
    </>
  );
}

export function Shell() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Header onToggleChapters={() => setOpen((v) => !v)} chaptersOpen={open} />
      <Chapters open={open} onClose={() => setOpen(false)} />
      <ScrollHint />
    </>
  );
}
