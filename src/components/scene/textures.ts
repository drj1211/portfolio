import * as THREE from "three";

/** Soft radial glow sprite texture. */
export function glowTexture(size = 256, inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.25, inner.replace(/,1\)$/, ",0.6)"));
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Horizontal lens streak. */
export function streakTexture(w = 512, h = 64) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, w, 0);
  grd.addColorStop(0, "rgba(255,255,255,0)");
  grd.addColorStop(0.5, "rgba(255,255,255,1)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  const v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, "rgba(0,0,0,1)"); v.addColorStop(0.5, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  return t;
}

/** Green terminal screen with scrolling code lines. */
export function terminalTexture(lines: string[], accent = "#7df9c0") {
  const c = document.createElement("canvas");
  c.width = 768; c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#06120d"; g.fillRect(0, 0, c.width, c.height);
  g.font = "500 16px ui-monospace, Menlo, monospace";
  g.textBaseline = "top";
  lines.slice(0, 20).forEach((l, i) => {
    g.fillStyle = i % 5 === 0 ? accent : "rgba(125,249,192,0.62)";
    g.fillText(l, 36, 36 + i * 22);
  });
  // waveform
  g.strokeStyle = accent; g.lineWidth = 1.5; g.beginPath();
  for (let x = 0; x < 700; x += 4) { const y = 470 + Math.sin(x * 0.09) * 10 * Math.sin(x * 0.013); if (x === 0) g.moveTo(36 + x, y); else g.lineTo(36 + x, y); }
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Project "screen" card drawn to a canvas (16:9). */
export async function projectTexture(p: { title: string; subtitle: string; category: string; platform: string; color: string; image?: string; features: { title: string }[] }) {
  try { await document.fonts.ready; } catch { /* ignore */ }
  const fam = getComputedStyle(document.body).getPropertyValue("--font-manrope").trim() || "Manrope, Inter, sans-serif";
  const body = getComputedStyle(document.body).getPropertyValue("--font-inter").trim() || "Inter, sans-serif";
  const c = document.createElement("canvas");
  c.width = 1280; c.height = 720;
  const g = c.getContext("2d")!;
  // background
  const bg = g.createLinearGradient(0, 0, 1280, 720);
  bg.addColorStop(0, "#0d0d12"); bg.addColorStop(1, "#050507");
  g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
  const glow = g.createRadialGradient(260, 120, 0, 260, 120, 900);
  glow.addColorStop(0, p.color + "55"); glow.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = glow; g.fillRect(0, 0, 1280, 720);
  // top bar
  g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(0, 0, 1280, 56);
  g.fillStyle = "rgba(255,255,255,0.5)"; g.font = "500 18px ui-monospace, Menlo, monospace"; g.textBaseline = "middle";
  g.fillText(`${p.title.toLowerCase().replace(/\s+/g, "-")}.app`, 36, 28);
  g.textAlign = "right"; g.fillText(p.platform, 1244, 28); g.textAlign = "left";
  // icon
  const ix = 90, iy = 170, is = 300;
  g.save();
  const r = 66; g.beginPath(); g.moveTo(ix + r, iy); g.arcTo(ix + is, iy, ix + is, iy + is, r); g.arcTo(ix + is, iy + is, ix, iy + is, r); g.arcTo(ix, iy + is, ix, iy, r); g.arcTo(ix, iy, ix + is, iy, r); g.closePath(); g.clip();
  if (p.image) {
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = p.image!; });
      g.drawImage(img, ix, iy, is, is);
    } catch { g.fillStyle = p.color; g.fillRect(ix, iy, is, is); }
  } else {
    const ig = g.createLinearGradient(ix, iy, ix + is, iy + is); ig.addColorStop(0, p.color); ig.addColorStop(1, "#111");
    g.fillStyle = ig; g.fillRect(ix, iy, is, is);
    g.fillStyle = "#fff"; g.font = `600 150px ${fam}`; g.textAlign = "center"; g.fillText(p.title.charAt(0), ix + is / 2, iy + is / 2 + 10); g.textAlign = "left";
  }
  g.restore();
  // text
  g.fillStyle = "#f8f4ee"; g.font = `500 72px ${fam}`; g.textBaseline = "alphabetic";
  g.fillText(p.title, 450, 270);
  g.fillStyle = "rgba(248,244,238,0.62)"; g.font = `400 28px ${body}`;
  const words = p.subtitle.split(" "); let line = ""; let y = 320;
  for (const w of words) { const t = line ? line + " " + w : w; if (g.measureText(t).width > 740) { g.fillText(line, 450, y); y += 38; line = w; } else line = t; }
  if (line) g.fillText(line, 450, y);
  // chips
  let cx = 450; let cy = y + 50;
  g.font = `500 20px ${body}`;
  for (const f of p.features.slice(0, 5)) {
    const w = g.measureText(f.title).width + 36;
    if (cx + w > 1220) { cx = 450; cy += 50; }
    g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect(cx, cy - 22, w, 40, 20); g.stroke();
    g.fillStyle = "rgba(248,244,238,0.85)"; g.fillText(f.title, cx + 18, cy + 5);
    cx += w + 12;
  }
  g.fillStyle = "rgba(255,255,255,0.45)"; g.font = "500 18px ui-monospace, Menlo, monospace";
  g.fillText(p.category.toUpperCase(), 36, 690);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
