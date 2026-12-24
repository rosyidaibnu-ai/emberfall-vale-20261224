// Emberfall Vale — the hand-authored geography: landmarks, roads, villages and the quest road.
// Every place the map names lives here, so the minimap, the big parchment map and the world
// itself can never disagree about where anything is.

export const WORLD = { w: 6800, h: 5000, name: "Emberfall Vale" };

export const LANDMARKS = [
  { id: "bramblewick", name: "Bramblewick Village", x: 1500, y: 3150, icon: "village", note: "Home of the mapmakers" },
  { id: "windmill", name: "Windmill Hill", x: 940, y: 2020, icon: "windmill", note: "Old Tomas grinds amber wheat" },
  { id: "stones", name: "The Listening Stones", x: 1180, y: 1180, icon: "stones", note: "They hum before rain" },
  { id: "duskspire", name: "Duskspire Ruin", x: 2450, y: 860, icon: "castle", note: "A crown fell here, long ago" },
  { id: "lake", name: "Lake Lumen", x: 3650, y: 2620, icon: "lake", note: "It glows faintly at dusk" },
  { id: "shrine", name: "Isle Shrine", x: 3720, y: 2480, icon: "shrine", note: "First of the three beacons" },
  { id: "port", name: "Port Sable", x: 3250, y: 3980, icon: "port", note: "Fishing boats and salt bread" },
  { id: "lighthouse", name: "Cape Ember Light", x: 5250, y: 4280, icon: "lighthouse", note: "Keeper Wren tends the flame" },
  { id: "dunes", name: "Ember Dunes", x: 5950, y: 2750, icon: "dune", note: "Glass flowers bloom after storms" },
  { id: "frostmere", name: "Frostmere", x: 5480, y: 1080, icon: "village", note: "Snow roofs and hot cider" },
  { id: "beacon-north", name: "North Beacon", x: 4650, y: 720, icon: "beacon", note: "Second of the three beacons" },
  { id: "beacon-east", name: "Dune Beacon", x: 6120, y: 2050, icon: "beacon", note: "Third of the three beacons" },
];

// Roads are polylines in world pixels; the renderer strokes them as worn dirt tracks and
// the quest route follows the same lines, so the gold route always lies on a real road.
export const ROADS = [
  [[1500, 3150], [1250, 2620], [940, 2020], [1080, 1560], [1180, 1180]],
  [[1180, 1180], [1750, 1020], [2450, 860], [3200, 900], [4000, 820], [4650, 720]],
  [[1500, 3150], [2150, 3300], [2700, 3620], [3250, 3980]],
  [[3250, 3980], [4050, 4120], [4700, 4200], [5250, 4280]],
  [[1500, 3150], [2200, 2980], [2720, 2820], [2920, 2620]],
  [[4480, 2500], [5100, 2620], [5750, 2500], [6120, 2050]],
  [[6120, 2050], [5850, 1520], [5480, 1080], [5000, 860], [4650, 720]],
  [[3250, 3980], [3400, 3450], [3380, 3050]],
  [[4480, 2500], [4700, 3350], [4700, 4200]],
];

// The river runs from the snowfields, through Lake Lumen, and out to the southern sea.
export const RIVER = [[4780, 620], [4520, 1180], [4300, 1780], [4180, 2240], [4020, 2560]];
export const RIVER_SOUTH = [[3380, 3120], [3320, 3600], [3300, 4080], [3310, 4520]];
export const LAKE = { x: 3650, y: 2620, rx: 880, ry: 640 };
export const ISLAND = { x: 3720, y: 2480, rx: 300, ry: 215 };

// Villages: house plots with roof colours. `kind` picks the building the renderer draws.
function house(x, y, roof, kind = "cottage", w = 120) { return { x, y, roof, kind, w }; }
export const BUILDINGS = [
  // Bramblewick — the starting village around its well and market green
  house(1320, 2960, "#b5523c"), house(1500, 2900, "#8a5a34", "hall", 170), house(1700, 2970, "#c96f3b"),
  house(1240, 3200, "#7d8c4a"), house(1760, 3220, "#b5523c"), house(1380, 3420, "#96603a"),
  house(1650, 3440, "#a34a3a", "smith", 140), house(1500, 3150, "#5d7d8c", "well", 80),
  house(1180, 3020, "#c9a13b", "stall", 90), house(1840, 3060, "#7d8c4a", "stall", 90),
  house(940, 2020, "#8a5a34", "windmill", 130),
  // Port Sable — docks, fish stalls and tarred roofs
  house(3080, 3860, "#5d7d8c"), house(3260, 3800, "#b5523c", "hall", 160), house(3450, 3870, "#7d8c4a"),
  house(3150, 4080, "#96603a", "stall", 90), house(3400, 4100, "#c9a13b", "stall", 90),
  // Frostmere — steep snow roofs
  house(5320, 960, "#6b7f96"), house(5500, 900, "#8a4a3a", "hall", 160), house(5680, 980, "#5d7d8c"),
  house(5380, 1180, "#7d6a4a"), house(5620, 1200, "#96603a", "smith", 140),
  // Landmarks that are buildings
  house(5250, 4280, "#c23b2e", "lighthouse", 110),
  house(2450, 860, "#6e6a72", "castle", 260),
  house(3720, 2480, "#d8c9a3", "shrine", 150),
  house(4650, 720, "#8a5a34", "beacon", 90),
  house(6120, 2050, "#8a5a34", "beacon", 90),
];

export const NPC_CAST = [
  { name: "Elder Maren", role: "quest", x: 1560, y: 3080, home: [1500, 3150], cloak: "#7a3b5e", hat: "#e8dcc0" },
  { name: "Tomas the Miller", role: "villager", x: 1010, y: 2110, home: [940, 2020], cloak: "#8a5a34", hat: "#d8c9a3" },
  { name: "Pip", role: "child", x: 1420, y: 3260, home: [1500, 3250], cloak: "#3f7d5a", hat: "#c96f3b" },
  { name: "Sella the Smith", role: "smith", x: 1700, y: 3520, home: [1650, 3440], cloak: "#4a4a55", hat: "#8a8a92" },
  { name: "Old Fenwick", role: "fisher", x: 3220, y: 4140, home: [3250, 4050], cloak: "#35566b", hat: "#e8dcc0" },
  { name: "Keeper Wren", role: "quest", x: 5180, y: 4370, home: [5250, 4280], cloak: "#b5523c", hat: "#f0e6cc" },
  { name: "Inga of Frostmere", role: "villager", x: 5540, y: 1040, home: [5480, 1080], cloak: "#5d7d8c", hat: "#eef2f5" },
  { name: "Bram the Bard", role: "bard", x: 1300, y: 3300, home: [1400, 3250], cloak: "#c9a13b", hat: "#7a3b5e" },
];

// The quest road: one chain that crosses the whole vale — on foot, by horse and by boat.
// `route` is the gold line drawn on both maps; `target` is where the marker stands.
export const QUESTS = [
  { id: "speak", title: "The Darkening Vale", text: "Speak with Elder Maren by the Bramblewick well",
    target: [1560, 3080], route: [[1500, 3350], [1520, 3200], [1560, 3080]], reward: "The Elder's blessing" },
  { id: "shards", title: "Three Sunshards", text: "Gather 3 sunshards: Windmill Hill, the Listening Stones, Duskspire Ruin",
    target: [940, 2020], route: [[1500, 3150], [1250, 2620], [940, 2020]], reward: "Sunshard satchel" },
  { id: "keeper", title: "Carry the Light East", text: "Ride or walk the coast road to Keeper Wren at Cape Ember Light",
    target: [5180, 4370], route: [[1500, 3150], [2150, 3300], [2700, 3620], [3250, 3980], [4050, 4120], [4700, 4200], [5180, 4370]], reward: "Keeper's lantern oil" },
  { id: "sail", title: "Across Lake Lumen", text: "Sail from Port Sable and light the Isle Shrine beacon",
    target: [3720, 2480], route: [[3250, 3980], [3380, 3450], [3520, 3000], [3720, 2620], [3720, 2480]], reward: "Beacon of the Isle lit" },
  { id: "north", title: "The North Beacon", text: "Cross the snowfields and light the North Beacon above Frostmere",
    target: [4650, 720], route: [[4480, 2500], [5100, 2620], [5750, 2500], [6120, 2050], [5850, 1520], [5480, 1080], [5000, 860], [4650, 720]], reward: "Beacon of the North lit" },
  { id: "dune", title: "The Dune Beacon", text: "Light the last beacon in the Ember Dunes and watch the vale answer",
    target: [6120, 2050], route: [[4650, 720], [5000, 860], [5480, 1080], [5850, 1520], [6120, 2050]], reward: "All three beacons burning" },
  { id: "home", title: "The Road Home", text: "Return to Elder Maren — the vale is lit again",
    target: [1560, 3080], route: [[6120, 2050], [5750, 2500], [4480, 2500], [2920, 2620], [2200, 2980], [1500, 3150], [1560, 3080]], reward: "Cartographer of Emberfall" },
];

export const SHARD_SPOTS = [[980, 2140], [1240, 1260], [2520, 960]];
export const DIALOGUE = {
  "Elder Maren": ["The three beacons have gone dark, cartographer. Without their light the roads forget where they lead.",
    "Gather the sunshards, carry them east to Keeper Wren, then light each beacon in turn. The vale will remember."],
  "Keeper Wren": ["Sunshards! You walked the whole coast road for these. Take my lantern oil — and take the boat at Port Sable.",
    "Sail north across Lake Lumen to the Isle Shrine. Mind the shallows, and light it well."],
  "Tomas the Miller": ["Wind's been kind this week. The mill sails sing when a storm is coming, mind you."],
  "Pip": ["I hid three glass flowers in the dunes! Well… two. One is in my pocket."],
  "Sella the Smith": ["A sharp blade and a full waterskin. That's the whole secret of the road, friend."],
  "Old Fenwick": ["Lake Lumen glows at dusk, aye. Fish rise to it like it's the moon come down for a drink."],
  "Inga of Frostmere": ["Hot cider at the hall, if the snow road has chilled you. It chills everyone."],
  "Bram the Bard": ["♪ From Bramblewick to Cape Ember, the gold road runs… ♪ — I'm still writing the rest."],
};
