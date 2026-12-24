// Rendering the vale itself: ground, water, roads, buildings, trees, people and vehicles.
// A painterly top-down view — soft shadows, layered canopies and warm roofs — drawn in
// depth order so the character walks behind tree crowns and in front of cottage walls.

import { WORLD, ROADS, BUILDINGS, LANDMARKS } from "./world-data.js";
import { biomeAt, hash2, isWater } from "./terrain.js";

const TILE = 64;
const PALETTES = {
  meadow: ["#7cab57", "#81b25c", "#78a754", "#84b55f"],
  field: ["#c2a653", "#c9ae5c", "#bca04e", "#cdb463"],
  forest: ["#527f45", "#56834a", "#4f7c43", "#59884d"],
  beach: ["#e6d29a", "#ecd9a6", "#dfc98e", "#e9d5a0"],
  dune: ["#e0b96e", "#e8c47c", "#d8ae60", "#eccb88"],
  snow: ["#eef2f5", "#e6edf2", "#f4f7f9", "#e2eaf0"],
  rock: ["#8d8a84", "#96928c", "#837f79", "#9d9992"],
  peak: ["#b9bcc2", "#c6c9cf", "#aeb2ba", "#d2d5da"],
  lake: ["#4186b0", "#448ab2", "#3e82ac", "#478eb6"],
  sea: ["#32749f", "#3578a3", "#2f719c", "#387ca6"],
};

export function drawGround(ctx, cam, view, time) {
  const x0 = Math.floor(cam.x / TILE) * TILE, y0 = Math.floor(cam.y / TILE) * TILE;
  for (let y = y0; y < cam.y + view.h + TILE; y += TILE) {
    for (let x = x0; x < cam.x + view.w + TILE; x += TILE) {
      const b = biomeAt(x + TILE / 2, y + TILE / 2);
      const pal = PALETTES[b];
      ctx.fillStyle = pal[(hash2(x / TILE, y / TILE) * pal.length) | 0];
      ctx.fillRect(x - cam.x, y - cam.y, TILE + 1, TILE + 1);
      const sx = x - cam.x, sy = y - cam.y, h = hash2(x, y);
      if (b === "lake" || b === "sea") drawWaterTile(ctx, sx, sy, x, y, time, b);
      else if (b === "field") { // ploughed rows
        ctx.strokeStyle = "rgba(140,105,40,0.35)"; ctx.lineWidth = 3;
        for (let r = 8; r < TILE; r += 14) { ctx.beginPath(); ctx.moveTo(sx, sy + r); ctx.lineTo(sx + TILE, sy + r); ctx.stroke(); }
      } else if (b === "meadow" || b === "forest") { // grass blades
        ctx.strokeStyle = b === "forest" ? "rgba(40,80,35,0.5)" : "rgba(70,120,50,0.45)"; ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
          const gx = sx + hash2(x + i, y) * TILE, gy = sy + hash2(x, y + i) * TILE;
          ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 2, gy - 6, gx + 5, gy - 9); ctx.stroke();
        }
      } else if (b === "snow" || b === "peak") { // sparkle
        if (h > 0.55) { ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillRect(sx + h * 50, sy + hash2(y, x) * 50, 3, 3); }
      } else if (b === "dune" || b === "beach") { // wind ripples
        ctx.strokeStyle = "rgba(170,130,60,0.3)"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(sx + 32, sy + 44, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      }
    }
  }
  // Foam where water meets land
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (let y = y0; y < cam.y + view.h + TILE; y += 32) for (let x = x0; x < cam.x + view.w + TILE; x += 32) {
    if (!isWater(x, y) && (isWater(x + 30, y) || isWater(x, y + 30) || isWater(x - 30, y) || isWater(x, y - 30))) {
      const wob = Math.sin(time * 1.6 + (x + y) / 90) * 3;
      ctx.beginPath(); ctx.ellipse(x - cam.x + wob, y - cam.y, 20, 8, 0, 0, 6.29); ctx.fill();
    }
  }
}
function drawWaterTile(ctx, sx, sy, x, y, time, b) {
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
  for (let i = 0; i < 2; i++) {
    const wy = sy + 16 + i * 30 + Math.sin(time * 1.3 + x / 140 + i * 2) * 4;
    const wx = sx + 8 + hash2(x + i, y) * 18;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 14, wy - 5, wx + 28, wy); ctx.stroke();
  }
  if (b === "lake" && hash2(x, y + 7) > 0.8) { // lily pads
    ctx.fillStyle = "#4e8c4a"; ctx.beginPath(); ctx.ellipse(sx + 40, sy + 40, 11, 8, 0.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#f2b8c6"; ctx.beginPath(); ctx.arc(sx + 44, sy + 36, 4, 0, 6.29); ctx.fill();
  }
}

export function drawRoads(ctx, cam, route, time) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const road of ROADS) {
    for (const [width, colour] of [[44, "#b08d5a"], [36, "#c2a06c"], [26, "#cdb07c"]]) {
      ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath();
      road.forEach(([x, y], i) => i ? ctx.lineTo(x - cam.x, y - cam.y) : ctx.moveTo(x - cam.x, y - cam.y));
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(120,90,50,0.35)"; ctx.lineWidth = 3; ctx.setLineDash([2, 26]);
    ctx.beginPath(); road.forEach(([x, y], i) => i ? ctx.lineTo(x - cam.x, y - cam.y) : ctx.moveTo(x - cam.x, y - cam.y)); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (route && route.length > 1) { // the gold quest route, breathing gently
    ctx.strokeStyle = `rgba(255,196,64,${0.75 + Math.sin(time * 3) * 0.2})`;
    ctx.lineWidth = 6; ctx.setLineDash([16, 14]); ctx.lineDashOffset = -time * 42;
    ctx.shadowColor = "rgba(255,180,40,0.8)"; ctx.shadowBlur = 10;
    ctx.beginPath(); route.forEach(([x, y], i) => i ? ctx.lineTo(x - cam.x, y - cam.y) : ctx.moveTo(x - cam.x, y - cam.y)); ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;
  }
}

// Docks at Port Sable and the shrine island, plus the river bridge on the east road.
export function drawDocksAndBridge(ctx, cam) {
  const planks = (x, y, w, h) => {
    ctx.fillStyle = "#8a6a44"; ctx.fillRect(x - cam.x, y - cam.y, w, h);
    ctx.strokeStyle = "rgba(60,40,20,0.5)"; ctx.lineWidth = 2; ctx.strokeRect(x - cam.x, y - cam.y, w, h);
    for (let i = 0; i < Math.max(w, h); i += 16) { ctx.beginPath(); ctx.moveTo(x - cam.x + (w > h ? i : 0), y - cam.y + (w > h ? 0 : i)); ctx.lineTo(x - cam.x + (w > h ? i : w), y - cam.y + (w > h ? h : i)); ctx.stroke(); }
  };
  planks(3180, 4160, 60, 300); planks(3340, 4160, 60, 240); planks(3680, 2660, 70, 190);
  planks(4340, 2380, 300, 64); // bridge over the river where the east road crosses
  ctx.fillStyle = "#6e5232";
  for (const [x, y] of [[3180, 4160], [3240, 4160], [3180, 4440], [3340, 4160], [3680, 2660], [3750, 2660], [4340, 2380], [4640, 2380]])
    { ctx.beginPath(); ctx.arc(x - cam.x, y - cam.y, 9, 0, 6.29); ctx.fill(); }
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = "rgba(30,45,25,0.28)"; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
}

export function drawTree(ctx, t, cam, time) {
  const x = t.x - cam.x, y = t.y - cam.y, s = t.s;
  const sway = Math.sin(time * 0.9 + t.x / 300) * 2.2;
  shadow(ctx, x + 14 * s, y + 6, 30 * s, 11 * s);
  ctx.fillStyle = "#6e4a2c"; ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 28 * s);
  if (t.kind === "pine" || t.kind === "snowpine") {
    const greens = t.kind === "snowpine" ? ["#33523e", "#3d6149", "#e8f0f4"] : ["#2f5d3a", "#3a6e45", "#478153"];
    for (let i = 0; i < 3; i++) {
      const w = (46 - i * 11) * s, top = y - (96 - i * 26) * s;
      ctx.fillStyle = greens[i];
      ctx.beginPath(); ctx.moveTo(x + sway * (i + 1) * 0.5, top); ctx.lineTo(x - w / 2, top + 44 * s); ctx.lineTo(x + w / 2, top + 44 * s); ctx.closePath(); ctx.fill();
    }
  } else if (t.kind === "palm") {
    ctx.strokeStyle = "#8a6a44"; ctx.lineWidth = 7 * s; ctx.beginPath();
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10 * s, y - 40 * s, x + 22 * s + sway, y - 72 * s); ctx.stroke();
    ctx.strokeStyle = "#4e9c4a"; ctx.lineWidth = 6 * s; ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28 + 0.4;
      ctx.beginPath(); ctx.moveTo(x + 22 * s + sway, y - 72 * s);
      ctx.quadraticCurveTo(x + 22 * s + Math.cos(a) * 34 * s, y - 72 * s + Math.sin(a) * 16 * s - 14 * s,
        x + 22 * s + Math.cos(a) * 52 * s, y - 72 * s + Math.sin(a) * 26 * s + 8 * s); ctx.stroke();
    }
  } else if (t.kind === "cactus") {
    ctx.fillStyle = "#4e8c5a"; ctx.strokeStyle = "#4e8c5a"; ctx.lineCap = "round";
    ctx.lineWidth = 15 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 58 * s); ctx.stroke();
    ctx.lineWidth = 10 * s;
    ctx.beginPath(); ctx.moveTo(x, y - 34 * s); ctx.lineTo(x - 18 * s, y - 34 * s); ctx.lineTo(x - 18 * s, y - 52 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 24 * s); ctx.lineTo(x + 18 * s, y - 24 * s); ctx.lineTo(x + 18 * s, y - 44 * s); ctx.stroke();
    ctx.fillStyle = "#f2b8c6"; ctx.beginPath(); ctx.arc(x, y - 62 * s, 6 * s, 0, 6.29); ctx.fill();
  } else { // oak / blossom: layered round canopy with fruit or petals
    const base = t.kind === "blossom" ? ["#e8a7bd", "#f0bccb", "#f7d3de"] : ["#3f7d3a", "#4e8c44", "#62a854"];
    const blobs = [[0, -62, 40], [-30, -44, 30], [30, -46, 31], [-12, -80, 30], [16, -78, 28]];
    blobs.forEach(([bx, by, r], i) => {
      ctx.fillStyle = base[i % 3]; ctx.beginPath();
      ctx.arc(x + bx * s + sway, y + by * s, r * s, 0, 6.29); ctx.fill();
    });
    ctx.fillStyle = t.kind === "blossom" ? "rgba(255,255,255,0.75)" : "#c94f3d";
    for (let i = 0; i < 7; i++) {
      const a = hash2(t.x + i, t.y) * 6.28, r = hash2(t.y + i, t.x) * 42 * s;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r + sway, y - 60 * s + Math.sin(a) * r * 0.7, 3.4 * s, 0, 6.29); ctx.fill();
    }
  }
}

export function drawRock(ctx, r, cam) {
  const x = r.x - cam.x, y = r.y - cam.y, s = r.s;
  shadow(ctx, x + 8 * s, y + 4, 26 * s, 9 * s);
  ctx.fillStyle = "#8d8a84";
  ctx.beginPath(); ctx.moveTo(x - 26 * s, y); ctx.lineTo(x - 14 * s, y - 26 * s); ctx.lineTo(x + 8 * s, y - 34 * s);
  ctx.lineTo(x + 26 * s, y - 12 * s); ctx.lineTo(x + 22 * s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a8a49c";
  ctx.beginPath(); ctx.moveTo(x - 14 * s, y - 26 * s); ctx.lineTo(x + 8 * s, y - 34 * s); ctx.lineTo(x + 12 * s, y - 8 * s); ctx.lineTo(x - 6 * s, y - 6 * s); ctx.closePath(); ctx.fill();
}

export function drawBuilding(ctx, b, cam, time, litBeacons) {
  const x = b.x - cam.x, y = b.y - cam.y, w = b.w, h = w * 0.72;
  shadow(ctx, x + 16, y + h * 0.42, w * 0.62, h * 0.3);
  if (b.kind === "well") {
    ctx.fillStyle = "#9d9992"; ctx.beginPath(); ctx.ellipse(x, y, 34, 24, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#2e5d7d"; ctx.beginPath(); ctx.ellipse(x, y - 3, 26, 17, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#6e4a2c"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x - 34, y + 6); ctx.lineTo(x - 34, y - 52); ctx.moveTo(x + 34, y + 6); ctx.lineTo(x + 34, y - 52); ctx.stroke();
    ctx.fillStyle = b.roof; ctx.beginPath(); ctx.moveTo(x - 46, y - 48); ctx.lineTo(x, y - 78); ctx.lineTo(x + 46, y - 48); ctx.closePath(); ctx.fill();
    return;
  }
  if (b.kind === "stall") {
    ctx.fillStyle = "#a87f52"; ctx.fillRect(x - w / 2, y - 18, w, 34);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? "#f0e6cc" : b.roof; ctx.fillRect(x - w / 2 + i * w / 5, y - 52, w / 5, 30); }
    ctx.fillStyle = "#c94f3d"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - w / 3 + i * w / 4.5, y - 6, 8, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = "#e8a13b"; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - w / 4 + i * w / 4, y + 8, 7, 0, 6.29); ctx.fill(); }
    return;
  }
  if (b.kind === "windmill") {
    ctx.fillStyle = "#e8dcc0"; ctx.beginPath();
    ctx.moveTo(x - 42, y + 40); ctx.lineTo(x - 28, y - 110); ctx.lineTo(x + 28, y - 110); ctx.lineTo(x + 42, y + 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = b.roof; ctx.beginPath(); ctx.moveTo(x - 38, y - 106); ctx.lineTo(x, y - 152); ctx.lineTo(x + 38, y - 106); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5a3d22"; ctx.fillRect(x - 13, y - 2, 26, 42);
    ctx.fillStyle = "#ffe9a8"; ctx.fillRect(x - 10, y - 84, 20, 24);
    const a = time * 0.55;
    ctx.save(); ctx.translate(x, y - 128); ctx.rotate(a);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#f4ecd8"; ctx.fillRect(6, -11, 92, 22);
      ctx.strokeStyle = "#8a6a44"; ctx.lineWidth = 3; ctx.strokeRect(6, -11, 92, 22);
    }
    ctx.restore();
    ctx.fillStyle = "#5a3d22"; ctx.beginPath(); ctx.arc(x, y - 128, 9, 0, 6.29); ctx.fill();
    return;
  }
  if (b.kind === "lighthouse") {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#c23b2e" : "#f4ecd8";
      const ww = 62 - i * 6;
      ctx.fillRect(x - ww / 2, y + 30 - (i + 1) * 44, ww, 44);
    }
    ctx.fillStyle = "#3a3a44"; ctx.fillRect(x - 24, y - 218, 48, 34);
    ctx.fillStyle = "#ffd76a"; ctx.beginPath(); ctx.arc(x, y - 201, 13, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#c23b2e"; ctx.beginPath(); ctx.moveTo(x - 32, y - 218); ctx.lineTo(x, y - 254); ctx.lineTo(x + 32, y - 218); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5a3d22"; ctx.fillRect(x - 11, y - 8, 22, 38);
    return;
  }
  if (b.kind === "castle") {
    ctx.fillStyle = "#7d7a82";
    ctx.fillRect(x - 120, y - 90, 240, 130);
    for (const [tx, th] of [[-120, 210], [84, 170], [-30, 250]]) {
      ctx.fillStyle = "#8d8a94"; ctx.fillRect(x + tx, y + 40 - th, 56, th);
      ctx.fillStyle = "#5d5a66";
      for (let i = 0; i < 4; i++) ctx.fillRect(x + tx + i * 15, y + 26 - th, 10, 16);
      ctx.fillStyle = "#2e2e38"; ctx.fillRect(x + tx + 20, y - th + 70, 14, 26);
    }
    ctx.fillStyle = "#3a3a44"; ctx.beginPath(); ctx.arc(x, y + 40, 34, Math.PI, 0); ctx.fillRect(x - 34, y + 6, 68, 34); ctx.fill();
    ctx.strokeStyle = "#4e7d42"; ctx.lineWidth = 5; // ivy
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x - 100 + i * 48, y + 38); ctx.quadraticCurveTo(x - 88 + i * 48, y - 30, x - 104 + i * 48, y - 78); ctx.stroke(); }
    ctx.fillStyle = "#7a3b5e"; ctx.beginPath(); ctx.moveTo(x - 2, y - 210); ctx.lineTo(x + 44, y - 196); ctx.lineTo(x - 2, y - 182); ctx.closePath(); ctx.fill();
    return;
  }
  if (b.kind === "shrine" || b.kind === "beacon") {
    const lit = litBeacons && litBeacons.has(b.kind === "shrine" ? "shrine" : b.x > 5500 ? "dune" : "north");
    ctx.fillStyle = "#cfc4a8"; ctx.beginPath(); ctx.ellipse(x, y + 26, 74, 30, 0, 0, 6.29); ctx.fill();
    for (const px of [-52, -18, 18, 52]) { ctx.fillStyle = "#e8dfc8"; ctx.fillRect(x + px - 8, y - 74, 16, 100); ctx.fillStyle = "#b8ab8a"; ctx.fillRect(x + px - 11, y - 82, 22, 10); }
    ctx.fillStyle = "#d8c9a3"; ctx.beginPath(); ctx.moveTo(x - 78, y - 80); ctx.lineTo(x, y - 124); ctx.lineTo(x + 78, y - 80); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8d8a84"; ctx.fillRect(x - 20, y - 34, 40, 34);
    if (lit) drawFlame(ctx, x, y - 44, time, 1.5);
    else { ctx.fillStyle = "#5a5a62"; ctx.beginPath(); ctx.ellipse(x, y - 38, 14, 7, 0, 0, 6.29); ctx.fill(); }
    return;
  }
  // cottage / hall / smith
  ctx.fillStyle = b.kind === "smith" ? "#cbb59a" : "#f0e2c4";
  ctx.fillRect(x - w / 2, y - h * 0.4, w, h * 0.85);
  ctx.strokeStyle = "rgba(120,90,55,0.55)"; ctx.lineWidth = 4; // timber frame
  ctx.strokeRect(x - w / 2, y - h * 0.4, w, h * 0.85);
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y);
  ctx.moveTo(x - w / 6, y - h * 0.4); ctx.lineTo(x - w / 6, y + h * 0.45);
  ctx.moveTo(x + w / 6, y - h * 0.4); ctx.lineTo(x + w / 6, y + h * 0.45); ctx.stroke();
  ctx.fillStyle = b.roof; // steep pitched roof with a lighter ridge face
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 16, y - h * 0.38); ctx.lineTo(x, y - h * 1.25); ctx.lineTo(x + w / 2 + 16, y - h * 0.38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  ctx.beginPath(); ctx.moveTo(x, y - h * 1.25); ctx.lineTo(x + w / 2 + 16, y - h * 0.38); ctx.lineTo(x + w / 4, y - h * 0.38); ctx.closePath(); ctx.fill();
  if (y < 1400) { ctx.fillStyle = "rgba(244,247,249,0.9)"; ctx.beginPath(); ctx.moveTo(x - w / 4, y - h * 0.86); ctx.lineTo(x, y - h * 1.25); ctx.lineTo(x + w / 4, y - h * 0.86); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = "#8d8a84"; ctx.fillRect(x + w * 0.26, y - h * 1.18, 18, 34); // chimney
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 3; i++) { const pu = (time * 0.35 + i / 3 + hash2(b.x, b.y)) % 1; ctx.beginPath(); ctx.arc(x + w * 0.26 + 9 + pu * 16, y - h * 1.18 - pu * 44, 6 + pu * 9, 0, 6.29); ctx.fill(); }
  ctx.fillStyle = "#5a3d22"; ctx.fillRect(x - 13, y + h * 0.02, 26, h * 0.43); // door
  ctx.fillStyle = "#ffd76a"; // warm windows
  ctx.fillRect(x - w * 0.38, y - h * 0.12, 20, 20); ctx.fillRect(x + w * 0.24, y - h * 0.12, 20, 20);
  ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 2.5;
  ctx.strokeRect(x - w * 0.38, y - h * 0.12, 20, 20); ctx.strokeRect(x + w * 0.24, y - h * 0.12, 20, 20);
  if (b.kind === "smith") { ctx.fillStyle = "#3a3a44"; ctx.fillRect(x + w / 2 - 4, y + 6, 34, 22); drawFlame(ctx, x + w / 2 + 13, y + 4, time, 0.7); }
  if (b.kind === "hall") { ctx.fillStyle = "#7a3b5e"; ctx.beginPath(); ctx.moveTo(x, y - h * 1.25); ctx.lineTo(x + 38, y - h * 1.25 + 12); ctx.lineTo(x, y - h * 1.25 + 24); ctx.closePath(); ctx.fill(); }
}

export function drawFlame(ctx, x, y, time, s = 1) {
  const flick = Math.sin(time * 11 + x) * 3;
  const glow = ctx.createRadialGradient(x, y - 14 * s, 2, x, y - 14 * s, 90 * s);
  glow.addColorStop(0, "rgba(255,190,70,0.55)"); glow.addColorStop(1, "rgba(255,150,40,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 14 * s, 90 * s, 0, 6.29); ctx.fill();
  for (const [w, hgt, col] of [[17, 42, "#e86a2a"], [11, 32, "#f5a83b"], [6, 20, "#ffd76a"]]) {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(x - w * s, y); ctx.quadraticCurveTo(x - w * s, y - hgt * 0.6 * s, x + flick * s, y - hgt * s);
    ctx.quadraticCurveTo(x + w * s, y - hgt * 0.6 * s, x + w * s, y); ctx.closePath(); ctx.fill();
  }
}

export function drawStandingStones(ctx, cam, time) {
  const cx = 1180 - cam.x, cy = 1180 - cam.y;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28, x = cx + Math.cos(a) * 95, y = cy + Math.sin(a) * 62, hgt = 74 + hash2(i, 3) * 44;
    shadow(ctx, x + 10, y + 4, 22, 8);
    ctx.fillStyle = i % 2 ? "#8d8a94" : "#9d9aa4";
    ctx.beginPath(); ctx.moveTo(x - 17, y); ctx.lineTo(x - 12, y - hgt); ctx.quadraticCurveTo(x, y - hgt - 14, x + 13, y - hgt); ctx.lineTo(x + 17, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(90,140,80,0.65)"; ctx.fillRect(x - 14, y - 22, 8, 22);
  }
  ctx.strokeStyle = `rgba(140,220,255,${0.35 + Math.sin(time * 2) * 0.18})`; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy, 95, 62, 0, 0, 6.29); ctx.stroke();
}

// One character painter for the hero and every villager: cloak, hat, scarf, walking legs.
export function drawPerson(ctx, p, cam, time, opts = {}) {
  const x = p.x - cam.x, y = p.y - cam.y, s = opts.scale || 1;
  const moving = p.speedNow > 12, bob = moving ? Math.abs(Math.sin(p.walkPhase)) * 4 : Math.sin(time * 2 + p.x) * 1.2;
  const legSwing = moving ? Math.sin(p.walkPhase) * 11 : 0;
  shadow(ctx, x + 6, y + 4, 20 * s, 8 * s);
  ctx.strokeStyle = "#4a3a2c"; ctx.lineWidth = 7 * s; ctx.lineCap = "round"; // boots
  ctx.beginPath(); ctx.moveTo(x - 6 * s, y - 16 * s); ctx.lineTo(x - 6 * s + legSwing * s * p.faceX, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6 * s, y - 16 * s); ctx.lineTo(x + 6 * s - legSwing * s * p.faceX, y); ctx.stroke();
  const by = y - bob * s;
  ctx.fillStyle = p.cloak; // cloak, flaring behind
  ctx.beginPath(); ctx.moveTo(x - 15 * s, by - 46 * s);
  ctx.quadraticCurveTo(x - 24 * s - p.faceX * 8, by - 12 * s, x - 17 * s, by - 8 * s);
  ctx.lineTo(x + 17 * s, by - 8 * s);
  ctx.quadraticCurveTo(x + 24 * s - p.faceX * 8, by - 12 * s, x + 15 * s, by - 46 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fillRect(x - 3 * s, by - 46 * s, 6 * s, 38 * s); // tunic front
  ctx.fillStyle = "#6e4a2c"; ctx.fillRect(x - 14 * s, by - 26 * s, 28 * s, 6 * s); // belt
  ctx.fillStyle = "#e8b88a"; // arms
  const armSwing = moving ? Math.sin(p.walkPhase) * 7 : 0;
  ctx.beginPath(); ctx.arc(x - 18 * s, by - 24 * s + armSwing * s, 5.5 * s, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 18 * s, by - 24 * s - armSwing * s, 5.5 * s, 0, 6.29); ctx.fill();
  if (opts.lantern) { // the hero's lantern, swinging at the hip
    const lx = x + 24 * s, ly = by - 16 * s + Math.sin(time * 2.4) * 2;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66);
    glow.addColorStop(0, "rgba(255,205,90,0.6)"); glow.addColorStop(1, "rgba(255,180,60,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 66, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#3a3a44"; ctx.fillRect(lx - 6, ly - 9, 12, 17);
    ctx.fillStyle = "#ffd76a"; ctx.fillRect(lx - 4, ly - 6, 8, 11);
  }
  if (opts.swordSwing > 0) { // bright arc of a sword stroke toward the mouse
    const a = opts.swordAngle, prog = 1 - opts.swordSwing / 0.28;
    ctx.strokeStyle = `rgba(230,242,255,${0.85 - prog * 0.6})`; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(x, by - 30 * s, 52, a - 1.1 + prog * 1.6, a - 0.2 + prog * 1.6); ctx.stroke();
    const sa = a - 0.2 + prog * 1.6;
    ctx.strokeStyle = "#dfe8f2"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(sa) * 20, by - 30 * s + Math.sin(sa) * 20);
    ctx.lineTo(x + Math.cos(sa) * 58, by - 30 * s + Math.sin(sa) * 58); ctx.stroke();
  }
  ctx.fillStyle = "#f0c49a"; ctx.beginPath(); ctx.arc(x, by - 56 * s, 12.5 * s, 0, 6.29); ctx.fill(); // head
  ctx.fillStyle = "#3a2c22"; // eyes toward facing
  ctx.beginPath(); ctx.arc(x + p.faceX * 5 - 4, by - 57 * s, 1.8, 0, 6.29); ctx.arc(x + p.faceX * 5 + 4, by - 57 * s, 1.8, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.scarf || "#c94f3d"; ctx.fillRect(x - 11 * s, by - 48 * s, 22 * s, 7 * s); // scarf
  ctx.fillStyle = p.hat; // wide-brimmed traveller's hat
  ctx.beginPath(); ctx.ellipse(x, by - 66 * s, 19 * s, 6.5 * s, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x, by - 67 * s, 11 * s, Math.PI, 0); ctx.fill();
  ctx.fillStyle = p.cloak; ctx.fillRect(x - 11 * s, by - 70 * s, 22 * s, 4.5 * s);
  if (opts.name) {
    ctx.font = "600 15px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(30,25,15,0.55)";
    const tw = ctx.measureText(opts.name).width;
    ctx.beginPath(); ctx.roundRect(x - tw / 2 - 8, by - 104 * s, tw + 16, 22, 8); ctx.fill();
    ctx.fillStyle = "#ffe9b0"; ctx.fillText(opts.name, x, by - 88 * s);
  }
  if (opts.questMark) { // bobbing gold !
    const my = by - 118 * s + Math.sin(time * 3.2) * 5;
    ctx.font = "bold 34px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(90,60,10,0.7)"; ctx.fillText("!", x + 2, my + 2);
    ctx.fillStyle = "#ffc440"; ctx.fillText("!", x, my);
  }
}

export function drawHorse(ctx, h, cam, time, rider) {
  const x = h.x - cam.x, y = h.y - cam.y, f = h.faceX || 1;
  const trot = h.speedNow > 20 ? Math.sin(h.walkPhase) : 0;
  shadow(ctx, x + 10, y + 8, 52, 15);
  ctx.strokeStyle = "#5d3d24"; ctx.lineWidth = 8; ctx.lineCap = "round"; // legs
  for (const [lx, ph] of [[-34, 0], [-24, 3.14], [28, 3.14], [38, 0]]) {
    ctx.beginPath(); ctx.moveTo(x + lx * f, y - 26);
    ctx.lineTo(x + (lx + trot * 13 * Math.cos(ph)) * f, y + Math.abs(trot) * -4); ctx.stroke();
  }
  ctx.fillStyle = "#8a5a34"; ctx.beginPath(); ctx.ellipse(x, y - 42, 52, 25, 0, 0, 6.29); ctx.fill(); // body
  ctx.fillStyle = "#9c6a3e"; ctx.beginPath(); ctx.ellipse(x - 4 * f, y - 50, 42, 18, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#4a2f1a"; ctx.lineWidth = 9; // tail
  ctx.beginPath(); ctx.moveTo(x - 50 * f, y - 52); ctx.quadraticCurveTo(x - 68 * f, y - 30, x - 62 * f, y - 4 + trot * 4); ctx.stroke();
  ctx.save(); ctx.translate(x + 46 * f, y - 58); ctx.scale(f, 1); // neck and head
  ctx.fillStyle = "#8a5a34";
  ctx.beginPath(); ctx.moveTo(-14, 22); ctx.quadraticCurveTo(2, -22, 22, -30); ctx.lineTo(38, -14); ctx.quadraticCurveTo(20, 2, 8, 26); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(34, -20, 20, 11, 0.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#4a2f1a"; ctx.beginPath(); ctx.moveTo(8, -34); ctx.lineTo(16, -52); ctx.lineTo(22, -32); ctx.closePath(); ctx.fill(); // ear
  ctx.strokeStyle = "#4a2f1a"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-6, 16); ctx.quadraticCurveTo(6, -20, 18, -34); ctx.stroke(); // mane
  ctx.fillStyle = "#241708"; ctx.beginPath(); ctx.arc(30, -24, 3, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#b5523c"; ctx.beginPath(); ctx.roundRect(x - 24, y - 72, 48, 22, 7); ctx.fill(); // saddle blanket
  ctx.fillStyle = "#6e4a2c"; ctx.beginPath(); ctx.roundRect(x - 16, y - 78, 32, 15, 6); ctx.fill();
  if (rider) drawPerson(ctx, { ...rider, x: h.x, y: h.y - 52, speedNow: 0 }, cam, time, { lantern: true });
}

export function drawBoat(ctx, b, cam, time, rider) {
  const x = b.x - cam.x, y = b.y - cam.y + Math.sin(time * 1.8 + b.x) * 3, f = b.faceX || 1;
  ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 3; // wake
  if (b.speedNow > 20) for (let i = 1; i <= 3; i++) {
    ctx.beginPath(); ctx.ellipse(x - f * i * 42, y + 14, 26 + i * 16, 8 + i * 3, 0, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = "#7a5230"; // hull
  ctx.beginPath(); ctx.moveTo(x - 62 * f, y - 8); ctx.quadraticCurveTo(x, y + 30, x + 66 * f, y - 14);
  ctx.lineTo(x + 48 * f, y - 26); ctx.lineTo(x - 46 * f, y - 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#96683e"; ctx.fillRect(x - 48, y - 27, 98, 9);
  ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 152); ctx.stroke(); // mast
  const billow = Math.sin(time * 1.6) * 7;
  ctx.fillStyle = "#f4ecd8"; // sail with an ember sun
  ctx.beginPath(); ctx.moveTo(x + 4 * f, y - 148);
  ctx.quadraticCurveTo(x + (70 + billow) * f, y - 94, x + 6 * f, y - 38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e86a2a"; ctx.beginPath(); ctx.arc(x + 30 * f, y - 94, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#c23b2e"; ctx.beginPath(); ctx.moveTo(x, y - 152); ctx.lineTo(x + 34 * f, y - 142); ctx.lineTo(x, y - 132); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8a6a44"; ctx.fillRect(x - 40, y - 40, 22, 18); // crate
  if (rider) drawPerson(ctx, { ...rider, x: b.x - 14 * f, y: b.y - 14, speedNow: 0 }, cam, time, { lantern: true });
}

export function drawCollectible(ctx, c, cam, time) {
  const x = c.x - cam.x, y = c.y - cam.y + Math.sin(time * 2.6 + c.phase) * 4;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 34);
  glow.addColorStop(0, "rgba(255,220,120,0.55)"); glow.addColorStop(1, "rgba(255,220,120,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 34, 0, 6.29); ctx.fill();
  if (c.kind === "crystal" || c.kind === "shard") {
    ctx.fillStyle = c.kind === "shard" ? "#ffd76a" : "#8fd8f2";
    ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 10, y); ctx.lineTo(x, y + 16); ctx.lineTo(x - 10, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 4); ctx.closePath(); ctx.fill();
  } else if (c.kind === "coin") {
    ctx.fillStyle = "#f5c542"; ctx.beginPath(); ctx.ellipse(x, y, 11, 13, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, 7, 9, 0, 0, 6.29); ctx.stroke();
  } else if (c.kind === "glassflower") {
    ctx.strokeStyle = "#4e8c5a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + 14); ctx.lineTo(x, y - 4); ctx.stroke();
    ctx.fillStyle = "rgba(180,230,255,0.9)";
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 9, y - 10 + Math.sin(a) * 9, 7, 4.5, a, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = "#ffd76a"; ctx.beginPath(); ctx.arc(x, y - 10, 4.5, 0, 6.29); ctx.fill();
  } else { // herb
    ctx.strokeStyle = "#3f7d3a"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.quadraticCurveTo(x + dx, y, x + dx * 1.5, y - 14); ctx.stroke(); }
    ctx.fillStyle = "#c94f8c"; ctx.beginPath(); ctx.arc(x, y - 15, 5, 0, 6.29); ctx.fill();
  }
}

export function drawWolf(ctx, w, cam, time) {
  const x = w.x - cam.x, y = w.y - cam.y, f = w.faceX || 1;
  const run = w.speedNow > 15 ? Math.sin(w.walkPhase * 1.6) : 0;
  shadow(ctx, x + 5, y + 5, 34, 11);
  ctx.strokeStyle = "#4a4a55"; ctx.lineWidth = 6; ctx.lineCap = "round";
  for (const [lx, ph] of [[-20, 0], [-12, 3.14], [16, 3.14], [24, 0]]) {
    ctx.beginPath(); ctx.moveTo(x + lx * f, y - 18); ctx.lineTo(x + (lx + run * 10 * Math.cos(ph)) * f, y); ctx.stroke();
  }
  ctx.fillStyle = "#5d5d6b"; ctx.beginPath(); ctx.ellipse(x, y - 30, 36, 18, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#6e6e7d"; ctx.beginPath(); ctx.ellipse(x - 2 * f, y - 37, 28, 13, 0, 0, 6.29); ctx.fill();
  ctx.save(); ctx.translate(x + 34 * f, y - 40); ctx.scale(f, 1);
  ctx.fillStyle = "#5d5d6b"; ctx.beginPath(); ctx.ellipse(6, 0, 17, 11, 0.25, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(0, -22); ctx.lineTo(7, -9); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6, -9); ctx.lineTo(11, -22); ctx.lineTo(16, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffb03b"; ctx.beginPath(); ctx.arc(11, -3, 2.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#2e2e38"; ctx.beginPath(); ctx.arc(22, 3, 3.4, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#4a4a55"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x - 34 * f, y - 38); ctx.quadraticCurveTo(x - 52 * f, y - 26, x - 50 * f, y - 10); ctx.stroke();
  if (w.hp < w.maxHp) {
    ctx.fillStyle = "rgba(20,20,20,0.55)"; ctx.fillRect(x - 24, y - 74, 48, 7);
    ctx.fillStyle = "#e84a3b"; ctx.fillRect(x - 23, y - 73, 46 * Math.max(0, w.hp / w.maxHp), 5);
  }
}

export function drawLamp(ctx, l, cam, time, night) {
  const x = l.x - cam.x, y = l.y - cam.y;
  ctx.strokeStyle = "#4a3a2c"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 52); ctx.stroke();
  if (night > 0.25) {
    const glow = ctx.createRadialGradient(x, y - 58, 2, x, y - 58, 76);
    glow.addColorStop(0, `rgba(255,205,90,${0.55 * night})`); glow.addColorStop(1, "rgba(255,180,60,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 58, 76, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = "#3a3a44"; ctx.fillRect(x - 8, y - 70, 16, 22);
  ctx.fillStyle = night > 0.25 ? "#ffd76a" : "#cfc4a8"; ctx.fillRect(x - 5, y - 66, 10, 14);
}

export function drawQuestMarker(ctx, x, y, time) {
  const bob = Math.sin(time * 3) * 6;
  const glow = ctx.createRadialGradient(x, y - 60 + bob, 2, x, y - 60 + bob, 70);
  glow.addColorStop(0, "rgba(255,200,70,0.65)"); glow.addColorStop(1, "rgba(255,190,50,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 60 + bob, 70, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffc440"; ctx.strokeStyle = "#8a5a10"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 26 + bob); ctx.lineTo(x + 17, y - 62 + bob); ctx.lineTo(x - 17, y - 62 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff3d0"; ctx.beginPath(); ctx.arc(x, y - 56 + bob, 6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = `rgba(255,200,70,${0.7 - (time % 1) * 0.6})`; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(x, y + 6, 26 + (time % 1) * 42, 10 + (time % 1) * 15, 0, 0, 6.29); ctx.stroke();
}
export { WORLD, BUILDINGS, LANDMARKS };
