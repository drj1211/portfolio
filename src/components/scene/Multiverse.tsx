"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { siteData } from "@/lib/data";
import { smooth, stage } from "@/lib/timeline";
import { glowTexture, projectTexture, terminalTexture } from "./textures";
import { buildExplorer } from "./explorer";

/*
 * The world tree, as a place you travel through.
 *
 * A solid tree stands in space: roots, a trunk, four great branches and a crown, its bark veined
 * with light and wrapped in glowing strands (timelines). An explorer starts at the roots and, as
 * you scroll, climbs around the trunk and flies out along each branch to the world at its end:
 *   0 roots (the whole tree)   1 About: an island of milestones   2 Skills: floating crystals
 *   3 Selected work: a fan of project screens   4 Process: a run of gates   5 Contact: the crown
 * The camera follows behind the explorer and settles into a composed view at every stop.
 * Clicking the tree starts a new timeline that grows from the nearest limb and fades again.
 */

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const RAD = Math.PI / 180;
const lerp = THREE.MathUtils.lerp;
const PROJECTS = siteData.projects.length;
const dirOf = (az: number) => V(Math.sin(az * RAD), 0, Math.cos(az * RAD));
const around = (az: number, y: number, r: number) => V(Math.sin(az * RAD) * r, y, Math.cos(az * RAD) * r);
const spline = (pts: THREE.Vector3[]) => new THREE.CatmullRomCurve3(pts, false, "centripetal");

/* ─────────────── layout ─────────────── */
// each universe leans a different colour: a hue rotation for the bark veins and strands, and a leaf colour
const BRANCH = [
  { id: 1, az: -70, y: -4, len: 20, rise: 5, hue: -0.35, leaf: 0.4 },
  { id: 2, az: 80, y: 3, len: 20, rise: 6, hue: 0.45, leaf: 0.2 },
  { id: 3, az: 170, y: 9, len: 18, rise: 4, hue: -0.15, leaf: 0.32 },
  { id: 4, az: 210, y: 14, len: 20, rise: 6, hue: 0.7, leaf: 0.15 },
].map((b) => {
  const dir = dirOf(b.az), side = dir.clone().cross(UP);
  const base = V(0, b.y, 0);
  const curve = spline([base, base.clone().addScaledVector(dir, 4).addScaledVector(UP, 1.2), base.clone().addScaledVector(dir, b.len * 0.55).addScaledVector(UP, b.rise * 0.6).addScaledVector(side, 1.2), base.clone().addScaledVector(dir, b.len).addScaledVector(UP, b.rise)]);
  const tip = curve.getPointAt(1);
  return { ...b, dir, side, curve, tip, world: tip.clone().addScaledVector(dir, 5).addScaledVector(UP, -0.4) };
});
const [B1, B2, B3, B4] = BRANCH;
const TRUNK = spline([V(0, -20, 0), V(0.5, -12, 0.3), V(-0.4, -4, -0.3), V(0.3, 5, 0.3), V(-0.2, 14, -0.1), V(0, 22, 0)]);
const hover = (b: (typeof BRANCH)[number], f: number, h = 1.9) => b.curve.getPointAt(f).addScaledVector(UP, h);

// Selected work: every project is a screen on its own stem, fanned out beyond the branch tip
const SCREENS = Array.from({ length: PROJECTS }, (_, f) => {
  const k = f - (PROJECTS - 1) / 2;
  return B3.tip.clone().addScaledVector(B3.dir, 6.5).addScaledVector(B3.side, k * 5.6).addScaledVector(UP, 2.6 + Math.sin(f * 1.7) * 0.8);
});
const SCREEN_ROW = spline(SCREENS);
const CROWN_TOP = V(0, 26.5, 2.5);

/* ─────────────── geometry: solid limbs, strands around them, leaves at the tips ─────────────── */
const bark = { pos: [] as number[], uv: [] as number[], idx: [] as number[], g: [] as number[], hue: [] as number[], branch: [] as number[], mix: [] as number[], kind: [] as number[], seed: [] as number[] };
const strand = { pos: [] as number[], t: [] as number[], g: [] as number[], seed: [] as number[], hue: [] as number[], mix: [] as number[], branch: [] as number[] };
const leaves = { pos: [] as number[], col: [] as number[] };
const SAMPLES: THREE.Vector3[] = []; // points along every limb, for click-to-branch
let limbCount = 0;

type LimbOpts = { branch: number; hue: number; g0: number; g1: number; strands: number; braid?: number; segs?: number; radial?: number; flare?: number };
type Frames = { normals: THREE.Vector3[]; binormals: THREE.Vector3[] };
const AXIS_X = V(1, 0, 0);
/** Append one tube to the tree mesh. kind 0 = the core of a limb, 1 = a glowing timeline braided around it. */
function pushTube(cs: THREE.Vector3[], rs: number[], R: number, ridge: number, us: number[], gs: number[], mixes: number[], o: { hue: number; branch: number; kind: number; seed: number }, frames?: Frames) {
  const first = bark.pos.length / 3, n = cs.length, T = V(), N = V(), B = V(), P = V();
  for (let i = 0; i < n; i++) {
    if (frames) { N.copy(frames.normals[i]); B.copy(frames.binormals[i]); }
    else {
      T.subVectors(cs[Math.min(n - 1, i + 1)], cs[Math.max(0, i - 1)]).normalize();
      if (i === 0) N.crossVectors(T, Math.abs(T.y) > 0.9 ? AXIS_X : UP).normalize();
      else N.addScaledVector(T, -N.dot(T)).normalize();
      B.crossVectors(T, N);
    }
    for (let j = 0; j <= R; j++) {
      const a = (j / R) * Math.PI * 2;
      const rr = rs[i] * (1 + ridge * (Math.sin(a * 3 + us[i] * 0.4 + o.seed * 9) + 0.5 * Math.sin(a * 7 - us[i] * 1.1)));
      P.copy(cs[i]).addScaledVector(N, Math.cos(a) * rr).addScaledVector(B, Math.sin(a) * rr);
      bark.pos.push(P.x, P.y, P.z); bark.uv.push(us[i], j / R);
      bark.g.push(gs[i]); bark.hue.push(o.hue); bark.branch.push(o.branch); bark.mix.push(mixes[i]); bark.kind.push(o.kind); bark.seed.push(o.seed);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < R; j++) {
    const a = first + i * (R + 1) + j, b = a + R + 1;
    bark.idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
}
/** A limb is a dim core wrapped in thick braided timelines (real tubes) and a few fine wisps (lines). */
function addLimb(curve: THREE.CatmullRomCurve3, r0: number, r1: number, o: LimbOpts) {
  const N = o.segs ?? 28, R = o.radial ?? 9, id = limbCount++;
  const len = curve.getLength();
  const frames = curve.computeFrenetFrames(N, false);
  const P = V(), centres: THREE.Vector3[] = [], radii: number[] = [], us: number[] = [], gs: number[] = [], mixes: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = curve.getPointAt(t);
    const r = lerp(r0, r1, Math.pow(t, 0.8)) + (o.flare ?? 0) * Math.pow(1 - smooth(t, 0, 0.16), 2);
    centres.push(c); radii.push(r); us.push(t * len); gs.push(lerp(o.g0, o.g1, t)); mixes.push(o.branch > 0 ? smooth(t * len, 0, 5) : 0);
    if (i % 3 === 0 && r < 2.6) SAMPLES.push(c);
  }
  pushTube(centres, radii.map((r) => r * 0.8), R, 0.08, us, gs, mixes, { hue: o.hue, branch: o.branch, kind: 0, seed: rnd(id, 90) }, frames);
  const braid = o.braid ?? Math.max(3, Math.round(o.strands * 0.5));
  for (let b = 0; b < braid; b++) {
    const seed = rnd(id * 17 + b, 91), theta0 = (b / braid) * Math.PI * 2 + seed, turn = (b % 2 ? -1 : 1) * (0.26 + 0.12 * seed);
    const cs = centres.map((c, i) => {
      const th = theta0 + turn * us[i] + 0.3 * Math.sin(us[i] * 0.5 + seed * 9), rr = radii[i] * (0.86 + 0.25 * Math.sin(us[i] * 0.35 + seed * 20));
      return c.clone().addScaledVector(frames.normals[i], Math.cos(th) * rr).addScaledVector(frames.binormals[i], Math.sin(th) * rr);
    });
    pushTube(cs, radii.map((r) => (r * 0.2 + 0.035) * (0.8 + 0.5 * seed)), 5, 0, us, gs, mixes, { hue: o.hue + (seed - 0.5) * 0.3, branch: o.branch, kind: 1, seed });
  }
  for (let s = 0; s < o.strands; s++) {
    const seed = rnd(id * 31 + s, 1), theta0 = rnd(id * 31 + s, 2) * Math.PI * 2, gap = 0.05 + 0.3 * rnd(id * 31 + s, 3);
    const prev = V();
    for (let i = 0; i <= N; i++) {
      const t = i / N, th = theta0 + t * len * 0.33 + 0.4 * Math.sin(t * 17 + seed * 9), rr = radii[i] * 1.13 + gap * (0.4 + radii[i] * 0.4);
      P.copy(centres[i]).addScaledVector(frames.normals[i], Math.cos(th) * rr).addScaledVector(frames.binormals[i], Math.sin(th) * rr);
      if (i > 0) {
        const t0 = (i - 1) / N, mix = o.branch > 0 ? 1 : 0;
        strand.pos.push(prev.x, prev.y, prev.z, P.x, P.y, P.z);
        strand.t.push(t0 * len * 0.05, t * len * 0.05); strand.g.push(lerp(o.g0, o.g1, t0), lerp(o.g0, o.g1, t));
        strand.seed.push(seed, seed); strand.hue.push(o.hue, o.hue); strand.mix.push(mix, mix); strand.branch.push(o.branch, o.branch);
      }
      prev.copy(P);
    }
  }
}
const leafColor = new THREE.Color();
function addLeaves(at: THREE.Vector3, n: number, radius: number, hue: number, k: number) {
  for (let i = 0; i < n; i++) {
    const a = rnd(k + i, 4) * Math.PI * 2, z = rnd(k + i, 5) * 2 - 1, r = radius * Math.cbrt(rnd(k + i, 6)), s = Math.sqrt(1 - z * z);
    leaves.pos.push(at.x + Math.cos(a) * s * r, at.y + z * r * 0.75 + radius * 0.2, at.z + Math.sin(a) * s * r);
    leafColor.setHSL((hue + (rnd(k + i, 7) - 0.5) * 0.08 + 1) % 1, 0.85, 0.5 + rnd(k + i, 8) * 0.25);
    leaves.col.push(leafColor.r, leafColor.g, leafColor.b);
  }
}
/** Smaller limbs forking off a branch, each ending in a cloud of leaves. */
function addForks(b: { curve: THREE.CatmullRomCurve3; id: number; hue: number; leaf: number; key?: number }, count: number) {
  for (let k = 0; k < count; k++) {
    const t = 0.32 + (0.56 * k) / Math.max(1, count - 1);
    const base = b.curve.getPointAt(t), tan = b.curve.getTangentAt(t), sign = k % 2 ? 1 : -1, seed = (b.key ?? b.id) * 10 + k;
    const d = tan.clone().cross(UP).normalize().multiplyScalar(sign * 0.85).addScaledVector(tan, 0.5).addScaledVector(UP, 0.1 + 0.35 * rnd(seed, 9)).normalize();
    const L = 5 + 3.5 * rnd(seed, 10);
    const end = base.clone().addScaledVector(d, L).addScaledVector(UP, 0.8 + rnd(seed, 11));
    const g = 0.45 + 0.35 * t;
    addLimb(spline([base, base.clone().addScaledVector(d, L * 0.45).addScaledVector(UP, 0.2), end]), lerp(0.95, 0.3, t) * 0.55, 0.05, { branch: b.id, hue: b.hue, g0: g, g1: g + 0.2, strands: 3, segs: 16, radial: 6 });
    addLeaves(end, 34, 2.1, b.leaf, seed * 50);
    for (let j = 0; j < 2; j++) { // twigs
      const m = base.clone().addScaledVector(d, L * (0.4 + 0.25 * j)).addScaledVector(UP, 0.3);
      const d2 = d.clone().add(V(rnd(seed, 60 + j) - 0.5, rnd(seed, 62 + j) * 0.9, rnd(seed, 64 + j) - 0.5).multiplyScalar(1.3)).normalize(), L2 = 2.5 + 2.5 * rnd(seed, 66 + j);
      const e2 = m.clone().addScaledVector(d2, L2).addScaledVector(UP, 0.5);
      addLimb(spline([m, m.clone().addScaledVector(d2, L2 * 0.5).addScaledVector(UP, 0.1), e2]), 0.13, 0.03, { branch: b.id, hue: b.hue, g0: g + 0.1, g1: g + 0.25, strands: 2, braid: 2, segs: 10, radial: 5 });
      addLeaves(e2, 14, 1.2, b.leaf, seed * 50 + 500 + j * 30);
    }
  }
}

addLimb(TRUNK, 2.7, 1.1, { branch: 0, hue: 0, g0: 0.08, g1: 0.5, strands: 30, braid: 14, segs: 80, radial: 16, flare: 1.9 });
for (let k = 0; k < 9; k++) { // roots
  const az = k * 40 + 20 + 8 * (rnd(k, 20) - 0.5), L = 13 + 7 * rnd(k, 21);
  addLimb(spline([V(0, -17, 0), around(az, -19.5, 4.5), around(az + 14, -22.5, L * 0.6), around(az + 6, -24.5 - 2 * rnd(k, 22), L)]), 1.15, 0.07, { branch: 0, hue: 0, g0: 0.1, g1: 0, strands: 4, segs: 26, radial: 8 });
}
for (const b of BRANCH) {
  addLimb(b.curve, 0.95, 0.3, { branch: b.id, hue: b.hue, g0: 0.45, g1: 0.85, strands: 12, segs: 44, radial: 10 });
  addForks(b, b.id === 3 ? 3 : 4);
  if (b.id !== 3) addLeaves(b.tip, 30, 1.6, b.leaf, b.id * 900);
}
SCREENS.forEach((c, f) => { // a stem that comes up from below each screen, so nothing crosses in front of it
  const end = c.clone().addScaledVector(UP, -2.5);
  addLimb(spline([B3.tip, c.clone().addScaledVector(B3.dir, -2.4).addScaledVector(UP, -4.6), end]), 0.3, 0.07, { branch: 3, hue: B3.hue + (rnd(f, 30) - 0.5) * 0.4, g0: 0.85, g1: 1, strands: 5, segs: 22, radial: 6 });
  addLeaves(end, 12, 0.9, B3.leaf, 4000 + f * 40);
});
for (let k = 0; k < 7; k++) { // crown
  const d = dirOf(k * 51 + 8).multiplyScalar(0.82).addScaledVector(UP, 0.6 + 0.3 * rnd(k, 40)).normalize(), L = 9 + 4 * rnd(k, 41);
  const end = V(0, 22, 0).addScaledVector(d, L);
  addLimb(spline([V(0, 20, 0), V(0, 22, 0).addScaledVector(d, L * 0.4).addScaledVector(UP, 0.6), end]), 0.6, 0.06, { branch: 5, hue: 0.3, g0: 0.5, g1: 1, strands: 6, segs: 22, radial: 7 });
  addLeaves(end, 60, 2.8, 0.2 + 0.12 * rnd(k, 42), 7000 + k * 80);
}

// boughs that carry no chapter: they fill out the tree between the four main branches
([[25, -9, 15, 5], [-28, -7, 16, 6], [130, -8, 17, 4], [-150, -10, 16, 5], [40, 0, 17, 7], [-20, 6, 15, 6], [125, 5, 16, 6], [-110, 3, 14, 6], [-170, 2, 15, 5], [20, 12, 14, 7], [120, 14, 15, 6], [-40, 16, 14, 7], [-60, 10, 13, 7]] as const).forEach(([az, y, len, rise], k) => {
  const dir = dirOf(az), side = dir.clone().cross(UP), base = V(0, y, 0), bend = (rnd(k, 100) - 0.5) * 6;
  const curve = spline([base, base.clone().addScaledVector(dir, 4).addScaledVector(UP, 1), base.clone().addScaledVector(dir, len * 0.55).addScaledVector(UP, rise * 0.6).addScaledVector(side, bend), base.clone().addScaledVector(dir, len).addScaledVector(UP, rise).addScaledVector(side, bend * 0.4)]);
  const g = lerp(0.08, 0.5, (y + 20) / 42), hue = (rnd(k, 101) - 0.5) * 0.7, leaf = 0.22 + 0.2 * rnd(k, 102);
  addLimb(curve, 0.62, 0.14, { branch: 0, hue, g0: g, g1: g + 0.35, strands: 6, braid: 5, segs: 34, radial: 8 });
  addForks({ curve, id: 0, hue, leaf, key: 40 + k }, 3);
  addLeaves(curve.getPointAt(1), 26, 1.8, leaf, 9000 + k * 60);
});
// free timelines: thick tendrils rising all around the tree. Kept clear of the route, the worlds and the opening shot.
const KEEP_OUT: [THREE.Vector3, number][] = [...BRANCH.flatMap((b) => [[b.world, 10], [b.tip, 9], ...[0.3, 0.5, 0.7, 0.9].map((t) => [b.curve.getPointAt(t), 5.5])] as [THREE.Vector3, number][]), ...SCREENS.map((c) => [c, 8] as [THREE.Vector3, number])];
for (let k = 0, made = 0; k < 400 && made < 54; k++) {
  const az = rnd(k, 110) * 360, r = 12 + 34 * rnd(k, 111), at = around(az, 0, r);
  if (at.z > 6 && Math.abs(at.x) < at.z * 0.9) continue;
  if (KEEP_OUT.some(([c, d]) => Math.hypot(c.x - at.x, c.z - at.z) < d)) continue;
  made++;
  const pts = Array.from({ length: 7 }, (_, i) => around(az + (rnd(k * 7 + i, 112) - 0.5) * 22, -32 + i * 13, r + (rnd(k * 7 + i, 113) - 0.5) * 6));
  const thick = 0.14 + 0.22 * rnd(k, 114);
  addLimb(spline(pts), thick, thick * 0.5, { branch: 0, hue: (rnd(k, 115) - 0.5) * 0.9, g0: 0.03, g1: 0.75, strands: 1, braid: 2, segs: 38, radial: 5 });
}
// The keeper's throne stands in front of the trunk; a bundle of timelines runs from each hand into the tree.
const KEEPER = V(0, -20.6, 7.6);
const HANDS = [V(-1.55, 2.55, 1.25), V(1.55, 2.55, 1.25)];
[[B1.curve.getPointAt(0.3), B4.curve.getPointAt(0.25), V(-1.6, 6, 1.2)], [B2.curve.getPointAt(0.3), B3.curve.getPointAt(0.25), V(1.6, -2, 1.8)]].forEach((targets, h) => {
  const sx = h ? 1 : -1, hand = KEEPER.clone().add(HANDS[h]);
  targets.forEach((to, k) => {
    const mid = hand.clone().lerp(to, 0.5).add(V(sx * (5 + k * 1.5), -1, 4 - k));
    addLimb(spline([hand, hand.clone().add(V(sx * 2.6, 0.9 + k * 0.5, 1.2 - k * 0.8)), mid, to]), 0.13, 0.32, { branch: k < 2 ? [[1, 4], [2, 3]][h][k] : 0, hue: (k - 1) * 0.3, g0: 0, g1: 0.45, strands: 3, braid: 4, segs: 40, radial: 6 });
  });
});
// far timelines: tall wavering strands all around, as in a forest of other trees
for (let k = 0; k < 190; k++) {
  const az = rnd(k, 80) * 360, r = 30 + 66 * rnd(k, 81), seed = rnd(k, 82), hue = (rnd(k, 83) - 0.5) * 0.8, prev = V(), P = V();
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, y = -34 + 96 * t, wob = 5 * Math.sin(t * 7 + seed * 30) + 2 * Math.sin(t * 19 + seed * 11);
    P.copy(around(az + wob * 1.2, y, r + 3 * Math.sin(t * 9 + seed * 50)));
    if (i > 0) {
      const t0 = (i - 1) / 60;
      strand.pos.push(prev.x, prev.y, prev.z, P.x, P.y, P.z);
      strand.t.push(t0 * 4, t * 4); strand.g.push(t0 * 0.7, t * 0.7); strand.seed.push(seed, seed); strand.hue.push(hue, hue); strand.mix.push(0, 0); strand.branch.push(0, 0);
    }
    prev.copy(P);
  }
}

const f32 = (a: number[], n: number) => new THREE.Float32BufferAttribute(a, n);
const BARK_GEO = new THREE.BufferGeometry();
BARK_GEO.setAttribute("position", f32(bark.pos, 3)); BARK_GEO.setAttribute("uv", f32(bark.uv, 2));
BARK_GEO.setAttribute("aG", f32(bark.g, 1)); BARK_GEO.setAttribute("aHue", f32(bark.hue, 1)); BARK_GEO.setAttribute("aBranch", f32(bark.branch, 1)); BARK_GEO.setAttribute("aMix", f32(bark.mix, 1)); BARK_GEO.setAttribute("aKind", f32(bark.kind, 1)); BARK_GEO.setAttribute("aSeed", f32(bark.seed, 1));
BARK_GEO.setIndex(bark.idx);
BARK_GEO.computeVertexNormals();
const STRAND_GEO = new THREE.BufferGeometry();
STRAND_GEO.setAttribute("position", f32(strand.pos, 3)); STRAND_GEO.setAttribute("aT", f32(strand.t, 1)); STRAND_GEO.setAttribute("aG", f32(strand.g, 1));
STRAND_GEO.setAttribute("aSeed", f32(strand.seed, 1)); STRAND_GEO.setAttribute("aHue", f32(strand.hue, 1)); STRAND_GEO.setAttribute("aMix", f32(strand.mix, 1)); STRAND_GEO.setAttribute("aBranch", f32(strand.branch, 1));
const LEAF_POS = new Float32Array(leaves.pos), LEAF_COL = new Float32Array(leaves.col);

/* ─────────────── materials ─────────────── */
const HUE_FN = `vec3 hue(vec3 c, float a){ const vec3 k = vec3(.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1. - ca); }`;
const SHARED = { uTime: { value: 0 }, uBase: { value: new THREE.Color("#2fe85a") }, uHot: { value: new THREE.Color("#eaffb0") }, uGrow: { value: 0 }, uFocus: { value: 0 }, uDim: { value: 0 } };

const BARK_MAT = new THREE.ShaderMaterial({
  uniforms: SHARED,
  vertexShader: `attribute float aG, aHue, aBranch, aMix, aKind, aSeed;
    varying vec3 vN, vW; varying vec2 vUv; varying float vG, vHue, vBranch, vMix, vKind, vSeed;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vG = aG; vHue = aHue; vBranch = aBranch; vMix = aMix; vKind = aKind; vSeed = aSeed; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uTime, uGrow, uFocus, uDim; uniform vec3 uBase, uHot;
    varying vec3 vN, vW; varying vec2 vUv; varying float vG, vHue, vBranch, vMix, vKind, vSeed;
    ${HUE_FN}
    float hash(vec2 p){ vec3 h = fract(p.xyx * vec3(.1031, .1030, .0973)); h += dot(h, h.yzx + 33.33); return fract((h.x + h.y) * h.z); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    void main(){
      vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
      float facing = max(dot(n, v), 0.);
      float focus = 1. - clamp(abs(vBranch - uFocus), 0., 1.);
      float lit = mix(1., mix(.35, 1.8, focus), uDim * vMix);
      float grown = 1. - smoothstep(uGrow - .05, uGrow, vG);
      float head = exp(-abs(vG - uGrow) * 30.) * step(uGrow, 1.02);
      vec3 col;
      if (vKind < .5) {
        // the core: dark glass with veins of light pulsing upward
        float a = vUv.y * 6.2832;
        vec2 q = vec2(cos(a) * 1.6 + vUv.x * .12, sin(a) * 1.6 + vUv.x * .9);
        float veins = 1. - smoothstep(0., .08, abs(noise(q * vec2(2.2, .55) + 7.) - .5));
        float pulse = pow(.5 + .5 * sin(vUv.x * .7 - uTime * 1.5), 8.);
        vec3 glow = max(hue(mix(uBase, uHot, .2 + .6 * pulse), vHue), 0.);
        col = glow * (.05 + veins * (.4 + 1.8 * pulse) * lit * grown + pow(1. - facing, 3.) * .25 * lit + head);
      } else {
        // a timeline: a tube of light, brightest along its centre, with pulses running along it
        float pulse = pow(.5 + .5 * sin(vUv.x * .9 - uTime * 1.6 + vSeed * 6.283), 10.);
        float slow = .5 + .5 * sin(vUv.x * .21 + uTime * .3 + vSeed * 20.);
        vec3 glow = max(hue(mix(uBase, uHot, .12 + .75 * pulse), vHue), 0.);
        col = glow * ((.2 + .8 * pow(facing, 1.6)) * (.3 + .22 * slow + 1.7 * pulse) * lit * grown + head * 2.) + vec3(.003, .012, .006);
      }
      float fog = exp(-length(cameraPosition - vW) * .009);
      gl_FragColor = vec4(mix(vec3(.003, .009, .005), col, fog), 1.);
    }`,
});

const STRAND_VERT = `attribute float aT, aG, aSeed, aHue, aMix, aBranch;
uniform float uTime, uGrow, uFocus, uDim, uAlpha; uniform vec3 uBase, uHot;
varying float vI; varying vec3 vC;
${HUE_FN}
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  float pulse = pow(.5 + .5 * sin(aT * 26. - uTime * 1.4 + aSeed * 6.283), 14.);   // light travelling along each timeline
  float slow = .5 + .5 * sin(aT * 5. + uTime * .3 + aSeed * 20.);
  float focus = 1. - clamp(abs(aBranch - uFocus), 0., 1.);
  float lit = mix(1., mix(.3, 1.8, focus), uDim * aMix);
  float grown = 1. - smoothstep(uGrow - .05, uGrow, aG);
  float head = exp(-abs(aG - uGrow) * 40.) * step(uGrow, 1.02);
  vI = ((.3 + .22 * slow + 2.4 * pulse) * lit * grown + head * 3.) * exp(-length(mv.xyz) * .009) * uAlpha;
  vC = max(hue(mix(uBase, uHot, .2 + .6 * pulse), aHue), 0.);
}`;
const STRAND_FRAG = `varying float vI; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * vI, 1.); }`;
const strandMaterial = (own: boolean) => new THREE.ShaderMaterial({
  uniforms: { ...SHARED, ...(own ? { uGrow: { value: 0 }, uDim: { value: 0 } } : {}), uAlpha: { value: 1 } },
  vertexShader: STRAND_VERT, fragmentShader: STRAND_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
});
const TREE = new THREE.Group();
const STRANDS = new THREE.LineSegments(STRAND_GEO, strandMaterial(false));
STRANDS.frustumCulled = false;
TREE.add(new THREE.Mesh(BARK_GEO, BARK_MAT), STRANDS);
TREE.children[0].frustumCulled = false;

/* ─────────────── new timelines, started by a click ─────────────── */
const NS = 18, NSEG = 40;
const SHOOTS = Array.from({ length: 6 }, () => {
  const g = new THREE.BufferGeometry(), n = NS * NSEG * 2;
  g.setAttribute("position", new THREE.Float32BufferAttribute(n * 3, 3));
  for (const a of ["aT", "aG", "aSeed", "aHue", "aMix", "aBranch"]) g.setAttribute(a, new THREE.Float32BufferAttribute(n, 1));
  const mesh = new THREE.LineSegments(g, strandMaterial(true));
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { mesh, born: -100 };
});
let nextShoot = 0;
function sprout(from: THREE.Vector3, time: number) {
  const s = SHOOTS[nextShoot++ % SHOOTS.length], k = nextShoot * 7.3;
  const out = V(from.x, 0, from.z);
  if (out.lengthSq() < 0.05) out.set(rnd(k, 1) - 0.5, 0, rnd(k, 2) - 0.5);
  const d = out.normalize().multiplyScalar(0.8).addScaledVector(UP, 0.55).add(V(rnd(k, 3) - 0.5, rnd(k, 4) - 0.5, rnd(k, 5) - 0.5)).normalize();
  const jitter = (j: number, a: number) => V(rnd(k, j) - 0.5, rnd(k, j + 1) - 0.5, rnd(k, j + 2) - 0.5).multiplyScalar(a);
  const curve = spline([from.clone(), from.clone().addScaledVector(d, 2), from.clone().addScaledVector(d, 4.4).add(jitter(6, 1.6)), from.clone().addScaledVector(d, 7).add(jitter(9, 2.6))]);
  const g = s.mesh.geometry, pos = g.attributes.position.array as Float32Array;
  const hue = (rnd(k, 12) - 0.5) * 2.6, T = V(), N = V(), B = V(), P = V(), prev = V();
  let o = 0;
  for (let st = 0; st < NS; st++) {
    const seed = rnd(k + st, 13), spread = Math.sqrt(rnd(k + st, 14)), theta0 = rnd(k + st, 15) * 6.283;
    for (let i = 0; i <= NSEG; i++) {
      const t = i / NSEG;
      curve.getPoint(t, P); curve.getTangent(t, T);
      N.set(0.3, 1, 0.2).addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
      const r = (0.06 + 0.16 * t + 1.1 * smooth(t, 0.7, 1) ** 2) * spread, th = theta0 + t * 6;
      P.addScaledVector(N, Math.cos(th) * r).addScaledVector(B, Math.sin(th) * r);
      if (i > 0) {
        pos.set([prev.x, prev.y, prev.z, P.x, P.y, P.z], o * 3);
        const t0 = (i - 1) / NSEG;
        for (const [name, a, b] of [["aT", t0, t], ["aG", t0, t], ["aSeed", seed, seed], ["aHue", hue, hue], ["aMix", 0, 0], ["aBranch", -9, -9]] as const) {
          const arr = g.attributes[name].array as Float32Array; arr[o] = a; arr[o + 1] = b;
        }
        o += 2;
      }
      prev.copy(P);
    }
  }
  for (const a of Object.values(g.attributes)) a.needsUpdate = true;
  s.born = time;
  s.mesh.visible = true;
}

/* ─────────────── the journey ─────────────── */
// where the explorer waits in each chapter
const STOPS = [
  KEEPER.clone().add(V(4.6, 3, 2.6)),
  hover(B1, 0.97), hover(B2, 0.97),
  SCREENS[0].clone().addScaledVector(B3.dir, -2).addScaledVector(B3.side, 2.6).addScaledVector(UP, -1.25),
  hover(B4, 0.97),
  CROWN_TOP,
];
/** Circle the trunk from one bearing and height to another. */
const climb = (az0: number, y0: number, az1: number, y1: number, r = 6.2) => {
  const n = Math.max(1, Math.ceil(Math.abs(az1 - az0) / 55));
  return Array.from({ length: n }, (_, i) => { const f = (i + 0.5) / n; return around(lerp(az0, az1, f), lerp(y0, y1, f), r); });
};
const WAY: THREE.Vector3[] = [], STOP_AT: number[] = [];
const stopHere = (p: THREE.Vector3) => { STOP_AT.push(WAY.length); WAY.push(p); };
stopHere(STOPS[0]);
WAY.push(...climb(0, -15, B1.az, B1.y + 2.5, 5.6), hover(B1, 0.3), hover(B1, 0.65));
stopHere(STOPS[1]);
WAY.push(B1.world.clone().addScaledVector(UP, 5).addScaledVector(B1.dir, 2), B1.world.clone().addScaledVector(B1.side, -9).addScaledVector(UP, 6).addScaledVector(B1.dir, -5), ...climb(B1.az + 35, B1.y + 7, B2.az, B2.y + 2.5), hover(B2, 0.3), hover(B2, 0.65));
stopHere(STOPS[2]);
WAY.push(B2.world.clone().addScaledVector(UP, 5).addScaledVector(B2.dir, 2), B2.world.clone().addScaledVector(B2.side, -9).addScaledVector(UP, 6).addScaledVector(B2.dir, -5), ...climb(B2.az + 30, B2.y + 6, B3.az, B3.y + 2.5), hover(B3, 0.35), hover(B3, 0.8));
stopHere(STOPS[3]);
WAY.push(B3.tip.clone().addScaledVector(B3.dir, 2).addScaledVector(UP, 8), ...climb(B3.az - 5, B3.y + 8, B4.az, B4.y + 2.5, 7), hover(B4, 0.3), hover(B4, 0.65));
stopHere(STOPS[4]);
WAY.push(B4.tip.clone().addScaledVector(B4.dir, 7).addScaledVector(UP, 1.9), B4.tip.clone().addScaledVector(B4.dir, 14).addScaledVector(UP, 4), around(B4.az + 45, 25, 15), around(B4.az + 110, 28, 9));
stopHere(STOPS[5]);
const PATH = spline(WAY);
const STOP_T = STOP_AT.map((i) => i / (WAY.length - 1));

// composed camera at every stop: [camera, look-at, the way the explorer faces]
const beside = (b: (typeof BRANCH)[number], s: THREE.Vector3) => [s.clone().addScaledVector(b.dir, -7.5).addScaledVector(UP, 2.6).addScaledVector(b.side, 3.2), s.clone().lerp(b.world, 0.62).addScaledVector(UP, 0.6), b.dir.clone()] as const;
const STATION = [
  [V(0, -15, 30), V(0, -14.2, 5), V(0, 0, 1)],
  beside(B1, STOPS[1]),
  beside(B2, STOPS[2]),
  [SCREENS[0].clone().addScaledVector(B3.dir, -5.3), SCREENS[0].clone(), B3.dir.clone()],
  [STOPS[4].clone().addScaledVector(B4.dir, -7).addScaledVector(UP, 0.9).addScaledVector(B4.side, 1.6), STOPS[4].clone().addScaledVector(B4.dir, 9).addScaledVector(B4.side, -4), B4.dir.clone()],
  [CROWN_TOP.clone().add(V(8, 3, 15)), V(0, 28.5, 0), V(0.45, 0.1, 0.9).normalize()],
] as const;

// Projects scroll by while the scene is between 2.7 and 3.25, so the work stop holds for that whole stretch.
const journey = (p: number) => (p <= 2 ? p : p < 2.68 ? 2 + smooth(p, 2, 2.68) : p <= 3.25 ? 3 : p < 4 ? 3 + smooth(p, 3.25, 4) : p);

const sim = {
  p: 0, slide: 0, grow: 0, time: 0, started: false, moving: 0, lastP: 0,
  pointer: new THREE.Vector2(), camera: null as THREE.Camera | null,
  pos: V(), head: V(0, 0, 1), cam: V(0, -15, 30), look: V(0, -14.2, 5),
};
const tmp = { pos: V(), tan: V(), shift: V(), head: V(), cam: V(), look: V(), side: V(), aim: V() };
const ray = new THREE.Raycaster();

/* ─────────────── explorer + camera ─────────────── */
const TRAIL = 90;
const TRAIL_GEO = new THREE.BufferGeometry();
TRAIL_GEO.setAttribute("position", new THREE.Float32BufferAttribute(TRAIL * 3, 3));
TRAIL_GEO.setAttribute("aBorn", new THREE.Float32BufferAttribute(new Float32Array(TRAIL).fill(-100), 1));
const TRAIL_MAT = new THREE.ShaderMaterial({
  uniforms: { uTime: SHARED.uTime, uHot: SHARED.uHot, uNow: { value: 0 }, uScale: { value: 400 } },
  vertexShader: `attribute float aBorn; uniform float uNow, uScale; varying float vA;
    void main(){ float age = (uNow - aBorn) / 1.1; vA = clamp(1. - age, 0., 1.); vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uScale * .22 * vA / -mv.z; }`,
  fragmentShader: `uniform vec3 uHot; varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uHot * 2.2 * vA * smoothstep(.5, 0., d), 1.); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
});
const TRAIL_POINTS = new THREE.Points(TRAIL_GEO, TRAIL_MAT);
TRAIL_POINTS.frustumCulled = false;
let trailHead = 0;

function Journey() {
  const explorer = useMemo(() => buildExplorer(`${siteData.name.split(" ").map((w) => w[0]).join("")} / 01`), []);
  const lamp = useRef<THREE.PointLight>(null);
  const beacon = useRef<THREE.Sprite>(null);
  const glow = useMemo(() => glowTexture(), []);
  useEffect(() => () => explorer.dispose(), [explorer]);
  useEffect(() => {
    const onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") sim.pointer.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2); };
    const onClick = (e: MouseEvent) => {
      if (!sim.camera || !stage.entered || (e.target as HTMLElement).closest?.("a,button,input,textarea,header,dialog,#chapters,#player,.chat-panel")) return;
      ray.setFromCamera(new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2), sim.camera);
      const o = ray.ray.origin, d = ray.ray.direction;
      let best: THREE.Vector3 | null = null, score = Infinity;
      for (const s of SAMPLES) {
        const vx = s.x - o.x, vy = s.y - o.y, vz = s.z - o.z, along = vx * d.x + vy * d.y + vz * d.z;
        if (along < 2) continue;
        const off = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - along * along)) / along; // angular distance from the click
        if (off < 0.06 && off + along * 0.0004 < score) { score = off + along * 0.0004; best = s; }
      }
      if (best) sprout(best, sim.time);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("click", onClick);
    return () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("click", onClick); };
  }, []);

  useFrame(({ camera, size, clock }, dt) => {
    const t = clock.elapsedTime, k = Math.min(1, dt * 7);
    sim.time = t;
    sim.camera = camera;
    sim.p += (stage.p - sim.p) * k;
    sim.slide += (stage.slide - sim.slide) * k;
    if (stage.entered) sim.grow = Math.min(1, sim.grow + dt / 3.6);
    const p = journey(sim.p), power = stage.flight?.power ?? 0;
    const speed = Math.min(1, (Math.abs(p - sim.lastP) / Math.max(dt, 0.001)) * 1.6);
    sim.lastP = p;
    sim.moving += (speed - sim.moving) * Math.min(1, dt * 5);

    SHARED.uTime.value = t * (1 + power * 3);
    SHARED.uGrow.value = (1 - Math.pow(1 - sim.grow, 2.2)) * 1.1;
    SHARED.uFocus.value = p;
    SHARED.uDim.value = smooth(p, 0.35, 0.9) * (1 - smooth(p, 4.3, 4.9));
    for (const s of SHOOTS) {
      const age = t - s.born, su = (s.mesh.material as THREE.ShaderMaterial).uniforms;
      s.mesh.visible = age < 6.5;
      su.uGrow.value = smooth(age, 0, 1.2) * 1.1;
      su.uAlpha.value = 1.6 * (1 - smooth(age, 4, 6.5));
    }

    // where the explorer is on the route, and which way it is heading
    const i = Math.min(4, Math.floor(p)), f = p - i, e = f * 0.45 + 0.55 * f * f * (3 - 2 * f);
    const u = lerp(STOP_T[i], STOP_T[i + 1], e);
    PATH.getPoint(u, tmp.pos); PATH.getTangent(u, tmp.tan);
    const work = 1 - smooth(Math.abs(p - 3), 0, 1);
    SCREEN_ROW.getPoint(Math.min(1, Math.max(0, sim.slide / (PROJECTS - 1))), tmp.shift).sub(SCREENS[0]).multiplyScalar(work);
    tmp.pos.add(tmp.shift);
    const near = Math.round(p), settle = 1 - smooth(Math.abs(p - near), 0.03, near === 0 ? 0.5 : 0.36);
    const [sCam, sLook, sFace] = STATION[near];
    tmp.head.copy(tmp.tan).lerp(sFace, settle).normalize();
    if (!sim.started) { sim.head.copy(tmp.head); }
    sim.head.lerp(tmp.head, Math.min(1, dt * 4)).normalize();
    sim.pos.copy(tmp.pos);
    sim.pos.y += Math.sin(t * 1.3) * 0.12;

    const root = explorer.root;
    root.position.copy(sim.pos);
    root.scale.setScalar(0.5);
    root.lookAt(tmp.aim.copy(sim.pos).add(sim.head));
    root.rotateX(0.95 * sim.moving); // leans into the flight
    const greeting = (near === 0 || near === 5) && settle > 0.9 ? t % 7 : 10; // waves at the start and at the end
    explorer.animate(t, 3.9, greeting, SHARED.uBase.value);
    lamp.current?.position.copy(sim.pos).addScaledVector(UP, 1.2);
    lamp.current?.color.copy(SHARED.uHot.value);
    if (beacon.current) { beacon.current.position.copy(sim.pos); beacon.current.material.color.copy(SHARED.uHot.value); beacon.current.material.opacity = 0.5 * settle * (near === 0 ? 1 : 0) + 0.12; beacon.current.scale.setScalar(near === 0 ? 2 + 5 * settle : 2); }

    // jet trail
    TRAIL_MAT.uniforms.uNow.value = t;
    TRAIL_MAT.uniforms.uScale.value = size.height;
    if (sim.moving > 0.05) {
      const a = TRAIL_GEO.attributes.position, b = TRAIL_GEO.attributes.aBorn;
      for (let n = 0; n < 2; n++) {
        const j = trailHead++ % TRAIL;
        a.setXYZ(j, sim.pos.x - sim.head.x * 0.5 + (Math.random() - 0.5) * 0.25, sim.pos.y + 0.1 + (Math.random() - 0.5) * 0.25, sim.pos.z - sim.head.z * 0.5 + (Math.random() - 0.5) * 0.25);
        b.setX(j, t);
      }
      a.needsUpdate = true; b.needsUpdate = true;
    }

    // camera: follows behind while travelling, settles into the composed view at each stop
    const w = size.width, h = size.height, portrait = w < h;
    tmp.side.crossVectors(sim.head, UP).normalize();
    tmp.cam.copy(sim.pos).addScaledVector(sim.head, -7.5).addScaledVector(UP, 2.7).addScaledVector(tmp.side, 1.4);
    tmp.look.copy(sim.pos).addScaledVector(sim.head, 4.5).addScaledVector(UP, 0.4);
    tmp.aim.copy(sCam); tmp.cam.lerp(near === 3 ? tmp.aim.add(tmp.shift) : tmp.aim, settle);
    tmp.aim.copy(sLook); tmp.look.lerp(near === 3 ? tmp.aim.add(tmp.shift) : tmp.aim, settle);
    const far = portrait ? Math.min(2, 0.86 * (h / w)) : 1;
    tmp.cam.sub(tmp.look).multiplyScalar(far).add(tmp.look);
    const ease = sim.started ? Math.min(1, dt * 5) : 1;
    sim.cam.lerp(tmp.cam, ease); sim.look.lerp(tmp.look, ease);
    sim.started = true;
    camera.position.copy(sim.cam);
    camera.position.x += sim.pointer.x * 0.5; camera.position.y += sim.pointer.y * 0.3 + Math.cos(t * 0.17) * 0.12;
    camera.lookAt(sim.look);
    // keep the subject clear of the text: right of centre on desktop, upper half on phones; project screens stay centred
    (camera as THREE.PerspectiveCamera).setViewOffset(w, h, portrait ? 0 : -w * 0.12 * (1 - work), h * (portrait ? 0.15 : 0.04 * work), w, h);
  });
  return (
    <>
      <primitive object={explorer.root} />
      <primitive object={TRAIL_POINTS} />
      <pointLight ref={lamp} intensity={22} distance={16} />
      <sprite ref={beacon}><spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
    </>
  );
}

/* ─────────────── the worlds at the ends of the branches ─────────────── */
function label(lines: { text: string; size: number; color?: string; weight?: number }[], w = 512, h = 256, align: CanvasTextAlign = "center") {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d")!;
  x.textAlign = align; x.textBaseline = "middle";
  const total = lines.reduce((a, l) => a + l.size * 1.25, 0);
  let y = (h - total) / 2;
  for (const l of lines) {
    x.font = `${l.weight ?? 600} ${l.size}px Manrope, Inter, system-ui, sans-serif`;
    x.fillStyle = l.color ?? "#f8f4ee";
    y += l.size * 0.625;
    x.fillText(l.text, align === "center" ? w / 2 : 24, y, w - 40);
    y += l.size * 0.625;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const ROCK = new THREE.MeshStandardMaterial({ color: "#2b2633", roughness: 1, flatShading: true });
const ROCK_TOP = new THREE.MeshStandardMaterial({ color: "#4a4256", roughness: 0.95, flatShading: true });
const facing = (dir: THREE.Vector3) => new THREE.Euler(0, Math.atan2(-dir.x, -dir.z), 0); // local +z looks back at the arriving explorer

function Island({ radius = 5.5, tint }: { radius?: number; tint: string }) {
  const under = useMemo(() => {
    const g = new THREE.ConeGeometry(radius * 0.92, radius * 1.5, 9, 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + (rnd(i, 70) - 0.5) * 0.35), p.getY(i) + (rnd(i, 71) - 0.5) * 0.5, p.getZ(i) * (1 + (rnd(i, 72) - 0.5) * 0.35));
    g.computeVertexNormals();
    return g;
  }, [radius]);
  return (
    <group>
      <mesh position={[0, -0.3, 0]} material={ROCK_TOP}><cylinderGeometry args={[radius, radius * 0.92, 0.6, 9]} /></mesh>
      <mesh position={[0, -0.6 - radius * 0.75, 0]} rotation={[Math.PI, 0, 0]} geometry={under} material={ROCK} />
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[radius * 0.9, radius * 0.94, 9]} /><meshBasicMaterial color={tint} toneMapped={false} /></mesh>
      <pointLight position={[0, 3.5, 0]} intensity={30} distance={16} color={tint} />
    </group>
  );
}

/** About: an island with a terminal and one standing stone per role. */
function AboutWorld() {
  const tex = useMemo(() => terminalTexture(["$ whoami", siteData.name.toLowerCase().replace(" ", "."), "$ cat stack.txt", "flutter  react  next.js", "node.js  fastapi  genai", "$ uptime", "shipping since 2022", "$ _"]), []);
  const stones = useMemo(() => [...siteData.experience].reverse().map((j) => label([
    { text: j.period.match(/\d{4}/)?.[0] ?? "", size: 64, color: "#7df9c0", weight: 700 },
    { text: j.role, size: 34 },
    { text: j.company.replace(/ Pvt\. Ltd\.$/, ""), size: 26, color: "#c9c4cf", weight: 500 },
  ], 512, 512)), []);
  const globe = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (globe.current) globe.current.rotation.y = clock.elapsedTime * 0.5; });
  return (
    <group position={B1.world} rotation={facing(B1.dir)}>
      <Island tint="#4dff9a" />
      <group position={[0, 0, -0.6]}>
        <mesh position={[0, 0.2, 0.9]}><boxGeometry args={[2.6, 0.14, 1.5]} /><meshStandardMaterial color="#3a4350" roughness={0.5} metalness={0.5} /></mesh>
        <mesh position={[0, 1.25, 0]} rotation={[-0.12, 0, 0]}><boxGeometry args={[2.8, 1.9, 0.12]} /><meshStandardMaterial color="#2a313c" roughness={0.5} metalness={0.5} /></mesh>
        <mesh position={[0, 1.25, 0.07]} rotation={[-0.12, 0, 0]}><planeGeometry args={[2.6, 1.7]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
        <mesh ref={globe} position={[0, 3.1, 0]}><icosahedronGeometry args={[0.55, 1]} /><meshBasicMaterial color={[0.7, 2.4, 1.1]} wireframe toneMapped={false} /></mesh>
      </group>
      {stones.map((t, k) => {
        const a = (k - (stones.length - 1) / 2) * 0.62;
        return (
          <group key={k} position={[Math.sin(a) * 4.3, 0, -Math.cos(a) * 3.4 + 1]} rotation={[0, -a * 0.8, 0]}>
            <mesh position={[0, 1.2, 0]} material={ROCK}><boxGeometry args={[1.9, 2.6, 0.3]} /></mesh>
            <mesh position={[0, 1.25, 0.16]}><planeGeometry args={[1.7, 1.7]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>
          </group>
        );
      })}
    </group>
  );
}

/** Skills: one floating crystal per skill group. */
function SkillsWorld() {
  const groups = siteData.skillGroups;
  const labels = useMemo(() => groups.map((g) => label([{ text: g.title, size: 46, weight: 700 }, { text: g.level.split(", ").slice(0, 3).join(" · "), size: 26, color: "#e4f5c0", weight: 500 }], 640, 160)), [groups]);
  const crystals = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    crystals.current?.children.forEach((c, k) => {
      c.position.y = 2.3 + Math.sin(k * 1.3) * 0.9 + Math.sin(clock.elapsedTime * 0.8 + k) * 0.18;
      c.children[0].rotation.set(clock.elapsedTime * 0.3 + k, clock.elapsedTime * 0.5 + k * 2, 0);
    });
  });
  return (
    <group position={B2.world} rotation={facing(B2.dir)}>
      <Island tint="#d8ff5a" />
      <group ref={crystals}>
        {groups.map((g, k) => {
          const x = (k - (groups.length - 1) / 2) * 2.5;
          return (
            <group key={g.title} position={[x, 2.3, -Math.abs(x) * 0.28 - 0.5]}>
              <mesh><octahedronGeometry args={[0.72, 0]} /><meshStandardMaterial color={new THREE.Color().setHSL(0.2 + k * 0.03, 0.9, 0.55)} emissive={new THREE.Color().setHSL(0.2 + k * 0.03, 1, 0.5)} emissiveIntensity={0.55} roughness={0.25} metalness={0.2} flatShading /></mesh>
              <sprite position={[0, -1.35, 0]} scale={[2.6, 0.65, 1]}><spriteMaterial map={labels[k]} transparent depthWrite={false} toneMapped={false} /></sprite>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/** Selected work: one screen per project, standing on its own stem. */
function WorkWorld() {
  const grp = useRef<THREE.Group>(null);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const tex = useRef<(THREE.Texture | null)[]>([]);
  const items = siteData.projects;
  useEffect(() => {
    let alive = true;
    items.forEach(async (p, i) => {
      const t = await projectTexture({ ...p, image: "image" in p ? p.image : undefined, features: [...p.features] });
      if (!alive) return;
      tex.current[i] = t;
      const m = mats.current[i];
      if (m) { m.map = t; m.needsUpdate = true; }
    });
    return () => { alive = false; };
  }, [items]);
  useFrame(({ clock }) => {
    grp.current?.children.forEach((s, i) => {
      s.position.copy(SCREENS[i]);
      s.position.y += Math.sin(clock.elapsedTime * 0.6 + i) * 0.06;
      s.scale.setScalar(0.42 * (1 - 0.1 * Math.min(1, Math.abs(i - sim.slide))));
    });
  });
  const rotation = useMemo(() => facing(B3.dir), []);
  return (
    <group ref={grp}>
      {items.map((p, i) => (
        <group key={p.slug} rotation={rotation}>
          <mesh position={[0, 0, -0.12]}><boxGeometry args={[8.3, 4.8, 0.14]} /><meshStandardMaterial color="#0b0c10" roughness={0.4} metalness={0.7} /></mesh>
          <mesh><planeGeometry args={[8, 4.5]} /><meshBasicMaterial ref={(m) => { mats.current[i] = m; if (m && tex.current[i]) { m.map = tex.current[i]; m.needsUpdate = true; } }} color="#ffffff" toneMapped={false} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Process: a run of gates, one per step, that the explorer flies through on the way to the crown. */
function ProcessWorld() {
  const steps = siteData.process;
  const labels = useMemo(() => steps.map((s, k) => label([{ text: `0${k + 1}`, size: 40, color: "#b6ff8f", weight: 700 }, { text: s.step, size: 52, weight: 700 }], 512, 192)), [steps]);
  const rings = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { rings.current?.children.forEach((r, k) => { r.children[0].rotation.z = clock.elapsedTime * (0.2 + k * 0.05) * (k % 2 ? -1 : 1); }); });
  return (
    <group position={STOPS[4]} rotation={facing(B4.dir)}>
      <group ref={rings}>
        {steps.map((s, k) => (
          <group key={s.step} position={[0, 0.2 + k * 0.35, -3.5 - k * 3.6]}>
            <mesh><torusGeometry args={[2.5 - k * 0.12, 0.07, 8, 6 + k * 2]} /><meshBasicMaterial color={new THREE.Color().setHSL(0.36 - k * 0.04, 1, 0.6).multiplyScalar(2.2)} toneMapped={false} /></mesh>
            <mesh><torusGeometry args={[2.72 - k * 0.12, 0.02, 6, 64]} /><meshBasicMaterial color="#e0ffcf" toneMapped={false} /></mesh>
            <sprite position={[-3.6 - k * 1.1, 2.6 - k * 1.7, 0]} scale={[3.2, 1.2, 1]}><spriteMaterial map={labels[k]} transparent depthWrite={false} toneMapped={false} /></sprite>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Contact: the light above the crown. */
function CrownWorld() {
  const glow = useMemo(() => glowTexture(), []);
  const ring = useRef<THREE.Mesh>(null);
  const orb = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  useFrame(({ clock }) => {
    if (ring.current) ring.current.rotation.set(1.2 + Math.sin(clock.elapsedTime * 0.3) * 0.2, clock.elapsedTime * 0.25, 0);
    orb.current?.color.copy(SHARED.uHot.value).multiplyScalar(2.4);
    halo.current?.color.copy(SHARED.uBase.value);
  });
  return (
    <group position={[0, 32.5, 0]}>
      <mesh><sphereGeometry args={[2, 48, 32]} /><meshBasicMaterial ref={orb} toneMapped={false} /></mesh>
      <mesh ref={ring}><torusGeometry args={[3.6, 0.05, 8, 128]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
      <sprite scale={22}><spriteMaterial ref={halo} map={glow} transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    </group>
  );
}

/* ─────────────── the keeper of the tree ─────────────── */
/** Put a square photo in /public and set its path here (for example "/face.jpg") to give the keeper your face. */
const FACE_PHOTO: string | null = null;

const CLOAK = new THREE.MeshStandardMaterial({ color: "#1f7a44", roughness: 0.7 });
const CLOAK_DARK = new THREE.MeshStandardMaterial({ color: "#124a2a", roughness: 0.85 });
const GOLD = new THREE.MeshStandardMaterial({ color: "#d0a94e", roughness: 0.32, metalness: 0.85 });
const STONE = new THREE.MeshStandardMaterial({ color: "#2c4438", roughness: 0.9, flatShading: true });
const RUNE = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.4, 0.8), toneMapped: false });
type P3 = [number, number, number];

function Bone({ a, b, r, material }: { a: P3; b: P3; r: number; material: THREE.Material }) {
  const A = V(...a), d = V(...b).sub(A), len = d.length();
  return (
    <mesh position={A.addScaledVector(d, 0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())} material={material}>
      <capsuleGeometry args={[r, len, 4, 10]} />
    </mesh>
  );
}
function facePlaceholder(initials: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 110, 10, 128, 128, 128);
  g.addColorStop(0, "#1f5a37"); g.addColorStop(1, "#06140c");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.fillStyle = "#f2e2a0"; x.font = "700 96px Manrope, system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(initials, 128, 136);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** An original seated figure: robe, gold shoulders, a halo, and a portrait disc where a face photo can go. */
function Keeper() {
  const face = useMemo(() => {
    if (!FACE_PHOTO) return facePlaceholder(siteData.name.split(" ").map((w) => w[0]).join(""));
    const t = new THREE.TextureLoader().load(FACE_PHOTO);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (body.current) body.current.scale.y = 1 + Math.sin(t * 1.1) * 0.008; // breathing
    if (head.current) head.current.rotation.set(-sim.pointer.y * 0.12, sim.pointer.x * 0.3 + Math.sin(t * 0.4) * 0.05, 0);
    if (halo.current) halo.current.rotation.z = t * 0.2;
  });
  return (
    <group position={KEEPER}>
      {/* dais and throne */}
      <mesh position={[0, -0.3, 0.6]} material={STONE}><cylinderGeometry args={[5.2, 5.8, 0.6, 10]} /></mesh>
      <mesh position={[0, 0.17, 0.3]} material={STONE}><cylinderGeometry args={[3.7, 4.1, 0.36, 10]} /></mesh>
      <mesh position={[0, 0.9, 0]} material={STONE}><boxGeometry args={[3.1, 1.1, 2.4]} /></mesh>
      <mesh position={[0, 3.6, -1.25]} material={STONE}><boxGeometry args={[3.1, 5.4, 0.55]} /></mesh>
      <mesh position={[0, 7, -1.25]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.28]} material={STONE}><coneGeometry args={[2.2, 2.2, 4]} /></mesh>
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <mesh position={[sx * 1.55, 1.9, 0.1]} material={STONE}><boxGeometry args={[0.6, 0.9, 2.4]} /></mesh>
          <mesh position={[sx * 1.75, 4.2, -1.25]} material={STONE}><boxGeometry args={[0.5, 7.4, 0.7]} /></mesh>
          <mesh position={[sx * 1.75, 8.3, -1.25]} material={STONE}><coneGeometry args={[0.38, 0.9, 4]} /></mesh>
          <mesh position={[sx * 1.02, 3.9, -0.96]} material={RUNE}><boxGeometry args={[0.05, 4.4, 0.02]} /></mesh>
          <mesh position={[sx * 1.55, 2.36, 0.1]} material={RUNE}><boxGeometry args={[0.05, 0.02, 2]} /></mesh>
        </group>
      ))}
      <mesh position={[0, 5.9, -0.96]} material={RUNE}><torusGeometry args={[0.55, 0.03, 6, 6]} /></mesh>

      {/* the figure */}
      <group ref={body}>
        <mesh position={[0, 2.4, 0]} material={CLOAK}><cylinderGeometry args={[0.72, 0.62, 1.8, 14]} /></mesh>
        <mesh position={[0, 2.85, 0.6]} rotation={[-0.08, 0, 0]} material={GOLD}><boxGeometry args={[0.85, 0.62, 0.16]} /></mesh>
        <mesh position={[0, 2.25, 0.6]} material={GOLD}><boxGeometry args={[0.3, 0.5, 0.12]} /></mesh>
        <mesh position={[0, 1.62, 0.25]} material={GOLD}><boxGeometry args={[1.5, 0.2, 1.2]} /></mesh>
        {[-1, 1].map((sx) => (
          <group key={sx}>
            <mesh position={[sx * 0.95, 3.18, 0]} scale={[1.15, 0.8, 1]} material={GOLD}><sphereGeometry args={[0.42, 16, 12]} /></mesh>
            <Bone a={[sx * 0.98, 3.05, 0]} b={[sx * 1.5, 2.62, 0.15]} r={0.21} material={CLOAK} />
            <Bone a={[sx * 1.5, 2.62, 0.15]} b={[sx * 1.55, 2.58, 1]} r={0.18} material={CLOAK} />
            <mesh position={[sx * 1.55, 2.6, 0.7]} material={GOLD}><cylinderGeometry args={[0.22, 0.22, 0.34, 10]} /></mesh>
            <mesh position={HANDS[sx < 0 ? 0 : 1]} material={GOLD}><sphereGeometry args={[0.23, 12, 10]} /></mesh>
            <Bone a={[sx * 0.45, 1.75, 0.1]} b={[sx * 0.5, 1.75, 1.25]} r={0.3} material={CLOAK_DARK} />
            <Bone a={[sx * 0.5, 1.6, 1.4]} b={[sx * 0.5, 0.7, 1.5]} r={0.24} material={CLOAK_DARK} />
            <mesh position={[sx * 0.5, 0.52, 1.7]} material={GOLD}><boxGeometry args={[0.52, 0.34, 0.95]} /></mesh>
            {/* coat tails */}
            <mesh position={[sx * 0.95, 1.2, 0.75]} rotation={[0, 0, sx * -0.12]} material={CLOAK}><boxGeometry args={[0.14, 1.9, 1.5]} /></mesh>
          </group>
        ))}
        <mesh position={[0, 0.95, 1.22]} rotation={[0.12, 0, 0]} material={CLOAK}><boxGeometry args={[0.5, 1.3, 0.08]} /></mesh>
        <mesh position={[0, 3.42, 0]} material={CLOAK_DARK}><cylinderGeometry args={[0.2, 0.26, 0.3, 10]} /></mesh>
        <group ref={head} position={[0, 3.98, 0.04]}>
          <mesh scale={[0.95, 1.05, 0.95]} material={CLOAK_DARK}><sphereGeometry args={[0.46, 24, 18]} /></mesh>
          <mesh rotation={[-0.75, 0, 0]} material={CLOAK}><sphereGeometry args={[0.56, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.6]} /></mesh>
          <mesh position={[0, -0.02, 0.47]}><circleGeometry args={[0.34, 40]} /><meshBasicMaterial map={face} toneMapped={false} /></mesh>
          <mesh position={[0, -0.02, 0.47]} material={GOLD}><torusGeometry args={[0.36, 0.035, 8, 40]} /></mesh>
        </group>
        <mesh ref={halo} position={[0, 4.15, -0.5]}><torusGeometry args={[1, 0.035, 8, 7]} /><meshBasicMaterial color={[2.6, 2.1, 0.8]} toneMapped={false} /></mesh>
      </group>
      <pointLight position={[0, 6, 5]} intensity={160} distance={24} color="#d4ffcc" />
      <pointLight position={[3, 3, 7]} intensity={110} distance={18} color="#fff2cf" />
    </group>
  );
}

/* ─────────────── sky, dust, leaves ─────────────── */
const BACK_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`;
const BACK_FRAG = `varying vec2 vUv; uniform float uTime, aspect, p; uniform vec3 uBase;
float hash(vec2 p){ vec3 h = fract(p.xyx * vec3(.1031, .1030, .0973)); h += dot(h, h.yzx + 33.33); return fract((h.x + h.y) * h.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
void main(){
  vec2 q = (vUv - .5) * vec2(aspect, 1.);
  vec2 w = q * 1.4 + vec2(p * .15, -uTime * .02 - p * .25);                 // smoke that drifts upward and curls
  float a = noise(w * 1.3), b = noise(w * 2.1 + 4. * a + uTime * .03);
  float n = .6 * noise(w * 1.8 + 2.5 * vec2(a, b)) + .4 * noise(w * 4. + 3. * b);
  vec3 c = mix(vec3(.002, .008, .004), uBase * .17, smoothstep(.32, .85, n));
  c += uBase * .07 * exp(-dot(q, q) * 1.6);
  gl_FragColor = vec4(c, 1.);
}`;
const BACK_UNIFORMS = { uTime: SHARED.uTime, uBase: SHARED.uBase, aspect: { value: 1 }, p: { value: 0 } };
const DUST = (() => { const a = new Float32Array(1800 * 3); for (let i = 0; i < 1800; i++) { a[i * 3] = (rnd(i, 51) - 0.5) * 110; a[i * 3 + 1] = (rnd(i, 52) - 0.5) * 80 + 4; a[i * 3 + 2] = (rnd(i, 53) - 0.5) * 110; } return a; })();
const STARS = (() => { const a = new Float32Array(2400 * 3); for (let i = 0; i < 2400; i++) { const z = rnd(i, 61) * 2 - 1, th = rnd(i, 62) * 6.283, r = Math.sqrt(1 - z * z) * 300; a[i * 3] = r * Math.cos(th); a[i * 3 + 1] = z * 300; a[i * 3 + 2] = r * Math.sin(th); } return a; })();

function Atmosphere() {
  const glow = useMemo(() => glowTexture(), []);
  const leafMat = useRef<THREE.PointsMaterial>(null);
  const dust = useRef<THREE.Points>(null);
  const mist = useRef<THREE.Group>(null);
  useFrame(({ size, clock }) => {
    BACK_UNIFORMS.aspect.value = size.width / size.height;
    BACK_UNIFORMS.p.value = journey(sim.p);
    const g = 1 - Math.pow(1 - sim.grow, 2.2);
    if (leafMat.current) leafMat.current.opacity = smooth(g, 0.7, 1) * (0.8 + 0.15 * Math.sin(clock.elapsedTime * 1.7));
    if (dust.current) dust.current.rotation.y = clock.elapsedTime * 0.006;
    mist.current?.children.forEach((s) => { const m = (s as THREE.Sprite).material; m.color.copy(SHARED.uBase.value); m.opacity = 0.2 * g; });
  });
  return (
    <>
      <mesh frustumCulled={false} renderOrder={-10}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial uniforms={BACK_UNIFORMS} vertexShader={BACK_VERT} fragmentShader={BACK_FRAG} depthTest={false} depthWrite={false} />
      </mesh>
      <points frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[STARS, 3]} /></bufferGeometry>
        <pointsMaterial size={1.4} sizeAttenuation={false} color="#cfd6e6" transparent opacity={0.55} depthWrite={false} fog={false} />
      </points>
      <points ref={dust} frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[DUST, 3]} /></bufferGeometry>
        <pointsMaterial size={0.14} map={glow} color="#e6ffd0" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </points>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[LEAF_POS, 3]} />
          <bufferAttribute attach="attributes-color" args={[LEAF_COL, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={leafMat} size={0.5} map={glow} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
      </points>
      {/* light pooled in the roots and where each branch leaves the trunk */}
      <group ref={mist}>
        {[V(0, -22, 0), V(0, -8, 0), V(0, 22, 0), ...BRANCH.map((b) => V(0, b.y, 0))].map((c, i) => (
          <sprite key={i} position={c} scale={i === 0 ? 46 : i < 3 ? 16 : 9}><spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite>
        ))}
      </group>
    </>
  );
}

export default function Multiverse() {
  return (
    <Canvas
      className="scene"
      dpr={[1, 1.75]}
      camera={{ fov: 42, near: 0.1, far: 700, position: [0, -15, 30] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ position: "fixed", inset: 0, zIndex: 0 }}
    >
      <color attach="background" args={["#010503"]} />
      <fogExp2 attach="fog" args={["#010503", 0.009]} />
      <hemisphereLight args={["#b8ffcf", "#0c1a10", 1]} />
      <directionalLight position={[12, 24, 14]} intensity={1.8} color="#fff1e6" />
      <Suspense fallback={null}>
        <Atmosphere />
        <primitive object={TREE} />
        {SHOOTS.map((s, i) => <primitive key={i} object={s.mesh} />)}
        <Keeper />
        <AboutWorld />
        <SkillsWorld />
        <WorkWorld />
        <ProcessWorld />
        <CrownWorld />
        <Journey />
        <EffectComposer multisampling={0}>
          <Bloom luminanceThreshold={0.9} mipmapBlur intensity={1.15} radius={0.8} />
          <Vignette eskil={false} offset={0.2} darkness={0.8} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}
