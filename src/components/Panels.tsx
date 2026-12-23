"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { siteData } from "@/lib/data";
import { Chapter, pad, useStage } from "@/components/Stage";
import { ContactForm } from "@/components/ContactForm";

type Project = (typeof siteData.projects)[number];

export function Intro() {
  const [first, last] = siteData.name.split(" ");
  const { goTo } = useStage();
  return (
    <Chapter index={0} id="intro" className="chapter">
      <div className="panel">
        <div className="copy">
          <h1 id="title">{first} {last} — senior software developer<span>.</span></h1>
          <p>{siteData.intro}</p>
          <p style={{ fontSize: 12, letterSpacing: "0.04em", color: "var(--highlight)", marginTop: 14 }}>Scroll to climb the tree. Every branch is a world. Click the tree to start a new timeline.</p>
        </div>
        <nav className="links" aria-label="Connect">
          {siteData.socials.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">{s.label} ↗</a>)}
          <button type="button" onClick={() => goTo(5)}>Get in touch ↗</button>
        </nav>
      </div>
    </Chapter>
  );
}

export function About() {
  const year = siteData.experience[siteData.experience.length - 1].period.match(/\d{4}/)?.[0];
  return (
    <Chapter index={1} id="about" className="chapter">
      <div className="panel">
        <div className="copy">
          <div className="label">02 <span>About</span></div>
          <h2>I started shipping<br />in {year}<span>.</span></h2>
          <p>{siteData.summary[1]}</p>
          <dl className="steps">
            {siteData.experience.map((j) => (
              <div key={j.company}><dt>{j.role}</dt><dd>{j.company.replace(/ Pvt\. Ltd\.$/, "")} · {j.period.replace(" to ", " – ").replace("Present", "now")}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </Chapter>
  );
}

export function Skills() {
  return (
    <Chapter index={2} id="skills" className="chapter">
      <div className="panel">
        <div className="copy">
          <div className="label">03 <span>Skills</span></div>
          <h2>From screen to server<span>.</span></h2>
          <dl className="skills">
            {siteData.skillGroups.map((g) => (
              <div key={g.title}><dt>{g.title}</dt><dd>{g.level.split(", ").join(" · ")}</dd></div>
            ))}
            <div><dt>Résumé</dt><dd><a href={siteData.cvLink} target="_blank" rel="noopener noreferrer">Download CV ↗</a></dd></div>
          </dl>
        </div>
      </div>
    </Chapter>
  );
}

export function Work({ onOpen }: { onOpen: (i: number) => void }) {
  const items = siteData.projects;
  const { project, setProject, index } = useStage();
  const go = useCallback((d: number) => setProject(project + d), [project, setProject]);
  useEffect(() => {
    if (index !== 3) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input,textarea,dialog,#player")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);
  const p = items[project];
  return (
    <Chapter index={3} id="work" className="chapter">
      <div className="panel">
        <div className="gallery">
          <h2>Selected work<span>.</span></h2>
          <div className="cards">
            <button className="card" type="button" aria-haspopup="dialog" onClick={() => onOpen(project)}>
              <div className="hit" aria-hidden="true" />
              <span>{p.title}</span>
              <small>View project ↗</small>
            </button>
          </div>
        </div>
        <div className="project-nav">
          <button type="button" aria-label="Previous project" onClick={() => go(-1)}>←</button>
          <span className="project-index">{pad(project + 1)} <span>/ {pad(items.length)}</span></span>
          <button type="button" aria-label="Next project" onClick={() => go(1)}>→</button>
        </div>
      </div>
    </Chapter>
  );
}

export function Process() {
  return (
    <Chapter index={4} id="process" className="chapter">
      <div className="panel">
        <div className="copy">
          <div className="label">05 <span>Process</span></div>
          <h2>How I ship<span>.</span></h2>
          <dl className="steps">
            {siteData.process.map((s, i) => (
              <div key={s.step}><dt><b>{pad(i + 1)}</b>{s.step}</dt><dd>{s.text}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </Chapter>
  );
}

export function Contact({ onMessage }: { onMessage: () => void }) {
  const { goTo } = useStage();
  return (
    <Chapter index={5} id="contact" className="chapter">
      <div className="panel">
        <div className="closing">
          <div className="label">06 <span>Contact</span></div>
          <h2>Let’s build<br />something<span>.</span></h2>
          <div>
            <a className="email" href={`mailto:${siteData.email}`}>{siteData.email} <span aria-hidden>↗</span></a>
            <button className="cta" type="button" onClick={onMessage}>Send a message ↗</button>
          </div>
          <footer>
            <span style={{ justifySelf: "start", textAlign: "left" }}>© {new Date().getFullYear()} {siteData.name}</span>
            <nav aria-label="Profiles">
              {siteData.socials.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">{s.label} ↗</a>)}
              <a href={siteData.cvLink} target="_blank" rel="noopener noreferrer">Resume ↓</a>
              {siteData.phone.slice(0, 1).map((p) => <a key={p} href={`tel:${p}`}>Call ↗</a>)}
            </nav>
            <span>
              <button className="comet" type="button" onClick={() => goTo(0)}>
                <span><b>Ride the comet</b><small>BACK TO TOP ↑</small></span>
                <svg viewBox="0 0 72 44" fill="none" aria-hidden><ellipse cx="40" cy="24" rx="26" ry="9" stroke="var(--highlight)" strokeWidth="1.2" transform="rotate(-18 40 24)" /><circle cx="40" cy="24" r="9" fill="#1a1412" stroke="#fff5" /><circle cx="14" cy="10" r="1.5" fill="var(--highlight)" /><circle cx="62" cy="36" r="1" fill="#fff" /></svg>
              </button>
            </span>
          </footer>
        </div>
      </div>
    </Chapter>
  );
}

/* ─────────── dialogs ─────────── */
export function ProjectDialog({ open, index, onClose, onNav }: { open: boolean; index: number; onClose: () => void; onNav: (d: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const items = siteData.projects;
  const p: Project = items[index];
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const img = "image" in p ? p.image : undefined;
  const live = "links" in p ? p.links?.website : undefined;
  return (
    <dialog id="project" data-lenis-prevent ref={ref} style={{ pointerEvents: "auto" }} aria-labelledby="project-name" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <button className="close" type="button" aria-label="Close project" onClick={onClose}>×</button>
      <div className="project-scroll">
        <div className="project-hero" style={{ background: `radial-gradient(at 30% 20%, ${p.color}66, #0c0d11 70%)` }}>
          <div className="art">
            {img ? <Image src={img} alt="" width={220} height={220} /> : <div style={{ width: "38%", maxWidth: 220, aspectRatio: 1, borderRadius: "22%", display: "grid", placeItems: "center", background: `linear-gradient(135deg, ${p.color}, #111)`, font: "600 90px var(--font-display)" }}>{p.title.charAt(0)}</div>}
          </div>
          <span className="project-badge">{pad(index + 1)} · {p.category} · {p.platform}</span>
        </div>
        <article>
          <h2 id="project-name">{p.title}</h2>
          <p className="project-lead">{p.subtitle}. {p.description}</p>
          <div className="project-section-label">Architecture &amp; Engineering</div>
          <ul className="highlights">{p.techHighlights.map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="project-section-label">Features</div>
          <ul className="highlights">{p.features.map((f) => <li key={f.title}><b>{f.title}.</b> {f.items[0]}</li>)}</ul>
          <div className="project-section-label">Impact</div>
          <ul className="highlights">{p.impact.map((t) => <li key={t}>{t}</li>)}</ul>
        </article>
      </div>
      <div className="project-footer">
        <div className="project-nav">
          <button type="button" className="project-prev" aria-label="Previous project" onClick={() => onNav(-1)}>←</button>
          <span className="project-index">{pad(index + 1)} <span>/ {pad(items.length)}</span></span>
          <button type="button" className="project-next" aria-label="Next project" onClick={() => onNav(1)}>→</button>
        </div>
        {live
          ? <a className="project-cta" href={live} target="_blank" rel="noopener noreferrer">Visit live site ↗</a>
          : <Link className="project-cta" href={`/projects/${p.slug}`}>Full case study ↗</Link>}
      </div>
    </dialog>
  );
}

export function ContactDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog id="contact-form" data-lenis-prevent ref={ref} style={{ pointerEvents: "auto" }} aria-labelledby="message-title" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <button className="close" type="button" aria-label="Close contact form" onClick={onClose}>×</button>
      <ContactForm dialog />
    </dialog>
  );
}

export function Home() {
  const [proj, setProj] = useState<number | null>(null);
  const [msg, setMsg] = useState(false);
  const { project, lock } = useStage();
  const n = siteData.projects.length;
  const nav = (d: number) => setProj(((proj ?? project) + d + n) % n);
  const modal = proj !== null || msg;
  useEffect(() => {
    if (!modal) return;
    lock(true);
    return () => lock(false);
  }, [modal, lock]);
  return (
    <>
      <Intro />
      <About />
      <Skills />
      <Work onOpen={(i) => setProj(i)} />
      <Process />
      <Contact onMessage={() => setMsg(true)} />
      <ProjectDialog open={proj !== null} index={proj ?? project} onClose={() => setProj(null)} onNav={nav} />
      <ContactDialog open={msg} onClose={() => setMsg(false)} />
    </>
  );
}
