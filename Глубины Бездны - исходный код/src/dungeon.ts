export const TS = 16;
export const TW = 20;
export const TH = 12;
export const VW = TW * TS;
export const VH = TH * TS;

export const T_FLOOR = 0;
export const T_WALL = 1;
export const T_BLOCK = 2;
export const T_POT = 3;
export const T_DOOR = 4;

export type Dir = "n" | "s" | "e" | "w";
export const DIR_LIST: Dir[] = ["n", "s", "e", "w"];
export const DIRS: Record<Dir, { dx: number; dy: number }> = {
  n: { dx: 0, dy: -1 },
  s: { dx: 0, dy: 1 },
  e: { dx: 1, dy: 0 },
  w: { dx: -1, dy: 0 },
};
export const OPP: Record<Dir, Dir> = { n: "s", s: "n", e: "w", w: "e" };

export type RoomType = "start" | "combat" | "treasure" | "shop" | "boss";
export type Pickup = { kind: "coin" | "heart"; x: number; y: number; vx: number; vy: number; t: number };

export interface Room {
  gx: number;
  gy: number;
  type: RoomType;
  tiles: number[];
  doors: Record<Dir, boolean>;
  visited: boolean;
  cleared: boolean;
  spawned: boolean;
  chestOpened: boolean;
  shopSold: [boolean, boolean];
  portal: boolean;
  dist: number;
  pickups: Pickup[];
  torches: { x: number; y: number }[];
  bg: HTMLCanvasElement | null;
}

export const roomKey = (x: number, y: number) => `${x},${y}`;
const GRID = 7;

function rnd(a: number, b: number) {
  return Math.floor(a + Math.random() * (b - a + 1));
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = arr[i] as T;
    arr[i] = arr[j] as T;
    arr[j] = t;
  }
  return arr;
}

// Cells inside a quadrant (top-left); mirrored into the 4 quadrants. The central cross stays open.
const TEMPLATES: [number, number][][] = [
  [],
  [
    [4, 2],
    [5, 2],
    [4, 3],
    [5, 3],
  ],
  [
    [3, 2],
    [4, 2],
    [5, 2],
    [3, 3],
  ],
  [
    [6, 1],
    [6, 2],
    [6, 3],
  ],
  [
    [3, 3],
    [6, 2],
  ],
  [
    [2, 2],
    [3, 2],
    [5, 3],
    [6, 3],
  ],
];

function inCross(x: number, y: number) {
  return (x >= 8 && x <= 11) || (y >= 4 && y <= 7);
}

function makeTiles(room: Room) {
  const t = new Array<number>(TW * TH).fill(T_FLOOR);
  for (let y = 0; y < TH; y++)
    for (let x = 0; x < TW; x++) if (x === 0 || y === 0 || x === TW - 1 || y === TH - 1) t[y * TW + x] = T_WALL;
  if (room.doors.n) t[0 * TW + 9] = t[0 * TW + 10] = T_DOOR;
  if (room.doors.s) t[(TH - 1) * TW + 9] = t[(TH - 1) * TW + 10] = T_DOOR;
  if (room.doors.w) t[5 * TW + 0] = t[6 * TW + 0] = T_DOOR;
  if (room.doors.e) t[5 * TW + TW - 1] = t[6 * TW + TW - 1] = T_DOOR;

  if (room.type === "combat") {
    const tpl = TEMPLATES[rnd(0, TEMPLATES.length - 1)] ?? [];
    for (const [x, y] of tpl) {
      for (const [mx, my] of [
        [x, y],
        [TW - 1 - x, y],
        [x, TH - 1 - y],
        [TW - 1 - x, TH - 1 - y],
      ] as [number, number][]) {
        if (!inCross(mx, my)) t[my * TW + mx] = T_BLOCK;
      }
    }
  }
  if (room.type !== "boss") {
    const potSpots = shuffle<[number, number]>([
      [1, 1],
      [2, 1],
      [1, 2],
      [18, 1],
      [17, 1],
      [18, 2],
      [1, 10],
      [2, 10],
      [1, 9],
      [18, 10],
      [17, 10],
      [18, 9],
    ]);
    const n = room.type === "start" ? 2 : rnd(1, 4);
    for (const [x, y] of potSpots.slice(0, n)) if (t[y * TW + x] === T_FLOOR) t[y * TW + x] = T_POT;
  }
  return t;
}

export function generateFloor(level: number) {
  const target = Math.min(6 + level * 2, 15);
  const map = new Map<string, Room>();
  const mk = (gx: number, gy: number): Room => ({
    gx,
    gy,
    type: "combat",
    tiles: [],
    doors: { n: false, s: false, e: false, w: false },
    visited: false,
    cleared: false,
    spawned: false,
    chestOpened: false,
    shopSold: [false, false],
    portal: false,
    dist: 0,
    pickups: [],
    torches: [],
    bg: null,
  });
  const c = Math.floor(GRID / 2);
  map.set(roomKey(c, c), mk(c, c));
  const neighbors = (x: number, y: number) =>
    ([
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as [number, number][]).filter(([a, b]) => map.has(roomKey(a, b))).length;

  let attempts = 0;
  while (map.size < target && attempts < 4000) {
    attempts++;
    const cells = [...map.values()];
    const from = cells[Math.floor(Math.random() * cells.length)];
    if (!from) continue;
    const d = DIR_LIST[rnd(0, 3)] as Dir;
    const nx = from.gx + DIRS[d].dx;
    const ny = from.gy + DIRS[d].dy;
    if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue;
    if (map.has(roomKey(nx, ny))) continue;
    if (neighbors(nx, ny) > 1) continue;
    if (Math.random() < 0.5 && neighbors(from.gx, from.gy) >= 3) continue;
    map.set(roomKey(nx, ny), mk(nx, ny));
  }
  const rooms = [...map.values()];
  for (const r of rooms) {
    for (const d of DIR_LIST) r.doors[d] = map.has(roomKey(r.gx + DIRS[d].dx, r.gy + DIRS[d].dy));
  }
  // BFS distances
  const start = map.get(roomKey(c, c)) as Room;
  const seen = new Set<Room>([start]);
  const queue: Room[] = [start];
  while (queue.length) {
    const r = queue.shift() as Room;
    for (const d of DIR_LIST) {
      const n = map.get(roomKey(r.gx + DIRS[d].dx, r.gy + DIRS[d].dy));
      if (n && !seen.has(n)) {
        n.dist = r.dist + 1;
        seen.add(n);
        queue.push(n);
      }
    }
  }
  start.type = "start";
  start.cleared = true;
  const doorCount = (r: Room) => DIR_LIST.filter((d) => r.doors[d]).length;
  const deadEnds = rooms.filter((r) => r !== start && doorCount(r) === 1).sort((a, b) => b.dist - a.dist);
  const others = shuffle(rooms.filter((r) => r !== start && !deadEnds.includes(r)));
  const pool = [...deadEnds, ...others];
  const boss = pool.shift();
  if (boss) boss.type = "boss";
  const treasure = pool.shift();
  if (treasure) {
    treasure.type = "treasure";
    treasure.cleared = true;
  }
  const shop = pool.shift();
  if (shop) {
    shop.type = "shop";
    shop.cleared = true;
  }
  for (const r of rooms) {
    r.tiles = makeTiles(r);
    r.torches = [
      { x: 4 * TS + 8, y: 9 },
      { x: 15 * TS + 8, y: 9 },
    ];
    if (r.type !== "combat") r.torches.push({ x: 4 * TS + 8, y: VH - 7 }, { x: 15 * TS + 8, y: VH - 7 });
  }
  return { rooms, map, start };
}
