import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * The astronaut of the Process chapter, built from primitives (no model file):
 * helmet with a reflective visor, chest pack, backpack with tanks, and jointed
 * arms and legs that drift. It turns as you scroll and waves when clicked.
 */
export function buildExplorer(tag: string) {
  const surface = (color: number, roughness = 0.62, metalness = 0.2) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.3 });
  const lit = (color: number) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const suit = surface(0xd6d4cb, 0.82, 0.05);
  const rubber = surface(0x272429, 0.74, 0.04);
  const ink = surface(0x211f23, 0.5, 0.52);
  const steel = surface(0xbab6b2, 0.28, 0.68);
  const red = surface(0xb7200c, 0.48, 0.3);
  const accent = new THREE.Color("#ff3e28");

  const visor = new THREE.ShaderMaterial({
    uniforms: { accent: { value: accent } },
    vertexShader: `varying vec3 reflection; varying float edge;
      void main(){
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vec3 n = normalize(normalMatrix * normal);
        reflection = reflect(normalize(p.xyz), n);
        edge = 1. - clamp(dot(n, normalize(-p.xyz)), 0., 1.);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform vec3 accent; varying vec3 reflection; varying float edge;
      void main(){
        vec3 r = normalize(reflection);
        float h = r.y + .29 + .12 * r.x;
        vec3 night = vec3(.004, .008, .016) + vec3(.05, .1, .18) * max(r.y, 0.);
        vec3 light = accent * exp(-abs(h) * 6.) * .64;
        light += vec3(1., .8, .49) * exp(-abs(h) * 57.);
        light += vec3(.78, .94, 1.) * pow(max(0., dot(r, normalize(vec3(.1, .45, .6)))), 36.);
        gl_FragColor = vec4(night + light + vec3(.28, .19, .12) * pow(edge, 3.), 1.);
      }`,
  });

  const put = <T extends THREE.Object3D>(parent: THREE.Object3D, child: T, x = 0, y = 0, z = 0) => { child.position.set(x, y, z); parent.add(child); return child; };
  const group = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => put(parent, new THREE.Group(), x, y, z);
  const mesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => put(parent, new THREE.Mesh(geo, mat), x, y, z);
  const boxes = new Map<string, THREE.BufferGeometry>();
  const box = (parent: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, r: number, x = 0, y = 0, z = 0) => {
    const key = [w, h, d, r].join();
    if (!boxes.has(key)) boxes.set(key, new RoundedBoxGeometry(w, h, d, 3, r));
    return mesh(parent, boxes.get(key)!, mat, x, y, z);
  };
  const sphere = new THREE.SphereGeometry(1, 36, 24);
  const oval = (parent: THREE.Object3D, mat: THREE.Material, sx: number, sy: number, sz: number, x = 0, y = 0, z = 0) => { const m = mesh(parent, sphere, mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const line = (parent: THREE.Object3D, mat: THREE.Material, pts: number[][], radius: number) => mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), pts.length * 32, radius, 8, false), mat);
  const ring = (parent: THREE.Object3D, mat: THREE.Material, radius: number, height: number, y: number) => mesh(parent, new THREE.CylinderGeometry(radius, radius, height, 36), mat, 0, y, 0);

  const root = new THREE.Group();
  const body = group(root);
  body.name = "explorer";

  // name tag on the chest
  const canvas = document.createElement("canvas");
  canvas.width = 384; canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#17191f"; ctx.fillRect(0, 0, 384, 96);
  ctx.fillStyle = "#f6ecd6"; ctx.font = "bold 62px monospace"; ctx.fillText(tag, 19, 70);
  const label = new THREE.CanvasTexture(canvas);
  label.colorSpace = THREE.SRGBColorSpace;
  mesh(body, new THREE.PlaneGeometry(0.34, 0.085), new THREE.MeshStandardMaterial({ map: label, roughness: 0.9 }), 0, 0.344, 0.306);

  // helmet
  const head = group(body, 0, 0.89, 0.04);
  oval(head, suit, 0.414, 0.438, 0.42);
  oval(head, ink, 0.386, 0.35, 0.365, 0, 0.004, 0.108);
  oval(head, visor, 0.358, 0.314, 0.343, 0, 0.008, 0.155);
  for (const e of [-1, 1]) {
    oval(head, steel, 0.063, 0.172, 0.171, e * 0.39, -0.032, 0);
    oval(head, ink, 0.041, 0.119, 0.122, e * 0.436, -0.032, 0);
    box(head, lit(0xffdfaf), 0.062, 0.04, 0.09, 0.014, e * 0.391, 0.073, 0.2);
  }

  // torso, chest pack, backpack
  box(body, suit, 0.84, 1.02, 0.6, 0.237, 0, 0.01, 0);
  box(body, ink, 0.82, 0.164, 0.61, 0.07, 0, -0.287, 0);
  box(body, steel, 0.186, 0.119, 0.08, 0.02, 0, -0.28, 0.31);
  box(body, ink, 0.475, 0.302, 0.14, 0.049, 0, 0.153, 0.309);
  box(body, steel, 0.421, 0.243, 0.08, 0.024, 0, 0.16, 0.37);
  box(body, lit(0xff4c23), 0.263, 0.012, 0.012, 0.003, 0, 0.235, 0.416);
  for (let i = 0; i < 4; i++) box(body, i === 3 ? red : ink, 0.057, 0.074, 0.03, 0.012, i * 0.087 - 0.13, 0.14, 0.425);
  box(body, suit, 0.81, 1.07, 0.48, 0.096, 0, 0.143, -0.4);
  box(body, ink, 0.66, 0.78, 0.12, 0.049, 0, 0.18, -0.622);
  for (let i = 0; i < 9; i++) box(body, steel, 0.5, 0.018, 0.06, 0.007, 0, 0.39 - i * 0.052, -0.67);
  for (const e of [-1, 1]) {
    const tank = group(body, e * 0.31, 0.24, -0.51);
    ring(tank, steel, 0.187, 0.87, 0);
    ring(tank, rubber, 0.19, 0.082, 0.31);
    ring(tank, red, 0.19, 0.047, -0.27);
    oval(tank, suit, 0.185, 0.135, 0.185, 0, 0.45, 0);
    line(body, rubber, [[e * 0.34, 0.31, -0.58], [e * 0.51, 0.54, -0.42], [e * 0.42, 0.63, -0.12], [e * 0.31, 0.53, 0.06]], 0.025);
  }
  ring(body, steel, 0.362, 0.094, 0.532);
  ring(body, rubber, 0.352, 0.056, 0.604);

  // a ribbed suit segment hanging down from its joint
  const limb = (parent: THREE.Object3D, radius: number, length: number, side: number) => {
    const geo = new THREE.CylinderGeometry(radius * 0.96, radius * 0.8, length, 32, 44);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), t = 0.5 - y / length;
      const a = Math.atan2(pos.getX(i), pos.getZ(i));
      const fold = t * 31 + side * 0.87 * Math.sin(a + t * 8);
      const k = 1 + Math.sin(t * Math.PI) * (0.09 + 0.047 * Math.cos(fold) + 0.028 * Math.sin(fold * 1.9));
      pos.setXYZ(i, pos.getX(i) * k, y, pos.getZ(i) * k);
    }
    geo.computeVertexNormals();
    mesh(parent, geo, suit, 0, -length * 0.43, 0);
    oval(parent, suit, radius * 0.96, radius * 0.89, radius * 0.93);
    ring(parent, rubber, radius * 0.83, length * 0.132, -length * 0.937);
    ring(parent, steel, radius * 0.854, length * 0.024, -length * 0.873);
  };

  const limbs: { s: number; arm: THREE.Group; forearm: THREE.Group; thigh: THREE.Group; shin: THREE.Group }[] = [];
  for (const e of [-1, 1]) {
    const arm = group(body, e * 0.445, 0.355, 0);
    const forearm = group(arm, 0, -0.52, 0);
    const thigh = group(body, e * 0.208, -0.395, 0);
    const shin = group(thigh, 0, -0.59, 0);
    limbs.push({ s: e, arm, forearm, thigh, shin });
    limb(arm, 0.175, 0.53, e);
    limb(forearm, 0.146, 0.48, e);
    limb(thigh, 0.206, 0.61, e);
    limb(shin, 0.177, 0.61, e);
    for (const d of [-0.042, 0.042]) ring(arm, rubber, 0.184, 0.011, -0.163 + d);
    ring(arm, red, 0.187, 0.062, -0.163);
    box(thigh, suit, 0.175, 0.209, 0.078, 0.029, e * 0.053, -0.22, 0.189);
    box(thigh, ink, 0.163, 0.014, 0.037, 0.004, e * 0.053, -0.186, 0.23);
    ring(forearm, steel, 0.139, 0.065, -0.42);
    oval(forearm, suit, 0.127, 0.182, 0.122, 0, -0.58, 0.008);   // glove
    oval(forearm, suit, 0.064, 0.1, 0.057, -e * 0.092, -0.546, 0.092); // thumb
    for (let i = 0; i < 4; i++) oval(forearm, suit, 0.032, 0.093, 0.053, (i - 1.5) * 0.053, -0.692 + 0.016 * Math.abs(i - 1), 0.041);
    box(shin, rubber, 0.338, 0.225, 0.51, 0.085, 0, -0.626, 0.096); // boot
    box(shin, suit, 0.35, 0.21, 0.435, 0.09, 0, -0.548, 0.102);
    line(body, steel, [[e * 0.263, -0.146, 0.308], [e * 0.46, -0.312, 0.28], [e * 0.468, -0.36, -0.35], [e * 0.32, -0.18, -0.5]], 0.032);
  }

  /** time in seconds, scroll progress 0..5, seconds since the last wave */
  const animate = (time: number, p: number, sinceWave: number, tint: THREE.Color) => {
    accent.copy(tint);
    const s01 = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const wave = s01(sinceWave, 0, 0.44) * (1 - s01(sinceWave, 1.7, 2.3));
    head.rotation.y = 0.19 * Math.sin(time * 0.36) - 0.27;
    head.rotation.x = -0.22;
    for (const { s, arm, forearm, thigh, shin } of limbs) {
      arm.rotation.z = s * (0.87 + 0.24 * Math.sin(time * 0.47 + s));
      arm.rotation.x = s * 0.54 + 0.2;
      forearm.rotation.x = -0.77 - 0.21 * s;
      forearm.rotation.z = 0;
      if (s === 1) {
        arm.rotation.z += wave * 1.14;
        arm.rotation.x -= wave * 0.65;
        forearm.rotation.x += wave * 0.59;
        forearm.rotation.z = wave * (0.96 + 0.39 * Math.sin(time * 10));
      }
      thigh.rotation.x = -0.36 + s * 0.41 + 0.12 * Math.sin(time * 0.55);
      thigh.rotation.z = s * 0.15;
      shin.rotation.x = 0.64 - s * 0.32;
    }
    body.rotation.set(-0.19 + 0.1 * Math.sin(time * 0.31), -0.23 + (p - 3.9) * 3.13, 0.32 * Math.sin(p * 4));
  };

  const dispose = () => root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
  return { root, animate, dispose };
}
