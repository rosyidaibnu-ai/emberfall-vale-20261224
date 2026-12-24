// Emberfall Vale — game state, input, quests, vehicles and the main loop.
// You are Wrenna the cartographer: gather three sunshards, carry them down the coast
// road, sail Lake Lumen, and relight the isle, north and dune beacons.

import { WORLD, LANDMARKS, QUESTS, NPC_CAST, DIALOGUE, SHARD_SPOTS, BUILDINGS } from "./world-data.js";
import { scatterWorld, isWater, biomeAt, distToRoad, mulberry } from "./terrain.js";
import { drawGround, drawRoads, drawDocksAndBridge, drawTree, drawRock, drawBuilding,
  drawStandingStones, drawPerson, drawHorse, drawBoat, drawCollectible, drawWolf,
  drawLamp, drawQuestMarker, drawFlame } from "./render-world.js";
import { paintMapCanvas, drawHud, drawBigMap, drawDialogue, drawTitle, drawHelp,
  drawPause, drawVictory, nearestLandmark } from "./render-hud.js";
import { ValeAudio } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const audio = new ValeAudio();
const mapCanvas = paintMapCanvas();
const scatter = scatterWorld();
const params = new URLSearchParams(location.search);
const scene = params.get("scene");

const SHARD_ROUTES = [
  [[1500, 3150], [1250, 2620], [940, 2020], [980, 2140]],
  [[1500, 3150], [1250, 2620], [940, 2020], [1080, 1560], [1240, 1260]],
  [[1180, 1180], [1750, 1020], [2450, 860], [2520, 960]],
];

function freshState() {
  return {
    mode: "title", clock: 9.6, time: 0, weather: "clear", weatherTimer: 70,
    player: { x: 1500, y: 3340, faceX: 0, faceY: -1, speedNow: 0, walkPhase: 0,
      hp: 100, maxHp: 100, stamina: 100, cloak: "#7a3b5e", hat: "#e8dcc0", scarf: "#c94f3d" },
    horse: { x: 1660, y: 3310, faceX: -1, faceY: 0, speedNow: 0, walkPhase: 0 },
    boat: { x: 3210, y: 4340, faceX: 1, faceY: 0, speedNow: 0, walkPhase: 0 },
    lakeBoat: { x: 3520, y: 3120, faceX: 0, faceY: -1, speedNow: 0, walkPhase: 0 },
    riding: false, sailing: null, questIdx: 0, shards: 0, shardTaken: [false, false, false],
    inventory: { coin: 12, herb: 2, crystal: 0, glassflower: 0 },
    discovered: new Set(["bramblewick"]), litBeacons: new Set(),
    dialogue: null, toast: null, prompt: null, wolvesDefeated: 0,
    swordSwing: 0, swordAngle: 0, hurtFlash: 0, stepTimer: 0, zoom: 1, camBiasY: 0,
    npcs: NPC_CAST.map((n) => ({ ...n, faceX: 1, faceY: 0, speedNow: 0, walkPhase: 0, tx: n.x, ty: n.y, wait: Math.random() * 3 })),
    wolves: [], particles: [],
  };
}
let state = freshState();
const rng = mulberry(777);
for (let i = 0; i < 11; i++) { // wolves haunt forest, snow and dune edges
  const spots = [[1900, 1500], [2900, 1300], [800, 1500], [5000, 1500], [5800, 3200], [2100, 2400],
    [4600, 3400], [1300, 800], [3600, 1100], [6200, 2400], [2600, 3800]];
  const [x, y] = spots[i];
  state.wolves.push({ x, y, homeX: x, homeY: y, faceX: 1, faceY: 0, speedNow: 0, walkPhase: 0, hp: 3, maxHp: 3, bite: 0, tx: x, ty: y, wait: rng() * 2 });
}
const shardItems = SHARD_SPOTS.map(([x, y], i) => ({ x, y, kind: "shard", taken: false, phase: i * 2.1, shardIndex: i }));

// ---- saving -------------------------------------------------------------
const SAVE_KEY = "emberfall-vale-save-v1";
let hasSave = false;
function save() {
  if (scene) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      x: state.player.x, y: state.player.y, questIdx: state.questIdx, shards: state.shards,
      shardTaken: state.shardTaken, inventory: state.inventory, clock: state.clock,
      discovered: [...state.discovered], litBeacons: [...state.litBeacons], wolvesDefeated: state.wolvesDefeated,
    }));
  } catch { /* private mode: play on without saving */ }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw); hasSave = true;
    Object.assign(state.player, { x: s.x, y: s.y });
    state.questIdx = s.questIdx; state.shards = s.shards; state.shardTaken = s.shardTaken;
    state.inventory = s.inventory; state.clock = s.clock;
    state.discovered = new Set(s.discovered); state.litBeacons = new Set(s.litBeacons);
    state.wolvesDefeated = s.wolvesDefeated || 0;
    shardItems.forEach((it, i) => { it.taken = !!s.shardTaken[i]; });
  } catch { hasSave = false; }
}
load();

// ---- scenic bookmarks: ?scene=cover|map|quest|sail frames the vale's best views ----
function applyScene(name) {
  const p = state.player;
  if (name === "cover") {
    state.mode = "play"; state.clock = 16.9; state.questIdx = 2; state.shards = 3;
    state.shardTaken = [true, true, true]; shardItems.forEach((i) => i.taken = true);
    state.inventory = { coin: 47, herb: 4, crystal: 3, glassflower: 2 };
    state.discovered = new Set(["bramblewick", "windmill", "stones", "duskspire", "port"]);
    state.riding = true; state.zoom = 0.92; state.horse.x = 1560; state.horse.y = 3260; state.horse.faceX = 1;
    p.x = state.horse.x; p.y = state.horse.y; p.faceX = 1; p.faceY = 0;
    toast("✦ Three sunshards gathered — ride the coast road east!", 999);
  } else if (name === "map") {
    applyScene("cover"); state.mode = "map"; state.toast = null;
    state.discovered = new Set(LANDMARKS.map((l) => l.id).filter((id) => id !== "frostmere"));
  } else if (name === "quest") {
    state.mode = "play"; state.clock = 10.2; state.questIdx = 0;
    p.x = 1490; p.y = 3200; p.faceX = 1; p.faceY = -0.4;
    startDialogue(state.npcs[0]);
  } else if (name === "sail") {
    state.mode = "play"; state.clock = 17.1; state.questIdx = 3; state.shards = 3;
    state.shardTaken = [true, true, true]; shardItems.forEach((i) => i.taken = true);
    state.inventory = { coin: 58, herb: 3, crystal: 4, glassflower: 2 };
    state.discovered = new Set(["bramblewick", "windmill", "stones", "duskspire", "port", "lighthouse", "lake"]);
    state.sailing = state.lakeBoat;
    state.lakeBoat.x = 3360; state.lakeBoat.y = 2890; state.zoom = 0.86; state.camBiasY = -170; state.lakeBoat.faceX = 1; state.lakeBoat.speedNow = 240;
    p.x = state.lakeBoat.x; p.y = state.lakeBoat.y; p.faceX = 1; p.faceY = -0.3;
    toast("⛵ Lake Lumen — sail for the Isle Shrine beacon", 999);
  }
}
function toast(text, seconds = 4.5) { state.toast = { text, until: state.time + seconds }; }
if (scene) applyScene(scene);

// ---- input ---------------------------------------------------------------
const keys = new Set();
let mouse = { x: 0, y: 0 };
addEventListener("keydown", (e) => {
  audio.ensure();
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  if (state.mode === "title" && (k === "enter" || k === " ")) startPlay();
  else if (state.mode === "victory" && k === "enter") state.mode = "play";
  else if (k === "m") state.mode = state.mode === "map" ? "play" : "map";
  else if (k === "h") state.mode = state.mode === "help" ? "play" : "help";
  else if (k === "escape" || k === "p") state.mode = ["map", "help", "pause"].includes(state.mode) ? "play" : "pause";
  else if (k === "e" && state.mode === "play") interact();
  else if (k === "f" && state.mode === "play") eatHerb();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("mousemove", (e) => { mouse = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener("mousedown", (e) => {
  audio.ensure(); mouse = { x: e.clientX, y: e.clientY };
  if (state.mode === "title") startPlay();
  else if (state.mode === "victory") state.mode = "play";
  else if (state.mode === "help") state.mode = "play";
  else if (state.mode === "play") {
    if (state.dialogue) advanceDialogue();
    else swingSword();
  }
});
addEventListener("wheel", (e) => { state.zoom = Math.max(0.62, Math.min(1.45, state.zoom - Math.sign(e.deltaY) * 0.09)); }, { passive: true });
function startPlay() { state.mode = "play"; toast("✦ Task: speak with Elder Maren by the well"); announce("Emberfall Vale. Task: speak with Elder Maren."); }
function announce(s) { statusEl.textContent = s; }
function eatHerb() {
  if (state.inventory.herb > 0 && state.player.hp < state.player.maxHp) {
    state.inventory.herb--; state.player.hp = Math.min(state.player.maxHp, state.player.hp + 35);
    toast("✿ You eat a sweet herb and feel mended."); audio.pickup();
  }
}
function swingSword() {
  if (state.riding || state.sailing) return;
  const cam = camera();
  const wx = cam.x + mouse.x / state.zoom, wy = cam.y + mouse.y / state.zoom;
  state.swordAngle = Math.atan2(wy - state.player.y, wx - state.player.x);
  state.swordSwing = 0.28; audio.swish();
  for (const w of state.wolves) {
    if (w.hp > 0 && Math.hypot(w.x - state.player.x, w.y - state.player.y) < 105) {
      w.hp--; w.x += Math.cos(state.swordAngle) * 46; w.y += Math.sin(state.swordAngle) * 46;
      burst(w.x, w.y - 30, "#e8eef5", 10);
      if (w.hp <= 0) { state.wolvesDefeated++; state.inventory.coin += 6; toast("🐺 Wolf seen off! +6 coins from a grateful road"); audio.questDone(); }
    }
  }
}

// ---- interaction & quests -------------------------------------------------
function nearestNpc() {
  let best = null, bd = 125;
  for (const n of state.npcs) { const d = Math.hypot(n.x - state.player.x, n.y - state.player.y); if (d < bd) { bd = d; best = n; } }
  return best;
}
function startDialogue(npc) {
  state.dialogue = { name: npc.name, cloak: npc.cloak, hat: npc.hat, lines: DIALOGUE[npc.name] || ["Fine road, this."], line: 0 };
  audio.talk();
}
function advanceDialogue() {
  const d = state.dialogue; if (!d) return;
  if (d.line < d.lines.length - 1) { d.line++; audio.talk(); return; }
  const name = d.name; state.dialogue = null;
  if (name === "Elder Maren" && state.questIdx === 0) advanceQuest("✦ New task: gather the 3 sunshards");
  else if (name === "Keeper Wren" && state.questIdx === 2) advanceQuest("✦ New task: sail Lake Lumen to the Isle Shrine");
  else if (name === "Elder Maren" && state.questIdx === 6) { state.mode = "victory"; audio.beaconLit(); save(); }
}
function advanceQuest(msg) {
  state.questIdx++; toast(msg, 6); audio.questDone(); save();
  const q = QUESTS[state.questIdx]; if (q) announce(`New task: ${q.text}`);
}
function interact() {
  if (state.dialogue) return advanceDialogue();
  const p = state.player;
  if (state.sailing) { // step ashore wherever land is near
    for (let r = 70; r <= 190; r += 30) for (let a = 0; a < 6.28; a += 0.5) {
      const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      if (!isWater(x, y)) { p.x = x; p.y = y; state.sailing = null; audio.splash(); toast("⚓ Ashore."); return; }
    }
    toast("⛵ No shore within reach — sail closer to land."); return;
  }
  if (state.riding) { state.riding = false; p.x = state.horse.x + 40; p.y = state.horse.y + 26; toast("🐴 You dismount. Good horse."); return; }
  const npc = nearestNpc();
  if (npc) return startDialogue(npc);
  if (Math.hypot(state.horse.x - p.x, state.horse.y - p.y) < 125) {
    state.riding = true; audio.neigh(); toast("🐴 Mounted — Shift to gallop, E to dismount."); return;
  }
  for (const boat of [state.boat, state.lakeBoat]) {
    if (Math.hypot(boat.x - p.x, boat.y - p.y) < 170) {
      state.sailing = boat; p.x = boat.x; p.y = boat.y; audio.splash();
      toast("⛵ Aboard — WASD to sail, E to step ashore."); return;
    }
  }
}
function checkQuestPlaces() {
  const p = state.player, q = QUESTS[state.questIdx];
  if (!q) return;
  const beacons = { sail: ["shrine", 3720, 2480, "🔥 The Isle Shrine beacon blazes over Lake Lumen!"],
    north: ["north", 4650, 720, "🔥 The North Beacon answers across the snowfields!"],
    dune: ["dune", 6120, 2050, "🔥 The Dune Beacon burns — all three beacons are lit!"] };
  const b = beacons[q.id];
  if (b && Math.hypot(p.x - b[1], p.y - b[2]) < 185 && !state.sailing) {
    state.litBeacons.add(b[0]); burst(b[1], b[2] - 60, "#ffc440", 42); audio.beaconLit();
    advanceQuest(b[3]);
  }
}
function burst(x, y, colour, n) {
  for (let i = 0; i < n; i++) state.particles.push({
    x, y, vx: (Math.random() - 0.5) * 190, vy: -Math.random() * 190 - 30,
    life: 0.9 + Math.random() * 0.7, colour, size: 2.5 + Math.random() * 3.5, grav: 240 });
}

// ---- movement --------------------------------------------------------------
function blocked(x, y, forBoat) {
  if (x < 70 || y < 70 || x > WORLD.w - 70 || y > WORLD.h - 70) return true;
  if (forBoat) return !isWater(x, y);
  if (isWater(x, y)) return true;
  for (const b of BUILDINGS) {
    const r = b.kind === "castle" ? 150 : b.kind === "well" ? 44 : b.w * 0.4;
    if (Math.hypot(x - b.x, y - b.y - 6) < r) return true;
  }
  return false;
}
function moveActor(actor, dx, dy, forBoat = false) {
  if (!blocked(actor.x + dx, actor.y, forBoat)) actor.x += dx;
  if (!blocked(actor.x, actor.y + dy, forBoat)) actor.y += dy;
}
function updatePlayer(dt) {
  const p = state.player;
  let ix = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
  let iy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
  const len = Math.hypot(ix, iy) || 1; ix /= len; iy /= len;
  const sprint = keys.has("shift") && p.stamina > 1 && (ix || iy);
  const vehicle = state.sailing || (state.riding ? state.horse : null);
  let speed = state.sailing ? 345 : state.riding ? (sprint ? 575 : 415) : (sprint ? 355 : 238);
  if (!vehicle && biomeAt(p.x, p.y) === "dune") speed *= 0.82;
  if (!vehicle && biomeAt(p.x, p.y) === "snow") speed *= 0.88;
  if (distToRoad(p.x, p.y) < 30 && !state.sailing) speed *= 1.14; // roads are faster: choose your route
  p.stamina = Math.max(0, Math.min(100, p.stamina + (sprint ? -26 : 17) * dt));
  const actor = vehicle || p;
  const ox = actor.x, oy = actor.y;
  if (ix || iy) {
    moveActor(actor, ix * speed * dt, iy * speed * dt, !!state.sailing);
    p.faceX = ix || p.faceX; p.faceY = iy;
    if (vehicle) { vehicle.faceX = ix || vehicle.faceX; p.x = vehicle.x; p.y = vehicle.y; }
  }
  const moved = Math.hypot(actor.x - ox, actor.y - oy);
  actor.speedNow = dt ? moved / dt : 0; p.speedNow = actor.speedNow;
  actor.walkPhase += moved * (state.riding ? 0.045 : 0.075);
  if (!vehicle) p.walkPhase = actor.walkPhase;
  if (moved > 1 && !state.sailing) {
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) { audio.footstep(distToRoad(p.x, p.y) < 30); state.stepTimer = sprint || state.riding ? 0.24 : 0.36; }
    if (state.riding && Math.random() < 0.35) state.particles.push({ x: p.x - p.faceX * 40, y: p.y + 8, vx: -p.faceX * 40, vy: -22, life: 0.7, colour: "rgba(205,176,124,0.8)", size: 5, grav: -30 });
  }
  if (state.sailing && moved > 1 && Math.random() < 0.6)
    state.particles.push({ x: p.x - p.faceX * 55, y: p.y + 12, vx: -p.faceX * 60, vy: 8, life: 0.8, colour: "rgba(255,255,255,0.85)", size: 4, grav: 0 });
  p.hp = Math.min(p.maxHp, p.hp + dt * 0.55); // the road mends you slowly
}
function updateNpcs(dt) {
  for (const n of state.npcs) {
    if (state.dialogue && state.dialogue.name === n.name) { n.speedNow = 0; continue; }
    n.wait -= dt;
    const d = Math.hypot(n.tx - n.x, n.ty - n.y);
    if (d < 14) {
      n.speedNow = 0;
      if (n.wait <= 0) { n.tx = n.home[0] + (Math.random() - 0.5) * 360; n.ty = n.home[1] + (Math.random() - 0.5) * 300; n.wait = 2 + Math.random() * 4; }
    } else if (!isWater(n.tx, n.ty)) {
      const sp = n.role === "child" ? 128 : 82;
      n.faceX = (n.tx - n.x) / d; n.faceY = (n.ty - n.y) / d;
      n.x += n.faceX * sp * dt; n.y += n.faceY * sp * dt; n.speedNow = sp; n.walkPhase += sp * dt * 0.075;
    }
  }
}
function updateWolves(dt) {
  const p = state.player;
  for (const w of state.wolves) {
    if (w.hp <= 0) continue;
    w.bite -= dt;
    const dp = Math.hypot(p.x - w.x, p.y - w.y);
    let tx, ty, sp;
    if (dp < 430 && !state.sailing) { tx = p.x; ty = p.y; sp = 205; }
    else {
      w.wait -= dt;
      if (Math.hypot(w.tx - w.x, w.ty - w.y) < 20 && w.wait <= 0) {
        w.tx = w.homeX + (Math.random() - 0.5) * 700; w.ty = w.homeY + (Math.random() - 0.5) * 560; w.wait = 2 + Math.random() * 3;
      }
      tx = w.tx; ty = w.ty; sp = 88;
    }
    const d = Math.hypot(tx - w.x, ty - w.y) || 1;
    if (d > 54) {
      w.faceX = (tx - w.x) / d; w.faceY = (ty - w.y) / d;
      const nx = w.x + w.faceX * sp * dt, ny = w.y + w.faceY * sp * dt;
      if (!isWater(nx, ny)) { w.x = nx; w.y = ny; }
      w.speedNow = sp; w.walkPhase += sp * dt * 0.06;
    } else {
      w.speedNow = 0;
      if (dp < 78 && w.bite <= 0 && !state.riding) {
        w.bite = 1.15; p.hp -= 9; state.hurtFlash = 0.35; audio.hurt();
        toast("🐺 A wolf snaps at you — click to swing your sword!");
        if (p.hp <= 0) { p.hp = 55; p.x = 1500; p.y = 3340; state.riding = false; state.sailing = null; toast("🌿 Elder Maren's herbs bring you round in Bramblewick."); }
      }
    }
  }
}
function updatePickups() {
  const p = state.player;
  for (const c of [...scatter.collectibles, ...shardItems]) {
    if (c.taken || Math.hypot(c.x - p.x, c.y - p.y) > 62) continue;
    c.taken = true; audio.pickup(); burst(c.x, c.y - 14, "#ffd76a", 14);
    if (c.kind === "shard") {
      state.shardTaken[c.shardIndex] = true; state.shards++;
      toast(`◆ Sunshard gathered! (${state.shards} / 3)`, 5);
      if (state.shards >= 3 && state.questIdx === 1) advanceQuest("✦ All 3 sunshards! Ride the coast road to Keeper Wren");
    } else {
      state.inventory[c.kind] += c.kind === "coin" ? 5 : 1;
      toast(c.kind === "coin" ? "● +5 coins" : `✿ +1 ${c.kind === "glassflower" ? "glass flower" : c.kind}`);
    }
    save();
  }
  for (const lm of LANDMARKS) {
    if (!state.discovered.has(lm.id) && Math.hypot(lm.x - p.x, lm.y - p.y) < 430) {
      state.discovered.add(lm.id); toast(`✦ Landmark discovered: ${lm.name} — ${lm.note}`, 5.5); audio.questDone(); save();
    }
  }
}
function updatePrompt() {
  const p = state.player;
  if (state.dialogue) { state.prompt = null; return; }
  if (state.sailing) { state.prompt = "E — step ashore"; return; }
  if (state.riding) { state.prompt = "E — dismount"; return; }
  const npc = nearestNpc();
  if (npc) { state.prompt = `E — talk to ${npc.name}`; return; }
  if (Math.hypot(state.horse.x - p.x, state.horse.y - p.y) < 125) { state.prompt = "E — mount your horse"; return; }
  for (const boat of [state.boat, state.lakeBoat])
    if (Math.hypot(boat.x - p.x, boat.y - p.y) < 170) { state.prompt = "E — board the boat"; return; }
  state.prompt = null;
}

// ---- camera & rendering -----------------------------------------------------
function resize() {
  canvas.width = Math.min(innerWidth, 1680);
  canvas.height = Math.round(canvas.width * innerHeight / innerWidth);
  canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px";
}
addEventListener("resize", resize); resize();
function camera() {
  const view = { w: canvas.width / state.zoom, h: canvas.height / state.zoom };
  let cx = state.player.x, cy = state.player.y + (state.camBiasY || 0);
  if (state.mode === "title") { cx = 1520 + Math.sin(state.time * 0.07) * 260; cy = 3180 + Math.cos(state.time * 0.05) * 130; }
  return {
    x: Math.max(0, Math.min(WORLD.w - view.w, cx - view.w / 2)),
    y: Math.max(0, Math.min(WORLD.h - view.h, cy - view.h / 2)),
    view,
  };
}
function questRoute() {
  const q = QUESTS[state.questIdx]; if (!q) return null;
  if (q.id === "shards") {
    const next = state.shardTaken.findIndex((t) => !t);
    return next >= 0 ? SHARD_ROUTES[next] : q.route;
  }
  return q.route;
}
function questTarget() {
  const q = QUESTS[state.questIdx]; if (!q) return null;
  if (q.id === "shards") { const next = state.shardTaken.findIndex((t) => !t); if (next >= 0) return SHARD_SPOTS[next]; }
  return q.target;
}
const visible = (o, cam, m = 190) => o.x > cam.x - m && o.x < cam.x + cam.view.w + m && o.y > cam.y - m && o.y < cam.y + cam.view.h + m;

function drawWorld() {
  const cam = camera(), t = state.time;
  ctx.save(); ctx.scale(state.zoom, state.zoom);
  drawGround(ctx, cam, cam.view, t);
  drawRoads(ctx, cam, state.mode === "title" ? null : questRoute(), t);
  drawDocksAndBridge(ctx, cam);
  // ground dressing
  for (const f of scatter.flowers) if (visible(f, cam, 60)) {
    const cols = ["#f2b8c6", "#ffd76a", "#c9a7e8", "#ffffff"];
    ctx.fillStyle = cols[(f.hue * 4) | 0];
    for (let i = 0; i < f.n; i++) { ctx.beginPath(); ctx.arc(f.x - cam.x + Math.sin(i * 2.4 + f.hue * 9) * 20, f.y - cam.y + Math.cos(i * 1.9) * 13, 3.6, 0, 6.29); ctx.fill(); }
  }
  ctx.strokeStyle = "rgba(70,125,60,0.65)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (const r of scatter.reeds) if (visible(r, cam, 60)) {
    for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(r.x - cam.x + dx, r.y - cam.y); ctx.quadraticCurveTo(r.x - cam.x + dx + Math.sin(t * 1.4 + r.x) * 3, r.y - cam.y - 20, r.x - cam.x + dx * 1.6, r.y - cam.y - 34); ctx.stroke(); }
  }
  // depth-sorted actors and scenery
  const drawables = [];
  for (const tree of scatter.trees) if (visible(tree, cam)) drawables.push({ y: tree.y, draw: () => drawTree(ctx, tree, cam, t) });
  for (const rock of scatter.rocks) if (visible(rock, cam)) drawables.push({ y: rock.y, draw: () => drawRock(ctx, rock, cam) });
  for (const b of BUILDINGS) if (visible(b, cam, 340)) drawables.push({ y: b.y + 30, draw: () => drawBuilding(ctx, b, cam, t, state.litBeacons) });
  for (const l of scatter.lamps) if (visible(l, cam, 120)) drawables.push({ y: l.y, draw: () => drawLamp(ctx, l, cam, t, nightAmount()) });
  for (const c of [...scatter.collectibles, ...shardItems]) if (!c.taken && visible(c, cam, 80)) drawables.push({ y: c.y, draw: () => drawCollectible(ctx, c, cam, t) });
  if (visible({ x: 1180, y: 1180 }, cam, 260)) drawables.push({ y: 1240, draw: () => drawStandingStones(ctx, cam, t) });
  for (const n of state.npcs) if (visible(n, cam)) {
    const isQuestNpc = (n.name === "Elder Maren" && [0, 6].includes(state.questIdx)) || (n.name === "Keeper Wren" && state.questIdx === 2);
    drawables.push({ y: n.y, draw: () => drawPerson(ctx, n, cam, t, { name: n.name, questMark: isQuestNpc }) });
  }
  for (const w of state.wolves) if (w.hp > 0 && visible(w, cam)) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, cam, t) });
  drawables.push({ y: state.horse.y, draw: () => drawHorse(ctx, state.horse, cam, t, state.riding ? state.player : null) });
  for (const boat of [state.boat, state.lakeBoat])
    drawables.push({ y: boat.y, draw: () => drawBoat(ctx, boat, cam, t, state.sailing === boat ? state.player : null) });
  if (!state.riding && !state.sailing)
    drawables.push({ y: state.player.y, draw: () => drawPerson(ctx, state.player, cam, t, { lantern: true, swordSwing: state.swordSwing, swordAngle: state.swordAngle }) });
  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.draw());
  // lit beacon flames + lighthouse beam
  for (const [id, x, y] of [["shrine", 3720, 2480], ["north", 4650, 720], ["dune", 6120, 2050]])
    if (state.litBeacons.has(id)) drawFlame(ctx, x - cam.x, y - 96 - cam.y, t, 1.7);
  const target = questTarget();
  if (target && state.mode !== "title") drawQuestMarker(ctx, target[0] - cam.x, target[1] - 74 - cam.y, t);
  // particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
    ctx.fillStyle = pt.colour; ctx.beginPath(); ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawAtmosphere(cam);
}
function nightAmount() {
  const c = state.clock;
  if (c < 5.5 || c > 20) return 1;
  if (c < 7.5) return 1 - (c - 5.5) / 2;
  if (c > 17.5) return (c - 17.5) / 2.5;
  return 0;
}
function drawAtmosphere(cam) {
  const W = canvas.width, H = canvas.height, night = nightAmount(), t = state.time;
  if (state.clock > 16.4 && state.clock < 19.6) { // golden hour wash
    ctx.fillStyle = "rgba(255,150,60,0.13)"; ctx.fillRect(0, 0, W, H);
  }
  if (night > 0) {
    ctx.fillStyle = `rgba(18,24,58,${night * 0.52})`; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % W, y = (i * 97.7) % (H * 0.6);
      ctx.globalAlpha = night * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)));
      ctx.fillRect(x, y, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
    // lighthouse beam sweeping the coast
    const lx = (5250 - cam.x) * state.zoom, ly = (4280 - 201 - cam.y) * state.zoom;
    if (lx > -700 && lx < W + 700) {
      const a = t * 0.45;
      const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 620);
      grad.addColorStop(0, `rgba(255,220,130,${0.34 * night})`); grad.addColorStop(1, "rgba(255,220,130,0)");
      ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(lx, ly);
      ctx.arc(lx, ly, 620, a - 0.16, a + 0.16); ctx.closePath(); ctx.fill();
    }
    // fireflies
    ctx.fillStyle = "#ffe98a";
    for (let i = 0; i < 26; i++) {
      const x = ((i * 311 + Math.sin(t * 0.7 + i * 2.3) * 60 + W) % W), y = (i * 149 + Math.cos(t * 0.9 + i) * 40 + H) % H;
      ctx.globalAlpha = night * (0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 1.7)));
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (state.weather === "rain") {
    ctx.fillStyle = "rgba(50,65,90,0.22)"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(190,220,255,0.55)"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 150; i++) {
      const x = (i * 137.5 + t * 260) % W, y = (i * 89.3 + t * 620) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 24);
    }
    ctx.stroke();
  }
  if (state.hurtFlash > 0) { ctx.fillStyle = `rgba(200,40,30,${state.hurtFlash * 0.55})`; ctx.fillRect(0, 0, W, H); }
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(24,18,10,0.34)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

// drifting leaves and petals keep the air alive
function spawnAmbient(dt) {
  if (Math.random() > dt * 7) return;
  const cam = camera();
  const b = biomeAt(state.player.x, state.player.y);
  state.particles.push({
    x: cam.x + Math.random() * cam.view.w, y: cam.y - 20,
    vx: 26 + Math.random() * 30, vy: 34 + Math.random() * 30,
    life: 4.5, colour: b === "snow" ? "rgba(255,255,255,0.95)" : b === "dune" ? "rgba(240,210,150,0.8)" : "rgba(150,205,110,0.85)",
    size: 3 + Math.random() * 2.6, grav: 6 });
}

// ---- main loop ---------------------------------------------------------------
let last = performance.now(), saveTimer = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.time += dt;
  if (state.mode === "play" || state.mode === "title") {
    state.clock = (state.clock + dt / 45) % 24; // a full day in about 18 minutes
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weather = state.weather === "rain" ? "clear" : (Math.random() < 0.34 ? "rain" : "clear");
      state.weatherTimer = 65 + Math.random() * 70;
      if (state.weather === "rain" && state.mode === "play") toast("🌧 Rain over the vale — the Listening Stones hummed true.");
    }
    updateNpcs(dt); spawnAmbient(dt);
    if (state.mode === "play" && !state.dialogue) { updatePlayer(dt); updateWolves(dt); updatePickups(); checkQuestPlaces(); }
    else { state.player.speedNow = 0; }
    updatePrompt();
    state.swordSwing = Math.max(0, state.swordSwing - dt);
    state.hurtFlash = Math.max(0, state.hurtFlash - dt);
    audio.updateMusic(nightAmount() > 0.5);
    saveTimer += dt; if (saveTimer > 6) { saveTimer = 0; save(); }
  }
  for (const pt of state.particles) { pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += (pt.grav || 0) * dt; }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  drawWorld();
  const W = canvas.width, H = canvas.height;
  if (state.mode === "title") drawTitle(ctx, W, H, state.time, hasSave);
  else {
    drawHud(ctx, state, W, H, state.time, mapCanvas);
    if (state.dialogue) drawDialogue(ctx, state, W, H);
    if (state.mode === "map") drawBigMap(ctx, state, W, H, state.time, mapCanvas);
    if (state.mode === "help") drawHelp(ctx, W, H);
    if (state.mode === "pause") drawPause(ctx, W, H);
    if (state.mode === "victory") drawVictory(ctx, state, W, H, state.time);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce(`Emberfall Vale, an open world game. You are near ${nearestLandmark(state.player.x, state.player.y)}.`);
