// Tide Shadow — game logic, input, and staged screenshot states.
// Core idea: fish strike the lure's shadow when it covers them AND its
// axis lines up with the tidal current running through their lane.
import { SPECIES, UPGRADES } from "./species.js";
import { draw, LANES, ROD_TIP, W, H } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const params = new URLSearchParams(location.search);
const SEED = Number(params.get("seed") || 1) >>> 0;
const SHOT = params.get("shot") || "";

// Seeded RNG so staged shots and replays are deterministic.
let rngState = SEED || 1;
function rng() {
  rngState |= 0;
  rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const TIDE_CYCLE = 42; // seconds per full flood→slack→ebb turn

const S = {};
function reset() {
  rngState = SEED || 1;
  Object.assign(S, {
    time: 0,
    tideT: 4, // start inside FLOOD
    tide: { phase: "flood", frac: 0, dir: 1, strength: 1, sunT: 0.2 },
    fish: [],
    lure: { state: "ready", x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, lane: 1, tx: 0, ty: 0, flyT: 0 },
    shadow: { x: 0, y: 0, rx: 95, ry: 30, angle: 0 },
    align: { meter: 0, quality: 0, target: null },
    mode: "fish", // fish | strike | reel
    charging: false,
    power: 0,
    powerDir: 1,
    aim: { x: 660, y: LANES[1] },
    coins: 0,
    score: 0,
    caught: 0,
    casts: 14,
    dayLeft: 240,
    goal: 260,
    log: {},
    upgrades: { shadow: 0, line: 0, lens: 0 },
    shopOpen: false,
    helpOpen: false,
    paused: false,
    over: false,
    won: false,
    banner: "",
    bannerT: 0,
    tension: 0,
    reelProgress: 0,
    surging: false,
    surgeT: 0,
    strikeT: 0,
    hookedFish: null,
    particles: [],
    buttons: [],
    keys: {},
    mouseDown: false,
    alignPinged: false,
    reelTick: 0,
    spawnT: 0,
  });
  for (let i = 0; i < 7; i++) spawnFish(true);
}

function tideAt(t) {
  const frac = ((t % TIDE_CYCLE) + TIDE_CYCLE) % TIDE_CYCLE / TIDE_CYCLE;
  let phase, dir, strength;
  if (frac < 0.40) { phase = "flood"; dir = 1; strength = Math.sin((frac / 0.40) * Math.PI * 0.5 + 0.2); }
  else if (frac < 0.55) { phase = "slack"; dir = 0; strength = 0.12; }
  else { phase = "ebb"; dir = -1; strength = Math.sin(((frac - 0.55) / 0.45) * Math.PI * 0.5 + 0.2); }
  return { phase, frac, dir, strength: Math.min(1, strength), sunT: 0.08 + frac * 0.84 };
}

function spawnFish(anywhere = false) {
  const phase = S.tide.phase;
  const pool = SPECIES.filter((sp) => sp.phase === phase);
  const sp = pool[Math.floor(rng() * pool.length)] || SPECIES[0];
  const dir = rng() < 0.5 ? 1 : -1;
  const x = anywhere ? 380 + rng() * 560 : dir > 0 ? 330 : 990;
  S.fish.push({
    sp, x, y: LANES[sp.lane] + (rng() - 0.5) * 26,
    lane: sp.lane, dir, seed: rng() * 10, angle: 0,
    speedJitter: 0.8 + rng() * 0.45, turnT: 2 + rng() * 5,
  });
}

function shadowGeom() {
  // Sun low in the east (flood) throws the shadow long to the west;
  // by ebb the sun has crossed and the shadow flips the other way.
  const sunT = S.tide.sunT;
  const dx = (0.5 - sunT) * 230;
  const dy = 16 + Math.abs(0.5 - sunT) * 30;
  const len = 82 + Math.abs(0.5 - sunT) * 90 + S.upgrades.shadow * 26;
  S.shadow.x = S.lure.x + dx;
  S.shadow.y = S.lure.y + dy;
  S.shadow.rx = len;
  S.shadow.ry = 27 + S.upgrades.shadow * 4;
  S.shadow.angle = Math.atan2(dy, dx === 0 ? 0.001 : dx) * 0.42;
}

function alignment() {
  // Quality = shadow covers a fish × shadow axis matches current direction.
  const sh = S.shadow;
  let best = null, bestQ = 0;
  for (const f of S.fish) {
    const dx = f.x - sh.x, dy = f.y - sh.y;
    const ca = Math.cos(-sh.angle), sa = Math.sin(-sh.angle);
    const lx = dx * ca - dy * sa, ly = dx * sa + dy * ca;
    const cover = 1 - ((lx / sh.rx) ** 2 + (ly / (sh.ry * 1.7)) ** 2);
    if (cover <= 0) continue;
    // Axis alignment: shadow long axis vs lane flow (horizontal).
    const axis = Math.abs(Math.cos(sh.angle));
    const flowBonus = S.tide.phase === "slack" ? 0.85 : 0.45 + 0.55 * axis;
    const q = Math.min(1, cover * 1.25) * flowBonus;
    if (q > bestQ) { bestQ = q; best = f; }
  }
  return { target: best, quality: bestQ };
}

function burst(x, y, n, color, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, v = speed * (0.3 + rng() * 0.9);
    S.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      r: 2 + rng() * 3.6, life: 0.7 + rng() * 0.6, color,
    });
  }
}

function banner(msg) { S.banner = msg; S.bannerT = 2.6; }

function endDay() {
  S.over = true;
  S.won = S.coins >= S.goal;
  if (S.won) sfx.win();
}

function finishCast() {
  S.lure.state = "ready";
  S.lure.x = ROD_TIP.x; S.lure.y = ROD_TIP.y;
  S.align.meter = 0; S.align.target = null; S.alignPinged = false;
  S.mode = "fish";
  S.hookedFish = null;
  if (S.casts <= 0 || S.dayLeft <= 0) endDay();
}

function cast() {
  if (S.casts <= 0) { endDay(); return; }
  S.casts -= 1;
  const reach = 0.35 + S.power / 130;
  S.lure.tx = Math.min(985, ROD_TIP.x + (S.aim.x - ROD_TIP.x) * reach);
  S.lure.ty = S.aim.y;
  S.lure.state = "flying";
  S.lure.flyT = 0;
  S.lure.fromX = ROD_TIP.x; S.lure.fromY = ROD_TIP.y;
  sfx.cast();
}

function landLure() {
  S.lure.state = "in";
  S.lure.x = S.lure.tx; S.lure.y = S.lure.ty;
  S.lure.lane = LANES.reduce((bi, ly, i) => Math.abs(ly - S.lure.y) < Math.abs(LANES[bi] - S.lure.y) ? i : bi, 1);
  burst(S.lure.x, S.lure.y, 16, "#dff6f8", 110);
  sfx.splash();
}

function startStrike(fish) {
  S.mode = "strike";
  S.strikeT = 1.05;
  S.hookedFish = fish;
  S.fish = S.fish.filter((f) => f !== fish);
  fish.x = S.shadow.x; fish.y = S.shadow.y;
  fish.dir = fish.x > S.lure.x ? -1 : 1;
  burst(fish.x, fish.y, 22, "#ffd166", 170);
  sfx.strike();
  banner("⚡ IT STRUCK THE SHADOW!");
}

function hookFish() {
  S.mode = "reel";
  S.lure.state = "hooked";
  S.tension = 26;
  S.reelProgress = 6;
  S.surgeT = 1.4;
  sfx.splash();
}

function catchFish() {
  const sp = S.hookedFish.sp;
  S.caught += 1;
  S.coins += sp.coins;
  S.score += sp.coins * 10 + Math.round(S.align.quality * 50);
  S.log[sp.id] = (S.log[sp.id] || 0) + 1;
  burst(S.lure.x, S.lure.y, 34, "#ffd166", 210);
  burst(S.lure.x, S.lure.y, 18, "#dff6f8", 150);
  banner(`🎣 CAUGHT! ${sp.name}  +${sp.coins} coins`);
  sfx.caught();
  finishCast();
}

function snapLine() {
  burst(S.lure.x, S.lure.y, 20, "#ffb59d", 160);
  banner("💥 THE LINE SNAPPED!");
  sfx.snap();
  finishCast();
}

function buy(i) {
  const up = UPGRADES[i];
  const lvl = S.upgrades[up.id];
  if (lvl >= up.prices.length) { sfx.denied(); return; }
  const price = up.prices[lvl];
  if (S.coins < price) { sfx.denied(); banner(`Need ${price} 🪙 for ${up.name}`); return; }
  S.coins -= price;
  S.upgrades[up.id] = lvl + 1;
  banner(`✓ ${up.name} — level ${lvl + 1}`);
  sfx.buy();
}

function update(dt) {
  S.time += dt;
  if (S.bannerT > 0) S.bannerT -= dt;
  for (const p of S.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 330 * dt; p.life -= dt * 0.9;
  }
  S.particles = S.particles.filter((p) => p.life > 0);
  if (S.paused || S.over || S.shopOpen || S.helpOpen) return;

  S.tideT += dt;
  S.tide = tideAt(S.tideT);
  S.dayLeft -= dt;
  if (S.dayLeft <= 0) { S.dayLeft = 0; endDay(); return; }

  // Fish swim with the current, turn now and then, despawn off-lane ends.
  S.spawnT -= dt;
  if (S.spawnT <= 0 && S.fish.length < 8) { spawnFish(); S.spawnT = 1.6; }
  for (const f of S.fish) {
    const currentPush = S.tide.dir * 26 * S.tide.strength;
    f.x += (f.dir * f.sp.speed * f.speedJitter + currentPush) * dt;
    f.y += (LANES[f.lane] - f.y) * dt * 0.7;
    f.turnT -= dt;
    if (f.turnT <= 0) { f.dir *= -1; f.turnT = 3 + rng() * 6; }
    if (f.x < 322) { f.x = 322; f.dir = 1; }
    if (f.x > 998) { f.x = 998; f.dir = -1; }
    // Species that no longer feed in this phase drift away.
    if (f.sp.phase !== S.tide.phase && rng() < dt * 0.05) f.x = f.dir > 0 ? 1002 : 318;
  }
  S.fish = S.fish.filter((f) => f.x > 316 && f.x < 1004);

  // Charging a cast.
  if (S.charging) {
    S.power += S.powerDir * dt * 95;
    if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
    if (S.power <= 8) { S.power = 8; S.powerDir = 1; }
  }

  const lure = S.lure;
  if (lure.state === "flying") {
    lure.flyT += dt * 1.7;
    const t = Math.min(1, lure.flyT);
    lure.x = lure.fromX + (lure.tx - lure.fromX) * t;
    lure.y = lure.fromY + (lure.ty - lure.fromY) * t - Math.sin(t * Math.PI) * 150;
    if (t >= 1) landLure();
  } else if (lure.state === "in" && S.mode === "fish") {
    const drift = (S.keys.left ? -1 : 0) + (S.keys.right ? 1 : 0);
    lure.x += drift * 165 * dt + S.tide.dir * 13 * S.tide.strength * dt;
    if (S.keys.up && lure.lane > 0) lure.lane -= 1, S.keys.up = false;
    if (S.keys.down && lure.lane < 2) lure.lane += 1, S.keys.down = false;
    lure.y += (LANES[lure.lane] - lure.y) * Math.min(1, dt * 5);
    lure.x = Math.max(336, Math.min(985, lure.x));
    shadowGeom();
    const { target, quality } = alignment();
    S.align.target = target;
    S.align.quality = quality;
    if (target && quality > 0.34) {
      S.align.meter = Math.min(1, S.align.meter + dt * (0.45 + quality * 0.85));
      if (!S.alignPinged && S.align.meter > 0.25) { sfx.align(); S.alignPinged = true; }
      if (S.align.meter >= 1) startStrike(target);
    } else {
      S.align.meter = Math.max(0, S.align.meter - dt * 0.55);
      if (S.align.meter === 0) S.alignPinged = false;
    }
  } else if (S.mode === "strike") {
    shadowGeom();
    S.strikeT -= dt;
    if (S.hookedFish) {
      S.hookedFish.x += (S.lure.x - S.hookedFish.x) * dt * 3.2;
      S.hookedFish.y += (S.lure.y - S.hookedFish.y) * dt * 3.2;
    }
    if (S.strikeT <= 0) {
      banner("It slipped off the shadow…");
      if (S.hookedFish) { S.hookedFish.x = S.shadow.x; S.fish.push(S.hookedFish); }
      S.hookedFish = null;
      S.mode = "fish";
      S.align.meter = 0.35;
    }
  } else if (S.mode === "reel") {
    const holding = S.mouseDown || S.keys.space;
    S.surgeT -= dt;
    if (S.surgeT <= 0) {
      S.surging = !S.surging && rng() < 0.75;
      S.surgeT = S.surging ? 0.8 + rng() * 0.7 : 1.1 + rng() * 1.2;
    }
    const lineBonus = S.upgrades.line * 9;
    if (holding) {
      S.reelProgress += dt * (S.surging ? 7 : 21);
      S.tension += dt * ((S.surging ? 46 : 19) - lineBonus);
      S.reelTick -= dt;
      if (S.reelTick <= 0) { sfx.reel(); S.reelTick = 0.14; }
    } else {
      S.reelProgress = Math.max(0, S.reelProgress - dt * 3.5);
      S.tension -= dt * 34;
    }
    if (S.surging && !holding) S.tension += dt * 6;
    S.tension = Math.max(0, S.tension);
    // Hooked fish fights toward/away from the dock, leaping near the end.
    const f = S.hookedFish;
    if (f) {
      const homeX = 360 + (1 - S.reelProgress / 100) * 420;
      f.x += (homeX - f.x) * dt * 1.6 + (S.surging ? 60 * dt : 0);
      const leap = S.reelProgress > 72 ? Math.abs(Math.sin(S.time * 5.2)) * 120 : 0;
      f.y += ((LANES[f.lane] - leap) - f.y) * dt * 4;
      f.angle = Math.sin(S.time * 6) * 0.22;
      f.dir = -1;
      lure.x = f.x - f.sp.size * 0.5;
      lure.y = f.y;
      if (rng() < dt * 7) burst(f.x, f.y + 10, 3, "#dff6f8", 90);
    }
    shadowGeom();
    if (S.tension >= 100) snapLine();
    else if (S.reelProgress >= 100) catchFish();
  }
  if (lure.state === "in" || lure.state === "hooked") shadowGeom();
}

// ---------- Input ----------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (W / r.width),
    y: (e.clientY - r.top) * (H / r.height),
  };
}

canvas.addEventListener("pointermove", (e) => {
  const p = toGame(e);
  S.aim.x = Math.max(340, Math.min(985, p.x));
  S.aim.y = LANES.reduce((best, ly) => Math.abs(ly - p.y) < Math.abs(best - p.y) ? ly : best, LANES[1]);
});

canvas.addEventListener("pointerdown", (e) => {
  const p = toGame(e);
  for (const b of S.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.label.startsWith("SHOP")) S.shopOpen = !S.shopOpen;
      else if (b.label.startsWith("HELP")) S.helpOpen = !S.helpOpen;
      else S.paused = !S.paused;
      return;
    }
  }
  if (S.over) { reset(); return; }
  S.mouseDown = true;
  if (S.mode === "strike") hookFish();
  else if (S.lure.state === "ready" && !S.shopOpen && !S.helpOpen && !S.paused) {
    S.charging = true; S.power = 8; S.powerDir = 1;
  }
});

window.addEventListener("pointerup", () => {
  S.mouseDown = false;
  if (S.charging) { S.charging = false; cast(); }
});

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (k === "a" || k === "arrowleft") S.keys.left = true;
  if (k === "d" || k === "arrowright") S.keys.right = true;
  if (k === "w" || k === "arrowup") S.keys.up = true;
  if (k === "s" || k === "arrowdown") S.keys.down = true;
  if (k === " ") {
    S.keys.space = true;
    if (S.mode === "strike") hookFish();
    else if (S.lure.state === "ready" && !S.shopOpen && !S.helpOpen && !S.paused && !S.over) {
      S.charging = true; S.power = 8; S.powerDir = 1;
    }
  }
  if (k === "b") S.shopOpen = !S.shopOpen;
  if (k === "h") S.helpOpen = !S.helpOpen;
  if (k === "p") S.paused = !S.paused;
  if (k === "m") setMuted(!isMuted());
  if (k === "r") reset();
  if (S.shopOpen && ["1", "2", "3"].includes(k)) buy(Number(k) - 1);
});

window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (k === "a" || k === "arrowleft") S.keys.left = false;
  if (k === "d" || k === "arrowright") S.keys.right = false;
  if (k === " ") {
    S.keys.space = false;
    if (S.charging) { S.charging = false; cast(); }
  }
});

// ---------- Staged screenshot states (?shot=...&seed=1) ----------
function stage(shot) {
  reset();
  const byId = (id) => SPECIES.find((sp) => sp.id === id);
  const mkFish = (id, x, lane, dir) => ({ sp: byId(id), x, y: LANES[lane], lane, dir, seed: x / 97, angle: 0, speedJitter: 1, turnT: 99 });

  if (shot === "start") {
    S.time = 6.2; S.tideT = 5; S.tide = tideAt(S.tideT);
    S.fish = [mkFish("mullet", 560, 0, 1), mkFish("bream", 760, 1, -1), mkFish("anchovy", 880, 0, -1),
              mkFish("shadowfin", 640, 1, 1), mkFish("eel", 820, 2, -1), mkFish("carp", 500, 2, 1)];
    S.lure.state = "in"; S.lure.x = 700; S.lure.y = LANES[1]; S.lure.lane = 1;
    S.casts = 14;
    shadowGeom();
  } else if (shot === "play") {
    S.time = 9.4; S.tideT = 6; S.tide = tideAt(S.tideT); // FLOOD
    const king = mkFish("king", 0, 1, 1);
    S.fish = [mkFish("mullet", 480, 0, 1), mkFish("runner", 900, 0, -1), king, mkFish("eel", 860, 2, -1)];
    S.lure.state = "in"; S.lure.x = 700; S.lure.y = LANES[1]; S.lure.lane = 1;
    S.upgrades.lens = 1;
    shadowGeom();
    king.x = S.shadow.x + 6; king.y = S.shadow.y; // big fish inside the shadow
    S.align.meter = 0.86; S.align.quality = 0.93; S.align.target = king;
    S.caught = 3; S.coins = 64; S.score = 690; S.casts = 11;
    S.log = { mullet: 2, bream: 1 };
  } else if (shot === "catch") {
    S.time = 14.8; S.tideT = 30; S.tide = tideAt(S.tideT); // EBB
    S.fish = [mkFish("runner", 880, 0, -1), mkFish("mullet", 520, 0, 1), mkFish("eel", 900, 2, 1)];
    const sf = mkFish("shadowfin", 560, 1, -1);
    sf.y = LANES[1] - 118; sf.angle = -0.38; // leaping on the line
    S.hookedFish = sf;
    S.mode = "reel";
    S.lure.state = "hooked"; S.lure.x = sf.x - 34; S.lure.y = sf.y;
    S.reelProgress = 82; S.tension = 58; S.surging = true;
    S.caught = 4; S.coins = 104; S.score = 1120; S.casts = 10;
    S.log = { mullet: 2, bream: 1, shadowfin: 1 };
    S.banner = "🎣 CAUGHT! Shadowfin  +40 coins"; S.bannerT = 2.6;
    shadowGeom();
    burst(sf.x, sf.y + 26, 26, "#dff6f8", 170);
    burst(sf.x, sf.y, 14, "#ffd166", 150);
    for (const p of S.particles) p.life = 1;
  } else if (shot === "shop") {
    S.time = 20.5; S.tideT = 19; S.tide = tideAt(S.tideT); // SLACK
    S.fish = [mkFish("carp", 520, 1, 1), mkFish("eel", 840, 2, -1), mkFish("mullet", 700, 0, -1)];
    S.lure.state = "in"; S.lure.x = 620; S.lure.y = LANES[1]; S.lure.lane = 1;
    S.shopOpen = true;
    S.caught = 6; S.coins = 148; S.score = 1540; S.casts = 8;
    S.upgrades = { shadow: 1, line: 1, lens: 0 };
    S.log = { mullet: 2, bream: 1, carp: 1, eel: 1, shadowfin: 1 };
    shadowGeom();
  }
  // Freeze staged frames: render once, no simulation drift.
  S.staged = true;
}

// ---------- Boot + loop ----------
function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener("resize", fit);
fit();

if (SHOT) {
  stage(SHOT);
  draw(ctx, S);
} else {
  reset();
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw(ctx, S);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
