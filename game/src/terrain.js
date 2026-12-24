// Terrain: deterministic noise, biomes, water tests and the scatter of trees, rocks and
// flowers that dresses the vale. One seed, so every visit grows the same world.

import { WORLD, LAKE, ISLAND, RIVER, RIVER_SOUTH, ROADS, BUILDINGS, LANDMARKS } from "./world-data.js";

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
function smoothNoise(x, y, scale) {
  const gx = x / scale, gy = y / scale, ix = Math.floor(gx), iy = Math.floor(gy);
  const fx = gx - ix, fy = gy - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
export function elevation(x, y) {
  let e = smoothNoise(x, y, 900) * 0.65 + smoothNoise(x, y, 340) * 0.35;
  e += Math.max(0, (1500 - y) / 1500) * 0.55;                       // the northern heights
  e += Math.max(0, (x - 4600) / 2200) * Math.max(0, (1900 - y) / 1900) * 0.7; // snow peaks NE
  e -= Math.max(0, (y - 3900) / 1100) * 0.8;                        // down to the southern sea
  return e;
}
function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
export function distToPolyline(x, y, line) {
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++) best = Math.min(best, distToSegment(x, y, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
  return best;
}
export function distToRoad(x, y) { return Math.min(...ROADS.map((r) => distToPolyline(x, y, r))); }

export function isWater(x, y) {
  const shore = 4480 + Math.sin(x / 620) * 90 + smoothNoise(x, 0, 700) * 120;
  if (y > shore) return true;                                        // southern sea
  const li = ((x - ISLAND.x) / ISLAND.rx) ** 2 + ((y - ISLAND.y) / ISLAND.ry) ** 2;
  if (li < 1) return false;                                          // the shrine island
  const ll = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (ll < 1) return true;                                           // Lake Lumen
  if (distToPolyline(x, y, RIVER) < 58) return true;
  if (distToPolyline(x, y, RIVER_SOUTH) < 52 && y > 3000) return true;
  return false;
}
export function nearWater(x, y, d = 90) {
  return isWater(x + d, y) || isWater(x - d, y) || isWater(x, y + d) || isWater(x, y - d);
}

// Biome names drive both the ground palette and what grows there.
export function biomeAt(x, y) {
  if (isWater(x, y)) return y > 4300 ? "sea" : "lake";
  const e = elevation(x, y);
  if (nearWater(x, y, 70)) return "beach";
  if (e > 1.18) return "peak";
  if (y < 1350 + smoothNoise(x, 300, 700) * 420 && x > 4150 + smoothNoise(0, y, 700) * 350) return "snow";
  if (e > 1.02) return "rock";
  if (x > 5250 + smoothNoise(0, y + 5000, 380) * 760 && y > 1800 && y < 3750) return "dune";
  const forest = smoothNoise(x + 4000, y, 620);
  if (forest > 0.58 && y < 3600) return "forest";
  if (x > 600 && x < 2400 && y > 2500 && y < 3900 && Math.hypot(x - 1500, y - 3150) > 560 && smoothNoise(x, y + 9000, 420) > 0.52) return "field";
  return "meadow";
}

const clearOf = (x, y, list, d) => list.every((p) => Math.hypot(x - p.x, y - p.y) > d);

// Scatter the dressing: oaks and pines, palms and cacti, rocks, flowers, reeds, fences.
export function scatterWorld() {
  const rng = mulberry(20261224);
  const trees = [], rocks = [], flowers = [], tufts = [], reeds = [], lamps = [];
  for (let i = 0; i < 5200; i++) {
    const x = 120 + rng() * (WORLD.w - 240), y = 120 + rng() * (WORLD.h - 240);
    const b = biomeAt(x, y);
    if (b === "sea" || b === "lake") continue;
    if (distToRoad(x, y) < 85 || !clearOf(x, y, BUILDINGS, 150) || !clearOf(x, y, LANDMARKS, 130)) continue;
    const roll = rng();
    if (b === "forest" && roll < 0.72) trees.push({ x, y, kind: rng() < 0.55 ? "pine" : "oak", s: 0.8 + rng() * 0.7, hue: rng() });
    else if (b === "snow" && roll < 0.4) trees.push({ x, y, kind: "snowpine", s: 0.8 + rng() * 0.6, hue: rng() });
    else if (b === "beach" && roll < 0.3) trees.push({ x, y, kind: "palm", s: 0.8 + rng() * 0.5, hue: rng() });
    else if (b === "dune" && roll < 0.22) trees.push({ x, y, kind: "cactus", s: 0.7 + rng() * 0.6, hue: rng() });
    else if ((b === "meadow" || b === "field") && roll < 0.16) trees.push({ x, y, kind: rng() < 0.2 ? "blossom" : "oak", s: 0.85 + rng() * 0.65, hue: rng() });
    else if ((b === "rock" || b === "peak" || b === "dune") && roll < 0.5) rocks.push({ x, y, s: 0.6 + rng() * 1.3, hue: rng() });
    else if (roll < 0.3) flowers.push({ x, y, hue: rng(), n: 3 + (rng() * 5 | 0) });
    else tufts.push({ x, y, hue: rng() });
  }
  for (let i = 0; i < 900; i++) { // reeds hugging the waterline
    const x = 120 + rng() * (WORLD.w - 240), y = 120 + rng() * (WORLD.h - 240);
    if (!isWater(x, y) && nearWater(x, y, 46)) reeds.push({ x, y, hue: rng() });
  }
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) { // roadside lanterns
    const [ax, ay] = road[i], [bx, by] = road[i + 1], len = Math.hypot(bx - ax, by - ay);
    for (let d = 260; d < len; d += 520) {
      const t = d / len, x = ax + (bx - ax) * t + 46, y = ay + (by - ay) * t + 30;
      if (!isWater(x, y)) lamps.push({ x, y });
    }
  }
  const collectibles = [];
  const kinds = ["herb", "crystal", "glassflower", "coin"];
  for (let i = 0; i < 70; i++) {
    const x = 200 + rng() * (WORLD.w - 400), y = 200 + rng() * (WORLD.h - 600);
    if (isWater(x, y) || distToRoad(x, y) < 60) continue;
    collectibles.push({ x, y, kind: kinds[i % kinds.length], taken: false, phase: rng() * 6.28 });
  }
  return { trees, rocks, flowers, tufts, reeds, lamps, collectibles };
}
