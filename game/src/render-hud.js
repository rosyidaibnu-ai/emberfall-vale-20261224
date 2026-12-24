// The interface: compass, quest tracker, minimap with the gold route, the big parchment
// map, dialogue, title and help screens. Everything is drawn on the same canvas as the
// world, in a warm parchment-and-brass style that matches the vale.

import { WORLD, LANDMARKS, QUESTS, ROADS } from "./world-data.js";
import { biomeAt } from "./terrain.js";

const INK = "#3a2c1a", PARCH = "rgba(244,232,200,0.94)", BRASS = "#b8862e", GOLD = "#ffc440";

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = "rgba(38,30,20,0.78)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = "rgba(255,210,120,0.55)"; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, s, x, y, size = 16, colour = "#f7ecd2", align = "left", bold = false) {
  ctx.font = `${bold ? "bold " : ""}${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.fillStyle = colour; ctx.fillText(s, x, y);
}

// A small painted map of the whole vale, rendered once and reused by both maps.
export function paintMapCanvas() {
  const c = document.createElement("canvas"); c.width = 850; c.height = 625;
  const g = c.getContext("2d"), sx = c.width / WORLD.w, sy = c.height / WORLD.h;
  const colours = { meadow: "#8ab866", field: "#d4b45c", forest: "#4e7d42", beach: "#ecd9a6", dune: "#e8c47c",
    snow: "#eef2f5", rock: "#96928c", peak: "#c6c9cf", lake: "#4389b4", sea: "#3478a6" };
  for (let y = 0; y < WORLD.h; y += 34) for (let x = 0; x < WORLD.w; x += 34) {
    g.fillStyle = colours[biomeAt(x + 17, y + 17)];
    g.fillRect(x * sx, y * sy, 34 * sx + 1, 34 * sy + 1);
  }
  g.strokeStyle = "#cdb07c"; g.lineWidth = 3.4; g.lineCap = "round"; g.lineJoin = "round";
  for (const road of ROADS) { g.beginPath(); road.forEach(([x, y], i) => i ? g.lineTo(x * sx, y * sy) : g.moveTo(x * sx, y * sy)); g.stroke(); }
  return c;
}

function drawRouteOnMap(ctx, route, mx, my, mw, mh, time) {
  if (!route || route.length < 2) return;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.setLineDash([10, 8]); ctx.lineDashOffset = -time * 30;
  ctx.shadowColor = "rgba(255,180,40,0.9)"; ctx.shadowBlur = 7;
  ctx.beginPath();
  route.forEach(([x, y], i) => {
    const px = mx + (x / WORLD.w) * mw, py = my + (y / WORLD.h) * mh;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  });
  ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
  const [tx, ty] = route[route.length - 1];
  const px = mx + (tx / WORLD.w) * mw, py = my + (ty / WORLD.h) * mh;
  ctx.fillStyle = GOLD; ctx.strokeStyle = "#8a5a10"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px, py + 4); ctx.lineTo(px + 11, py - 18); ctx.lineTo(px - 11, py - 18); ctx.closePath(); ctx.fill(); ctx.stroke();
}

export function drawMinimap(ctx, state, W, time, mapCanvas) {
  const r = 96, cx = W - r - 24, cy = r + 58;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.clip();
  // window of the painted map centred on the player
  const span = 2600, ms = mapCanvas.width / WORLD.w;
  ctx.drawImage(mapCanvas,
    (state.player.x - span / 2) * ms, (state.player.y - span / 2) * ms, span * ms, span * ms,
    cx - r, cy - r, r * 2, r * 2);
  const quest = QUESTS[state.questIdx];
  if (quest) { // route in minimap space
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -time * 30;
    ctx.beginPath();
    quest.route.forEach(([x, y], i) => {
      const px = cx + ((x - state.player.x) / span) * r * 2, py = cy + ((y - state.player.y) / span) * r * 2;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    const px = cx + ((lm.x - state.player.x) / span) * r * 2, py = cy + ((lm.y - state.player.y) / span) * r * 2;
    if (Math.hypot(px - cx, py - cy) < r - 8) {
      ctx.fillStyle = "#fff3d0"; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(px, py, 5, 0, 6.29); ctx.fill(); ctx.stroke();
    }
  }
  // player arrow
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(state.player.faceY, state.player.faceX) + Math.PI / 2);
  ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = "rgba(58,44,26,0.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, 6.29); ctx.stroke();
  text(ctx, "N", cx, cy - r - 12, 19, "#ffe9b0", "center", true);
  const place = nearestLandmark(state.player.x, state.player.y);
  panel(ctx, cx - 108, cy + r + 12, 216, 34, 10);
  text(ctx, place, cx, cy + r + 35, 16.5, "#ffe9b0", "center", true);
}
export function nearestLandmark(x, y) {
  let best = "Emberfall Vale", bd = 1e12;
  for (const lm of LANDMARKS) { const d = Math.hypot(x - lm.x, y - lm.y); if (d < bd) { bd = d; best = lm.name; } }
  return bd < 950 ? best : "Emberfall Vale";
}

export function drawBigMap(ctx, state, W, H, time, mapCanvas) {
  ctx.fillStyle = "rgba(24,20,14,0.72)"; ctx.fillRect(0, 0, W, H);
  const mw = Math.min(W - 150, (H - 225) * (WORLD.w / WORLD.h)), mh = mw * (WORLD.h / WORLD.w);
  const mx = (W - mw) / 2, my = (H - mh) / 2 + 18;
  ctx.fillStyle = PARCH; ctx.beginPath(); ctx.roundRect(mx - 26, my - 58, mw + 52, mh + 132, 18); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, "✦  EMBERFALL VALE  ✦", W / 2, my - 22, 30, INK, "center", true);
  ctx.save(); ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.clip();
  ctx.drawImage(mapCanvas, mx, my, mw, mh);
  const quest = QUESTS[state.questIdx];
  if (quest) drawRouteOnMap(ctx, quest.route, mx, my, mw, mh, time);
  ctx.restore();
  ctx.strokeStyle = "rgba(58,44,26,0.65)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.stroke();
  for (const lm of LANDMARKS) {
    const px = mx + (lm.x / WORLD.w) * mw, py = my + (lm.y / WORLD.h) * mh;
    const found = state.discovered.has(lm.id);
    ctx.fillStyle = found ? "#b5523c" : "rgba(90,75,55,0.75)";
    ctx.strokeStyle = "#fff3d0"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 7, 0, 6.29); ctx.fill(); ctx.stroke();
    text(ctx, lm.name, px, py + (lm.id === "lake" ? 30 : -13), 16.5, INK, "center", true);
  }
  const px = mx + (state.player.x / WORLD.w) * mw, py = my + (state.player.y / WORLD.h) * mh;
  ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px, py, 10, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#c23b2e"; ctx.beginPath(); ctx.arc(px, py, 5, 0, 6.29); ctx.fill();
  text(ctx, "You", px, py + 28, 16, INK, "center", true);
  // compass rose
  const rx = mx + mw - 52, ry = my + 56;
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(rx, ry, 34, 0, 6.29); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 - Math.PI / 2;
    ctx.fillStyle = i ? BRASS : "#c23b2e";
    ctx.beginPath(); ctx.moveTo(rx + Math.cos(a) * 32, ry + Math.sin(a) * 32);
    ctx.lineTo(rx + Math.cos(a + 0.32) * 10, ry + Math.sin(a + 0.32) * 10);
    ctx.lineTo(rx + Math.cos(a - 0.32) * 10, ry + Math.sin(a - 0.32) * 10); ctx.closePath(); ctx.fill();
  }
  text(ctx, "N", rx, ry - 42, 19, INK, "center", true);
  const mapQuest = QUESTS[state.questIdx];
  if (mapQuest) text(ctx, `Task: ${mapQuest.text}`, W / 2, my + mh + 30, 18, INK, "center", true);
  text(ctx, "M / Esc — close map      Gold dashes — your route      Red dots — landmarks", W / 2, my + mh + 58, 15.5, "#6b543a", "center");
}

export function drawHud(ctx, state, W, H, time, mapCanvas) {
  const p = state.player;
  // portrait + bars, top-left
  panel(ctx, 20, 20, 308, 104);
  ctx.fillStyle = "#7a3b5e"; ctx.beginPath(); ctx.arc(64, 72, 34, 0, 6.29); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = "#f0c49a"; ctx.beginPath(); ctx.arc(64, 76, 17, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#e8dcc0"; ctx.beginPath(); ctx.ellipse(64, 62, 25, 8, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(64, 61, 14, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#c94f3d"; ctx.fillRect(50, 88, 28, 8);
  text(ctx, "Wrenna, Cartographer", 112, 50, 18.5, "#ffe9b0", "left", true);
  const bar = (y, frac, colour, label) => {
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.beginPath(); ctx.roundRect(112, y, 192, 15, 7); ctx.fill();
    ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(113, y + 1, 190 * Math.max(0, Math.min(1, frac)), 13, 6); ctx.fill();
    text(ctx, label, 118, y + 12.5, 11.5, "#fff8e6", "left", true);
  };
  bar(60, p.hp / p.maxHp, "#c94f3d", `♥ ${Math.ceil(p.hp)} / ${p.maxHp}`);
  bar(82, p.stamina / 100, "#62a854", "Stamina");
  // clock + compass, top-centre
  panel(ctx, W / 2 - 168, 20, 336, 62);
  const hh = Math.floor(state.clock), mm = Math.floor((state.clock - hh) * 60);
  const sun = state.clock > 6 && state.clock < 19;
  text(ctx, `${sun ? "☀" : "☾"}  ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`, W / 2, 47, 21, "#ffe9b0", "center", true);
  const dirs = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];
  const heading = Math.atan2(p.faceY, p.faceX);
  ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center";
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    let d = a - heading; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
    if (Math.abs(d) < 1.25) {
      ctx.fillStyle = Math.abs(d) < 0.2 ? GOLD : "rgba(247,236,210,0.75)";
      ctx.fillText(dirs[i], W / 2 + d * 118, 72);
    }
  }
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(W / 2, 60); ctx.lineTo(W / 2 - 6, 51); ctx.lineTo(W / 2 + 6, 51); ctx.closePath(); ctx.fill();
  drawMinimap(ctx, state, W, time, mapCanvas);
  // quest tracker, bottom-left (hidden while talking)
  const quest = QUESTS[state.questIdx];
  if (quest && !state.dialogue) {
    panel(ctx, 20, H - 160, 430, 140);
    text(ctx, "✦  TASK", 40, H - 128, 15, GOLD, "left", true);
    text(ctx, quest.title, 40, H - 100, 23, "#ffe9b0", "left", true);
    wrapText(ctx, quest.text, 40, H - 72, 392, 17.5, "#f7ecd2");
    const dist = Math.round(Math.hypot(quest.target[0] - p.x, quest.target[1] - p.y) / 10);
    text(ctx, `◆ ${dist} m — follow the gold route`, 40, H - 28, 15.5, GOLD, "left", true);
  }
  // satchel, bottom-right
  if (!state.dialogue) { panel(ctx, W - 356, H - 108, 336, 88);
  text(ctx, "SATCHEL", W - 336, H - 80, 14, GOLD, "left", true);
  const inv = state.inventory;
  text(ctx, `◆ Sunshards ${state.shards}/3    ● Coins ${inv.coin}`, W - 336, H - 52, 17.5, "#f7ecd2");
  text(ctx, `✿ Herbs ${inv.herb}   ⬢ Crystals ${inv.crystal}   ❀ Glass flowers ${inv.glassflower}`, W - 336, H - 28, 15.5, "#f7ecd2"); }
  // context prompt
  if (state.prompt) {
    ctx.font = "bold 19px Georgia, serif";
    const tw = ctx.measureText(state.prompt).width;
    panel(ctx, W / 2 - tw / 2 - 22, H - 176, tw + 44, 44, 12);
    text(ctx, state.prompt, W / 2, H - 147, 19, "#ffe9b0", "center", true);
  }
  if (state.toast && state.toast.until > time) {
    ctx.font = "bold 21px Georgia, serif";
    const tw = ctx.measureText(state.toast.text).width;
    panel(ctx, W / 2 - tw / 2 - 26, 104, tw + 52, 50, 12);
    text(ctx, state.toast.text, W / 2, 137, 21, "#ffe9b0", "center", true);
  }
  text(ctx, "WASD move · Shift sprint · E talk / ride / sail · Click sword · M map · H help", W / 2, H - 14, 14.5, "rgba(255,243,208,0.85)", "center");
}

export function wrapText(ctx, s, x, y, maxW, size, colour) {
  ctx.font = `${size}px Georgia, serif`; ctx.textAlign = "left"; ctx.fillStyle = colour;
  const words = s.split(" "); let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, yy); yy += size * 1.3; line = ""; }
    line += w + " ";
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawDialogue(ctx, state, W, H) {
  const d = state.dialogue; if (!d) return;
  panel(ctx, W / 2 - 430, H - 248, 860, 168, 18);
  ctx.fillStyle = d.cloak; ctx.beginPath(); ctx.arc(W / 2 - 362, H - 164, 42, 0, 6.29); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = "#f0c49a"; ctx.beginPath(); ctx.arc(W / 2 - 362, H - 158, 21, 0, 6.29); ctx.fill();
  ctx.fillStyle = d.hat; ctx.beginPath(); ctx.ellipse(W / 2 - 362, H - 176, 31, 10, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(W / 2 - 362, H - 177, 17, Math.PI, 0); ctx.fill();
  text(ctx, d.name, W / 2 - 300, H - 206, 24, "#ffe9b0", "left", true);
  wrapText(ctx, `“${d.lines[d.line]}”`, W / 2 - 300, H - 170, 690, 20, "#f7ecd2");
  text(ctx, d.line < d.lines.length - 1 ? "E / Click — continue" : "E / Click — farewell", W / 2 + 400, H - 100, 15.5, GOLD, "right", true);
}

export function drawTitle(ctx, W, H, time, hasSave) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "rgba(26,32,52,0.42)"); grad.addColorStop(0.55, "rgba(26,32,52,0.10)"); grad.addColorStop(1, "rgba(20,18,12,0.62)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.font = "bold 88px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "rgba(60,38,8,0.75)"; ctx.fillText("EMBERFALL VALE", W / 2 + 4, 168);
  ctx.fillStyle = "#ffe9b0"; ctx.fillText("EMBERFALL VALE", W / 2, 164);
  ctx.font = "italic 27px Georgia, serif"; ctx.fillStyle = "#f7ecd2";
  ctx.fillText("The Cartographer's Road — relight the three beacons, cross the vale on foot, horse and sail", W / 2, 212);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(W / 2 - 330, 236); ctx.lineTo(W / 2 - 30, 236); ctx.moveTo(W / 2 + 30, 236); ctx.lineTo(W / 2 + 330, 236); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(W / 2, 236, 7, 0, 6.29); ctx.fill();
  const pulse = 0.82 + Math.sin(time * 2.6) * 0.18;
  panel(ctx, W / 2 - 285, H - 252, 570, 168, 18);
  text(ctx, hasSave ? "▶  Click or press Enter — continue the road" : "▶  Click or press Enter — begin the road", W / 2, H - 196, 23, `rgba(255,233,176,${pulse})`, "center", true);
  text(ctx, "WASD / arrows — walk        Shift — sprint        Mouse — aim, click to swing", W / 2, H - 152, 17.5, "#f7ecd2", "center");
  text(ctx, "E — talk · mount horse · board boat        M — parchment map        H — help", W / 2, H - 122, 17.5, "#f7ecd2", "center");
  text(ctx, "Follow the gold route. The vale is yours to cross.", W / 2, H - 90, 16.5, GOLD, "center");
}

export function drawHelp(ctx, W, H) {
  ctx.fillStyle = "rgba(24,20,14,0.72)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 420, 70, 840, H - 140, 20);
  text(ctx, "The Cartographer's Handbook", W / 2, 132, 36, "#ffe9b0", "center", true);
  const rows = [
    ["W A S D / ←↑→↓", "Walk the vale (the camera follows; wheel zooms)"],
    ["Shift", "Sprint — watch your stamina"],
    ["Mouse + Click", "Aim and swing your short sword (wolves dislike it)"],
    ["E", "Talk to villagers · mount / dismount your horse · board / leave the boat"],
    ["M", "Open the parchment map — gold dashes are your route"],
    ["H / Esc", "This handbook · pause"],
    ["F", "Eat a herb to mend wounds"],
    ["", ""],
    ["Your task", "Gather 3 sunshards, carry them to Cape Ember Light, then sail Lake Lumen"],
    ["", "and light the Isle, North and Dune beacons. Villagers mark tasks with !"],
    ["The world", "Bramblewick, Port Sable and Frostmere; a windmill, a ruined castle,"],
    ["", "standing stones, dunes, snowfields and a glowing lake — all crossable."],
    ["", "Day turns to night; lanterns and beacons answer the dark. Progress saves."],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, W / 2 - 380, 184 + i * 34, 19, GOLD, "left", true);
    text(ctx, b, W / 2 - 90, 184 + i * 34, 19, "#f7ecd2", "left");
  });
  text(ctx, "H / Esc / Click — back to the road", W / 2, H - 104, 18, "#ffe9b0", "center", true);
}

export function drawPause(ctx, W, H) {
  ctx.fillStyle = "rgba(24,20,14,0.6)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 240, H / 2 - 120, 480, 240, 20);
  text(ctx, "Resting by the road", W / 2, H / 2 - 48, 34, "#ffe9b0", "center", true);
  text(ctx, "Esc / P — walk on", W / 2, H / 2 + 8, 20, "#f7ecd2", "center");
  text(ctx, "H — handbook      M — map", W / 2, H / 2 + 46, 20, "#f7ecd2", "center");
  text(ctx, "Progress is saved in this browser.", W / 2, H / 2 + 88, 16, GOLD, "center");
}

export function drawVictory(ctx, state, W, H, time) {
  ctx.fillStyle = "rgba(24,20,14,0.55)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 430, H / 2 - 190, 860, 380, 22);
  text(ctx, "✦  THE VALE IS LIT AGAIN  ✦", W / 2, H / 2 - 104, 40, "#ffe9b0", "center", true);
  wrapText(ctx, "Three beacons burn over Emberfall Vale — isle, snowfield and dune answering one another across the dark. The roads remember where they lead, and every map you drew is true.", W / 2 - 370, H / 2 - 52, 740, 21, "#f7ecd2");
  text(ctx, `Landmarks discovered ${state.discovered.size} / ${LANDMARKS.length}      Coins ${state.inventory.coin}      Wolves seen off ${state.wolvesDefeated}`, W / 2, H / 2 + 66, 19, GOLD, "center", true);
  text(ctx, "Enter / Click — keep wandering the vale", W / 2, H / 2 + 128, 20, "#ffe9b0", "center", true);
}
