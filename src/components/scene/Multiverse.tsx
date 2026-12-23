"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useStage } from "@/components/Stage";
import { siteData } from "@/lib/data";
import { smooth, stage } from "@/lib/timeline";
import { glowTexture, projectTexture } from "./textures";

/*
 * The world tree. Hundreds of glowing strands (timelines) rise from the roots, twist together
 * through the trunk and split into branches. Each branch is a chapter:
 *   0 intro   the whole tree            3 work     a fan of six twigs, one per project
 *   1 about   2 skills   4 process      5 contact  the crown, seen from above
 * Scroll flies the camera from branch to branch. Clicking the tree starts a new timeline
 * that grows out of the nearest strand and fades away again.
 */

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const PROJECTS = siteData.projects.length;

/* ─────────────── tree layout ─────────────── */
const TRUNK = [V(0, -17, 0), V(0.5, -11, 0.3), V(-0.4, -6, -0.2), V(0.2, -2, 0.2), V(0, 2, 0), V(-0.2, 6, 0.1)];
const BRANCHES = [
  { id: 1, az: -75, from: 3, len: 11, rise: 3, forks: 3 },
  { id: 2, az: 70, from: 4, len: 12, rise: 5, forks: 3 },
  { id: 3, az: 152, from: 5, len: 13, rise: 3, forks: PROJECTS },
  { id: 4, az: -140, from: 4, len: 12, rise: 6, forks: 3 },
];
const HUES = [0, 0.95, -0.85, 0.5, -0.45, 0.18]; // each universe leans a different colour
const SEG = 96;

type Leaf = { branch: number; curve: THREE.CatmullRomCurve3; tb: number; tip: THREE.Vector3; hue: number };
const dirOf = (az: number) => V(Math.sin((az * Math.PI) / 180), 0, Math.cos((az * Math.PI) / 180));
const DIR = [V(0, 0, 1), ...BRANCHES.map((b) => dirOf(b.az)), V(0, 1, 0)];

const LEAVES: Leaf[] = [];
for (const b of BRANCHES) {
  const dir = dirOf(b.az), side = dir.clone().cross(UP);
  const base = TRUNK[b.from - 1];
  const p1 = base.clone().addScaledVector(dir, 2.2).addScaledVector(UP, 1.6);
  const p2 = base.clone().addScaledVector(dir, b.len * 0.55).addScaledVector(UP, b.rise * 0.5 + 1.6);
  for (let f = 0; f < b.forks; f++) {
    const k = f - (b.forks - 1) / 2;
    const tip = b.id === 3
      ? p2.clone().addScaledVector(dir, 5.5).addScaledVector(side, k * 5.6).addScaledVector(UP, Math.sin(f * 1.7) * 0.9 + 1)
      : p2.clone().addScaledVector(dir, b.len * 0.45).addScaledVector(side, k * 3.4).addScaledVector(UP, b.rise * 0.5 + (f % 2) * 1.6);
    const pts = [...TRUNK.slice(0, b.from), p1, p2, tip];
    LEAVES.push({ branch: b.id, curve: new THREE.CatmullRomCurve3(pts, false, "centripetal"), tb: (b.from - 1) / (pts.length - 1), tip, hue: HUES[b.id] + (rnd(f, b.id) - 0.5) * 0.3 });
  }
}
for (let f = 0; f < 5; f++) { // the crown
  const d = dirOf(f * 72 + 20), base = TRUNK[TRUNK.length - 1];
  const tip = base.clone().addScaledVector(UP, 5 + (f % 2) * 1.4).addScaledVector(d, 5.2);
  const pts = [...TRUNK, base.clone().addScaledVector(UP, 2.4).addScaledVector(d, 1.1), tip];
  LEAVES.push({ branch: 5, curve: new THREE.CatmullRomCurve3(pts, false, "centripetal"), tb: (TRUNK.length - 1) / (pts.length - 1), tip, hue: HUES[5] + (rnd(f, 9) - 0.5) * 0.5 });
}
const tipsOf = (id: number) => LEAVES.filter((l) => l.branch === id).map((l) => l.tip);
const centre = (pts: THREE.Vector3[]) => pts.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / pts.length);
const WORK_TIPS = tipsOf(3);
const WORK_CURVE = new THREE.CatmullRomCurve3(WORK_TIPS, false, "centripetal");

/* ─────────────── strands ─────────────── */
const SAMPLES: THREE.Vector3[] = []; // points on every limb, for click-to-branch
const TIP_POINTS: number[] = [];

function buildTree() {
  const pos: number[] = [], aT: number[] = [], aSeed: number[] = [], aHue: number[] = [], aMix: number[] = [], aBranch: number[] = [];
  const T = V(0, 0, 0), N = V(0, 0, 0), B = V(0, 0, 0), P = V(0, 0, 0), prev = V(0, 0, 0);
  LEAVES.forEach((leaf, li) => {
    const centres: THREE.Vector3[] = [], normals: THREE.Vector3[] = [], binormals: THREE.Vector3[] = [];
    N.set(1, 0, 0);
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      centres.push(leaf.curve.getPoint(t));
      leaf.curve.getTangent(t, T);
      N.addScaledVector(T, -N.dot(T)).normalize(); // parallel transport keeps the bundle from flipping
      normals.push(N.clone());
      binormals.push(B.crossVectors(T, N).normalize().clone());
      if (i % 4 === 0 && t > 0.12) SAMPLES.push(centres[i]);
    }
    const strands = leaf.branch === 3 ? 22 : 28;
    for (let s = 0; s < strands; s++) {
      const id = li * 97 + s, seed = rnd(id, 1), spread = Math.sqrt(rnd(id, 2)), theta0 = rnd(id, 3) * Math.PI * 2;
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG, c = centres[i];
        const root = 1 - smooth(c.y, -17, -10.5);
        const limb = smooth(t, leaf.tb, leaf.tb + 0.12);
        const flare = smooth(t, 0.84, 1);
        const radius = (0.62 - 0.36 * limb + 5.2 * root * root + (leaf.branch === 3 ? 0.9 : 1.5) * flare * flare) * spread;
        const theta = theta0 + t * 7 + 0.5 * Math.sin(t * 19 + seed * 9);
        P.copy(c).addScaledVector(normals[i], Math.cos(theta) * radius).addScaledVector(binormals[i], Math.sin(theta) * radius);
        P.x += 0.06 * Math.sin(t * 31 + seed * 40); P.y += 0.05 * Math.cos(t * 27 + seed * 17);
        if (i > 0) {
          pos.push(prev.x, prev.y, prev.z, P.x, P.y, P.z);
          const t0 = (i - 1) / SEG;
          aT.push(t0, t); aSeed.push(seed, seed); aHue.push(leaf.hue, leaf.hue); aBranch.push(leaf.branch, leaf.branch);
          aMix.push(smooth(t0, leaf.tb, leaf.tb + 0.25), smooth(t, leaf.tb, leaf.tb + 0.25));
        }
        prev.copy(P);
      }
      TIP_POINTS.push(P.x, P.y, P.z);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aT", new THREE.Float32BufferAttribute(aT, 1));
  g.setAttribute("aSeed", new THREE.Float32BufferAttribute(aSeed, 1));
  g.setAttribute("aHue", new THREE.Float32BufferAttribute(aHue, 1));
  g.setAttribute("aMix", new THREE.Float32BufferAttribute(aMix, 1));
  g.setAttribute("aBranch", new THREE.Float32BufferAttribute(aBranch, 1));
  return g;
}

const STRAND_VERT = `attribute float aT, aSeed, aHue, aMix, aBranch;
uniform float uTime, uGrow, uFocus, uDim, uAlpha;
uniform vec3 uBase, uHot;
varying float vI; varying vec3 vC;
vec3 hue(vec3 c, float a){ const vec3 k = vec3(.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1. - ca); }
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  float pulse = pow(.5 + .5 * sin(aT * 26. - uTime * 1.4 + aSeed * 6.283), 14.);   // light travelling up each timeline
  float slow = .5 + .5 * sin(aT * 5. + uTime * .3 + aSeed * 20.);
  float focus = 1. - clamp(abs(aBranch - uFocus), 0., 1.);
  float lit = mix(1., mix(.3, 2., focus), uDim * aMix);                             // the chapter you are in glows, the rest rest
  float grown = 1. - smoothstep(uGrow - .06, uGrow, aT);
  float head = exp(-abs(aT - uGrow) * 40.) * step(uGrow, 1.);
  float fog = exp(-length(mv.xyz) * .011);
  vI = ((.4 + .25 * slow + 2.6 * pulse + 1.3 * smoothstep(.9, 1., aT)) * lit * (.55 + .45 * aMix) * grown + head * 3.) * fog * uAlpha;
  vC = max(hue(mix(uBase, uHot, .2 + .6 * pulse), aHue * aMix * 1.3), 0.);
}`;
const STRAND_FRAG = `varying float vI; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * vI, 1.); }`;

const SHARED = { uTime: { value: 0 }, uBase: { value: new THREE.Color("#ff3e28") }, uHot: { value: new THREE.Color("#ffd9c8") } };
const strandMaterial = () => new THREE.ShaderMaterial({
  uniforms: { ...SHARED, uGrow: { value: 0 }, uFocus: { value: 0 }, uDim: { value: 0 }, uAlpha: { value: 1 } },
  vertexShader: STRAND_VERT, fragmentShader: STRAND_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
});
const TREE_GEO = buildTree();
const TREE_MAT = strandMaterial();
const TREE = new THREE.LineSegments(TREE_GEO, TREE_MAT);
TREE.frustumCulled = false;

/* ─────────────── new timelines, started by a click ─────────────── */
const NS = 18, NSEG = 40;
const SHOOTS = Array.from({ length: 6 }, () => {
  const g = new THREE.BufferGeometry();
  const n = NS * NSEG * 2;
  g.setAttribute("position", new THREE.Float32BufferAttribute(n * 3, 3));
  for (const a of ["aT", "aSeed", "aHue", "aMix", "aBranch"]) g.setAttribute(a, new THREE.Float32BufferAttribute(n, 1));
  const mesh = new THREE.LineSegments(g, strandMaterial());
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { mesh, born: -100 };
});
let nextShoot = 0;

function sprout(from: THREE.Vector3, time: number) {
  const s = SHOOTS[nextShoot++ % SHOOTS.length];
  const k = nextShoot * 7.3;
  const out = V(from.x, 0, from.z);
  if (out.lengthSq() < 0.05) out.set(rnd(k, 1) - 0.5, 0, rnd(k, 2) - 0.5);
  const d = out.normalize().multiplyScalar(0.8).addScaledVector(UP, 0.55).add(V(rnd(k, 3) - 0.5, rnd(k, 4) - 0.5, rnd(k, 5) - 0.5)).normalize();
  const jitter = (j: number, a: number) => V(rnd(k, j) - 0.5, rnd(k, j + 1) - 0.5, rnd(k, j + 2) - 0.5).multiplyScalar(a);
  const curve = new THREE.CatmullRomCurve3([from.clone(), from.clone().addScaledVector(d, 1.6), from.clone().addScaledVector(d, 3.4).add(jitter(6, 1.4)), from.clone().addScaledVector(d, 5.4).add(jitter(9, 2.2))], false, "centripetal");
  const g = s.mesh.geometry, pos = g.attributes.position.array as Float32Array;
  const hue = (rnd(k, 12) - 0.5) * 2.4, T = V(0, 0, 0), N = V(0, 0, 0), B = V(0, 0, 0), P = V(0, 0, 0), prev = V(0, 0, 0);
  let o = 0;
  for (let st = 0; st < NS; st++) {
    const seed = rnd(k + st, 13), spread = Math.sqrt(rnd(k + st, 14)), theta0 = rnd(k + st, 15) * 6.283;
    for (let i = 0; i <= NSEG; i++) {
      const t = i / NSEG;
      curve.getPoint(t, P); curve.getTangent(t, T);
      N.set(0.3, 1, 0.2).addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
      const r = (0.05 + 0.14 * t + 0.9 * smooth(t, 0.7, 1) ** 2) * spread, th = theta0 + t * 6;
      P.addScaledVector(N, Math.cos(th) * r).addScaledVector(B, Math.sin(th) * r);
      if (i > 0) {
        pos.set([prev.x, prev.y, prev.z, P.x, P.y, P.z], o * 3);
        for (const [name, a, b] of [["aT", (i - 1) / NSEG, t], ["aSeed", seed, seed], ["aHue", hue, hue], ["aMix", 1, 1], ["aBranch", -9, -9]] as const) {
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

/* ─────────────── camera journey ─────────────── */
const focusOf = (id: number) => centre(tipsOf(id));
const viewOf = (id: number, out: number, up: number, sideways: number) => {
  const d = DIR[id], f = focusOf(id);
  return { cam: f.clone().addScaledVector(d, out).addScaledVector(UP, up).addScaledVector(d.clone().cross(UP), sideways), look: f.clone().addScaledVector(d, -1.5) };
};
const VIEWS = [
  { cam: V(0, -3, 46), look: V(0, -3, 0) },
  viewOf(1, 8, 1.4, 3),
  viewOf(2, 8, 1, -3),
  { cam: WORK_TIPS[0].clone().addScaledVector(DIR[3], 6.6), look: WORK_TIPS[0].clone() },
  viewOf(4, 8.5, 1.6, -4),
  { cam: V(8, 37, 17), look: V(0, 3, 0) },
];
const CAM_PATH = new THREE.CatmullRomCurve3(VIEWS.map((v) => v.cam), false, "catmullrom", 0.5);
const LOOK_PATH = new THREE.CatmullRomCurve3(VIEWS.map((v) => v.look), false, "catmullrom", 0.5);

// Projects scroll by while the scene is between 2.7 and 3.25, so the work view holds for that whole stretch.
const journey = (p: number) => (p <= 2 ? p : p < 2.68 ? 2 + smooth(p, 2, 2.68) : p <= 3.25 ? 3 : p < 4 ? 3 + smooth(p, 3.25, 4) : p);
const sim = { p: 0, slide: 0, grow: 0, time: 0, pointer: new THREE.Vector2(), camera: null as THREE.Camera | null };
const pos = V(0, 0, 0), look = V(0, 0, 0), shift = V(0, 0, 0);
const ray = new THREE.Raycaster();

function Rig() {
  const { palette } = useStage();
  useEffect(() => {
    SHARED.uBase.value.set(palette.accent);
    SHARED.uHot.value.set(palette.highlight).lerp(new THREE.Color("#ffffff"), 0.45);
  }, [palette]);
  useEffect(() => {
    const onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") sim.pointer.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2); };
    const onClick = (e: MouseEvent) => {
      if (!sim.camera || !stage.entered || (e.target as HTMLElement).closest?.("a,button,input,textarea,header,dialog,#chapters,#player,.chat-panel")) return;
      ray.setFromCamera(new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2), sim.camera);
      const o = ray.ray.origin, d = ray.ray.direction;
      let best: THREE.Vector3 | null = null, near = 36;
      for (const s of SAMPLES) {
        const vx = s.x - o.x, vy = s.y - o.y, vz = s.z - o.z, along = vx * d.x + vy * d.y + vz * d.z;
        if (along < 1) continue;
        const off = vx * vx + vy * vy + vz * vz - along * along;
        if (off < near) { near = off; best = s; }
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
    if (stage.entered) sim.grow = Math.min(1, sim.grow + dt / 3.4);
    const p = journey(sim.p), power = stage.flight?.power ?? 0;
    const u = TREE_MAT.uniforms;
    SHARED.uTime.value = t * (1 + power * 3);
    u.uGrow.value = (1 - Math.pow(1 - sim.grow, 2.2)) * 1.08;
    u.uFocus.value = p;
    u.uDim.value = smooth(p, 0.35, 0.9) * (1 - smooth(p, 4.2, 4.85));
    u.uAlpha.value = 1 + power;
    for (const s of SHOOTS) {
      const age = t - s.born;
      s.mesh.visible = age < 6.5;
      const su = (s.mesh.material as THREE.ShaderMaterial).uniforms;
      su.uGrow.value = smooth(age, 0, 1.2) * 1.08;
      su.uAlpha.value = 1.5 * (1 - smooth(age, 4, 6.5));
    }

    // fly along the path of chapter views; in Selected work, slide across the project twigs
    const w = size.width, h = size.height, portrait = w < h;
    CAM_PATH.getPoint(Math.min(1, Math.max(0, p / 5)), pos);
    LOOK_PATH.getPoint(Math.min(1, Math.max(0, p / 5)), look);
    const work = 1 - smooth(Math.abs(p - 3), 0, 1);
    WORK_CURVE.getPoint(Math.min(1, Math.max(0, sim.slide / (PROJECTS - 1))), shift).sub(WORK_TIPS[0]).multiplyScalar(work);
    pos.add(shift); look.add(shift);
    const far = portrait ? Math.min(2.1, 0.85 * (h / w)) : 1;
    pos.sub(look).multiplyScalar(far).add(look);
    pos.x += Math.sin(t * 0.21) * 0.25 + sim.pointer.x * 0.5;
    pos.y += Math.cos(t * 0.17) * 0.2 + sim.pointer.y * 0.3;
    camera.position.copy(pos);
    camera.lookAt(look);
    camera.rotateZ(0.015 * Math.sin(p * 2.3));
    // keep the subject clear of the text: right of centre on desktop, upper half on phones; centred for project screens
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(w, h, portrait ? 0 : -w * (0.05 + 0.1 * smooth(p, 0.1, 0.8)) * (1 - work) * (1 - smooth(p, 4.4, 5) * 0.4), h * (portrait ? 0.15 : 0.04 * work), w, h);
  });
  return null;
}

/* ─────────────── set dressing ─────────────── */
const BACK_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`;
const BACK_FRAG = `varying vec2 vUv; uniform float uTime, aspect, p; uniform vec3 uBase;
float hash(vec2 p){ vec3 h = fract(p.xyx * vec3(.1031, .1030, .0973)); h += dot(h, h.yzx + 33.33); return fract((h.x + h.y) * h.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
void main(){
  vec2 q = (vUv - .5) * vec2(aspect, 1.);
  float n = .55 * noise(q * 1.6 + vec2(p * .2, -p * .3)) + .3 * noise(q * 3.4 + uTime * .01) + .15 * noise(q * 7.);
  vec3 c = mix(vec3(.004, .005, .009), uBase * .09, smoothstep(.3, .9, n));
  c += uBase * .05 * exp(-dot(q, q) * 1.8);
  gl_FragColor = vec4(c, 1.);
}`;
const BACK_UNIFORMS = { uTime: SHARED.uTime, uBase: SHARED.uBase, aspect: { value: 1 }, p: { value: 0 } };

const DUST = (() => { const a = new Float32Array(1400 * 3); for (let i = 0; i < 1400; i++) { a[i * 3] = (rnd(i, 51) - 0.5) * 70; a[i * 3 + 1] = (rnd(i, 52) - 0.5) * 50; a[i * 3 + 2] = (rnd(i, 53) - 0.5) * 70; } return a; })();
const STARS = (() => { const a = new Float32Array(2200 * 3); for (let i = 0; i < 2200; i++) { const z = rnd(i, 61) * 2 - 1, th = rnd(i, 62) * 6.283, r = Math.sqrt(1 - z * z) * 190; a[i * 3] = r * Math.cos(th); a[i * 3 + 1] = z * 190; a[i * 3 + 2] = r * Math.sin(th); } return a; })();
const TIPS = new Float32Array(TIP_POINTS);

function Dressing() {
  const glow = useMemo(() => glowTexture(), []);
  const tips = useRef<THREE.PointsMaterial>(null);
  const dust = useRef<THREE.Points>(null);
  const halos = useRef<THREE.Group>(null);
  useFrame(({ size, clock }) => {
    BACK_UNIFORMS.aspect.value = size.width / size.height;
    BACK_UNIFORMS.p.value = journey(sim.p);
    const g = (1 - Math.pow(1 - sim.grow, 2.2));
    if (tips.current) { tips.current.color.copy(SHARED.uHot.value).multiplyScalar(1.6); tips.current.opacity = smooth(g, 0.85, 1) * (0.7 + 0.2 * Math.sin(clock.elapsedTime * 2)); }
    if (dust.current) dust.current.rotation.y = clock.elapsedTime * 0.008;
    halos.current?.children.forEach((s) => { const m = (s as THREE.Sprite).material; m.color.copy(SHARED.uBase.value); m.opacity = 0.22 * g; });
  });
  return (
    <>
      <mesh frustumCulled={false} renderOrder={-10}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial uniforms={BACK_UNIFORMS} vertexShader={BACK_VERT} fragmentShader={BACK_FRAG} depthTest={false} depthWrite={false} />
      </mesh>
      <points frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[STARS, 3]} /></bufferGeometry>
        <pointsMaterial size={1.4} sizeAttenuation={false} color="#cfd6e6" transparent opacity={0.55} depthWrite={false} />
      </points>
      <points ref={dust} frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[DUST, 3]} /></bufferGeometry>
        <pointsMaterial size={0.09} map={glow} color="#ffe6da" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <points frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[TIPS, 3]} /></bufferGeometry>
        <pointsMaterial ref={tips} size={0.22} map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
      {/* soft light where the trunk gathers and where each branch leaves it */}
      <group ref={halos}>
        {[V(0, -4, 0), V(0, 4, 0), ...BRANCHES.map((b) => TRUNK[b.from - 1])].map((c, i) => (
          <sprite key={i} position={c} scale={i < 2 ? 13 : 6}><spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
        ))}
      </group>
    </>
  );
}

/** One screen per project, hanging at the end of its own twig. */
function Screens() {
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
    const g = grp.current;
    if (!g) return;
    const show = smooth(sim.p, 2.3, 2.66) * (1 - smooth(sim.p, 3.27, 3.6));
    g.visible = show > 0.001;
    g.children.forEach((s, i) => {
      s.scale.setScalar(0.4 * show * (1 - 0.12 * Math.min(1, Math.abs(i - sim.slide))));
      s.position.copy(WORK_TIPS[i]).addScaledVector(DIR[3], 0.7);
      s.position.y += Math.sin(clock.elapsedTime * 0.6 + i) * 0.08;
    });
  });
  const facing = useMemo(() => new THREE.Euler(0, Math.atan2(DIR[3].x, DIR[3].z), 0), []);
  return (
    <group ref={grp} visible={false}>
      {items.map((p, i) => (
        <group key={p.slug} rotation={facing}>
          <mesh position={[0, 0, -0.12]}><boxGeometry args={[8.3, 4.8, 0.14]} /><meshBasicMaterial color="#07080b" /></mesh>
          <mesh><planeGeometry args={[8, 4.5]} /><meshBasicMaterial ref={(m) => { mats.current[i] = m; if (m && tex.current[i]) { m.map = tex.current[i]; m.needsUpdate = true; } }} color="#ffffff" toneMapped={false} /></mesh>
        </group>
      ))}
    </group>
  );
}

export default function Multiverse() {
  return (
    <Canvas
      className="scene"
      dpr={[1, 1.75]}
      camera={{ fov: 42, near: 0.1, far: 500, position: [0, -3, 46] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ position: "fixed", inset: 0, zIndex: 0 }}
    >
      <color attach="background" args={["#020204"]} />
      <Rig />
      <Suspense fallback={null}>
        <Dressing />
        <primitive object={TREE} />
        {SHOOTS.map((s, i) => <primitive key={i} object={s.mesh} />)}
        <Screens />
        <EffectComposer multisampling={0}>
          <Bloom luminanceThreshold={0.9} mipmapBlur intensity={1.25} radius={0.8} />
          <Vignette eskil={false} offset={0.2} darkness={0.8} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}
