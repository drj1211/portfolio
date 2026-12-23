"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, createPortal, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, useFBO } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useStage } from "@/components/Stage";
import { siteData } from "@/lib/data";
import { smooth, stage } from "@/lib/timeline";
import { glowTexture, projectTexture, terminalTexture } from "./textures";
import { buildExplorer } from "./explorer";

/*
 * Two layers, like the reference:
 *  - the main scene: a full-screen backdrop shader (space, sunset sea, underwater), the light
 *    cross, chrome blobs, the ribbon and the eclipse;
 *  - four small 3D "worlds" (terminal, doorway, project screens, astronaut) rendered to a
 *    texture with their own camera and blended in and out between chapters.
 * Everything is a pure function of scroll progress `p` (0..5), so scrubbing is exact.
 */

// deterministic pseudo-random so render stays pure
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const BUBBLES = (() => { const a = new Float32Array(240 * 3); for (let i = 0; i < 240; i++) { a[i * 3] = (rnd(i, 1) - 0.5) * 30; a[i * 3 + 1] = (rnd(i, 2) - 0.5) * 18; a[i * 3 + 2] = (rnd(i, 3) - 0.5) * 24; } return a; })();
const WATER = new THREE.Color(0.02, 0.075, 0.07);
const WHITE = new THREE.Color(1, 1, 1);
// the off-screen world layer (client-only module, so these singletons are safe)
const WORLD = new THREE.Scene();
const WORLD_CAM = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
const WORLD_FOG = new THREE.FogExp2(0x000000, 0);
WORLD.fog = WORLD_FOG;
const METEOR_MAT = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false });

/* ─────────────── shared state (no react re-renders per frame) ─────────────── */
const sim = {
  p: 0,
  slide: 0,
  entrance: 0,
  enterClock: 0,
  power: 0,
  time: 0,
  portrait: false,
  pointer: new THREE.Vector2(),
  hover: false,
  accent: new THREE.Color("#ff3e28"),
  highlight: new THREE.Color("#ff877a"),
  sky: new THREE.Color("#fe5527"),
  fog: new THREE.Color("#200806"),
};
const window_ = (x: number, a: number, b: number, c: number, d: number) => smooth(x, a, b) * (1 - smooth(x, c, d));
/** How much of the 3D world layer is blended in at progress p. */
const worldAmount = (p: number) => window_(p, 0.7, 0.925, 1.38, 1.56) + window_(p, 1.62, 1.91, 2.36, 2.49) + window_(p, 2.49, 2.69, 3.37, 3.61) + window_(p, 3.61, 3.81, 4.69, 4.91);

function Sync() {
  const { palette } = useStage();
  useEffect(() => {
    sim.accent.set(palette.accent);
    sim.highlight.set(palette.highlight);
    sim.sky.set(palette.sky);
    sim.fog.set(palette.fog);
  }, [palette]);
  useEffect(() => {
    const onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") { sim.hover = true; sim.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); } };
    const onLeave = () => { sim.hover = false; };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => { window.removeEventListener("pointermove", onMove); document.documentElement.removeEventListener("pointerleave", onLeave); };
  }, []);
  return null;
}

/* ─────────────── backdrop: space → sunset sea → underwater → sea → space ─────────────── */
const FULLSCREEN_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`;
const BACKDROP_FRAG = `
varying vec2 vUv;
uniform float time, p, depth, aspect, entrance, power, zoom, centre;
uniform vec2 span;
uniform vec3 accent, highlight, sky, deep, water;
float hash(vec2 p){ vec3 h = fract(p.xyx * vec3(.1031, .1030, .0973)); h += dot(h, h.yzx + 33.33); return fract((h.x + h.y) * h.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p){ return .52 * noise(p) + .28 * noise(p * 2.14 + time * .05) + .14 * noise(p * 4.5 - time * .06) + .06 * noise(p * 9.); }
void main(){
  vec2 q = (vUv - .5) * vec2(aspect, 1.);

  // deep space: slow nebula that drifts as you travel
  float neb = fbm(q * 1.7 + vec2(.3 * sin(p * .7), -p * .45));
  vec3 space = mix(vec3(.010, .004, .005), accent * .13, smoothstep(.25, .85, neb));
  space += accent * .07 * exp(-dot(q, q) * 2.2);
  vec2 g = q * 38. + vec2(0., p * 3.); vec2 id = floor(g); float h = hash(id);
  vec2 f = fract(g) - .5 - (vec2(hash(id + 7.), hash(id + 13.)) - .5) * .7;
  float star = step(.93, h) * smoothstep(.09, 0., length(f)) * (.6 + .4 * sin(time * 1.5 + h * 40.));
  space += star * vec3(1., .9, .85) * smoothstep(2.4, 2.8, p);

  // sunset over the sea; the horizon climbs out of frame as the camera dives
  float hor = .04 + depth * 1.5 - .1 * smoothstep(1.46, 1.95, p);
  vec2 sunP = vec2(.12 * aspect, hor + .035);
  float ds = length(q - sunP);
  vec3 zenith = mix(deep, accent * .35, .5);
  vec3 air = mix(sky, zenith, smoothstep(0., .55, q.y - hor));
  air *= .78 + .4 * fbm(vec2(q.x * 2., (q.y - hor) * 9.) + time * .01);
  air += highlight * exp(-ds * 5.) * .8 + vec3(1., .9, .8) * smoothstep(.034, .027, ds) * 2.6;
  float dz = max(.001, hor - q.y);
  vec2 w = vec2(q.x / dz, 1. / dz);
  float swell = fbm(vec2(w.x * .9, w.y * 1.6 + time * .35));
  float glitter = smoothstep(.5, .9, noise(vec2(w.x * 3., w.y * 6. + time * .9)));
  vec3 sea = mix(deep * .6, sky * .55, smoothstep(0., .9, swell) * exp(-dz * 2.2));
  sea += highlight * glitter * exp(-abs(q.x - sunP.x) * (3. + 10. * dz)) * exp(-dz * 1.5) * 1.3;
  vec3 col = mix(sea, air, smoothstep(-.002, .002, q.y - hor));

  // under the surface: the waterline sweeps up the screen
  vec3 under = mix(water * .35, water * 1.6, smoothstep(-.6, .7, q.y));
  float shaft = fbm(vec2((q.x + q.y * .25) * 5., time * .08));
  under += vec3(.1, .5, .42) * shaft * shaft * shaft * smoothstep(-.3, .6, q.y) * .5;
  float seam = -.9 + depth * 1.9 + .02 * sin(q.x * 5. + time * .8) + .008 * sin(q.x * 13. - time);
  col = mix(col, under, smoothstep(seam + .004, seam - .004, q.y));
  col += vec3(.6, .9, .9) * exp(-abs(q.y - seam) * 220.) * .6 * step(depth, .999);

  float surface = smoothstep(.1, .34, p) * (1. - smoothstep(2.38, 2.62, p));
  col = mix(space, col, surface);

  // comet flight: speed lines
  float ang = atan(q.y, q.x);
  float streak = noise(vec2(ang * 40., length(q) * 2. - time * 6.));
  col += highlight * power * smoothstep(.6, 1., streak) * smoothstep(.1, .7, length(q)) * .7;

  // The thread. One filament drawn in the backdrop: a cross at the start, then a single line whose
  // course is a function of scroll. It dims while a 3D world is up and returns at each crossing.
  vec2 fp = (vUv - .5) * span / zoom + vec2(0., centre / zoom);
  float leave = smoothstep(.08, .64, p);
  float finale = smoothstep(4.08, 4.97, p);
  float fr = length(fp);
  vec3 acc = pow(accent, vec3(1. / 2.2));
  vec3 ember = acc * acc;
  vec3 core = mix(acc, vec3(1.), .64);
  float sway = sin(8. * fp.y + time * .43 + p * 4.) * sin(4. * fp.y);
  float fx = fp.x - (.018 + .09 * leave) * sway;
  float fy = fp.y - .048 * sin(fp.x * 7.);
  float guide = .22 * sin(4.8 * fp.y + p * 3.2 + time * .2) + .11 * sin(9. * fp.y - p * 3.);
  guide = mix(guide, .19 + .085 * sin(7. * fp.y + time * .3), finale);
  fx = mix(fx, fp.x - guide, leave);
  float fd = min(abs(fx), length(vec2(max(abs(fp.x) - .36, 0.), fy)) + .65 * leave);
  fd = max(0., fd - .32 * fwidth(fd));
  float pulse = exp(-abs(fract(fp.y * .45 + time * .17 + p) - .5) * 38.);
  float crossings = smoothstep(1.37, 1.56, p) * (1. - smoothstep(1.72, 1.94, p))
    + smoothstep(2.33, 2.49, p) * (1. - smoothstep(2.5, 2.72, p))
    + smoothstep(3.36, 3.61, p) * (1. - smoothstep(3.63, 3.86, p));
  float fop = 1. - .99 * smoothstep(.71, .93, p) * (1. - smoothstep(4.42, 4.92, p)) * (1. - crossings);
  float fpow = (.92 + .08 * sin(time * 2.)) * (1. - .52 * leave + .64 * leave * pulse) * fop * (1. + power);
  vec3 light = fpow * ember * (.58 * exp(-fd * 36.) + 1.5 * exp(-fd * 165.));
  light += core * exp(-fd * 465.) * (1.9 - 1.1 * leave) * fop;
  light += (1. - leave) * (ember * exp(-fr * 10.) * 1.5 + core * exp(-fr * 52.) * 2.7 + ember * .45 * exp(-abs(fp.y) * 150. - abs(fp.x) * 3.));
  // the reference adds this in display space
  col = pow(pow(max(col, 0.), vec3(1. / 2.2)) + light * entrance, vec3(2.2));

  gl_FragColor = vec4(col * (.3 + .7 * entrance), 1.);
}`;

function Backdrop() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const args = useMemo(() => ({
    uniforms: {
      time: { value: 0 }, p: { value: 0 }, depth: { value: 0 }, aspect: { value: 1 }, entrance: { value: 0 }, power: { value: 0 }, zoom: { value: 1 }, centre: { value: 0 }, span: { value: new THREE.Vector2(1, 1) },
      accent: { value: new THREE.Color() }, highlight: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, water: { value: WATER.clone() },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: BACKDROP_FRAG,
  }), []);
  useFrame(({ clock, size }) => {
    const u = mat.current?.uniforms;
    if (!u) return;
    u.time.value = clock.elapsedTime;
    u.p.value = sim.p;
    u.depth.value = smooth(sim.p, 0.52, 0.86) - smooth(sim.p, 1.34, 1.82);
    u.aspect.value = size.width / size.height;
    u.entrance.value = sim.entrance;
    u.power.value = sim.power;
    // same framing as the reference's orthographic camera
    const unit = size.width < size.height ? size.width * 0.95 : size.height;
    u.span.value.set(size.width / unit, size.height / unit);
    u.centre.value = size.width < size.height ? (-0.15 * size.height) / unit : 0;
    u.zoom.value = 0.6 + sim.entrance * 0.4 + 0.52 * (smooth(sim.p, 0.02, 0.58) - smooth(sim.p, 0.38, 0.85));
    u.accent.value.copy(sim.accent);
    u.highlight.value.copy(sim.highlight);
    u.sky.value.lerp(sim.sky, 0.08);
    u.deep.value.lerp(sim.fog, 0.08);
  });
  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={mat} args={[args]} depthTest={false} depthWrite={false} />
    </mesh>
  );
}

/* ─────────────── the world layer, blended over the backdrop ─────────────── */
const COMPOSITE_FRAG = `
varying vec2 vUv;
uniform sampler2D image; uniform vec2 pixel; uniform float amount;
// chrome highlights can overflow the float buffer; one bad texel would flood the bloom pass
vec4 tap(vec2 uv){ vec4 t = texture2D(image, uv); if (any(isnan(t)) || any(isinf(t))) return vec4(0.); return clamp(t, 0., 6.); }
void main(){
  vec2 d = vUv - .5;
  float edge = smoothstep(.34, .78, length(d));
  vec2 off = pixel * (.32 + edge * .72 + 7. * (1. - amount));
  vec2 uv = vUv + d * dot(d, d) * .095 * (1. - amount);
  vec4 base = tap(uv);
  vec4 soft = tap(uv + off) + tap(uv - off) + tap(uv + vec2(off.x, -off.y)) + tap(uv + vec2(-off.x, off.y));
  vec4 c = mix(base, soft * .25, .09 + edge * .36 + .5 * (1. - amount));
  if (c.a < .002) discard;
  c.rgb *= 1. - .4 * edge;
  gl_FragColor = vec4(c.rgb * amount, c.a * amount);
}`;

function Composite({ target }: { target: THREE.WebGLRenderTarget }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const args = useMemo(() => ({
    uniforms: { image: { value: null as THREE.Texture | null }, pixel: { value: new THREE.Vector2() }, amount: { value: 0 } },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: COMPOSITE_FRAG,
  }), []);
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const u = mat.current?.uniforms;
    if (!u || !mesh.current) return;
    const amount = worldAmount(sim.p);
    mesh.current.visible = amount > 0;
    u.image.value = target.texture;
    u.pixel.value.set(1 / target.width, 1 / target.height);
    u.amount.value = amount;
  });
  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={-5}>
      <planeGeometry args={[2, 2]} />
      {/* premultiplied blend, but sorted with the opaque objects so the blobs and ribbon stay in front */}
      <shaderMaterial ref={mat} args={[args]} depthTest={false} depthWrite={false} blending={THREE.CustomBlending} blendSrc={THREE.OneFactor} blendDst={THREE.OneMinusSrcAlphaFactor} />
    </mesh>
  );
}

/* ─────────────── front layer: cross, chrome ring, drifting chrome, ribbon, eclipse ─────────────── */
/*
 * The eight chrome blobs. A ring around the cross on the intro; they fly out past the screen edges
 * as you leave, then settle at fixed spots down both sides, moving to new spots in every chapter.
 * They lean towards the pointer, and a click bursts one into droplets that gather back again.
 * Positions are in "screen units" (1 = viewport height), as in the reference.
 */
const BLOB_RADIUS = [0.084, 0.076, 0.09, 0.077, 0.092, 0.062, 0.076, 0.068];
// [x, y, radius] per blob for chapters 2..6, as fractions of the screen
const BLOB_SPOTS = [
  [[0.17, 0.16, 0.022], [0.07, 0.29, 0.046], [0.16, 0.38, 0.016], [0.055, 0.46, 0.025], [0.79, 0.19, 0.044], [0.83, 0.35, 0.016], [0.81, 0.58, 0.026], [0.85, 0.78, 0.038]],
  [[0.3, 0.17, 0.033], [0.21, 0.24, 0.013], [0.085, 0.35, 0.021], [0.17, 0.49, 0.042], [0.68, 0.15, 0.019], [0.78, 0.26, 0.039], [0.86, 0.46, 0.014], [0.78, 0.68, 0.03]],
  [[0.12, 0.14, 0.016], [0.064, 0.23, 0.029], [0.11, 0.38, 0.014], [0.049, 0.5, 0.022], [0.79, 0.19, 0.025], [0.83, 0.32, 0.011], [0.84, 0.61, 0.018], [0.79, 0.74, 0.033]],
  [[0.34, 0.13, 0.017], [0.17, 0.22, 0.039], [0.24, 0.36, 0.021], [0.07, 0.49, 0.014], [0.71, 0.14, 0.03], [0.85, 0.33, 0.016], [0.78, 0.55, 0.045], [0.68, 0.76, 0.016]],
  [[0.27, 0.19, 0.042], [0.13, 0.21, 0.014], [0.38, 0.26, 0.026], [0.35, 0.14, 0.016], [0.73, 0.23, 0.02], [0.81, 0.38, 0.042], [0.81, 0.59, 0.015], [0.72, 0.74, 0.029]],
];
const DROPS = 160; // droplets per blob
const DROP_DIRS = Array.from({ length: DROPS }, (_, t) => {
  const a = t * 2.399963, z = 1 - (2 * (t + 0.5)) / DROPS, r = Math.sqrt(1 - z * z);
  return new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), z);
});
const VIEW_H = 2 * 11 * Math.tan((21 * Math.PI) / 180); // world height the main camera sees at z = 0
const lerp = THREE.MathUtils.lerp;
const blobs = BLOB_RADIUS.map((radius) => ({ radius, hit: -10, pullX: 0, pullY: 0, x: 0, y: 0, size: 0 }));
const dummy = new THREE.Object3D();

// The reference's liquid-metal shader: the surface flexes with summed ripples (with exact normals),
// and reflects a virtual studio — bright sky, dark horizon, edge lights and the glowing thread.
const BLOB_VERT = `uniform float time, seed, shock;
varying vec3 surface, outward;
void ripple(vec3 n, vec3 wave, float phase, float amount, inout float r, inout vec3 grad){
  float a = dot(n, wave) + phase;
  r += amount * sin(a);
  grad += wave * (amount * cos(a));
}
void main(){
  vec3 n = normalize(position);
  #ifdef USE_INSTANCING
    vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.);
    outward = mat3(modelMatrix) * mat3(instanceMatrix) * n;
  #else
    float f = seed * 2.39996;
    float t = time * .62;
    float r = 1.;
    vec3 g = vec3(0.);
    ripple(n, vec3(2.6, .6, -1.4), t + f, .155, r, g);
    ripple(n, vec3(-1.4, 3.45, 1.3), -t * .8 + f * 2.3, .113, r, g);
    ripple(n, vec3(.4, -2.7, 3.5), t * 1.33 + f, .089, r, g);
    ripple(n, vec3(4.6, 2.1, -.9), t * .76 - f, .046, r, g);
    ripple(n, vec3(-1.3, 5.4, 2.), -t * 1.6 + f, .023, r, g);
    ripple(n, vec3(2., -2., 7.), time * 2. + f, .048 * shock, r, g);
    vec3 stretch = vec3(1.15 + .1 * sin(f), .88, .98);
    vec4 p = modelMatrix * vec4(n * r * stretch, 1.);
    outward = mat3(modelMatrix) * ((n * (r + dot(g, n)) - g) / stretch);
  #endif
  surface = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
const BLOB_FRAG = `uniform vec3 sky, zenith, accent, water, frame;
uniform vec2 sun;
uniform float shock, depthMix;
varying vec3 surface, outward;
float strip(float d, float size, float blur){ return 1. - smoothstep(size, size + blur, abs(d)); }
vec3 reflection(vec3 d){
  float h = d.y + .095 * sin(d.x * 5. + d.z * 2.5);
  vec3 cool = mix(vec3(.60, .72, .86), sky, .28);
  vec3 col = mix(vec3(.018, .023, .041) + zenith * .12, cool, smoothstep(.025, .53, h));
  col += mix(zenith, vec3(.56, .59, .63), .65) * exp(-abs(h + .4) * 5.);
  col += vec3(.7, .8, .92) * strip(h - .22, .012, .065);
  col += vec3(.86, .92, 1.) * strip(d.x + .25 * d.y + .65, .063, .048) * smoothstep(-.52, .16, d.z);
  col += vec3(.95, .94, .92) * strip(d.y + .25 * d.x - .71, .082, .065) * smoothstep(-.8, .3, -d.z);
  col += mix(sky, vec3(1.), .62) * strip(d.z + .81, .015, .042);
  vec3 sunRay = normalize(vec3(sun.x * 2., .28 + .8 * abs(sun.y), -.65));
  col += mix(sky, vec3(1.), .65) * pow(max(dot(d, sunRay), 0.), 52.) * 2.3;
  // the thread at the centre of the screen, mirrored in every blob
  vec3 source = normalize(vec3(-(surface.xy * frame.x + vec2(0., frame.y)), .025));
  float proximity = 1. - max(0., dot(d, source));
  col += accent * .78 * exp(-proximity * 5.5);
  col += mix(accent, vec3(1.), .55) * exp(-proximity * 74.) * 1.75;
  col += accent * strip(dot(d.xy, vec2(-source.y, source.x)), .012, .036) * smoothstep(.36, .85, dot(d, source));
  return col;
}
void main(){
  vec3 n = normalize(outward);
  vec3 ray = vec3(0., 0., -1.);
  float rim = pow(1. - clamp(n.z, 0., 1.), 3.);
  vec3 col = reflection(reflect(ray, n)) + rim * mix(vec3(.84, .92, 1.), accent, .18);
  col = mix(col, col * mix(water, vec3(.76, .96, 1.), .64) + water * (.12 + .4 * rim), depthMix);
  col = min(col + shock * .12, vec3(1.6));
  gl_FragColor = vec4(pow(col, vec3(2.2)), 1.); // authored in display space
}`;
const display = (c: THREE.Color, out: THREE.Color) => out.setRGB(Math.pow(c.r, 1 / 2.2), Math.pow(c.g, 1 / 2.2), Math.pow(c.b, 1 / 2.2));
const BLOB_SHARED = {
  time: { value: 0 }, depthMix: { value: 0 }, frame: { value: new THREE.Vector3(1, 0, 0) }, sun: { value: new THREE.Vector2(0.12, 0.035) },
  sky: { value: new THREE.Color() }, zenith: { value: new THREE.Color() }, accent: { value: new THREE.Color() }, water: { value: new THREE.Color(0.19, 0.42, 0.4) },
};
const blobMaterial = (seed: number) => new THREE.ShaderMaterial({ uniforms: { ...BLOB_SHARED, seed: { value: seed }, shock: { value: 0 } }, vertexShader: BLOB_VERT, fragmentShader: BLOB_FRAG });

function Chrome() {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const drops = useRef<THREE.InstancedMesh>(null);
  const dropGeo = useMemo(() => new THREE.SphereGeometry(1, 10, 8), []);
  const dropMat = useMemo(() => blobMaterial(0), []);
  const blobGeo = useMemo(() => new THREE.SphereGeometry(1, 96, 64), []);
  const mats = useMemo(() => blobs.map((_, e) => blobMaterial(e)), []);

  useEffect(() => {
    // click a blob: it bursts into droplets and re-forms
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest?.("a,button,header,dialog,input,textarea,#chapters,#player")) return;
      const unit = window.innerWidth < window.innerHeight ? window.innerWidth * 0.95 : window.innerHeight;
      const x = (e.clientX - window.innerWidth / 2) / unit;
      const y = (window.innerHeight / 2 - e.clientY) / unit + (window.innerWidth < window.innerHeight ? (-0.15 * window.innerHeight) / unit : 0);
      let best: (typeof blobs)[number] | null = null, near = Infinity;
      for (const b of blobs) {
        const d = Math.hypot(x - b.x, y - b.y);
        if (b.size > 0.001 && d < Math.max(b.size * 1.36, 0.047) && d < near) { best = b; near = d; }
      }
      if (best) best.hit = sim.time;
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);

  useFrame(({ clock, size }, dt) => {
    const t = clock.elapsedTime, p = sim.p;
    const w = size.width, h = size.height;
    const portrait = w < h;
    const unit = portrait ? w * 0.95 : h;
    const right = w / (2 * unit), top = (h * (portrait ? 0.35 : 0.5)) / unit, bottom = top - h / unit;
    const centre = (top + bottom) / 2;
    const K = VIEW_H / (h / unit);
    const ring = p <= 0.52;
    const leave = smooth(p, 0, 0.52);
    const fit = portrait ? Math.min(1, Math.max(0.68, 0.55 / (w / h))) : 0.81;
    const zoom = 0.6 + sim.entrance * 0.4 + 0.52 * (smooth(p, 0.02, 0.58) - smooth(p, 0.38, 0.85));
    // after the comet flight the blobs gather back out of droplets
    const since = stage.flight ? stage.flight.seconds - 2.35 : 10;
    const form = smooth(since, 0, 0.84);
    const shown = smooth(since, -0.01, 0.12) > 0;
    const px = sim.hover ? sim.pointer.x * right : 10;
    const py = sim.hover ? (sim.pointer.y * h) / (2 * unit) + centre : 10;
    const ease = 1 - Math.exp(-dt * 8);
    const inst = drops.current;
    BLOB_SHARED.time.value = t;
    BLOB_SHARED.depthMix.value = smooth(p, 0.52, 0.86) - smooth(p, 1.34, 1.82);
    BLOB_SHARED.frame.value.set(1 / K, centre, 0);
    display(sim.sky, BLOB_SHARED.sky.value);
    display(sim.fog, BLOB_SHARED.zenith.value);
    display(sim.accent, BLOB_SHARED.accent.value);
    let count = 0;

    blobs.forEach((b, e) => {
      const mesh = meshes.current[e];
      if (!mesh) return;
      const angle = (e * Math.PI) / 4 + t * 0.042 + 0.04 * Math.sin(t * 0.34 + e);
      const age = t - b.hit;
      const shock = smooth(age, 0, 0.19) * (1 - smooth(age, 0.36, 1.36));
      let x: number, y: number, k: number;
      if (ring) {
        const c = Math.cos(angle), s = Math.sin(angle);
        const edge = Math.min(right / Math.abs(c), (s >= 0 ? top : -bottom) / Math.abs(s));
        const r = (0.356 + 0.013 * Math.cos(t * 0.49 + e * 3)) * fit + (edge + 0.2) * leave;
        x = c * r; y = s * r; k = b.radius * fit * zoom;
      } else {
        const ch = Math.min(4, Math.max(1, Math.floor(p)));
        const m = smooth(p, ch, ch + 1);
        const from = BLOB_SPOTS[ch - 1][e], to = BLOB_SPOTS[ch][e];
        const side = e < 4 ? -1 : 1;
        const wob = t * 0.38 + e * 2.4 + p * 3;
        const sx = lerp(from[0], to[0], m), sy = lerp(from[1], to[1], m);
        const fx = portrait ? 0.5 + side * (0.46 - 0.38 * Math.min(sx, 1 - sx)) : sx;
        const fy = portrait ? 0.14 + (e % 4) * 0.105 + 0.14 * (sy - 0.15) : sy;
        const arrive = smooth(p, 0.52, 0.98);
        x = (lerp(0.5 + side * 0.61, fx, arrive) - 0.5) * 2 * right + 0.011 * Math.sin(wob);
        y = top - (fy + 0.12 * (1 - arrive) + 0.015 * Math.cos(wob)) * (top - bottom);
        k = lerp(from[2], to[2], m);
      }
      // lean towards the pointer
      const dx = px - x, dy = py - y;
      const pull = (1 - smooth(Math.hypot(dx, dy), 0.015, ring ? 0.29 : 0.16)) * 0.38 * (ring ? 1 - leave : 1);
      b.pullX += (pull * dx - b.pullX) * ease;
      b.pullY += (pull * dy - b.pullY) * ease;
      const grow = 1 - Math.pow(1 - form, 3);
      b.x = (x + b.pullX) * grow;
      b.y = (y + b.pullY) * grow;
      b.size = k * (1 - 0.92 * shock) * (0.03 + 0.97 * form);
      mesh.visible = shown && b.size > 0.0005;
      mesh.position.set(b.x * K, (b.y - centre) * K, 0.093 * Math.sin(e * 4) * K);
      mesh.scale.setScalar(b.size * K);
      mesh.rotation.set(e * 1.16 + t * 0.18, e * 0.9 + t * 0.24, angle + t * 0.12);
      mats[e].uniforms.shock.value = shock;

      // three satellites always; the full spray while bursting or re-forming
      if (!inst || !shown) return;
      const spray = Math.max(shock, 1 - form);
      const n = spray > 0.001 ? DROPS : 3;
      for (let i = 0; i < n; i++) {
        const dir = DROP_DIRS[(i * 31 + e * 13) % DROPS];
        const sat = i < 3;
        const r = sat ? 0.006 + (i / 2) * 0.006 : (0.0017 + (0.005 * ((i * 17) % 29)) / 29) * spray;
        const d = (sat ? k * (1.54 + 0.23 * Math.sin(t + e + i)) : 0) + spray * (0.09 + (0.18 * ((i * 11) % 23)) / 23);
        dummy.position.copy(mesh.position).addScaledVector(dir, d * K);
        dummy.position.y -= 0.048 * shock * shock * K;
        dummy.scale.setScalar((k / b.radius) * r * K);
        dummy.updateMatrix();
        inst.setMatrixAt(count++, dummy.matrix);
      }
    });
    if (inst) { inst.count = count; inst.instanceMatrix.needsUpdate = true; }
  });

  return (
    <>
      {blobs.map((_, e) => (
        <mesh key={e} ref={(el) => { meshes.current[e] = el; }} geometry={blobGeo} material={mats[e]} frustumCulled={false} />
      ))}
      <instancedMesh ref={drops} args={[dropGeo, dropMat, blobs.length * DROPS]} frustumCulled={false} />
    </>
  );
}

function Eclipse() {
  const grp = useRef<THREE.Group>(null);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const disc = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  const glow = useMemo(() => glowTexture(), []);
  useFrame(() => {
    const f = smooth(sim.p, 4.08, 4.62);
    const g = grp.current;
    if (!g) return;
    g.visible = f > 0.001;
    g.position.set(sim.portrait ? 1.08 : 2.48, (sim.portrait ? 2.36 : 0.9) - (1 - f) * 2.5, -6);
    g.scale.setScalar((sim.portrait ? 0.45 : 1) * (0.82 + 0.18 * f));
    if (ring.current) { ring.current.color.copy(sim.accent).multiplyScalar(5); ring.current.opacity = f; }
    if (disc.current) disc.current.opacity = f;
    if (halo.current) { halo.current.color.copy(sim.accent); halo.current.opacity = 0.45 * f; }
  });
  return (
    <group ref={grp}>
      <sprite scale={[12, 12, 1]} position={[0, 0, -0.2]}><spriteMaterial ref={halo} map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      <mesh><ringGeometry args={[3.35, 3.43, 128]} /><meshBasicMaterial ref={ring} transparent toneMapped={false} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0, 0.05]}><circleGeometry args={[3.32, 128]} /><meshBasicMaterial ref={disc} transparent color="#030101" /></mesh>
    </group>
  );
}

/** Streaks of light that fall while you rise from Process to Contact. */
function Meteors() {
  const grp = useRef<THREE.Group>(null);
  const items = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ x: (rnd(i, 21) - 0.5) * 24, z: -8 + rnd(i, 22) * 8, len: 1.2 + rnd(i, 23) * 3.4, speed: 5 + rnd(i, 24) * 7, off: rnd(i, 25) * 30 })), []);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useFrame(({ clock }) => {
    const g = grp.current;
    const mat = METEOR_MAT;
    if (!g) return;
    const w = window_(sim.p, 3.7, 4.15, 4.8, 4.98) + sim.power;
    g.visible = w > 0.001;
    if (!g.visible) return;
    mat.color.copy(sim.highlight).lerp(WHITE, 0.7).multiplyScalar(2.2);
    mat.opacity = Math.min(1, w) * 0.8;
    const t = clock.elapsedTime;
    g.children.forEach((m, i) => {
      const d = items[i];
      m.position.set(d.x, 10 - ((t * d.speed + d.off + sim.p * 20) % 22), d.z);
    });
  });
  return <group ref={grp}>{items.map((d, i) => <mesh key={i} geometry={geo} material={METEOR_MAT} scale={[0.035, d.len, 1]} />)}</group>;
}

/** A thread fixed inside a world: it only moves because that world's camera does. */
const FILAMENT_CORE = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
const FILAMENT_HALO = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
function Filament({ points, radius }: { points: number[][]; radius: number }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))), [points]);
  const n = points.length * 48;
  return (
    <>
      <mesh material={FILAMENT_CORE}><tubeGeometry args={[curve, n, radius * 1.3, 8, false]} /></mesh>
      <mesh material={FILAMENT_HALO}><tubeGeometry args={[curve, n, radius * 5, 8, false]} /></mesh>
    </>
  );
}
const THREAD_SEA = [[-3, 10, -1], [-1.94, 1.4, 0], [-1.78, 0.01, 1.13], [-1.24, -0.81, 1.87], [0.58, -0.78, 2.05], [2.71, 0.16, 1.35], [4, 2, -1], [6, 11, 0]];
const THREAD_DOOR = [[-16, -0.3, 3.5], [-1.58, -0.58, 2.32], [-0.52, -0.14, 0.71], [0.45, 0.05, -0.3], [2, 0.09, -1], [4, 0.9, 1], [16, 4, 2]];
const THREAD_ORBIT = [[-3, -3, -2], [0.6, -1.14, 0.57], [1.4, 0.2, -0.25], [0.43, 1.47, -0.71], [-0.41, 3, 0.14], [0.34, 5, -0.68], [0, 10, 0]];
/** Weaves between the project screens (one every 5 units), however many there are. */
const THREAD_WORK = (() => {
  const pts = [[-5, 15, 1], [2.3, 0.3, -0.8], [1, -1.5, -1], [-2.6, 0.8, -3.8], [-1.8, 1, -6.5], [2, 0.21, -8], [2.7, -1, -11]];
  const end = -5 * (siteData.projects.length - 1);
  for (let z = -13.5, k = 0; z > end - 1; z -= 2.5, k++) {
    const side = Math.floor(k / 2) % 2 ? 1 : -1;
    pts.push([side * (2 + rnd(k, 41) * 0.7), (rnd(k, 42) - 0.5) * 2, z]);
  }
  pts.push([0.3, 4, end - 3], [1, 25, end - 1]);
  return pts;
})();

/** A school of fish circling behind the terminal: one instanced mesh, tails wagged in the vertex shader. */
const FISH_TICK = { value: 0 };
const FISH = (() => {
  const pos: number[] = [], idx: number[] = [], col: number[] = [];
  [[-0.58, 0.014, 0.012], [-0.32, 0.043, 0.016], [-0.17, 0.039, 0.026], [0.06, 0.139, 0.069], [0.22, 0.121, 0.06], [0.33, 0.069, 0.04], [0.41, 0.009, 0.009]].forEach(([x, ry, rz], e) => {
    for (let s = 0; s < 12; s++) {
      const a = (s * Math.PI) / 6, c = Math.cos(a), si = Math.sin(a);
      pos.push(x - (e === 0 ? 0.16 * Math.abs(c) : 0), c * (e === 0 ? 0.13 : ry), rz * si);
      const d = e < 2 ? 0.24 : 0.56 - 0.35 * c;
      col.push(d * 0.58, d * 0.88, d);
      if (e) { const t = e * 12 + s, n = e * 12 + ((s + 1) % 12); idx.push(t - 12, n - 12, t, n - 12, n, t); }
    }
  });
  const fin = (...tri: number[][]) => { const o = pos.length / 3; tri.forEach((v) => { pos.push(...v); col.push(0.075, 0.21, 0.22); }); idx.push(o, o + 1, o + 2); };
  fin([0.16, 0.11, 0], [-0.12, 0.21, 0], [-0.13, 0.05, 0]);
  for (const e of [-1, 1]) fin([0.18, 0, e * 0.05], [-0.09, -0.1, e * 0.15], [0.03, -0.05, e * 0.06]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true, roughness: 0.36, metalness: 0.24 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tick = FISH_TICK;
    shader.vertexShader = "uniform float tick;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float spread = 1. - smoothstep(-.72, .26, position.x);
      transformed.z += .145 * spread * sin(tick * 6. + float(gl_InstanceID) * 1.9 + position.x * 6.);`);
  };
  return { geometry, material };
})();

function Fish() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = useMemo(() => (typeof window !== "undefined" && window.innerWidth < 650 ? 11 : 23), []);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m || sim.p < 0.61 || sim.p >= 1.62) return;
    const t = clock.elapsedTime;
    FISH_TICK.value = t;
    for (let i = 0; i < count; i++) {
      const back = i % 3 === 0;
      const r = t * (back ? 0.085 : 0.123) + i * 0.129;
      const x = 4.6 * Math.sin(r) + (i % 4) * 0.38 - 0.55;
      dummy.position.set(back ? -x : x, 0.85 + (i % 5) * 0.21 + 0.24 * Math.sin(t * 0.67 + i) + 0.19 * Math.cos(r), -3.1 + 1.16 * Math.cos(r) - (i % 5) * 0.41);
      dummy.rotation.set(0.085 * Math.sin(r), Math.atan2(1.16 * Math.sin(r), (back ? -1 : 1) * 4.6 * Math.cos(r)), 0.07 * Math.cos(t + i));
      dummy.scale.setScalar(0.36 + (i % 4) * 0.057);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[FISH.geometry, FISH.material, count]} frustumCulled={false} />;
}

/* ─────────────── world 1 (About): the terminal on the seabed ─────────────── */
function Underwater() {
  const tex = useMemo(() => terminalTexture([
    "$ flutter build appbundle --release",
    "✓ Built build/app/outputs/bundle/release/app.aab",
    "$ git log --oneline -3",
    "a91f2c3 feat(billing): voice input pipeline",
    "7c0d1e9 fix(ble): reconnect on bond loss",
    "3e8b0aa chore: bump fastapi 0.115",
    "$ uvicorn app.main:app --reload",
    "INFO  Application startup complete.",
    "INFO  POST /v1/rag/query 200 142ms",
    "INFO  POST /v1/asr 200 893ms",
    "$ npm run build",
    "▲ Next.js 16  ✓ Compiled",
    "Route (app)            Size",
    "┌ ○ /                  48 kB",
    "├ ○ /contact           12 kB",
    "└ ● /projects/[slug]   31 kB",
    "$ _",
  ]), []);
  const grp = useRef<THREE.Group>(null);
  const globe = useRef<THREE.Mesh>(null);
  const bubbles = useRef<THREE.Points>(null);
  const rays = useMemo(() => glowTexture(128), []);
  useFrame(({ clock }, dt) => {
    const g = grp.current;
    if (!g) return;
    const p = sim.p;
    g.visible = p >= 0.61 && p < 1.62;
    if (!g.visible) return;
    const v = smooth(p, 0.69, 0.97) * (1 - smooth(p, 1.26, 1.58));
    g.position.y = -3.9 * (1 - v);
    if (globe.current) globe.current.rotation.y = clock.elapsedTime * 0.39;
    if (bubbles.current) {
      const arr = bubbles.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < 240; i++) { arr[i * 3 + 1] += dt * (0.3 + (i % 5) * 0.12); if (arr[i * 3 + 1] > 9) arr[i * 3 + 1] = -9; }
      bubbles.current.geometry.attributes.position.needsUpdate = true;
    }
  });
  return (
    <group ref={grp} visible={false}>
      <Filament points={THREAD_SEA} radius={0.008} />
      <Fish />
      <group position={[1.35, 0.75, 2.4]} scale={0.6}>
        <hemisphereLight args={["#9ff3df", "#0a2b24", 1.6]} />
        <directionalLight position={[4, 9, 3]} intensity={1.6} color="#bff5e6" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.2, -4]}>
          <planeGeometry args={[120, 90, 1, 1]} />
          <meshStandardMaterial color="#1d4a3b" roughness={1} />
        </mesh>
        {Array.from({ length: 90 }).map((_, i) => {
          const x = (Math.sin(i * 12.9) * 0.5 + 0.5) * 36 - 18, zz = (Math.cos(i * 7.1) * 0.5 + 0.5) * 22 - 14;
          return <mesh key={i} position={[x, -3.6, zz]} rotation={[0, i, Math.sin(i) * 0.3]}><coneGeometry args={[0.05, 1.2 + (i % 3) * 0.5, 4]} /><meshStandardMaterial color="#2a7a50" roughness={1} /></mesh>;
        })}
        {/* laptop */}
        <group position={[-1.2, -2.9, -3]} rotation={[0, 0.35, 0]}>
          <mesh position={[0, 0.08, 0]}><boxGeometry args={[5.2, 0.16, 3.4]} /><meshStandardMaterial color="#3a4d47" roughness={0.6} metalness={0.4} /></mesh>
          <mesh position={[0, 0.2, 0.3]} rotation={[-0.05, 0, 0]}><boxGeometry args={[4.6, 0.04, 2.4]} /><meshStandardMaterial color="#1c2b26" roughness={0.9} emissive="#1d6b52" emissiveIntensity={0.5} /></mesh>
          <group position={[0, 1.9, -1.6]} rotation={[-0.3, 0, 0]}>
            <mesh><boxGeometry args={[5.2, 3.6, 0.16]} /><meshStandardMaterial color="#3a4d47" roughness={0.6} metalness={0.4} /></mesh>
            <mesh position={[0, 0, 0.09]}><planeGeometry args={[4.7, 3.1]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
            <mesh ref={globe} position={[0.9, 0.2, 0.6]}><icosahedronGeometry args={[0.75, 1]} /><meshBasicMaterial color={[0.9, 2.4, 1.7]} wireframe toneMapped={false} /></mesh>
            <pointLight position={[0, 0, 1.5]} intensity={9} distance={12} color="#5ef0a8" />
          </group>
        </group>
        {/* fallen column */}
        <mesh position={[3.6, -2.4, -4]} rotation={[0.2, 0.3, 1.25]}><cylinderGeometry args={[0.7, 0.8, 7, 18]} /><meshStandardMaterial color="#6b5a44" roughness={0.95} /></mesh>
        {[-6, -2, 3, 7].map((x, i) => (
          <sprite key={i} position={[x, 6, -6 - i]} scale={[2.4 + i * 0.6, 22, 1]}><spriteMaterial map={rays} color="#2d7f72" transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
        ))}
        <points ref={bubbles}>
          <bufferGeometry><bufferAttribute attach="attributes-position" args={[BUBBLES, 3]} /></bufferGeometry>
          <pointsMaterial size={0.035} color="#9fe9d8" transparent opacity={0.6} sizeAttenuation depthWrite={false} />
        </points>
      </group>
    </group>
  );
}

/* ─────────────── world 2 (Skills): the doorway on the ridge ─────────────── */
function Doorway() {
  const grp = useRef<THREE.Group>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const skyLight = useRef<THREE.HemisphereLight>(null);
  useFrame(() => {
    const g = grp.current;
    if (!g) return;
    const p = sim.p;
    g.visible = p >= 1.62 && p < 2.49;
    if (!g.visible) return;
    g.position.y = -4.7 * (1 - smooth(p, 1.61, 1.87));
    key.current?.color.copy(sim.highlight);
    skyLight.current?.color.copy(sim.sky).lerp(WHITE, 0.45);
  });
  return (
    <group ref={grp} visible={false}>
      <Filament points={THREAD_DOOR} radius={0.011} />
      <group position={[-0.23, 0.07, 2.16]} scale={0.36}>
        <hemisphereLight ref={skyLight} args={["#ffc29a", "#0b0c10", 1.5]} />
        <directionalLight ref={key} position={[6, 3, -20]} intensity={3.2} />
        <pointLight position={[-4, 2, 6]} intensity={14} distance={30} color="#ffe6d2" />
        <mesh position={[3, -9.4, -6]} scale={[1.7, 0.6, 1]}><sphereGeometry args={[9, 48, 24]} /><meshStandardMaterial color="#3b3a33" roughness={1} /></mesh>
        {Array.from({ length: 420 }).map((_, i) => {
          const x = rnd(i, 31) * 26 - 10, zz = rnd(i, 32) * 14 - 13;
          const dx = (x - 3) / 1.7, dz = zz + 6;
          const inside = 81 - dx * dx - dz * dz;
          if (inside <= 0) return null;
          const y = -9.4 + Math.sqrt(inside) * 0.6;
          return <mesh key={i} position={[x, y + 0.45, zz]} rotation={[0, i, (rnd(i, 33) - 0.5) * 0.5]}><coneGeometry args={[0.04, 1.1 + rnd(i, 34) * 0.9, 4]} /><meshStandardMaterial color="#8a8468" roughness={1} /></mesh>;
        })}
        <group position={[1.2, -0.2, -6]} rotation={[0, -0.22, 0]}>
          <mesh position={[-2.1, 0, 0]}><boxGeometry args={[0.4, 7.4, 0.4]} /><meshStandardMaterial color="#23262d" roughness={0.3} metalness={0.9} envMapIntensity={1.4} /></mesh>
          <mesh position={[2.1, 0, 0]}><boxGeometry args={[0.4, 7.4, 0.4]} /><meshStandardMaterial color="#23262d" roughness={0.3} metalness={0.9} envMapIntensity={1.4} /></mesh>
          <mesh position={[0, 3.7, 0]}><boxGeometry args={[4.6, 0.4, 0.4]} /><meshStandardMaterial color="#23262d" roughness={0.3} metalness={0.9} envMapIntensity={1.4} /></mesh>
        </group>
      </group>
    </group>
  );
}

/* ─────────────── world 3 (Selected work): a row of screens you scroll along ─────────────── */
function Screens() {
  const grp = useRef<THREE.Group>(null);
  const displays = useRef<(THREE.Group | null)[]>([]);
  const texRef = useRef<(THREE.Texture | null)[]>([]);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const items = siteData.projects;
  useEffect(() => {
    let alive = true;
    items.forEach(async (p, i) => {
      const t = await projectTexture({ ...p, image: "image" in p ? p.image : undefined, features: [...p.features] });
      if (!alive) return;
      texRef.current[i] = t;
      const m = mats.current[i];
      if (m) { m.map = t; m.needsUpdate = true; }
    });
    return () => { alive = false; };
  }, [items]);
  useFrame(({ clock }) => {
    const g = grp.current;
    if (!g) return;
    const p = sim.p, t = clock.elapsedTime, r = sim.slide;
    g.visible = p >= 2.49 && p < 3.61;
    if (!g.visible) return;
    g.position.y = -10 * (1 - smooth(p, 2.46, 2.72)) - 11 * smooth(p, 3.31, 3.61);
    displays.current.forEach((d, n) => {
      if (!d) return;
      const i = n - r;
      d.visible = Math.abs(i) < 1.62;
      d.position.set(i * (3.93 + 4.2 * i * i), 0, -5 * n);
      d.rotation.set(-0.026 + i * 0.048, 0.095 * Math.cos(n * 3) - i * 0.36, 0.017 * Math.sin(n + t * 0.21));
    });
  });
  return (
    <group ref={grp} visible={false}>
      <Filament points={THREAD_WORK} radius={0.012} />
      <ambientLight intensity={0.6} />
      {items.map((p, i) => (
        <group key={p.slug} ref={(el) => { displays.current[i] = el; }} scale={0.45}>
          <mesh position={[0, 0, -0.12]}><boxGeometry args={[8.3, 4.8, 0.14]} /><meshStandardMaterial color="#0a0a0c" metalness={0.6} roughness={0.35} /></mesh>
          <mesh><planeGeometry args={[8, 4.5]} /><meshBasicMaterial ref={(m) => { mats.current[i] = m; if (m && texRef.current[i]) { m.map = texRef.current[i]; m.needsUpdate = true; } }} color="#ffffff" toneMapped={false} /></mesh>
        </group>
      ))}
    </group>
  );
}

/* ─────────────── world 4 (Process): the astronaut you rise away from ─────────────── */
const NAME_TAG = (() => {
  const initials = siteData.name.split(" ").map((w) => w[0]).join("");
  const year = siteData.experience[siteData.experience.length - 1].period.match(/\d{4}/)?.[0] ?? "";
  return `${initials} / ${year.slice(2)}`;
})();
const ray = new THREE.Raycaster();

function Explorer() {
  const grp = useRef<THREE.Group>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const waved = useRef(-10);
  const explorer = useMemo(() => buildExplorer(NAME_TAG), []);
  useEffect(() => () => explorer.dispose(), [explorer]);
  useEffect(() => {
    // click the astronaut and it waves back
    const onClick = (e: MouseEvent) => {
      if (sim.p < 3.72 || sim.p > 4.7 || (e.target as HTMLElement).closest?.("a,button,header,dialog,#chapters,#player")) return;
      ray.setFromCamera(new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2), WORLD_CAM);
      if (ray.intersectObject(explorer.root, true).length) waved.current = sim.time;
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [explorer]);
  useFrame(({ clock }) => {
    const g = grp.current;
    if (!g) return;
    const p = sim.p;
    g.visible = p >= 3.61;
    if (!g.visible) return;
    g.position.y = -12 * (1 - smooth(p, 3.53, 3.83)) - 11 * smooth(p, 4.68, 4.91);
    explorer.animate(clock.elapsedTime, p, clock.elapsedTime - waved.current, sim.accent);
    rim.current?.color.copy(sim.accent);
  });
  return (
    <group ref={grp} visible={false}>
      <hemisphereLight args={["#b6d5ff", "#2c2f3a", 1.16]} />
      <directionalLight position={[-3, 6, 4]} intensity={2.6} color="#fff4e2" />
      <directionalLight ref={rim} position={[4, 1, -4]} intensity={2.2} />
      <Filament points={THREAD_ORBIT} radius={0.009} />
      <primitive object={explorer.root} />
    </group>
  );
}

/* ─────────────── the rig: advance the clock, pose the world camera, render the world layer ─────────────── */
const EDGES_FOV = [1.59, 2.49, 3.61, 4.91];
const look = new THREE.Vector3();

function Rig({ target }: { target: THREE.WebGLRenderTarget }) {
  useFrame(({ gl, scene, camera, size, clock }, dt) => {
    const world = WORLD, cam = WORLD_CAM, fog = WORLD_FOG;
    const t = clock.elapsedTime;
    sim.time = t;
    const k = Math.min(1, dt * 9);
    sim.p += (stage.p - sim.p) * k;
    sim.slide += (stage.slide - sim.slide) * k;
    sim.power += ((stage.flight?.power ?? 0) - sim.power) * Math.min(1, dt * 12);
    if (stage.entered) sim.enterClock = Math.min(1, sim.enterClock + dt / 1.45);
    sim.entrance = 1 - Math.pow(1 - sim.enterClock, 3);
    const p = sim.p, w = size.width, h = size.height;
    const portrait = w < h;
    sim.portrait = portrait;

    // main camera: fixed, with a little pointer parallax
    camera.position.x += (sim.pointer.x * 0.35 - camera.position.x) * 0.05;
    camera.position.y += (sim.pointer.y * 0.22 - camera.position.y) * 0.05;
    camera.lookAt(0, 0, -6);
    camera.rotateZ(0.02 * Math.sin(p * 2.1));

    world.environment = scene.environment;
    FILAMENT_CORE.color.copy(sim.highlight).lerp(WHITE, 0.45).multiplyScalar(2.4 + sim.power * 2);
    FILAMENT_HALO.color.copy(sim.accent).multiplyScalar(2.2);
    const amount = worldAmount(p);
    if (amount > 0) {
      const tall = Math.max(1, h / w);
      const kick = Math.max(...EDGES_FOV.map((e) => 1 - smooth(Math.abs(p - e), 0, 0.27)));
      const lift = portrait ? smooth(p, 3.61, 3.84) * (1 - smooth(p, 4.12, 4.8)) : 0;
      const far = portrait ? Math.max(1, tall * 0.78) : 1;
      cam.aspect = w / h;
      cam.fov = (portrait ? 61 : 46) + kick * 5 + sim.power * 8;
      cam.setViewOffset(w, h, 0, h * (portrait ? 0.152 + 0.059 * lift : 0.042), w, h);

      let bob = 0.012;
      if (p < 1.62) {
        const v = smooth(p, 0.69, 0.97) * (1 - smooth(p, 1.26, 1.58));
        const e = smooth(p, 0.78, 1.46);
        cam.position.set(1.5 - 3.7 * e, 1.4 - 1.07 * v + 1.4 * (1 - v), far * (7.85 - 4.96 * e) * (1 - 0.19 * smooth(tall, 1.2, 2.25) * v));
        look.set(-0.76 * e, -0.12, 0);
        bob = 0.075 * (1 - v);
        fog.color.copy(WATER).multiplyScalar(0.9);
        fog.density = 0.055;
      } else if (p < 2.49) {
        const e = smooth(p, 1.67, 2.58);
        cam.position.set(-1.7 + 2.04 * e, 0.17 + 0.32 * e, far * (9.25 - 8.32 * e));
        look.set(0.09 + 0.24 * e, 0.29, -0.4 - 3 * e);
        bob = 0.036;
        fog.color.copy(sim.sky).multiplyScalar(0.45);
        fog.density = 0.026;
      } else if (p < 3.61) {
        const r = sim.slide, z = -r * 5;
        cam.position.set(0, 0.18 * Math.sin(r * 3), z + 5.58 * far);
        look.set(0, 0, z);
        fog.density = 0;
      } else {
        const x = smooth(p, 3.53, 3.83), s = smooth(p, 4.12, 4.91), rise = 8 * s;
        cam.position.set(-0.83 + 0.69 * x, rise + 0.04, far * (7.84 - x * (portrait ? 2.07 : 2.68) + s * 2.5 + 0.7 * lift));
        look.set(portrait ? 0 : -0.76 * x * (1 - s), rise, -0.19);
        fog.density = 0;
      }
      cam.position.y += bob * Math.sin(t * 0.92 + p * 3);
      cam.position.x += bob * 0.55 * Math.cos(t * 0.76 + p);
      cam.lookAt(look);
      cam.rotateZ(0.018 * Math.sin(p * 6.7) + kick * 0.054 * Math.sin(p * 9) + bob * 0.17 * Math.sin(t * 0.63));
      cam.updateProjectionMatrix();

      const prev = gl.getRenderTarget();
      const alpha = gl.getClearAlpha();
      gl.setRenderTarget(target);
      gl.setClearAlpha(0);
      gl.clear();
      gl.render(world, cam);
      gl.setClearAlpha(alpha);
      gl.setRenderTarget(prev);
    }
  });
  return null;
}

/* ─────────────── composition ─────────────── */
function World() {
  const target = useFBO({ type: THREE.HalfFloatType, samples: 4 });
  return (
    <>
      <color attach="background" args={["#030101"]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[6, 8, 4]} intensity={1.2} color="#ffe9dc" />
      <Environment resolution={128} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="ring" intensity={4} position={[0, 5, -9]} scale={[10, 10, 1]} color="#fff2e6" />
          <Lightformer form="rect" intensity={2} position={[-5, 1, -1]} rotation={[0, Math.PI / 2, 0]} scale={[8, 3, 1]} color="#ffd1b8" />
          <Lightformer form="rect" intensity={1.5} position={[10, 1, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 3, 1]} color="#c6d9ff" />
          <Lightformer form="circle" intensity={3} position={[0, -6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[6, 6, 1]} color="#ff9b7a" />
        </group>
      </Environment>
      {createPortal(<><Underwater /><Doorway /><Screens /><Explorer /></>, WORLD)}
      <Backdrop />
      <Composite target={target} />
      <Eclipse />
      <Meteors />
      <Chrome />
      <Rig target={target} />
      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={1.05} mipmapBlur intensity={1.15} radius={0.75} />
        <Vignette eskil={false} offset={0.2} darkness={0.75} />
      </EffectComposer>
    </>
  );
}

export default function Scene() {
  return (
    <Canvas
      className="scene"
      dpr={[1, 1.5]}
      camera={{ fov: 42, near: 0.1, far: 400, position: [0, 0, 11] }}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      style={{ position: "fixed", inset: 0, zIndex: 0 }}
    >
      <Sync />
      <Suspense fallback={null}>
        <World />
      </Suspense>
    </Canvas>
  );
}
