// All drawing for Tide Shadow: layered dawn estuary, fish, HUD panels.
// Pure canvas 2D, no image assets — every pixel is drawn from code.
import { SPECIES, UPGRADES } from "./species.js";

export const W = 1280, H = 720;
export const WATER_Y = 302;
export const LANES = [408, 508, 612];
export const ROD_TIP = { x: 318, y: 196 };

const INK = "#10222e";
const PAPER = "rgba(250,246,234,0.94)";
const GOLD = "#ffd166";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color = INK, align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, fill = PAPER) {
  ctx.save();
  ctx.shadowColor = "rgba(4,20,30,0.35)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 14);
  ctx.strokeStyle = "rgba(16,34,46,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

// Deterministic pseudo-random from an integer seed (stable scenery).
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function drawSky(ctx, S) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y + 40);
  g.addColorStop(0, "#2b4a73");
  g.addColorStop(0.45, "#7d7fae");
  g.addColorStop(0.78, "#e8907c");
  g.addColorStop(1, "#f7c873");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Sun rides an arc with the tide clock; its angle drives the lure shadow.
  const sx = 250 + S.tide.sunT * 780;
  const sy = 262 - Math.sin(S.tide.sunT * Math.PI) * 150;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
  glow.addColorStop(0, "rgba(255,214,140,0.95)");
  glow.addColorStop(0.25, "rgba(255,190,110,0.45)");
  glow.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe3a3";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy, 27, 0, Math.PI * 2);
  ctx.fillStyle = "#fff3cf";
  ctx.fill();
  S.sunPos = { x: sx, y: sy };

  // Dawn clouds, slow drift.
  ctx.fillStyle = "rgba(255,225,205,0.55)";
  for (let i = 0; i < 7; i++) {
    const cx = ((hash(i + 3) * 1400 + S.time * (4 + i)) % 1500) - 110;
    const cy = 36 + hash(i + 20) * 120;
    const s = 0.7 + hash(i + 40) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 5, 52 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 6, 46 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Birds.
  ctx.strokeStyle = "rgba(24,38,58,0.8)";
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = 620 + i * 88 + Math.sin(S.time * 0.4 + i) * 14;
    const by = 74 + (i % 3) * 26 + Math.cos(S.time * 0.7 + i * 2) * 5;
    const flap = Math.sin(S.time * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }

  // Far hills + mangrove silhouette.
  ctx.fillStyle = "#3d5a72";
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 252 - Math.sin(x * 0.004 + 1.2) * 34 - hash(x) * 10);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#223f3a";
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 26) {
    const bump = 16 + hash(x * 3) * 30 + Math.max(0, Math.sin(x * 0.011)) * 22;
    ctx.lineTo(x, WATER_Y - bump);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // Mangrove canopy blobs on the right bank.
  ctx.fillStyle = "#1b3531";
  for (let i = 0; i < 16; i++) {
    const x = 880 + hash(i + 90) * 390;
    const y = WATER_Y - 22 - hash(i + 120) * 42;
    ctx.beginPath();
    ctx.ellipse(x, y, 42 + hash(i) * 30, 20 + hash(i + 7) * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWater(ctx, S) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, "#2e7d8c");
  g.addColorStop(0.35, "#1d5f76");
  g.addColorStop(0.75, "#14455f");
  g.addColorStop(1, "#0d3349");
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path.
  const sx = S.sunPos ? S.sunPos.x : 640;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + hash(i + 200) * 150;
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = sx + (hash(i + 260) - 0.5) * 2 * spread + Math.sin(S.time * 2 + i) * 6;
    const w = 12 + hash(i + 300) * 42;
    ctx.fillStyle = `rgba(255,205,120,${0.10 + hash(i + 340) * 0.22})`;
    rr(ctx, x - w / 2, y, w, 3.4, 2);
    ctx.fill();
  }

  // Surface line + foam flecks.
  ctx.fillStyle = "rgba(220,245,240,0.75)";
  ctx.fillRect(0, WATER_Y, W, 3);
  ctx.fillStyle = "rgba(220,245,240,0.35)";
  for (let i = 0; i < 60; i++) {
    const x = (hash(i + 400) * W + S.time * (10 + S.tide.dir * 26)) % W;
    const y = WATER_Y + 6 + hash(i + 460) * 26;
    rr(ctx, (x + W) % W, y, 16 + hash(i + 500) * 30, 2.6, 2);
    ctx.fill();
  }

  // Current lanes: bands, dashed flow lines, direction arrows.
  LANES.forEach((ly, i) => {
    const band = ctx.createLinearGradient(0, ly - 46, 0, ly + 46);
    band.addColorStop(0, "rgba(140,220,225,0)");
    band.addColorStop(0.5, `rgba(140,220,225,${0.10 + S.tide.strength * 0.10})`);
    band.addColorStop(1, "rgba(140,220,225,0)");
    ctx.fillStyle = band;
    ctx.fillRect(0, ly - 46, W, 92);

    ctx.save();
    ctx.strokeStyle = "rgba(190,240,240,0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([16, 22]);
    ctx.lineDashOffset = -S.time * 46 * (S.tide.dir || 0.25);
    ctx.beginPath();
    ctx.moveTo(300, ly + 34);
    ctx.lineTo(1000, ly + 34);
    ctx.stroke();
    ctx.restore();

    // Arrows showing which way this lane runs right now.
    const dir = S.tide.dir;
    for (let k = 0; k < 5; k++) {
      const ax = 452 + k * 132 + Math.sin(S.time * 1.6 + k + i * 2) * 7;
      const ay = ly - 34;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(dir === 0 ? 0.45 : dir, 1);
      ctx.globalAlpha = dir === 0 ? 0.35 : 0.85;
      ctx.fillStyle = "#bfeef2";
      ctx.beginPath();
      ctx.moveTo(-13, -5); ctx.lineTo(4, -5); ctx.lineTo(4, -11);
      ctx.lineTo(16, 0); ctx.lineTo(4, 11); ctx.lineTo(4, 5); ctx.lineTo(-13, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    text(ctx, ["SHALLOW", "MIDWATER", "DEEP"][i], 312, ly - 34, 13, "rgba(210,242,244,0.75)", "left", 800);
  });

  // Swaying reeds / seagrass on the bottom.
  ctx.strokeStyle = "rgba(46,120,92,0.85)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (let i = 0; i < 42; i++) {
    const x = 330 + hash(i + 600) * 660;
    const hgt = 34 + hash(i + 650) * 66;
    const sway = Math.sin(S.time * 1.3 + i * 1.9) * 9 + S.tide.dir * 12;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt);
    ctx.stroke();
  }
  // Rocks.
  ctx.fillStyle = "#274b57";
  for (let i = 0; i < 8; i++) {
    const x = 360 + hash(i + 700) * 620;
    ctx.beginPath();
    ctx.ellipse(x, H - 6, 34 + hash(i + 730) * 40, 17 + hash(i + 760) * 10, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Bubbles.
  ctx.strokeStyle = "rgba(200,240,245,0.5)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const x = 340 + hash(i + 800) * 640;
    const y = H - ((S.time * (14 + hash(i + 830) * 22) + hash(i + 860) * 420) % 400);
    ctx.beginPath();
    ctx.arc(x + Math.sin(S.time * 2 + i) * 4, y, 2 + hash(i + 890) * 3.4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDockAndAngler(ctx, S) {
  // Pilings.
  ctx.fillStyle = "#4a3423";
  [52, 150, 248].forEach((x) => ctx.fillRect(x, WATER_Y + 26, 17, 190));
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  [52, 150, 248].forEach((x) => ctx.fillRect(x + 11, WATER_Y + 26, 6, 190));
  // Deck planks.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#7a5636" : "#86613d";
    ctx.fillRect(8 + i * 50, WATER_Y + 8, 47, 20);
  }
  ctx.fillStyle = "#5d4027";
  ctx.fillRect(4, WATER_Y + 26, 304, 8);
  // Crate + bucket + lantern.
  ctx.fillStyle = "#8a653f";
  ctx.fillRect(38, WATER_Y - 34, 52, 42);
  ctx.strokeStyle = "#5d4027";
  ctx.lineWidth = 3;
  ctx.strokeRect(38, WATER_Y - 34, 52, 42);
  ctx.beginPath();
  ctx.moveTo(38, WATER_Y - 34); ctx.lineTo(90, WATER_Y + 8);
  ctx.moveTo(90, WATER_Y - 34); ctx.lineTo(38, WATER_Y + 8);
  ctx.stroke();
  ctx.fillStyle = "#b8452e";
  ctx.beginPath();
  ctx.moveTo(112, WATER_Y - 26); ctx.lineTo(146, WATER_Y - 26);
  ctx.lineTo(141, WATER_Y + 8); ctx.lineTo(117, WATER_Y + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7fc4d8";
  ctx.fillRect(114, WATER_Y - 24, 30, 6);
  const flick = 0.75 + Math.sin(S.time * 9) * 0.12;
  ctx.fillStyle = `rgba(255,190,90,${flick})`;
  ctx.beginPath(); ctx.arc(272, WATER_Y - 30, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#33302a"; ctx.lineWidth = 3;
  ctx.strokeRect(260, WATER_Y - 44, 24, 30);
  ctx.beginPath(); ctx.moveTo(272, WATER_Y - 44); ctx.lineTo(272, WATER_Y - 56); ctx.stroke();

  // Angler silhouette with hat, leaning into the cast/reel.
  const lean = S.mode === "reel" ? -0.16 : S.charging ? 0.10 : 0.03;
  ctx.save();
  ctx.translate(196, WATER_Y + 8);
  ctx.rotate(lean);
  ctx.fillStyle = "#16232e";
  ctx.strokeStyle = "#16232e";
  ctx.lineCap = "round";
  // Legs + boots.
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(-4, -64); ctx.lineTo(-14, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -64); ctx.lineTo(20, -4); ctx.stroke();
  ctx.fillRect(-26, -8, 24, 8);
  ctx.fillRect(12, -8, 26, 8);
  // Coat body.
  ctx.beginPath();
  ctx.moveTo(-19, -66); ctx.lineTo(-14, -126); ctx.quadraticCurveTo(2, -138, 17, -126);
  ctx.lineTo(21, -64); ctx.quadraticCurveTo(0, -56, -19, -66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c8552e";
  ctx.fillRect(-15, -104, 34, 9); // scarf band
  // Head + wide hat.
  ctx.fillStyle = "#16232e";
  ctx.beginPath(); ctx.arc(3, -142, 15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(3, -152, 30, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(3, -160, 16, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  // Arms to the rod grip.
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(12, -118); ctx.lineTo(46, -96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -106); ctx.lineTo(38, -84); ctx.stroke();
  ctx.restore();

  // Rod: from grip to tip, bending under tension.
  const bend = S.mode === "reel" ? S.tension / 100 : S.charging ? S.power / 220 : 0.08;
  ctx.strokeStyle = "#2b2118";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(232, WATER_Y - 88);
  ctx.quadraticCurveTo(292, 238 + bend * 26, ROD_TIP.x, ROD_TIP.y + bend * 34);
  ctx.stroke();
  ctx.strokeStyle = "#8a653f";
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(224, WATER_Y - 82); ctx.lineTo(244, WATER_Y - 94); ctx.stroke();
  // Reel spool.
  ctx.fillStyle = "#c8a24a";
  ctx.beginPath(); ctx.arc(248, WATER_Y - 80, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6e5518";
  ctx.beginPath(); ctx.arc(248, WATER_Y - 80, 4, 0, Math.PI * 2); ctx.fill();
}

export function drawFish(ctx, f, time, highlight) {
  const sp = f.sp;
  const L = sp.size * 2;
  const wag = Math.sin(time * 7 + f.seed * 9) * 0.16;
  ctx.save();
  ctx.translate(f.x, f.y + Math.sin(time * 2 + f.seed * 7) * 4);
  ctx.rotate(f.angle || 0);
  ctx.scale(f.dir, 1);
  if (highlight) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,209,102,0.95)";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.62, sp.size * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const depth = sp.shape === "deep" ? 0.52 : sp.shape === "slim" ? 0.26 : sp.shape === "eel" ? 0.20 : 0.38;
  const hh = sp.size * depth;
  // Tail.
  ctx.save();
  ctx.translate(-L * 0.42, 0);
  ctx.rotate(wag);
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-sp.size * 0.52, -hh * 1.15);
  ctx.quadraticCurveTo(-sp.size * 0.34, 0, -sp.size * 0.52, hh * 1.15);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Body.
  const g = ctx.createLinearGradient(0, -hh, 0, hh);
  g.addColorStop(0, sp.body);
  g.addColorStop(0.62, sp.body);
  g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.22, -hh, -L * 0.18, -hh * 0.82);
  ctx.quadraticCurveTo(-L * 0.46, -hh * 0.4, -L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.46, hh * 0.4, -L * 0.18, hh * 0.82);
  ctx.quadraticCurveTo(L * 0.22, hh, L * 0.5, 0);
  ctx.closePath(); ctx.fill();
  // Dorsal fin.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.14, -hh * 0.86);
  ctx.quadraticCurveTo(-L * 0.02, -hh * 1.5, -L * 0.24, -hh * 0.8);
  ctx.quadraticCurveTo(-L * 0.04, -hh * 0.66, L * 0.14, -hh * 0.86);
  ctx.closePath(); ctx.fill();
  // Side fin.
  ctx.save();
  ctx.translate(L * 0.08, hh * 0.3);
  ctx.rotate(0.5 + wag * 0.7);
  ctx.beginPath();
  ctx.ellipse(0, hh * 0.34, sp.size * 0.20, hh * 0.5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Stripes / markings.
  ctx.strokeStyle = sp.stripe;
  ctx.lineWidth = Math.max(2.4, sp.size * 0.07);
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < 3; i++) {
    const x = L * (0.18 - i * 0.17);
    ctx.beginPath();
    ctx.moveTo(x, -hh * 0.72);
    ctx.quadraticCurveTo(x - sp.size * 0.08, 0, x, hh * 0.72);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Gill + eye + mouth.
  ctx.strokeStyle = "rgba(10,25,35,0.35)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(L * 0.30, 0, hh * 0.62, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(L * 0.34, -hh * 0.28, Math.max(3.4, sp.size * 0.10), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#10222e";
  ctx.beginPath(); ctx.arc(L * 0.36, -hh * 0.28, Math.max(1.9, sp.size * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(10,25,35,0.55)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(L * 0.47, hh * 0.12, sp.size * 0.09, 0.4, 2.2);
  ctx.stroke();
  if (sp.id === "king") {
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    const cx = L * 0.30, cy = -hh - 8;
    ctx.moveTo(cx - 13, cy + 8); ctx.lineTo(cx - 13, cy - 6); ctx.lineTo(cx - 5, cy + 2);
    ctx.lineTo(cx, cy - 10); ctx.lineTo(cx + 6, cy + 2); ctx.lineTo(cx + 13, cy - 6);
    ctx.lineTo(cx + 13, cy + 8); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawShadowAndLure(ctx, S) {
  const lure = S.lure;
  if (lure.state === "ready") return;

  // Tide Lens guide: the lane band the shadow axis must match.
  if (S.upgrades.lens > 0 && lure.state === "in") {
    ctx.save();
    ctx.fillStyle = "rgba(255,209,102,0.10)";
    ctx.fillRect(320, LANES[lure.lane] - 30, 680, 60);
    ctx.strokeStyle = "rgba(255,209,102,0.55)";
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(320, LANES[lure.lane]);
    ctx.lineTo(1000, LANES[lure.lane]);
    ctx.stroke();
    ctx.restore();
  }

  // The lure's elongated shadow — the heart of the game.
  if (lure.state === "in") {
    const sh = S.shadow;
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.angle);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, sh.rx);
    const hot = S.align.meter > 0.05;
    g.addColorStop(0, hot ? "rgba(255,190,70,0.55)" : "rgba(6,26,40,0.62)");
    g.addColorStop(0.7, hot ? "rgba(255,170,60,0.30)" : "rgba(6,26,40,0.38)");
    g.addColorStop(1, "rgba(6,26,40,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, sh.rx, sh.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hot ? "rgba(255,209,102,0.95)" : "rgba(190,235,240,0.55)";
    ctx.lineWidth = hot ? 3.4 : 2;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.ellipse(0, 0, sh.rx, sh.ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Axis line through the shadow.
    ctx.setLineDash([]);
    ctx.strokeStyle = hot ? GOLD : "rgba(190,235,240,0.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-sh.rx, 0); ctx.lineTo(sh.rx, 0);
    ctx.stroke();
    ctx.restore();
    text(ctx, "LURE SHADOW", sh.x, sh.y - sh.ry - 16, 14, hot ? GOLD : "rgba(220,245,248,0.9)", "center", 800);
  }

  // Fishing line from rod tip to lure (sagging curve, taut when hooked).
  const tipY = ROD_TIP.y + (S.mode === "reel" ? (S.tension / 100) * 34 : 0);
  ctx.strokeStyle = "rgba(245,248,250,0.92)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(ROD_TIP.x, tipY);
  const sag = lure.state === "hooked" ? 6 : 46;
  ctx.quadraticCurveTo((ROD_TIP.x + lure.x) / 2, Math.min(tipY, lure.y) + sag, lure.x, lure.y);
  ctx.stroke();

  // Lure: bright jig with feather tail.
  ctx.save();
  ctx.translate(lure.x, lure.y);
  ctx.rotate(Math.sin(S.time * 5) * 0.25);
  ctx.fillStyle = "#ffcf4d";
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 7, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e4572e";
  ctx.beginPath(); ctx.ellipse(4, -3, 7, 4.4, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#f2f2f2";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-6, 5); ctx.quadraticCurveTo(-16, 14, -8, 20);
  ctx.stroke();
  ctx.strokeStyle = "#ff8fab";
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-24, 2 + i * 7, -34, 6 + i * 11 + Math.sin(S.time * 8 + i) * 3);
    ctx.stroke();
  }
  ctx.restore();

  // Ripples where the lure sits.
  if (lure.state === "in") {
    ctx.strokeStyle = "rgba(220,248,250,0.55)";
    for (let i = 0; i < 3; i++) {
      const r = 16 + ((S.time * 26 + i * 17) % 48);
      ctx.globalAlpha = 0.55 * (1 - r / 64);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(lure.x, lure.y + 4, r, r * 0.30, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawParticles(ctx, S) {
  for (const p of S.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTideDial(ctx, S) {
  const cx = 640, cy = 86, r = 58;
  panel(ctx, cx - 168, 14, 336, 146);
  text(ctx, "TIDE CLOCK", cx, 34, 16, "#5a6b76", "center", 800);
  // Dial face with three phase arcs.
  const arcs = [
    ["flood", -Math.PI * 0.95, -Math.PI * 0.18, "#2e9db8"],
    ["slack", -Math.PI * 0.18, Math.PI * 0.22, "#c9b458"],
    ["ebb", Math.PI * 0.22, Math.PI * 0.95, "#7d5ba6"],
  ];
  ctx.lineWidth = 13;
  for (const [name, a0, a1, col] of arcs) {
    ctx.strokeStyle = col;
    ctx.globalAlpha = S.tide.phase === name ? 1 : 0.32;
    ctx.beginPath();
    ctx.arc(cx, cy + 8, r - 12, a0, a1);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Needle.
  const na = -Math.PI * 0.95 + S.tide.frac * Math.PI * 1.9;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 8);
  ctx.lineTo(cx + Math.cos(na) * (r - 20), cy + 8 + Math.sin(na) * (r - 20));
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(cx, cy + 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, "FLOOD →", cx - 104, 78, 15, "#1d7d99", "center", 800);
  text(ctx, "SLACK", cx + 108, 66, 15, "#8f7a2e", "center", 800);
  text(ctx, "← EBB", cx + 104, 104, 15, "#6a4a94", "center", 800);
  const label = S.tide.phase === "flood" ? "FLOOD — current runs right →"
    : S.tide.phase === "ebb" ? "EBB — ← current runs left"
    : "SLACK — still water, rare fish";
  text(ctx, label, cx, 146, 16.5, INK, "center", 800);
}

function drawTopHud(ctx, S) {
  panel(ctx, 16, 14, 300, 92);
  text(ctx, "TIDE SHADOW", 34, 42, 31, INK, "left", 900);
  text(ctx, "Fish strike the lure's SHADOW,", 34, 74, 15.5, "#43565f", "left", 600);
  text(ctx, "not the lure itself!", 34, 94, 15.5, "#43565f", "left", 600);

  panel(ctx, 964, 14, 300, 92);
  text(ctx, `CAUGHT  ${S.caught}`, 982, 42, 27, INK, "left", 900);
  text(ctx, `🪙 ${S.coins} coins   ·   score ${S.score}`, 982, 72, 18, "#7a5a12", "left", 800);
  const mins = Math.max(0, Math.floor(S.dayLeft / 60));
  const secs = Math.max(0, Math.floor(S.dayLeft % 60));
  text(ctx, `casts ${S.casts}  ·  day ${mins}:${String(secs).padStart(2, "0")}  ·  goal ${S.goal} coins`, 982, 94, 15.5, "#43565f", "left", 700);
}

function drawLog(ctx, S) {
  const x = 1012, y = 118, w = 252;
  panel(ctx, x, y, w, 330, "rgba(16,42,58,0.88)");
  text(ctx, "SPECIES LOG", x + 18, y + 28, 19, "#ffe9b8", "left", 900);
  const found = SPECIES.filter((sp) => (S.log[sp.id] || 0) > 0).length;
  text(ctx, `${found}/8 found`, x + w - 18, y + 28, 15, "#bfe3ea", "right", 700);
  SPECIES.forEach((sp, i) => {
    const ry = y + 62 + i * 35;
    const n = S.log[sp.id] || 0;
    // Mini fish swatch.
    ctx.save();
    ctx.translate(x + 30, ry);
    ctx.globalAlpha = n > 0 ? 1 : 0.30;
    ctx.fillStyle = sp.body;
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sp.fin;
    ctx.beginPath();
    ctx.moveTo(-13, 0); ctx.lineTo(-22, -8); ctx.lineTo(-22, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#10222e";
    ctx.beginPath(); ctx.arc(8, -2, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    text(ctx, n > 0 ? sp.name : "· · · unknown · · ·", x + 62, ry - 7, 15.5, n > 0 ? "#f4fbfa" : "#7d99a6", "left", 700);
    text(ctx, `${sp.phase} · ${sp.coins}🪙`, x + 62, ry + 11, 12.5, "#9fc4cf", "left", 600);
    text(ctx, n > 0 ? `✓ ×${n}` : "—", x + w - 18, ry, 17, n > 0 ? GOLD : "#5f7d8a", "right", 900);
  });
}

function drawAlignMeter(ctx, S) {
  if (S.lure.state !== "in" && S.mode !== "strike") return;
  const x = 416, y = 664, w = 472, h = 40;
  panel(ctx, x, y, w, h, "rgba(16,42,58,0.90)");
  text(ctx, "SHADOW ALIGNMENT", x + 16, y + h / 2, 15, "#ffe9b8", "left", 900);
  const bx = x + 196, bw = w - 212;
  rr(ctx, bx, y + 10, bw, 20, 10);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fill();
  const m = Math.max(0, Math.min(1, S.align.meter));
  if (m > 0.01) {
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, "#f2a541");
    g.addColorStop(1, GOLD);
    rr(ctx, bx, y + 10, bw * m, 20, 10);
    ctx.fillStyle = g;
    ctx.fill();
  }
  if (S.align.quality > 0) {
    text(ctx, `${Math.round(S.align.quality * 100)}%`, bx + bw / 2, y + h / 2, 15, INK, "center", 900);
  }
}

function drawPrompt(ctx, S) {
  let msg = null, sub = null, hot = false;
  if (S.over || S.shopOpen || S.helpOpen) return;
  if (S.mode === "strike") { msg = "⚡ STRIKE!  Press SPACE or CLICK ⚡"; hot = true; }
  else if (S.mode === "reel") { msg = "HOLD to reel — release when tension spikes!"; }
  else if (S.charging) { msg = `CAST POWER ${Math.round(S.power)}% — release to throw!`; }
  else if (S.lure.state === "ready") { msg = "Aim with the mouse · HOLD + release to cast"; sub = "Then drift the lure so its SHADOW covers a fish, lined up with the current arrows."; }
  else if (S.lure.state === "in") {
    msg = S.align.meter > 0.05 ? "SHADOW ALIGNED — hold it there…" : "A/D drift · W/S depth — cover a fish with the shadow";
    hot = S.align.meter > 0.05;
  }
  if (!msg) return;
  const w = Math.max(430, msg.length * 13.4);
  const x = 640 - w / 2, y = sub ? 168 : 176;
  panel(ctx, x, y, w, sub ? 62 : 44, hot ? "rgba(255,209,102,0.96)" : "rgba(250,246,234,0.93)");
  text(ctx, msg, 640, y + (sub ? 20 : 22), 21, INK, "center", 900);
  if (sub) text(ctx, sub, 640, y + 45, 14.5, "#43565f", "center", 600);
}

function drawReelBars(ctx, S) {
  if (S.mode !== "reel") return;
  const x = 416, y = 596, w = 472;
  panel(ctx, x, y, w, 60, "rgba(16,42,58,0.92)");
  text(ctx, "REEL", x + 16, y + 18, 14, "#bfe3ea", "left", 900);
  rr(ctx, x + 76, y + 9, w - 92, 17, 8);
  ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
  rr(ctx, x + 76, y + 9, (w - 92) * Math.min(1, S.reelProgress / 100), 17, 8);
  ctx.fillStyle = "#57c785"; ctx.fill();
  text(ctx, "TENSION", x + 16, y + 43, 14, "#ffd9c9", "left", 900);
  rr(ctx, x + 96, y + 34, w - 112, 17, 8);
  ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
  const t = Math.min(1, S.tension / 100);
  rr(ctx, x + 96, y + 34, (w - 112) * t, 17, 8);
  ctx.fillStyle = t > 0.78 ? "#e4572e" : t > 0.52 ? "#f2a541" : "#57c785";
  ctx.fill();
  if (S.surging) { panel(ctx, x + w / 2 - 104, y - 42, 208, 34, "rgba(140,44,24,0.92)"); text(ctx, "IT'S SURGING!", x + w / 2, y - 24, 18, "#ffe2d4", "center", 900); }
}

function drawShop(ctx, S) {
  const x = 330, y = 196, w = 620, h = 352;
  panel(ctx, x, y, w, h);
  text(ctx, "🛒  LURE SHOP", x + 28, y + 40, 30, INK, "left", 900);
  text(ctx, `day's worth: ${S.coins} 🪙`, x + w - 28, y + 40, 20, "#7a5a12", "right", 900);
  text(ctx, "Press 1 / 2 / 3 to buy · B or click SHOP to close", x + 28, y + 70, 15.5, "#43565f", "left", 600);
  UPGRADES.forEach((up, i) => {
    const ry = y + 96 + i * 78;
    const lvl = S.upgrades[up.id];
    const maxed = lvl >= up.prices.length;
    rr(ctx, x + 24, ry, w - 48, 66, 12);
    ctx.fillStyle = maxed ? "rgba(87,199,133,0.18)" : "rgba(46,125,140,0.10)";
    ctx.fill();
    ctx.strokeStyle = "rgba(16,34,46,0.25)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Key badge.
    rr(ctx, x + 40, ry + 14, 38, 38, 9);
    ctx.fillStyle = INK; ctx.fill();
    text(ctx, String(i + 1), x + 59, ry + 34, 21, "#ffe9b8", "center", 900);
    text(ctx, up.name, x + 94, ry + 24, 20, INK, "left", 900);
    text(ctx, up.desc, x + 94, ry + 47, 14.5, "#43565f", "left", 600);
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.beginPath();
      ctx.arc(x + w - 196 + p * 26, ry + 33, 9, 0, Math.PI * 2);
      ctx.fillStyle = p < lvl ? "#57c785" : "rgba(16,34,46,0.15)";
      ctx.fill();
    }
    text(ctx, maxed ? "MAXED ✓" : `${up.prices[lvl]} 🪙`, x + w - 44, ry + 33, 20,
      maxed ? "#2e7d4f" : (S.coins >= up.prices[lvl] ? "#7a5a12" : "#b0483a"), "right", 900);
  });
}

function drawBanner(ctx, S) {
  if (!S.banner || S.bannerT <= 0) return;
  const a = Math.min(1, S.bannerT / 0.4);
  ctx.save();
  ctx.globalAlpha = a;
  const w = Math.max(480, S.banner.length * 17);
  panel(ctx, 640 - w / 2, 238, w, 66, "rgba(255,209,102,0.97)");
  text(ctx, S.banner, 640, 272, 30, INK, "center", 900);
  ctx.restore();
}

function drawHelp(ctx, S) {
  const x = 300, y = 150, w = 680, h = 420;
  panel(ctx, x, y, w, h);
  text(ctx, "HOW TO PLAY — TIDE SHADOW", x + w / 2, y + 42, 27, INK, "center", 900);
  const lines = [
    "Fish here strike a lure's SHADOW, not the lure itself.",
    "1 · Aim with the mouse, HOLD and release to cast.",
    "2 · A/D (or ←/→) drift the lure · W/S (or ↑/↓) change depth lane.",
    "3 · Cover a fish with the shadow AND line its axis up with",
    "     the current arrows — watch the alignment meter fill gold.",
    "4 · When it strikes: SPACE / click fast, then HOLD to reel.",
    "     Release while it surges or the line will snap!",
    "The tide clock turns all day: FLOOD → SLACK → EBB.",
    "Each phase feeds different species — fill the log, earn coins,",
    "buy upgrades (B = shop), and reach the day's goal before dark.",
    "P pause · H help · M mute · R restart",
  ];
  lines.forEach((ln, i) => text(ctx, ln, x + 44, y + 92 + i * 29, 18, i === 0 ? "#8a4b12" : INK, "left", i === 0 ? 800 : 600));
}

function drawEnd(ctx, S) {
  ctx.fillStyle = "rgba(8,24,36,0.55)";
  ctx.fillRect(0, 0, W, H);
  const x = 340, y = 190, w = 600, h = 330;
  panel(ctx, x, y, w, h);
  text(ctx, S.won ? "🌅  A FINE DAY'S CATCH!" : "🌆  THE TIDE GOES OUT…", x + w / 2, y + 56, 34, INK, "center", 900);
  text(ctx, S.won ? `You beat the goal of ${S.goal} coins.` : `The goal was ${S.goal} coins — the shadow waits tomorrow.`,
    x + w / 2, y + 98, 18, "#43565f", "center", 600);
  const found = SPECIES.filter((sp) => (S.log[sp.id] || 0) > 0).length;
  text(ctx, `caught ${S.caught} fish   ·   ${found}/8 species   ·   ${S.coins} 🪙   ·   score ${S.score}`,
    x + w / 2, y + 150, 21, INK, "center", 900);
  text(ctx, "Press R or click to fish another day", x + w / 2, y + 220, 20, "#1d7d99", "center", 800);
}

function drawButtons(ctx, S) {
  // Bottom-left controls cluster (also clickable).
  const btns = [
    ["SHOP (B)", 16, 640, 118],
    ["HELP (H)", 144, 640, 118],
    [S.paused ? "RESUME (P)" : "PAUSE (P)", 272, 640, 128],
  ];
  S.buttons = btns.map(([label, x, y, w]) => ({ label, x, y, w, h: 44 }));
  for (const b of S.buttons) {
    panel(ctx, b.x, b.y, b.w, b.h, "rgba(250,246,234,0.92)");
    text(ctx, b.label, b.x + b.w / 2, b.y + 23, 16, INK, "center", 900);
  }
  text(ctx, "mouse aim · hold+release cast · A/D drift · W/S depth · SPACE strike/reel",
    16, 706, 14.5, "rgba(220,245,248,0.85)", "left", 600);
}

export function draw(ctx, S) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, S);
  drawWater(ctx, S);

  // Aim marker + cast arc preview.
  if (S.lure.state === "ready" && !S.over && !S.shopOpen) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,209,102,0.95)";
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.ellipse(S.aim.x, S.aim.y, 30, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(S.aim.x - 12, S.aim.y); ctx.lineTo(S.aim.x + 12, S.aim.y);
    ctx.moveTo(S.aim.x, S.aim.y - 12); ctx.lineTo(S.aim.x, S.aim.y + 12);
    ctx.stroke();
    if (S.charging) {
      ctx.strokeStyle = "rgba(255,240,200,0.85)";
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 9]);
      ctx.beginPath();
      const tx = ROD_TIP.x + (S.aim.x - ROD_TIP.x) * (0.35 + S.power / 130);
      const ty = S.aim.y;
      ctx.moveTo(ROD_TIP.x, ROD_TIP.y);
      ctx.quadraticCurveTo((ROD_TIP.x + tx) / 2, Math.min(ROD_TIP.y, ty) - 130 - S.power, tx, ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Fish under the shadow, then shadow/lure over them.
  for (const f of S.fish) drawFish(ctx, f, S.time, S.align.target === f && S.align.meter > 0.03);
  if (S.hookedFish) drawFish(ctx, S.hookedFish, S.time, true);
  drawShadowAndLure(ctx, S);
  drawDockAndAngler(ctx, S);
  drawParticles(ctx, S);

  drawTopHud(ctx, S);
  drawTideDial(ctx, S);
  drawLog(ctx, S);
  drawAlignMeter(ctx, S);
  drawReelBars(ctx, S);
  drawPrompt(ctx, S);
  drawButtons(ctx, S);
  if (S.shopOpen) drawShop(ctx, S);
  if (S.helpOpen) drawHelp(ctx, S);
  drawBanner(ctx, S);
  if (S.paused && !S.over) {
    ctx.fillStyle = "rgba(8,24,36,0.45)";
    ctx.fillRect(0, 0, W, H);
    text(ctx, "⏸ PAUSED — press P to resume", 640, 360, 36, "#ffe9b8", "center", 900);
  }
  if (S.over) drawEnd(ctx, S);
}
