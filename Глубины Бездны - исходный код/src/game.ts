// ЧАСТЬ 1/2 файла game.ts — склейте с частью 2 в один файл

import { buildSprites, get2d, makeCanvas, type Sprite, type SpriteName } from "./sprites";
import {
  DIR_LIST,
  DIRS,
  OPP,
  T_BLOCK,
  T_DOOR,
  T_FLOOR,
  T_POT,
  T_WALL,
  TH,
  TS,
  TW,
  VH,
  VW,
  generateFloor,
  roomKey,
  type Dir,
  type Room,
} from "./dungeon";
import { baseStats, getUpgrade, rollUpgrades, type Stats, type UpgradeId } from "./upgrades";
import { getClass, type ClassId } from "./classes";
import { sfx, type SfxName } from "./sounds";
import { Net, type NetRole } from "./net";

export type Phase = "title" | "class" | "net" | "playing" | "upgrade" | "paused" | "dead" | "victory";
export type Summary = {
  floor: number;
  floorName: string;
  kills: number;
  coins: number;
  time: number;
  upgrades: string[];
  won: boolean;
  score: number;
  best: number;
};
export type UIState = {
  phase: Phase;
  choices: UpgradeId[];
  source: string;
  summary: Summary | null;
  classes?: ClassId[];
  netRole?: NetRole;
  code?: string;
  netMsg?: string;
  className?: string;
  abilityName?: string;
  abilityCd?: number;
  abilityMax?: number;
  peerName?: string;
  hp?: number;
  maxHp?: number;
};

type RGB = [number, number, number];
export const FLOORS: { name: string; boss: string; floor: RGB; floor2: RGB; wall: RGB; wallTop: RGB; dark: string; torch: string }[] = [
  { name: "Катакомбы", boss: "Костяной Демон", floor: [58, 50, 66], floor2: [50, 43, 58], wall: [74, 64, 90], wallTop: [112, 99, 132], dark: "rgba(8,5,16,0.6)", torch: "255,170,80" },
  { name: "Затопленные склепы", boss: "Утопленный Владыка", floor: [38, 58, 66], floor2: [32, 50, 58], wall: [48, 76, 88], wallTop: [82, 120, 132], dark: "rgba(2,10,18,0.64)", torch: "120,220,255" },
  { name: "Грибные пещеры", boss: "Спорный Тиран", floor: [50, 60, 42], floor2: [43, 52, 36], wall: [70, 60, 92], wallTop: [112, 94, 132], dark: "rgba(6,10,4,0.64)", torch: "190,120,255" },
  { name: "Огненная кузня", boss: "Кузнец Пламени", floor: [66, 42, 36], floor2: [56, 36, 31], wall: [94, 50, 40], wallTop: [142, 74, 54], dark: "rgba(16,4,2,0.58)", torch: "255,120,40" },
  { name: "Трон Бездны", boss: "Князь Бездны", floor: [40, 27, 52], floor2: [33, 22, 44], wall: [62, 32, 80], wallTop: [98, 54, 124], dark: "rgba(10,0,16,0.68)", torch: "255,70,150" },
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const randi = (a: number, b: number) => Math.floor(rand(a, b + 1));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rgb = (c: RGB, k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;

type EnemyKind = "slime" | "bigslime" | "bat" | "skeleton" | "eye" | "imp" | "boss";
const ENEMY: Record<EnemyKind, { hp: number; r: number; speed: number; sprite: SpriteName; scale: number; fly: boolean; color: string; cost: number }> = {
  slime: { hp: 3, r: 6, speed: 95, sprite: "slime", scale: 1, fly: false, color: "#86e07b", cost: 1 },
  bigslime: { hp: 9, r: 10, speed: 75, sprite: "slime", scale: 1.6, fly: false, color: "#86e07b", cost: 3 },
  bat: { hp: 2, r: 5, speed: 62, sprite: "bat", scale: 1, fly: true, color: "#b98aff", cost: 1 },
  skeleton: { hp: 4, r: 6, speed: 42, sprite: "skeleton", scale: 1, fly: false, color: "#f4efe2", cost: 2 },
  eye: { hp: 7, r: 7, speed: 18, sprite: "eye", scale: 1, fly: true, color: "#ff6b5b", cost: 3 },
  imp: { hp: 4, r: 6, speed: 60, sprite: "imp", scale: 1, fly: false, color: "#ff6b5b", cost: 2 },
  boss: { hp: 120, r: 18, speed: 28, sprite: "boss", scale: 3, fly: true, color: "#b98aff", cost: 99 },
};

interface Enemy {
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kx: number;
  ky: number;
  hp: number;
  maxHp: number;
  r: number;
  flash: number;
  t: number;
  state: string;
  stateT: number;
  cd: number;
  frozen: number;
  facing: number;
  aimX: number;
  aimY: number;
  counter: number;
  angle: number;
  last: string;
  seed: number;
  spawnT: number;
  dead: boolean;
}
interface Marker {
  x: number;
  y: number;
  t: number;
  max: number;
  kind: EnemyKind;
}
interface Bullet {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  life: number;
  friendly: boolean;
  pierce: number;
  bounce: number;
  homing: number;
  explosive: number;
  freeze: number;
  crit: boolean;
  color: string;
  hits: Enemy[];
  dead: boolean;
  owner: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  drag: number;
  grav: number;
  glow: boolean;
  ring: boolean;
}
interface FText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  max: number;
  size: number;
}
interface Ghost {
  x: number;
  y: number;
  life: number;
  flip: boolean;
  frame: number;
}
interface TempLight {
  x: number;
  y: number;
  r: number;
  life: number;
  max: number;
}
type AbilityId = "nova" | "blink" | "aegis" | "volley";

interface PlayerState {
  x: number;
  y: number;
  hp: number;
  invuln: number;
  dashT: number;
  dashCd: number;
  dashDx: number;
  dashDy: number;
  fireCd: number;
  facing: number;
  moving: boolean;
  animT: number;
  ghostT: number;
  aimX: number;
  aimY: number;
  dashHits: Enemy[];
  id: number;
  color: string;
  name: string;
  frozen: number;
  aegisT: number;
  volleyT: number;
  online: boolean;
}
type Peer = {
  x: number;
  y: number;
  hp: number;
  invuln: number;
  facing: number;
  animT: number;
  moving: boolean;
  aimX: number;
  aimY: number;
  color: string;
  name: string;
  netX: number;
  netY: number;
  lastSeen: number;
  ghostT: number;
  ghosts: Ghost[];
};

const SHOP_POS: [number, number][] = [
  [124, 92],
  [196, 92],
];
const CX = VW / 2;
const CY = VH / 2;
const MAX_COOP_DIST = 190;

function loadBest() {
  try {
    return Number(window.localStorage.getItem("abyss-best") ?? "0") || 0;
  } catch {
    return 0;
  }
}
function saveBest(v: number) {
  try {
    window.localStorage.setItem("abyss-best", String(v));
  } catch {
    // хранилище недоступно в песочнице
  }
}

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private world = makeCanvas(VW, VH);
  private w = get2d(this.world);
  private lightC = makeCanvas(VW, VH);
  private l = get2d(this.lightC);
  private sprites: Record<SpriteName, Sprite[]>;
  private onUI: (s: UIState) => void;
  private raf = 0;
  private last = 0;
  private time = 0;

  phase: Phase = "title";
  private stats: Stats = baseStats();
  private classId: ClassId = "mage";
  private ability: AbilityId = "nova";
  private abilityName = "Звёздный шквал";
  private abilityCdMax = 9;
  private abilityCd = 0;
  private volleyT = 0;
  private aegisT = 0;
  private combo = 0;
  private comboT = 0;
  private roomOverdriveUsed = false;
  private overdriveFlash = 0;
  private floorIdx = 0;
  private rooms: Room[] = [];
  private map = new Map<string, Room>();
  private room: Room;
  private doorsLocked = false;
  private enemies: Enemy[] = [];
  private markers: Marker[] = [];
  private bullets: Bullet[] = [];
  private particles: Particle[] = [];
  private texts: FText[] = [];
  private ghosts: Ghost[] = [];
  private tempLights: TempLight[] = [];

  private p = { x: CX, y: CY + 20, hp: 5, invuln: 0, dashT: 0, dashCd: 0, dashDx: 1, dashDy: 0, fireCd: 0, facing: 1, moving: false, animT: 0, ghostT: 0, aimX: 1, aimY: 0, dashHits: [] as Enemy[], id: 0, color: "#6fe3ff", name: "Игрок", frozen: 0, aegisT: 0, volleyT: 0, online: false } as PlayerState;
  private peer: Peer = { x: CX, y: CY, hp: 0, invuln: 0, facing: 1, animT: 0, moving: false, aimX: 1, aimY: 0, color: "#ffd23f", name: "Союзник", netX: CX, netY: CY, lastSeen: -99, ghostT: 0, ghosts: [] };
  private dead = false;
  private deathT = 0;
  private coins = 0;
  private kills = 0;
  private killsSinceHeal = 0;
  private taken: UpgradeId[] = [];
  private runTime = 0;
  private best = 0;
  private shake = 0;
  private hitstop = 0;
  private timeScale = 1;
  private slowT = 0;
  private fade = 1;
  private dmgFlash = 0;
  private banner = { title: "", sub: "", t: 0 };
  private bossRewardT = 0;
  private bossRoom: Room | null = null;
  private shopMsgT = 0;
  private pendingChoices: UpgradeId[] = [];
  private choiceSource = "";

  // сеть
  private net: Net | null = null;
  private netStun = false;
  private netSendT = 0;
  private netRecvT = 0;
  private classPick: ClassId | null = null;

  // ввод
  private keys = new Set<string>();
  private dashQueued = false;
  private abilityQueued = false;
  private mouse = { x: 0, y: 0, down: false, has: false };
  private touchMove = { active: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  private touchFire = { active: false, id: -1, x: 0, y: 0 };
  private view = { u: 1, ox: 0, oy: 0, sx: 1, sy: 1 };

  constructor(canvas: HTMLCanvasElement, onUI: (s: UIState) => void) {
    this.canvas = canvas;
    this.ctx = get2d(canvas);
    this.sprites = buildSprites();
    this.onUI = onUI;
    this.best = loadBest();
    const g = generateFloor(1);
    this.room = g.start;
    this.classId = "mage";
    this.applyClass("mage");
    this.loadFloor(0);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.net?.close();
    sfx.stopMusic();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
  }

  private applyClass(id: ClassId) {
    const c = getClass(id);
    this.classId = id;
    this.stats = baseStats();
    c.stats(this.stats);
    this.ability = c.ability.id;
    this.abilityName = c.ability.name;
    this.abilityCdMax = c.ability.cd;
    this.abilityCd = 0;
    this.p.color = c.color;
  }

  private play(name: SfxName) {
    sfx.play(name);
  }

  private emit() {
    this.onUI({
      phase: this.phase,
      choices: this.phase === "upgrade" ? this.pendingChoices : [],
      source: this.choiceSource,
      summary: this.phase === "dead" || this.phase === "victory" ? this.summary(this.phase === "victory") : null,
      className: getClass(this.classId).name,
      abilityName: this.abilityName,
      abilityCd: this.abilityCd,
      abilityMax: this.abilityCdMax,
      peerName: this.p.online ? this.peer.name : "",
      hp: this.p.hp,
      maxHp: this.stats.maxHp,
    });
  }

  private summary(won: boolean): Summary {
    const score = this.kills * 10 + this.coins * 5 + this.floorIdx * 500 + (won ? 3000 : 0);
    if (score > this.best) {
      this.best = score;
      saveBest(score);
    }
    return {
      floor: this.floorIdx + 1,
      floorName: FLOORS[this.floorIdx]?.name ?? "",
      kills: this.kills,
      coins: this.coins,
      time: this.runTime,
      upgrades: this.taken.map((id) => getUpgrade(id)?.name ?? id),
      won,
      score,
      best: this.best,
    };
  }

  private setupRun() {
    this.applyClass(this.classId);
    this.p.hp = this.stats.maxHp;
    this.p.invuln = 0;
    this.p.dashT = 0;
    this.p.dashCd = 0;
    this.p.frozen = 0;
    this.p.aegisT = 0;
    this.p.volleyT = 0;
    this.abilityCd = 0;
    this.combo = 0;
    this.comboT = 0;
    this.coins = 0;
    this.kills = 0;
    this.killsSinceHeal = 0;
    this.taken = [];
    this.runTime = 0;
    this.dead = false;
    this.deathT = 0;
    this.timeScale = 1;
    this.slowT = 0;
    this.bossRewardT = 0;
    this.loadFloor(0);
  }

  start(classId?: ClassId) {
    if (classId) this.classId = classId;
    this.setupRun();
    this.phase = "playing";
    this.banner = { title: "Этаж 1", sub: FLOORS[0]?.name ?? "", t: 3 };
    this.netSend({ t: "floor", f: 0 });
    sfx.startMusic(0);
    this.play("floor");
    this.emit();
  }

  openClassSelect() {
    this.phase = "class";
    this.emit();
  }

  openNet() {
    this.phase = "net";
    this.emit();
  }

  async hostGame(stun: boolean) {
    this.netStun = stun;
    const { net, code } = await Net.createHost(stun);
    this.attachNet(net);
    this.emitNet("Код приглашения создан — отправьте его другу", code);
  }

  async joinGame(code: string, stun: boolean) {
    this.netStun = stun;
    const { net, answer } = await Net.joinWithOffer(code, stun);
    this.attachNet(net);
    this.emitNet("Соединение... отправьте код ответа создателю", answer);
  }

  async acceptAnswer(answerCode: string) {
    if (!this.net) throw new Error("Нет активного соединения");
    await Net.acceptAnswer(this.net, answerCode);
    this.emitNet("Ожидание союзника...");
  }

  private attachNet(net: Net) {
    this.net?.close();
    this.net = net;
    net.onOpen = () => {
      this.p.online = true;
      this.p.id = net.role === "host" ? 0 : 1;
      this.peer.color = net.role === "host" ? "#ffd23f" : "#6fe3ff";
      this.peer.name = "Союзник";
      this.emitNet("Соединено! Союзник в подземелье");
    };
    net.onClose = () => {
      this.p.online = false;
      this.texts.push({ x: CX, y: CY - 24, text: "Союзник покинул забег", color: "#ff6b5b", life: 2, max: 2, size: 1.2 });
      this.emit();
    };
    net.onMessage = (m) => this.onNetMessage(m);
  }

  private emitNet(msg: string, code?: string) {
    this.phase = "net";
    this.onUI({
      phase: "net",
      choices: [],
      source: "",
      summary: null,
      netRole: this.net?.role,
      code,
      netMsg: msg,
    });
  }

  private netSend(m: Record<string, unknown> & { t: string }) {
    this.net?.send(m);
  }

  private onNetMessage(m: Record<string, unknown>) {
    const t = m["t"] as string;
    if (t === "state") {
      const x = Number(m["x"]);
      const y = Number(m["y"]);
      this.peer.netX = x;
      this.peer.netY = y;
      this.peer.hp = Number(m["hp"]);
      this.peer.invuln = Number(m["iv"]);
      this.peer.facing = Number(m["f"]);
      this.peer.moving = Boolean(m["mv"]);
      this.peer.animT = Number(m["a"]);
      this.peer.aimX = Number(m["ax"]);
      this.peer.aimY = Number(m["ay"]);
      this.peer.lastSeen = this.time;
      return;
    }
    if (t === "fire") {
      const bx = Number(m["x"]);
      const by = Number(m["y"]);
      const ang = Number(m["a"]);
      this.spawnNetBullet(bx, by, ang, Boolean(m["c"]));
      return;
    }
    if (t === "floor") {
      if (this.phase !== "playing") this.start(m["c"] as ClassId | undefined);
      return;
    }
    if (t === "bye") {
      this.p.online = false;
      this.emit();
    }
  }

  private spawnNetBullet(x: number, y: number, angle: number, crit: boolean) {
    const s = this.stats;
    const color = crit ? "#ffd23f" : this.p.online ? "#ffd23f" : "#6fe3ff";
    const spd = s.shotSpeed;
    this.bullets.push({
      x,
      y,
      px: x,
      py: y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      r: 2.6 * s.size * (crit ? 1.25 : 1),
      dmg: s.damage * (crit ? 2 : 1),
      life: s.range / s.shotSpeed,
      friendly: true,
      pierce: s.pierce,
      bounce: s.bounce,
      homing: 0,
      explosive: s.explosive,
      freeze: s.freeze,
      crit,
      color,
      hits: [],
      dead: false,
      owner: 1,
    });
  }


  togglePause() {
    if (this.phase === "playing") this.phase = "paused";
    else if (this.phase === "paused") this.phase = "playing";
    else return;
    this.keys.clear();
    this.mouse.down = false;
    this.emit();
  }

  pick(index: number) {
    if (this.phase !== "upgrade") return;
    const id = this.pendingChoices[index];
    const up = id ? getUpgrade(id) : undefined;
    if (!up || !id) return;
    up.apply(this.stats);
    this.taken.push(id);
    if (id === "heart") this.p.hp = this.stats.maxHp;
    this.texts.push({ x: this.p.x, y: this.p.y - 16, text: up.name, color: "#ffd23f", life: 1.6, max: 1.6, size: 1.2 });
    this.burst(this.p.x, this.p.y, 26, "#ffd23f", 90, 0.7, true);
    this.ring(this.p.x, this.p.y, "#ffd23f");
    this.play("upgrade");
    this.phase = "playing";
    this.keys.clear();
    this.mouse.down = false;
    this.emit();
  }

  private offerChoice(source: string) {
    this.pendingChoices = rollUpgrades(3, this.taken);
    this.choiceSource = source;
    this.phase = "upgrade";
    this.keys.clear();
    this.mouse.down = false;
    this.emit();
  }

  private loadFloor(idx: number) {
    this.floorIdx = idx;
    const g = generateFloor(idx + 1);
    this.rooms = g.rooms;
    this.map = g.map;
    this.enterRoom(g.start, null);
    this.banner = { title: `Этаж ${idx + 1}`, sub: FLOORS[idx]?.name ?? "", t: 3 };
  }

  private enterRoom(room: Room, side: Dir | null) {
    this.room = room;
    this.roomOverdriveUsed = false;
    room.visited = true;
    this.enemies = [];
    this.markers = [];
    this.bullets = [];
    this.particles = [];
    this.ghosts = [];
    this.tempLights = [];
    const p = this.p;
    if (side === "n") [p.x, p.y] = [CX, 28];
    else if (side === "s") [p.x, p.y] = [VH - 0, VH - 28], (p.x = CX);
    else if (side === "w") [p.x, p.y] = [28, CY];
    else if (side === "e") [p.x, p.y] = [VW - 28, CY];
    else [p.x, p.y] = [CX, CY + 24];
    p.dashT = 0;
    if (this.p.online) {
      this.peer.x = p.x + (this.p.id === 0 ? -14 : 14);
      this.peer.y = p.y;
      this.peer.netX = this.peer.x;
      this.peer.netY = this.peer.y;
    }
    if (!room.bg) this.buildBg(room);
    this.doorsLocked = false;
    if ((room.type === "combat" || room.type === "boss") && !room.cleared) {
      this.doorsLocked = true;
      this.spawnRoomEnemies(room);
      this.shake = Math.max(this.shake, 3);
      for (const d of DIR_LIST) if (room.doors[d]) this.doorDust(d);
    }
    this.fade = 1;
  }

  private nextFloor() {
    this.play("portal");
    if (this.floorIdx >= FLOORS.length - 1) {
      this.phase = "victory";
      this.play("victory");
      sfx.stopMusic();
      this.emit();
      return;
    }
    this.loadFloor(this.floorIdx + 1);
    sfx.startMusic(this.floorIdx);
    this.play("floor");
    this.netSend({ t: "floor", f: this.floorIdx, c: this.classId });
  }

  private freePos(minDist: number) {
    for (let i = 0; i < 120; i++) {
      const tx = randi(2, TW - 3);
      const ty = randi(2, TH - 3);
      if (this.room.tiles[ty * TW + tx] !== T_FLOOR) continue;
      const x = tx * TS + 8;
      const y = ty * TS + 8;
      if (Math.hypot(x - this.p.x, y - this.p.y) < minDist) continue;
      if (this.p.online && Math.hypot(x - this.peer.x, y - this.peer.y) < 60) continue;
      return { x, y };
    }
    return { x: CX, y: 40 };
  }

  private spawnRoomEnemies(room: Room) {
    room.spawned = true;
    if (room.type === "boss") {
      this.markers.push({ x: CX, y: CY - 18, t: 1.5, max: 1.5, kind: "boss" });
      this.banner = { title: FLOORS[this.floorIdx]?.boss ?? "Босс", sub: "Босс этажа", t: 2.6 };
      this.play("boss");
      return;
    }
    const pool: EnemyKind[] = ["slime", "bat", "skeleton", "bigslime"];
    if (this.floorIdx >= 1) pool.push("imp", "eye");
    let budget = 28 + this.floorIdx * 5 + randi(0, 5);
    if (this.p.online) budget = Math.ceil(budget * 1.2);
    while (budget > 0) {
      const options = pool.filter((k) => ENEMY[k].cost <= budget);
      if (!options.length) break;
      const kind = options[randi(0, options.length - 1)] as EnemyKind;
      budget -= ENEMY[kind].cost;
      const pos = this.freePos(85);
      const t = rand(0.12, 0.42);
      this.markers.push({ x: pos.x, y: pos.y, t, max: t, kind });
    }
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number) {
    const b = ENEMY[kind];
    const mul = kind === "boss" ? 1 + this.floorIdx * 0.55 : 1 + this.floorIdx * 0.4;
    const e: Enemy = {
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      kx: 0,
      ky: 0,
      hp: b.hp * mul,
      maxHp: b.hp * mul,
      r: b.r,
      flash: 0,
      t: 0,
      state: kind === "boss" ? "idle" : "move",
      stateT: kind === "boss" ? 1.5 : rand(0.2, 0.8),
      cd: rand(1, 2.2),
      frozen: 0,
      facing: 1,
      aimX: 0,
      aimY: 0,
      counter: 0,
      angle: 0,
      last: "",
      seed: rand(0, 6.28),
      spawnT: 0.3,
      dead: false,
    };
    this.enemies.push(e);
    if (kind !== "boss") this.play("spawn");
    return e;
  }

  private burst(x: number, y: number, n: number, color: string, speed: number, life: number, glow = false) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(speed * 0.3, speed);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(life * 0.5, life), max: life, color, size: rand(1, 2.6), drag: 5, grav: 0, glow, ring: false });
    }
    if (this.particles.length > 900) this.particles.splice(0, this.particles.length - 900);
  }

  private ring(x: number, y: number, color: string, size = 26) {
    this.particles.push({ x, y, vx: 0, vy: 0, life: 0.35, max: 0.35, color, size, drag: 0, grav: 0, glow: true, ring: true });
  }

  private doorDust(d: Dir) {
    const pos: Record<Dir, [number, number]> = { n: [CX, 14], s: [CX, VH - 14], w: [14, CY], e: [VW - 14, CY] };
    const [x, y] = pos[d];
    for (let i = 0; i < 10; i++)
      this.particles.push({ x: x + rand(-14, 14), y: y + rand(-6, 6), vx: rand(-20, 20), vy: rand(-20, 20), life: 0.6, max: 0.6, color: "#8b8196", size: rand(1.5, 3), drag: 3, grav: 0, glow: false, ring: false });
  }

  private explode(x: number, y: number, radius: number, dmg: number, friendly: boolean) {
    this.shake = Math.max(this.shake, friendly ? 3 : 6);
    this.tempLights.push({ x, y, r: radius * 2.4, life: 0.35, max: 0.35 });
    this.ring(x, y, "#ffb347", radius);
    for (let i = 0; i < 22; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(30, 130);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.2, 0.5), max: 0.5, color: ["#ffd23f", "#ff8a3d", "#ff4d3d"][i % 3] ?? "#ffd23f", size: rand(1.5, 3.5), drag: 6, grav: 0, glow: true, ring: false });
    }
    for (let i = 0; i < 8; i++)
      this.particles.push({ x: x + rand(-6, 6), y: y + rand(-6, 6), vx: rand(-15, 15), vy: rand(-30, -5), life: rand(0.5, 0.9), max: 0.9, color: "#4a4054", size: rand(3, 5), drag: 2, grav: 0, glow: false, ring: false });
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < radius + e.r) this.damageEnemy(e, friendly ? dmg : 3, ((e.x - x) / (d || 1)) * 80, ((e.y - y) / (d || 1)) * 80, false, false);
    }
    if (!friendly && Math.hypot(this.p.x - x, this.p.y - y) < radius + 4) this.hurtPlayer(x, y);
    this.play("explode");
  }

  keyDown(code: string) {
    if (code === "Escape" || code === "KeyP") {
      this.togglePause();
      return;
    }
    if (code === "KeyM") {
      sfx.toggleMute();
      return;
    }
    if (code === "Enter" && (this.phase === "title" || this.phase === "dead" || this.phase === "victory")) {
      this.openClassSelect();
      return;
    }
    if (this.phase === "class" && code === "Enter") {
      this.start(this.classId);
      return;
    }
    if (this.phase === "upgrade" && /^Digit[1-3]$/.test(code)) {
      this.pick(Number(code.slice(5)) - 1);
      return;
    }
    if (code === "KeyQ") this.abilityQueued = true;
    if (code === "Space" || code === "ShiftLeft" || code === "ShiftRight") this.dashQueued = true;
    this.keys.add(code);
  }
  keyUp(code: string) {
    this.keys.delete(code);
  }
  clearInput() {
    this.keys.clear();
    this.mouse.down = false;
    this.touchMove.active = false;
    this.touchFire.active = false;
  }
  dash() {
    this.dashQueued = true;
  }

  pointerDown(id: number, sx: number, sy: number, type: string, button: number) {
    sfx.resume();
    if (type === "touch") {
      if (sx < this.canvas.width * 0.5) this.touchMove = { active: true, id, ox: sx, oy: sy, x: sx, y: sy };
      else this.touchFire = { active: true, id, x: sx, y: sy };
      return;
    }
    this.mouse.has = true;
    this.mouse.x = sx;
    this.mouse.y = sy;
    if (button === 2) this.dashQueued = true;
    else this.mouse.down = true;
  }
  pointerMove(id: number, sx: number, sy: number, type: string) {
    if (type === "touch") {
      if (this.touchMove.active && this.touchMove.id === id) {
        this.touchMove.x = sx;
        this.touchMove.y = sy;
      }
      if (this.touchFire.active && this.touchFire.id === id) {
        this.touchFire.x = sx;
        this.touchFire.y = sy;
      }
      return;
    }
    this.mouse.has = true;
    this.mouse.x = sx;
    this.mouse.y = sy;
  }
  pointerUp(id: number, type: string) {
    if (type === "touch") {
      if (this.touchMove.id === id) this.touchMove.active = false;
      if (this.touchFire.id === id) this.touchFire.active = false;
      return;
    }
    this.mouse.down = false;
  }
  pointerLeave() {
    this.mouse.has = false;
    this.mouse.down = false;
  }


  private tileAt(x: number, y: number) {
    const tx = Math.floor(x / TS);
    const ty = Math.floor(y / TS);
    if (tx < 0 || ty < 0 || tx >= TW || ty >= TH) return T_WALL;
    return this.room.tiles[ty * TW + tx] ?? T_WALL;
  }

  private solidAt(x: number, y: number, mode: "player" | "walker" | "flyer") {
    const t = this.tileAt(x, y);
    if (t === T_WALL) return true;
    if (t === T_DOOR) return mode !== "player" || this.doorsLocked;
    if (t === T_BLOCK || t === T_POT) return mode !== "flyer";
    return false;
  }

  private moveBox(ent: { x: number; y: number }, dx: number, dy: number, hw: number, mode: "player" | "walker" | "flyer") {
    const blocked = (x: number, y: number) =>
      this.solidAt(x - hw, y - hw, mode) ||
      this.solidAt(x + hw, y - hw, mode) ||
      this.solidAt(x - hw, y + hw, mode) ||
      this.solidAt(x + hw, y + hw, mode) ||
      (hw > 7 && (this.solidAt(x, y - hw, mode) || this.solidAt(x, y + hw, mode) || this.solidAt(x - hw, y, mode) || this.solidAt(x + hw, y, mode)));
    let hitX = false;
    let hitY = false;
    if (dx !== 0) {
      if (!blocked(ent.x + dx, ent.y)) ent.x += dx;
      else hitX = true;
    }
    if (dy !== 0) {
      if (!blocked(ent.x, ent.y + dy)) ent.y += dy;
      else hitY = true;
    }
    return { hitX, hitY };
  }

  private breakPot(tx: number, ty: number) {
    this.room.tiles[ty * TW + tx] = T_FLOOR;
    this.buildBg(this.room);
    const x = tx * TS + 8;
    const y = ty * TS + 8;
    this.burst(x, y, 14, "#a0673d", 80, 0.5);
    this.burst(x, y, 6, "#6b4228", 50, 0.6);
    this.shake = Math.max(this.shake, 1.5);
    this.play("pot");
    if (Math.random() < 0.4) this.drop("coin", x, y);
    else if (Math.random() < 0.08) this.drop("heart", x, y);
  }

  private drop(kind: "coin" | "heart", x: number, y: number) {
    const a = rand(0, Math.PI * 2);
    this.room.pickups.push({ kind, x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, t: 0 });
  }

  private hurtPlayer(fromX: number, fromY: number) {
    const p = this.p;
    if (this.dead || p.invuln > 0 || p.dashT > 0 || p.aegisT > 0) return false;
    p.hp -= 1;
    p.invuln = 1.1;
    this.combo = 0;
    this.shake = Math.max(this.shake, 7);
    this.hitstop = 0.09;
    this.dmgFlash = 0.4;
    this.play("hurt");
    const d = Math.hypot(p.x - fromX, p.y - fromY) || 1;
    this.moveBox(p, ((p.x - fromX) / d) * 8, ((p.y - fromY) / d) * 8, 5, "player");
    this.burst(p.x, p.y, 16, "#ff6b5b", 90, 0.5);
    this.texts.push({ x: p.x, y: p.y - 14, text: "-1", color: "#ff6b5b", life: 0.8, max: 0.8, size: 1.2 });
    if (p.hp <= 0) {
      this.dead = true;
      this.deathT = 0.55;
      this.timeScale = 0.3;
      this.shake = 12;
      this.play("death");
      sfx.stopMusic();
      this.burst(p.x, p.y, 50, "#6fa8ff", 140, 1, true);
      this.burst(p.x, p.y, 30, "#ff6b5b", 110, 0.9);
      this.ring(p.x, p.y, "#6fa8ff", 40);
    }
    return true;
  }

  private damageEnemy(e: Enemy, dmg: number, kx: number, ky: number, crit: boolean, freeze: boolean) {
    if (e.dead || e.spawnT > 0.15) return;
    e.hp -= dmg;
    e.flash = 0.09;
    const kb = e.kind === "boss" ? 0.04 : e.kind === "bigslime" ? 0.5 : 1;
    e.kx += kx * kb;
    e.ky += ky * kb;
    if (freeze) e.frozen = 1.6;
    this.texts.push({
      x: e.x + rand(-4, 4),
      y: e.y - e.r - 4,
      text: String(Math.max(1, Math.round(dmg * 10))) + (crit ? "!" : ""),
      color: crit ? "#ffd23f" : "#ffffff",
      life: 0.7,
      max: 0.7,
      size: crit ? 1.35 : 1,
    });
    this.burst(e.x, e.y, crit ? 9 : 4, ENEMY[e.kind].color, 75, 0.35);
    this.play(crit ? "crit" : "hit");
    if (e.hp <= 0) this.killEnemy(e);
  }

  private killEnemy(e: Enemy) {
    if (e.dead) return;
    e.dead = true;
    this.kills++;
    this.combo++;
    this.comboT = 2.2;
    if (this.combo === 5) this.texts.push({ x: e.x, y: e.y - 18, text: "КОМБО x5!", color: "#4fe0d0", life: 1, max: 1, size: 1.1 });
    if (this.combo === 10) this.texts.push({ x: e.x, y: e.y - 18, text: "КОМБО x10!", color: "#ff8a3d", life: 1.1, max: 1.1, size: 1.3 });
    if (this.combo === 20) this.texts.push({ x: e.x, y: e.y - 18, text: "БОЖЕСТВЕННО!", color: "#ffd23f", life: 1.4, max: 1.4, size: 1.5 });
    if (this.combo >= 10 && !this.roomOverdriveUsed && e.kind !== "boss") this.triggerOverdrive();
    const c = ENEMY[e.kind].color;
    this.burst(e.x, e.y, e.kind === "bigslime" ? 42 : 28, c, 150, 0.72);
    this.burst(e.x, e.y, 6, "#ffffff", 60, 0.25, true);
    this.ring(e.x, e.y, c, e.r * 2.2);
    this.shake = Math.max(this.shake, 2.5);
    this.hitstop = Math.max(this.hitstop, 0.035);
    this.play(e.kind === "bigslime" ? "bigkill" : "kill");
    if (e.kind === "boss") {
      this.bossDeath(e);
      return;
    }
    if (Math.random() < 0.38) this.drop("coin", e.x, e.y);
    if (e.kind === "bigslime" && !this.roomOverdriveUsed) {
      this.drop("coin", e.x, e.y);
      for (const s of [-1, 1]) {
        const n = this.spawnEnemy("slime", e.x + s * 6, e.y);
        n.spawnT = 0;
        n.kx = s * 120;
      }
    }
    if (Math.random() < 0.12) this.drop("heart", e.x, e.y);
    if (this.stats.bloodlust > 0) {
      this.killsSinceHeal++;
      if (this.killsSinceHeal >= 12) {
        this.killsSinceHeal = 0;
        if (this.p.hp < this.stats.maxHp) {
          this.p.hp++;
          this.texts.push({ x: this.p.x, y: this.p.y - 16, text: "+1 ♥", color: "#ff6b5b", life: 1, max: 1, size: 1.2 });
          this.burst(this.p.x, this.p.y, 12, "#ff6b5b", 60, 0.6, true);
        }
      }
    }
  }

  private triggerOverdrive() {
    this.roomOverdriveUsed = true;
    this.overdriveFlash = 0.55;
    this.shake = Math.max(this.shake, 22);
    this.hitstop = Math.max(this.hitstop, 0.18);
    this.timeScale = 0.3;
    this.slowT = 0.8;
    this.ring(this.p.x, this.p.y, "#fff2a6", 220);
    this.ring(this.p.x, this.p.y, "#c66bff", 150);
    this.burst(this.p.x, this.p.y, 180, "#ffd23f", 260, 1.1, true);
    this.burst(this.p.x, this.p.y, 110, "#c66bff", 210, 0.9, true);
    this.tempLights.push({ x: this.p.x, y: this.p.y, r: 260, life: 0.75, max: 0.75 });
    this.texts.push({ x: this.p.x, y: this.p.y - 24, text: "ПЕРЕГРУЗКА!", color: "#fff2a6", life: 1.35, max: 1.35, size: 2.2 });
    this.play("nova");

    const remaining = this.enemies.filter((enemy) => !enemy.dead && enemy.kind !== "boss");
    for (const enemy of remaining) {
      enemy.spawnT = 0;
      this.damageEnemy(enemy, enemy.hp + 1, rand(-160, 160), rand(-160, 160), true, false);
    }
    const delayed = this.markers.filter((marker) => marker.kind !== "boss");
    this.markers = this.markers.filter((marker) => marker.kind === "boss");
    for (const marker of delayed) {
      const enemy = this.spawnEnemy(marker.kind, marker.x, marker.y);
      enemy.spawnT = 0;
      this.damageEnemy(enemy, enemy.hp + 1, rand(-160, 160), rand(-160, 160), true, false);
    }
  }

  private bossDeath(e: Enemy) {
    this.shake = 16;
    this.hitstop = 0.25;
    this.timeScale = 0.35;
    this.slowT = 1.3;
    for (let i = 0; i < 5; i++) this.explode(e.x + rand(-20, 20), e.y + rand(-20, 20), 26, 0, true);
    this.burst(e.x, e.y, 80, "#b98aff", 200, 1.2, true);
    this.burst(e.x, e.y, 40, "#ffd23f", 160, 1, true);
    this.ring(e.x, e.y, "#ffffff", 70);
    this.play("victory");
    for (const b of this.bullets) if (!b.friendly) {
      b.dead = true;
      this.burst(b.x, b.y, 2, "#ffd23f", 30, 0.4, true);
    }
    for (const o of this.enemies) if (!o.dead && o !== e) this.killEnemy(o);
    this.markers = [];
    for (let i = 0; i < 6 + this.floorIdx * 2; i++) this.drop("coin", e.x, e.y);
    this.drop("heart", e.x, e.y);
    this.bossRewardT = 1.4;
    this.bossRoom = this.room;
  }

  private enemyBullet(x: number, y: number, angle: number, speed: number, color = "#ff4f7a", r = 3) {
    const mul = 1 + this.floorIdx * 0.07;
    this.bullets.push({ x, y, px: x, py: y, vx: Math.cos(angle) * speed * mul, vy: Math.sin(angle) * speed * mul, r, dmg: 1, life: 6, friendly: false, pierce: 0, bounce: 0, homing: 0, explosive: 0, freeze: 0, crit: false, color, hits: [], dead: false, owner: 0 });
  }

  private shoot(ax: number, ay: number) {
    const s = this.stats;
    const p = this.p;
    const base = Math.atan2(ay, ax);
    let n = s.multishot;
    let rate = s.fireRate;
    if (this.p.volleyT > 0) {
      n += 2;
      rate *= 2.6;
    }
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.16 + rand(-0.035, 0.035);
      const crit = Math.random() < s.crit;
      const color = crit ? "#ffd23f" : s.explosive > 0 ? "#ffa24a" : s.freeze > 0 ? "#bfe9ff" : p.color;
      const x = p.x + Math.cos(a) * 8;
      const y = p.y - 1 + Math.sin(a) * 8;
      this.bullets.push({
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(a) * s.shotSpeed,
        vy: Math.sin(a) * s.shotSpeed,
        r: 2.6 * s.size * (crit ? 1.25 : 1),
        dmg: s.damage * (crit ? 2 : 1),
        life: s.range / s.shotSpeed,
        friendly: true,
        pierce: s.pierce,
        bounce: s.bounce,
        homing: s.homing,
        explosive: s.explosive,
        freeze: s.freeze,
        crit,
        color,
        hits: [],
        dead: false,
        owner: 0,
      });
    }
    const mx = p.x + Math.cos(base) * 9;
    const my = p.y + Math.sin(base) * 9;
    for (let i = 0; i < 3; i++)
      this.particles.push({ x: mx, y: my, vx: Math.cos(base + rand(-0.6, 0.6)) * rand(30, 80), vy: Math.sin(base + rand(-0.6, 0.6)) * rand(30, 80), life: 0.12, max: 0.12, color: "#bff6ff", size: 1.6, drag: 8, grav: 0, glow: true, ring: false });
    this.tempLights.push({ x: mx, y: my, r: 26, life: 0.06, max: 0.06 });
    this.play("shoot");
    if (this.p.online) this.netSend({ t: "fire", x: p.x, y: p.y, a: base, c: Math.random() < s.crit });
    return rate;
  }

  private useAbility() {
    const p = this.p;
    if (this.abilityCd > 0 || this.dead) return;
    this.abilityCd = this.abilityCdMax;
    switch (this.ability) {
      case "nova": {
        const n = 14;
        for (let i = 0; i < n; i++) {
          const a = (i * Math.PI * 2) / n;
          const crit = Math.random() < this.stats.crit;
          this.bullets.push({ x: p.x, y: p.y, px: p.x, py: p.y, vx: Math.cos(a) * this.stats.shotSpeed * 1.1, vy: Math.sin(a) * this.stats.shotSpeed * 1.1, r: 3 * this.stats.size, dmg: this.stats.damage * (crit ? 2 : 1) * 1.4, life: 1.4, friendly: true, pierce: this.stats.pierce + 1, bounce: 1, homing: 0, explosive: this.stats.explosive, freeze: this.stats.freeze, crit, color: crit ? "#ffd23f" : "#6fe3ff", hits: [], dead: false, owner: 0 });
        }
        this.ring(p.x, p.y, "#6fe3ff", 44);
        this.burst(p.x, p.y, 30, "#6fe3ff", 160, 0.6, true);
        this.shake = Math.max(this.shake, 5);
        this.tempLights.push({ x: p.x, y: p.y, r: 90, life: 0.5, max: 0.5 });
        this.play("nova");
        break;
      }
      case "blink": {
        let tx = p.x;
        let ty = p.y;
        for (let d = 130; d >= 16; d -= 4) {
          const nx = p.x + p.aimX * d;
          const ny = p.y + p.aimY * d;
          if (nx > 20 && nx < VW - 20 && ny > 20 && ny < VH - 20) {
            tx = nx;
            ty = ny;
            break;
          }
        }
        this.burst(p.x, p.y, 18, "#b98aff", 120, 0.5, true);
        p.x = tx;
        p.y = ty;
        this.burst(p.x, p.y, 18, "#e3b8ff", 120, 0.5, true);
        this.ring(p.x, p.y, "#b98aff", 26);
        p.invuln = Math.max(p.invuln, 0.5);
        this.play("blink");
        break;
      }
      case "aegis": {
        p.invuln = Math.max(p.invuln, 2.5);
        p.aegisT = 2.5;
        this.ring(p.x, p.y, "#ffd23f", 40);
        this.tempLights.push({ x: p.x, y: p.y, r: 100, life: 2.5, max: 2.5 });
        this.texts.push({ x: p.x, y: p.y - 18, text: this.abilityName, color: "#ffd23f", life: 1.2, max: 1.2, size: 1.1 });
        this.play("shield");
        break;
      }
      case "volley": {
        p.volleyT = 2.5;
        this.ring(p.x, p.y, "#86e07b", 34);
        this.burst(p.x, p.y, 16, "#86e07b", 100, 0.4, true);
        this.texts.push({ x: p.x, y: p.y - 18, text: this.abilityName, color: "#86e07b", life: 1.2, max: 1.2, size: 1.1 });
        this.play("volley");
        break;
      }
    }
  }

  private nearestEnemy(x: number, y: number, maxD: number) {
    let best: Enemy | null = null;
    let bd = maxD;
    for (const e of this.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }


  private loop = (ts: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const now = ts / 1000;
    const dt = Math.min(this.last ? now - this.last : 0.016, 0.05);
    this.last = now;
    this.time += dt;
    if (this.phase === "playing") {
      if (this.slowT > 0) {
        this.slowT -= dt;
        if (this.slowT <= 0 && !this.dead) this.timeScale = 1;
      }
      if (this.hitstop > 0) this.hitstop -= dt;
      else this.update(dt * this.timeScale);
    } else if (this.phase === "title" || this.phase === "class" || this.phase === "net") {
      this.ambient(dt);
      this.updateParticles(dt);
    }
    this.render();
  };

  private ambient(dt: number) {
    const th = FLOORS[this.floorIdx];
    if (!th) return;
    for (const t of this.room.torches) {
      if (Math.random() < dt * 22)
        this.particles.push({ x: t.x + rand(-1.5, 1.5), y: t.y - 2, vx: rand(-6, 6), vy: rand(-28, -14), life: rand(0.25, 0.5), max: 0.5, color: `rgb(${th.torch})`, size: rand(1, 2.2), drag: 1, grav: 0, glow: true, ring: false });
    }
    if (this.room.portal && Math.random() < dt * 30) {
      const a = rand(0, Math.PI * 2);
      this.particles.push({ x: CX + Math.cos(a) * 16, y: CY + Math.sin(a) * 9, vx: 0, vy: rand(-30, -10), life: 0.8, max: 0.8, color: "#b98aff", size: rand(1, 2), drag: 0.5, grav: 0, glow: true, ring: false });
    }
    if (this.room.type === "treasure" && !this.room.chestOpened && Math.random() < dt * 6)
      this.particles.push({ x: CX + rand(-8, 8), y: CY + rand(-6, 4), vx: 0, vy: -12, life: 0.7, max: 0.7, color: "#ffd23f", size: 1.2, drag: 0, grav: 0, glow: true, ring: false });
  }

  private update(dt: number) {
    if (!this.dead) this.runTime += dt;
    this.shake = Math.max(0, this.shake - dt * 28);
    this.fade = Math.max(0, this.fade - dt * 3.2);
    this.dmgFlash = Math.max(0, this.dmgFlash - dt);
    this.overdriveFlash = Math.max(0, this.overdriveFlash - dt);
    this.banner.t -= dt;
    this.shopMsgT -= dt;
    this.abilityCd = Math.max(0, this.abilityCd - dt);
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
    }
    this.ambient(dt);
    if (this.p.aegisT > 0) {
      this.p.aegisT -= dt;
      this.burst(this.p.x + rand(-10, 10), this.p.y + rand(-10, 10), 1, "#ffd23f", 40, 0.4, true);
      for (const e of this.enemies)
        if (!e.dead && Math.hypot(e.x - this.p.x, e.y - this.p.y) < 30 + e.r) {
          const d = Math.hypot(e.x - this.p.x, e.y - this.p.y) || 1;
          this.damageEnemy(e, this.stats.damage * 2.2 * dt, ((e.x - this.p.x) / d) * 30, ((e.y - this.p.y) / d) * 30, false, false);
        }
    }
    if (!this.dead) this.updatePlayer(dt);
    else {
      this.deathT -= dt;
      if (this.deathT <= 0) {
        this.phase = "dead";
        this.timeScale = 1;
        this.play("defeat");
        this.netSend({ t: "bye" });
        this.emit();
        return;
      }
    }
    this.updateMarkers(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updatePeer(dt);

    const r = this.room;
    if ((r.type === "combat" || r.type === "boss") && r.spawned && !r.cleared && this.enemies.length === 0 && this.markers.length === 0) {
      r.cleared = true;
      this.doorsLocked = false;
      this.play("door");
      for (const d of DIR_LIST) if (r.doors[d]) this.doorDust(d);
      if (r.type === "combat") {
        this.play("clear");
        this.texts.push({ x: CX, y: CY - 30, text: "Комната зачищена", color: "#86e07b", life: 1.4, max: 1.4, size: 1.3 });
        if (Math.random() < 0.55) for (let i = 0; i < randi(1, 3); i++) this.drop("coin", CX, CY);
        if (Math.random() < 0.18) this.drop("heart", CX, CY);
      }
    }
    if (this.bossRewardT > 0) {
      this.bossRewardT -= dt;
      if (this.bossRewardT <= 0) {
        const br = this.bossRoom ?? this.room;
        br.portal = true;
        if (br === this.room) this.ring(CX, CY, "#b98aff", 50);
        this.offerChoice("Награда за босса");
      }
    }
    this.netSendT -= dt;
    if (this.p.online && this.netSendT <= 0) {
      this.netSendT = 0.045;
      this.netSend({ t: "state", x: this.round2(this.p.x), y: this.round2(this.p.y), hp: this.p.hp, iv: this.round2(this.p.invuln), f: this.p.facing, mv: this.p.moving, a: this.round2(this.p.animT), ax: this.round2(this.p.aimX), ay: this.round2(this.p.aimY) });
    }
  }

  private round2(v: number) {
    return Math.round(v * 100) / 100;
  }

  private updatePeer(dt: number) {
    if (!this.p.online) return;
    const pe = this.peer;
    const k = Math.min(1, dt * 14);
    pe.x += (pe.netX - pe.x) * k;
    pe.y += (pe.netY - pe.y) * k;
    if (pe.moving) pe.animT += dt;
    pe.ghostT -= dt;
    if (pe.moving && pe.ghostT <= 0) {
      pe.ghostT = 0.05;
      pe.ghosts.push({ x: pe.x, y: pe.y, life: 0.25, flip: pe.facing < 0, frame: 0 });
    }
    for (const g of pe.ghosts) g.life -= dt;
    pe.ghosts = pe.ghosts.filter((g) => g.life > 0);
  }

  private updatePlayer(dt: number) {
    const p = this.p;
    const s = this.stats;
    const k = this.keys;
    let mx = 0;
    let my = 0;
    if (k.has("KeyA")) mx -= 1;
    if (k.has("KeyD")) mx += 1;
    if (k.has("KeyW")) my -= 1;
    if (k.has("KeyS")) my += 1;
    if (this.touchMove.active) {
      const dx = this.touchMove.x - this.touchMove.ox;
      const dy = this.touchMove.y - this.touchMove.oy;
      const len = Math.hypot(dx, dy);
      const dead = 8 * (this.canvas.width / 800);
      if (len > dead) {
        mx = dx / len;
        my = dy / len;
      }
    }
    const ml = Math.hypot(mx, my);
    if (ml > 1) {
      mx /= ml;
      my /= ml;
    }
    p.moving = ml > 0;

    let ax = 0;
    let ay = 0;
    let fire = false;
    if (k.has("ArrowLeft")) ax -= 1;
    if (k.has("ArrowRight")) ax += 1;
    if (k.has("ArrowUp")) ay -= 1;
    if (k.has("ArrowDown")) ay += 1;
    if (ax !== 0 || ay !== 0) fire = true;
    else if (this.mouse.down && this.mouse.has) {
      ax = (this.mouse.x - this.view.ox) / this.view.sx - p.x;
      ay = (this.mouse.y - this.view.oy) / this.view.sy - p.y;
      fire = true;
    } else if (this.touchFire.active) {
      const t = this.nearestEnemy(p.x, p.y, 400);
      if (t) {
        ax = t.x - p.x;
        ay = t.y - p.y;
      } else {
        ax = (this.touchFire.x - this.view.ox) / this.view.sx - p.x;
        ay = (this.touchFire.y - this.view.oy) / this.view.sy - p.y;
      }
      fire = true;
    } else if (this.mouse.has) {
      ax = (this.mouse.x - this.view.ox) / this.view.sx - p.x;
      ay = (this.mouse.y - this.view.oy) / this.view.sy - p.y;
    }
    const al = Math.hypot(ax, ay);
    if (al > 0.01) {
      p.aimX = ax / al;
      p.aimY = ay / al;
      p.facing = ax < 0 ? -1 : 1;
    } else if (mx !== 0) p.facing = mx < 0 ? -1 : 1;

    if (this.abilityQueued) {
      this.abilityQueued = false;
      this.useAbility();
    }

    p.dashCd -= dt;
    if (this.dashQueued) {
      this.dashQueued = false;
      if (p.dashCd <= 0 && p.dashT <= 0) {
        const dl = Math.hypot(mx, my);
        p.dashDx = dl > 0 ? mx / dl : p.aimX;
        p.dashDy = dl > 0 ? my / dl : p.aimY;
        p.dashT = 0.17;
        p.dashCd = s.dashCd;
        p.dashHits = [];
        this.play("dash");
        this.burst(p.x, p.y + 6, 8, "#8b8196", 50, 0.4);
      }
    }
    let vx: number;
    let vy: number;
    if (p.dashT > 0) {
      p.dashT -= dt;
      vx = p.dashDx * 285;
      vy = p.dashDy * 285;
      p.ghostT -= dt;
      if (p.ghostT <= 0) {
        p.ghostT = 0.022;
        this.ghosts.push({ x: p.x, y: p.y, life: 0.22, flip: p.facing < 0, frame: 0 });
      }
      if (s.dashDamage > 0)
        for (const e of this.enemies)
          if (!e.dead && !p.dashHits.includes(e) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 9) {
            p.dashHits.push(e);
            this.damageEnemy(e, s.damage * 2.5, p.dashDx * 120, p.dashDy * 120, false, false);
          }
    } else {
      vx = mx * s.speed;
      vy = my * s.speed;
    }
    this.moveBox(p, vx * dt, vy * dt, 5, "player");
    if (p.moving) p.animT += dt;
    if (p.moving && p.dashT <= 0 && Math.random() < dt * 7)
      this.particles.push({ x: p.x + rand(-3, 3), y: p.y + 7, vx: rand(-8, 8), vy: rand(-8, 0), life: 0.4, max: 0.4, color: "#7d7389", size: rand(1, 2), drag: 3, grav: 0, glow: false, ring: false });

    p.fireCd -= dt;
    if (p.volleyT > 0) p.volleyT -= dt;
    if (fire && p.fireCd <= 0 && al > 0.01) {
      const rate = this.shoot(ax, ay);
      p.fireCd = 1 / rate;
    }
    p.invuln -= dt;

    if (!this.doorsLocked && this.fade < 0.6) {
      let d: Dir | null = null;
      if (p.y < 11) d = "n";
      else if (p.y > VH - 11) d = "s";
      else if (p.x < 11) d = "w";
      else if (p.x > VW - 11) d = "e";
      if (d && this.room.doors[d]) {
        const nr = this.map.get(roomKey(this.room.gx + DIRS[d].dx, this.room.gy + DIRS[d].dy));
        if (nr) {
          this.play("door");
          this.enterRoom(nr, OPP[d]);
          return;
        }
      }
    }

    const r = this.room;
    const dc = Math.hypot(p.x - CX, p.y - CY);
    if (r.type === "treasure" && !r.chestOpened && dc < 16) {
      r.chestOpened = true;
      this.burst(CX, CY, 40, "#ffd23f", 130, 0.9, true);
      this.ring(CX, CY, "#ffd23f", 40);
      this.shake = 4;
      this.play("upgrade");
      for (let i = 0; i < 3; i++) this.drop("coin", CX, CY);
      this.offerChoice("Сундук сокровищ");
      return;
    }
    if (r.type === "shop") {
      SHOP_POS.forEach(([sx, sy], i) => {
        if (r.shopSold[i] || Math.hypot(p.x - sx, p.y - sy) > 12) return;
        const price = this.shopPrice(i);
        if (i === 0 && p.hp >= s.maxHp) {
          if (this.shopMsgT <= 0) {
            this.texts.push({ x: sx, y: sy - 18, text: "Здоровье полное", color: "#ffffff", life: 1, max: 1, size: 1 });
            this.shopMsgT = 1.2;
          }
          return;
        }
        if (this.coins < price) {
          if (this.shopMsgT <= 0) {
            this.texts.push({ x: sx, y: sy - 18, text: `Нужно ${price} монет`, color: "#ffd23f", life: 1, max: 1, size: 1 });
            this.shopMsgT = 1.2;
          }
          return;
        }
        this.coins -= price;
        r.shopSold[i] = true;
        this.play("coin");
        this.burst(sx, sy, 24, i === 0 ? "#ff6b5b" : "#b98aff", 100, 0.7, true);
        if (i === 0) {
          p.hp = Math.min(s.maxHp, p.hp + 2);
          this.texts.push({ x: sx, y: sy - 16, text: "+2 ♥", color: "#ff6b5b", life: 1, max: 1, size: 1.2 });
        } else this.offerChoice("Лавка торговца");
      });
    }
    if (r.portal && dc < 14 && this.phase === "playing") {
      this.burst(CX, CY, 40, "#b98aff", 150, 0.8, true);
      this.nextFloor();
    }
  }

  private shopPrice(i: number) {
    return i === 0 ? 3 + this.floorIdx : 9 + this.floorIdx * 3;
  }


  private updateMarkers(dt: number) {
    for (const m of this.markers) {
      m.t -= dt;
      if (Math.random() < dt * 25) {
        const a = rand(0, Math.PI * 2);
        const rr = m.kind === "boss" ? 26 : 9;
        this.particles.push({ x: m.x + Math.cos(a) * rr, y: m.y + Math.sin(a) * rr * 0.6, vx: -Math.cos(a) * 15, vy: -10, life: 0.4, max: 0.4, color: "#c66bff", size: 1.4, drag: 1, grav: 0, glow: true, ring: false });
      }
      if (m.t <= 0) {
        this.spawnEnemy(m.kind, m.x, m.y);
        this.burst(m.x, m.y, m.kind === "boss" ? 50 : 14, "#c66bff", m.kind === "boss" ? 160 : 80, 0.5, true);
        if (m.kind === "boss") this.shake = 10;
      }
    }
    this.markers = this.markers.filter((m) => m.t > 0);
  }

  private updateEnemies(dt: number) {
    const p = this.p;
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.t += dt;
      e.flash = Math.max(0, e.flash - dt);
      e.frozen = Math.max(0, e.frozen - dt);
      e.spawnT = Math.max(0, e.spawnT - dt);
      const slow = e.frozen > 0 ? 0.45 : 1;
      const edt = dt * slow;
      const base = ENEMY[e.kind];
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      let tvx = 0;
      let tvy = 0;
      if (this.dead) {
        e.vx *= 0.9;
        e.vy *= 0.9;
      } else if (e.spawnT <= 0)
        switch (e.kind) {
          case "slime":
          case "bigslime": {
            e.stateT -= edt;
            if (e.state === "hop") {
              tvx = e.aimX * base.speed;
              tvy = e.aimY * base.speed;
              if (e.stateT <= 0) {
                e.state = "move";
                e.stateT = rand(0.45, 0.85);
                this.burst(e.x, e.y + e.r * 0.6, 3, "#2f9e44", 30, 0.3);
              }
            } else if (e.stateT <= 0) {
              e.state = "hop";
              e.stateT = 0.36;
              const a = Math.atan2(ny, nx) + rand(-0.4, 0.4);
              e.aimX = Math.cos(a);
              e.aimY = Math.sin(a);
            }
            break;
          }
          case "bat": {
            const wob = Math.sin(e.t * 5 + e.seed) * 0.9;
            tvx = (nx - ny * wob) * base.speed;
            tvy = (ny + nx * wob) * base.speed;
            break;
          }
          case "skeleton": {
            if (e.state === "aim") {
              e.stateT -= edt;
              if (e.stateT <= 0) {
                const a = Math.atan2(dy, dx);
                this.enemyBullet(e.x, e.y - 2, a, 125, "#f4efe2", 2.4);
                this.play("shoot");
                if (this.floorIdx >= 2) {
                  this.enemyBullet(e.x, e.y - 2, a - 0.22, 125, "#f4efe2", 2.4);
                  this.enemyBullet(e.x, e.y - 2, a + 0.22, 125, "#f4efe2", 2.4);
                }
                e.state = "move";
                e.cd = rand(1.5, 2.3);
              }
            } else {
              const dir = dist < 70 ? -1 : dist > 125 ? 1 : 0;
              if (dir !== 0) {
                tvx = nx * dir * base.speed;
                tvy = ny * dir * base.speed;
              } else {
                const sgn = e.seed > 3.14 ? 1 : -1;
                tvx = -ny * sgn * base.speed * 0.8;
                tvy = nx * sgn * base.speed * 0.8;
              }
              e.cd -= edt;
              if (e.cd <= 0 && dist < 230) {
                e.state = "aim";
                e.stateT = 0.45;
              }
            }
            break;
          }
          case "eye": {
            e.stateT -= edt;
            if (e.stateT <= 0) {
              e.aimX = rand(48, VW - 48);
              e.aimY = rand(48, VH - 48);
              e.stateT = rand(1.5, 3);
            }
            const ddx = e.aimX - e.x;
            const ddy = e.aimY - e.y;
            const dd = Math.hypot(ddx, ddy) || 1;
            tvx = (ddx / dd) * base.speed;
            tvy = (ddy / dd) * base.speed;
            e.cd -= edt;
            if (e.cd <= 0) {
              const n = this.floorIdx >= 3 ? 12 : 8;
              for (let i = 0; i < n; i++) this.enemyBullet(e.x, e.y, e.angle + (i * Math.PI * 2) / n, 82, "#ff4f7a", 3);
              e.angle += Math.PI / n;
              e.cd = rand(2.2, 2.9);
              e.flash = 0.08;
              this.play("shoot");
              this.ring(e.x, e.y, "#ff4f7a", 16);
            }
            break;
          }
          case "imp": {
            if (e.state === "fuse") {
              e.stateT -= edt;
              if (Math.random() < 0.7)
                this.particles.push({ x: e.x + rand(-3, 3), y: e.y - 9, vx: rand(-30, 30), vy: rand(-50, -10), life: 0.25, max: 0.25, color: "#ffd23f", size: 1.2, drag: 3, grav: 0, glow: true, ring: false });
              if (e.stateT <= 0) {
                this.killEnemy(e);
                this.explode(e.x, e.y, 34, 0, false);
              }
            } else {
              tvx = nx * base.speed;
              tvy = ny * base.speed;
              if (dist < 38) {
                e.state = "fuse";
                e.stateT = 0.75;
              }
            }
            break;
          }
          case "boss":
            this.updateBoss(e, edt, nx, ny);
            tvx = e.vx;
            tvy = e.vy;
            break;
        }
      if (e.dead) continue;
      if (e.kind !== "boss") {
        tvx *= 1.22;
        tvy *= 1.22;
        const acc = Math.min(1, dt * 8);
        e.vx += (tvx - e.vx) * acc;
        e.vy += (tvy - e.vy) * acc;
      }
      const hw = Math.min(e.r * 0.75, 14);
      const res = this.moveBox(e, (e.vx * slow + e.kx) * dt, (e.vy * slow + e.ky) * dt, hw, base.fly ? "flyer" : "walker");
      if (e.kind === "boss" && e.state === "charge" && (res.hitX || res.hitY)) this.bossWallHit(e);
      e.kx *= Math.exp(-dt * 9);
      e.ky *= Math.exp(-dt * 9);
      if (Math.abs(dx) > 2) e.facing = dx < 0 ? -1 : 1;
      if (!this.dead && e.spawnT <= 0 && dist < e.r + 5) this.hurtPlayer(e.x, e.y);
    }
    const list = this.enemies;
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (!a || !b || a.dead || b.dead) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const min = a.r + b.r - 2;
        if (d < min) {
          const push = (min - d) * 0.5;
          const ux = dx / d;
          const uy = dy / d;
          if (a.kind !== "boss") this.moveBox(a, -ux * push, -uy * push, Math.min(a.r * 0.75, 14), ENEMY[a.kind].fly ? "flyer" : "walker");
          if (b.kind !== "boss") this.moveBox(b, ux * push, uy * push, Math.min(b.r * 0.75, 14), ENEMY[b.kind].fly ? "flyer" : "walker");
        }
      }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  private bossIdle(e: Enemy) {
    const phase2 = e.hp < e.maxHp * 0.5;
    e.state = "idle";
    e.stateT = phase2 ? 0.65 : 1.15;
    e.counter = 0;
  }

  private updateBoss(e: Enemy, dt: number, nx: number, ny: number) {
    const phase2 = e.hp < e.maxHp * 0.5;
    e.stateT -= dt;
    if (phase2 && Math.random() < dt * 20)
      this.particles.push({ x: e.x + rand(-16, 16), y: e.y + rand(-10, 20), vx: 0, vy: rand(-40, -15), life: 0.5, max: 0.5, color: "#ff4f7a", size: rand(1, 2.5), drag: 1, grav: 0, glow: true, ring: false });
    switch (e.state) {
      case "idle": {
        e.vx = nx * ENEMY.boss.speed;
        e.vy = ny * ENEMY.boss.speed;
        if (e.stateT <= 0) {
          const opts = ["burst", "spiral", "charge", "summon"];
          if (phase2) opts.push("shotgun", "shotgun");
          const choices = opts.filter((o) => o !== e.last && !(o === "summon" && this.enemies.length > 5));
          const next = choices[randi(0, choices.length - 1)] ?? "burst";
          e.last = next;
          e.counter = 0;
          e.cd = 0;
          if (next === "burst") [e.state, e.stateT] = ["burst", 0.3];
          else if (next === "spiral") [e.state, e.stateT] = ["spiral", 2.6];
          else if (next === "charge") [e.state, e.stateT] = ["aim", 0.65];
          else if (next === "summon") [e.state, e.stateT] = ["summon", 0.7];
          else [e.state, e.stateT] = ["shotgun", 0.3];
        }
        break;
      }
      case "burst": {
        e.vx *= 0.9;
        e.vy *= 0.9;
        if (e.stateT <= 0) {
          const n = phase2 ? 22 : 16;
          for (let i = 0; i < n; i++) this.enemyBullet(e.x, e.y, e.angle + (i * Math.PI * 2) / n, 78, "#c66bff", 3.4);
          e.angle += Math.PI / n;
          e.flash = 0.08;
          this.play("shoot");
          this.ring(e.x, e.y, "#c66bff", 30);
          this.shake = Math.max(this.shake, 3);
          e.counter++;
          e.stateT = 0.42;
          if (e.counter >= 3) this.bossIdle(e);
        }
        break;
      }
      case "spiral": {
        e.vx = 0;
        e.vy = 0;
        e.cd -= dt;
        if (e.cd <= 0) {
          e.cd = 0.07;
          const arms = phase2 ? 3 : 2;
          for (let a = 0; a < arms; a++) this.enemyBullet(e.x, e.y, e.angle + (a * Math.PI * 2) / arms, 82, "#ff4f7a", 3);
          e.angle += 0.29;
        }
        if (e.stateT <= 0) this.bossIdle(e);
        break;
      }
      case "aim": {
        e.vx = 0;
        e.vy = 0;
        if (e.stateT > 0.18) {
          e.aimX = nx;
          e.aimY = ny;
        }
        if (e.stateT <= 0) {
          e.state = "charge";
          e.stateT = 0.9;
          this.play("charge");
          this.shake = Math.max(this.shake, 4);
        }
        break;
      }
      case "charge": {
        e.vx = e.aimX * 255;
        e.vy = e.aimY * 255;
        if (Math.random() < 0.8)
          this.particles.push({ x: e.x + rand(-12, 12), y: e.y + rand(-12, 12), vx: -e.vx * 0.2, vy: -e.vy * 0.2, life: 0.35, max: 0.35, color: "#c66bff", size: rand(2, 3.5), drag: 4, grav: 0, glow: true, ring: false });
        if (e.stateT <= 0) this.afterCharge(e);
        break;
      }
      case "summon": {
        e.vx = 0;
        e.vy = 0;
        if (e.stateT <= 0) {
          const kinds: EnemyKind[] = this.floorIdx >= 2 ? ["bat", "imp", "bat"] : ["bat", "slime", "bat"];
          kinds.forEach((k, i) => {
            const a = (i / kinds.length) * Math.PI * 2 + rand(0, 1);
            const x = clamp(e.x + Math.cos(a) * 40, 30, VW - 30);
            const y = clamp(e.y + Math.sin(a) * 30, 30, VH - 30);
            this.markers.push({ x, y, t: 0.6, max: 0.6, kind: k });
          });
          this.ring(e.x, e.y, "#c66bff", 50);
          this.bossIdle(e);
        }
        break;
      }
      case "shotgun": {
        e.vx *= 0.9;
        e.vy *= 0.9;
        if (e.stateT <= 0) {
          const a = Math.atan2(ny, nx);
          for (let i = -3; i <= 3; i++) this.enemyBullet(e.x, e.y, a + i * 0.11, 120, "#ff4f7a", 3);
          e.flash = 0.06;
          e.counter++;
          e.stateT = 0.42;
          if (e.counter >= 3) this.bossIdle(e);
        }
        break;
      }
    }
  }

  private bossWallHit(e: Enemy) {
    this.shake = Math.max(this.shake, 9);
    this.play("charge");
    this.burst(e.x, e.y, 20, "#8b8196", 120, 0.6);
    if (e.hp < e.maxHp * 0.5) for (let i = 0; i < 12; i++) this.enemyBullet(e.x, e.y, (i * Math.PI * 2) / 12, 90, "#c66bff", 3);
    this.afterCharge(e);
  }

  private afterCharge(e: Enemy) {
    e.vx = 0;
    e.vy = 0;
    e.counter++;
    if (e.counter < (e.hp < e.maxHp * 0.5 ? 3 : 2)) [e.state, e.stateT] = ["aim", 0.5];
    else this.bossIdle(e);
  }


  private updateBullets(dt: number) {
    const p = this.p;
    for (const b of this.bullets) {
      if (b.dead) continue;
      b.px = b.x;
      b.py = b.y;
      if (b.friendly && b.owner === 0 && b.homing > 0) {
        const t = this.nearestEnemy(b.x, b.y, 150);
        if (t) {
          const cur = Math.atan2(b.vy, b.vx);
          const want = Math.atan2(t.y - b.y, t.x - b.x);
          const diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
          const na = cur + clamp(diff, -b.homing * 4 * dt, b.homing * 4 * dt);
          const sp = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(na) * sp;
          b.vy = Math.sin(na) * sp;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) {
        b.dead = true;
        this.burst(b.x, b.y, 3, b.color, 30, 0.2, true);
        continue;
      }
      const tx = Math.floor(b.x / TS);
      const ty = Math.floor(b.y / TS);
      const t = this.tileAt(b.x, b.y);
      if (t !== T_FLOOR) {
        if (t === T_POT && b.friendly) {
          this.breakPot(tx, ty);
          if (b.pierce > 0) b.pierce--;
          else {
            b.dead = true;
            continue;
          }
        } else if (b.friendly && b.bounce > 0) {
          const sx = this.tileAt(b.x, b.py) !== T_FLOOR;
          const sy = this.tileAt(b.px, b.y) !== T_FLOOR;
          if (sx || !sy) b.vx = -b.vx;
          if (sy || !sx) b.vy = -b.vy;
          b.x = b.px;
          b.y = b.py;
          b.bounce--;
          this.burst(b.x, b.y, 3, b.color, 40, 0.2, true);
        } else {
          b.dead = true;
          this.burst(b.px, b.py, 5, b.color, 50, 0.25, true);
          continue;
        }
      }
      if (b.friendly) {
        for (const e of this.enemies) {
          if (e.dead || e.spawnT > 0.15 || b.hits.includes(e)) continue;
          const rr = e.r + b.r;
          if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < rr * rr) {
            b.hits.push(e);
            const sp = Math.hypot(b.vx, b.vy) || 1;
            this.damageEnemy(e, b.dmg, (b.vx / sp) * 70, (b.vy / sp) * 70, b.crit, b.freeze > 0);
            if (b.freeze > 0) this.play("freeze");
            if (b.explosive > 0) this.explode(b.x, b.y, 18 + b.explosive * 4, b.dmg * 0.6 * b.explosive, true);
            if (b.pierce > 0) b.pierce--;
            else {
              b.dead = true;
              break;
            }
          }
        }
        if (!b.dead && Math.random() < 0.5)
          this.particles.push({ x: b.x, y: b.y, vx: rand(-8, 8), vy: rand(-8, 8), life: 0.18, max: 0.18, color: b.color, size: b.r * 0.6, drag: 4, grav: 0, glow: true, ring: false });
      } else if (!this.dead && Math.hypot(b.x - p.x, b.y - p.y) < b.r + 3.5) {
        if (this.hurtPlayer(b.x, b.y)) b.dead = true;
      }
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  private updatePickups(dt: number) {
    const p = this.p;
    const list = this.room.pickups;
    for (const pk of list) {
      pk.t += dt;
      const dx = p.x - pk.x;
      const dy = p.y - pk.y;
      const d = Math.hypot(dx, dy) || 1;
      if (pk.kind === "coin" && d < 44 && !this.dead && pk.t > 0.35) {
        pk.vx += (dx / d) * 520 * dt;
        pk.vy += (dy / d) * 520 * dt;
      }
      pk.vx *= Math.exp(-dt * 4);
      pk.vy *= Math.exp(-dt * 4);
      const nx = pk.x + pk.vx * dt;
      const ny = pk.y + pk.vy * dt;
      if (this.tileAt(nx, pk.y) === T_FLOOR) pk.x = nx;
      else pk.vx *= -0.5;
      if (this.tileAt(pk.x, ny) === T_FLOOR) pk.y = ny;
      else pk.vy *= -0.5;
      if (d < 9 && pk.t > 0.3 && !this.dead) {
        if (pk.kind === "coin") {
          this.coins++;
          pk.t = -999;
          this.play("coin");
          this.burst(pk.x, pk.y, 5, "#ffd23f", 40, 0.3, true);
          this.texts.push({ x: pk.x, y: pk.y - 8, text: "+1", color: "#ffd23f", life: 0.5, max: 0.5, size: 0.9 });
        } else if (p.hp < this.stats.maxHp) {
          p.hp++;
          pk.t = -999;
          this.play("heart");
          this.burst(pk.x, pk.y, 10, "#ff6b5b", 50, 0.4, true);
          this.texts.push({ x: pk.x, y: pk.y - 8, text: "+1 ♥", color: "#ff6b5b", life: 0.7, max: 0.7, size: 1 });
        }
      }
    }
    this.room.pickups = list.filter((pk) => pk.t > -100);
  }

  private updateParticles(dt: number) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      const k = Math.exp(-pt.drag * dt);
      pt.vx *= k;
      pt.vy *= k;
      pt.vy += pt.grav * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const t of this.texts) {
      t.life -= dt;
      t.y -= dt * 18;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const g of this.ghosts) g.life -= dt;
    this.ghosts = this.ghosts.filter((g) => g.life > 0);
    for (const l of this.tempLights) l.life -= dt;
    this.tempLights = this.tempLights.filter((l) => l.life > 0);
  }

  private buildBg(room: Room) {
    const c = room.bg ?? makeCanvas(VW, VH);
    room.bg = c;
    const g = get2d(c);
    const th = FLOORS[this.floorIdx] ?? FLOORS[0];
    if (!th) return;
    let seed = ((room.gx * 73856093) ^ (room.gy * 19349663) ^ ((this.floorIdx + 1) * 83492791)) >>> 0;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    g.clearRect(0, 0, VW, VH);
    for (let ty = 0; ty < TH; ty++)
      for (let tx = 0; tx < TW; tx++) {
        const t = room.tiles[ty * TW + tx] ?? T_WALL;
        const X = tx * TS;
        const Y = ty * TS;
        if (t === T_WALL) {
          g.fillStyle = rgb(th.wall, 0.95 + rnd() * 0.1);
          g.fillRect(X, Y, TS, TS);
          for (let row = 0; row < 4; row++) {
            const off = row % 2 === 0 ? 0 : 4;
            g.fillStyle = rgb(th.wall, 0.6);
            g.fillRect(X, Y + row * 4 + 3, TS, 1);
            for (let bx = off; bx < TS; bx += 8) g.fillRect(X + bx, Y + row * 4, 1, 3);
            g.fillStyle = rgb(th.wallTop, 0.9 + rnd() * 0.15);
            for (let bx = off; bx < TS; bx += 8) g.fillRect(X + bx + 1, Y + row * 4, 6, 1);
          }
          if (rnd() < 0.15) {
            g.fillStyle = rgb(th.wall, 0.5);
            g.fillRect(X + Math.floor(rnd() * 12) + 2, Y + Math.floor(rnd() * 12) + 2, 2, 1);
          }
          continue;
        }
        if (t === T_DOOR) {
          g.fillStyle = "#07050b";
          g.fillRect(X, Y, TS, TS);
          continue;
        }
        const alt = (tx + ty) % 2 === 0;
        g.fillStyle = rgb(alt ? th.floor : th.floor2, 0.92 + rnd() * 0.16);
        g.fillRect(X, Y, TS, TS);
        g.fillStyle = rgb(th.floor, 0.7);
        g.fillRect(X, Y, TS, 1);
        g.fillRect(X, Y, 1, TS);
        g.fillStyle = rgb(th.floor, 1.18);
        g.fillRect(X + 1, Y + 1, TS - 2, 1);
        for (let i = 0; i < 5; i++) {
          g.fillStyle = rgb(th.floor, rnd() < 0.5 ? 0.78 : 1.15);
          g.fillRect(X + 1 + Math.floor(rnd() * 14), Y + 1 + Math.floor(rnd() * 14), 1, 1);
        }
        if (rnd() < 0.08) {
          g.fillStyle = rgb(th.floor, 0.6);
          let cx = X + 3 + Math.floor(rnd() * 8);
          let cy = Y + 3 + Math.floor(rnd() * 8);
          for (let i = 0; i < 6; i++) {
            g.fillRect(cx, cy, 1, 1);
            cx += rnd() < 0.5 ? 1 : 0;
            cy += rnd() < 0.6 ? 1 : 0;
          }
        }
        if (this.floorIdx === 2 && rnd() < 0.06) {
          g.fillStyle = "#c86bd8";
          g.fillRect(X + 6, Y + 8, 4, 2);
          g.fillStyle = "#e8d8c0";
          g.fillRect(X + 7, Y + 10, 2, 3);
        }
        if (this.floorIdx === 0 && rnd() < 0.025) {
          g.fillStyle = "#d8d2c4";
          g.fillRect(X + 4, Y + 9, 7, 1);
          g.fillRect(X + 3, Y + 8, 2, 3);
          g.fillRect(X + 10, Y + 8, 2, 3);
        }
        if (t === T_BLOCK) {
          g.fillStyle = "rgba(0,0,0,0.35)";
          g.fillRect(X + 2, Y + 4, TS, TS - 2);
          g.fillStyle = rgb(th.wall, 0.75);
          g.fillRect(X, Y + 10, TS, 6);
          g.fillStyle = rgb(th.wallTop, 1);
          g.fillRect(X, Y, TS, 11);
          g.fillStyle = rgb(th.wallTop, 1.2);
          g.fillRect(X + 1, Y + 1, TS - 2, 1);
          g.fillRect(X + 1, Y + 1, 1, 8);
          g.fillStyle = rgb(th.wall, 0.5);
          g.fillRect(X, Y + 15, TS, 1);
          g.fillRect(X + 5, Y + 4, 3, 1);
          g.fillRect(X + 9, Y + 7, 2, 1);
        }
        if (t === T_POT) {
          g.fillStyle = "rgba(0,0,0,0.35)";
          g.beginPath();
          g.ellipse(X + 8, Y + 14, 6, 2, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#140c1c";
          g.beginPath();
          g.ellipse(X + 8, Y + 9, 6, 6, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#9a5a32";
          g.beginPath();
          g.ellipse(X + 8, Y + 9, 5, 5, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#c27b45";
          g.fillRect(X + 5, Y + 6, 2, 3);
          g.fillStyle = "#140c1c";
          g.fillRect(X + 5, Y + 2, 6, 3);
          g.fillStyle = "#7a4426";
          g.fillRect(X + 6, Y + 3, 4, 1);
          g.fillStyle = "#6b3a20";
          g.fillRect(X + 4, Y + 10, 8, 1);
        }
      }
    const grad = g.createLinearGradient(0, TS, 0, TS + 8);
    grad.addColorStop(0, "rgba(0,0,0,0.45)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(TS, TS, VW - TS * 2, 8);
    const gl = g.createLinearGradient(TS, 0, TS + 6, 0);
    gl.addColorStop(0, "rgba(0,0,0,0.3)");
    gl.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gl;
    g.fillRect(TS, TS, 6, VH - TS * 2);
    const gr = g.createLinearGradient(VW - TS, 0, VW - TS - 6, 0);
    gr.addColorStop(0, "rgba(0,0,0,0.3)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(VW - TS - 6, TS, 6, VH - TS * 2);
    for (const t of room.torches) {
      g.fillStyle = "#140c1c";
      g.fillRect(t.x - 3, t.y, 6, 4);
      g.fillStyle = "#6b5a48";
      g.fillRect(t.x - 2, t.y + 1, 4, 2);
      g.fillStyle = "#3a2f45";
      g.fillRect(t.x - 1, t.y - 2, 2, 2);
    }
  }

  private spr(name: SpriteName, frame: number, x: number, y: number, scale: number, flip: boolean, variant: "img" | "flash" | "ice", alpha = 1, sx = 1, sy = 1) {
    const list = this.sprites[name];
    const s = list[Math.abs(frame) % list.length];
    if (!s) return;
    const img = s[variant];
    const dw = s.w * scale * sx;
    const dh = s.h * scale * sy;
    const w = this.w;
    w.save();
    w.translate(Math.round(x), Math.round(y));
    if (flip) w.scale(-1, 1);
    w.globalAlpha = alpha;
    w.drawImage(img, Math.round(-dw / 2), Math.round(-dh / 2), Math.round(dw), Math.round(dh));
    w.restore();
  }

  private shadow(x: number, y: number, rx: number, alpha = 0.35) {
    const w = this.w;
    w.fillStyle = `rgba(0,0,0,${alpha})`;
    w.beginPath();
    w.ellipse(x, y, rx, rx * 0.4, 0, 0, Math.PI * 2);
    w.fill();
  }

  private drawDoors() {
    const w = this.w;
    const r = this.room;
    const rects: Record<Dir, [number, number, number, number]> = {
      n: [144, 0, 32, 16],
      s: [144, VH - 16, 32, 16],
      w: [0, 80, 16, 32],
      e: [VW - 16, 80, 16, 32],
    };
    for (const d of DIR_LIST) {
      if (!r.doors[d]) continue;
      const [x, y, dw, dh] = rects[d];
      const nb = this.map.get(roomKey(r.gx + DIRS[d].dx, r.gy + DIRS[d].dy));
      const frame = nb?.type === "boss" ? "#b3263a" : nb?.type === "treasure" ? "#ffd23f" : nb?.type === "shop" ? "#3fe0a0" : "#8b8196";
      w.fillStyle = frame;
      if (dw > dh) {
        w.fillRect(x - 2, y, 2, dh);
        w.fillRect(x + dw, y, 2, dh);
      } else {
        w.fillRect(x, y - 2, dw, 2);
        w.fillRect(x, y + dh, dw, 2);
      }
      if (this.doorsLocked) {
        w.fillStyle = "#2a2432";
        w.fillRect(x, y, dw, dh);
        if (dw > dh) {
          for (let i = 2; i < dw; i += 5) {
            w.fillStyle = "#5b5f6b";
            w.fillRect(x + i, y, 2, dh);
            w.fillStyle = "#a5abb8";
            w.fillRect(x + i, y, 1, dh);
          }
          w.fillStyle = "#5b5f6b";
          w.fillRect(x, y + 6, dw, 3);
        } else {
          for (let i = 2; i < dh; i += 5) {
            w.fillStyle = "#5b5f6b";
            w.fillRect(x, y + i, dw, 2);
            w.fillStyle = "#a5abb8";
            w.fillRect(x, y + i, dw, 1);
          }
          w.fillStyle = "#5b5f6b";
          w.fillRect(x + 6, y, 3, dh);
        }
      }
    }
  }

  private light(x: number, y: number, r: number, a = 1) {
    const l = this.l;
    const g = l.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(0.5, `rgba(0,0,0,${a * 0.6})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    l.fillStyle = g;
    l.fillRect(x - r, y - r, r * 2, r * 2);
  }

  private glow(x: number, y: number, r: number, color: string, a: number) {
    const w = this.w;
    const g = w.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${color},${a})`);
    g.addColorStop(1, `rgba(${color},0)`);
    w.fillStyle = g;
    w.fillRect(x - r, y - r, r * 2, r * 2);
  }


  private render() {
    const w = this.w;
    const r = this.room;
    const th = FLOORS[this.floorIdx] ?? FLOORS[0];
    if (!th) return;
    const t = this.time;
    w.imageSmoothingEnabled = false;
    if (r.bg) w.drawImage(r.bg, 0, 0);
    this.drawDoors();

    for (const m of this.markers) {
      const k = 1 - m.t / m.max;
      const rr = (m.kind === "boss" ? 26 : 9) * (0.6 + k * 0.4);
      w.save();
      w.globalAlpha = 0.4 + k * 0.6;
      w.strokeStyle = "#c66bff";
      w.lineWidth = 1;
      w.beginPath();
      w.ellipse(m.x, m.y + 4, rr, rr * 0.5, 0, 0, Math.PI * 2);
      w.stroke();
      for (let i = 0; i < 6; i++) {
        const a = t * 3 + (i * Math.PI) / 3;
        w.fillStyle = "#e3b8ff";
        w.fillRect(Math.round(m.x + Math.cos(a) * rr), Math.round(m.y + 4 + Math.sin(a) * rr * 0.5), 1, 1);
      }
      w.restore();
    }

    if (r.portal) {
      for (let i = 0; i < 4; i++) {
        w.strokeStyle = ["#6a2fa8", "#b98aff", "#c66bff", "#ffffff"][i] ?? "#fff";
        w.lineWidth = 1;
        w.beginPath();
        const rr = 18 - i * 4 + Math.sin(t * 4 + i) * 1.2;
        w.ellipse(CX, CY, rr, rr * 0.55, 0, t * (i % 2 ? 2 : -2), t * (i % 2 ? 2 : -2) + Math.PI * 1.6);
        w.stroke();
      }
      w.fillStyle = "#0a0410";
      w.beginPath();
      w.ellipse(CX, CY, 6, 3.3, 0, 0, Math.PI * 2);
      w.fill();
    }

    if (r.type === "treasure") {
      this.shadow(CX, CY + 7, 8);
      this.spr("chest", 0, CX, CY - 2 + (r.chestOpened ? 0 : Math.sin(t * 3) * 0.5), 1, false, "img", r.chestOpened ? 0.45 : 1);
    }
    if (r.type === "shop") {
      SHOP_POS.forEach(([sx, sy], i) => {
        this.shadow(sx, sy + 9, 8);
        w.fillStyle = "#140c1c";
        w.fillRect(sx - 7, sy - 1, 14, 10);
        w.fillStyle = rgb(th.wallTop, 1);
        w.fillRect(sx - 6, sy, 12, 4);
        w.fillStyle = rgb(th.wall, 0.8);
        w.fillRect(sx - 6, sy + 4, 12, 4);
        if (r.shopSold[i]) return;
        const bob = Math.sin(t * 3 + i) * 1.5;
        if (i === 0) this.spr("heart", 0, sx + 0.5, sy - 6 + bob, 1, false, "img");
        else {
          w.fillStyle = "#140c1c";
          w.fillRect(sx - 4, sy - 11 + bob, 8, 9);
          w.fillStyle = "#e8d8b0";
          w.fillRect(sx - 3, sy - 10 + bob, 6, 7);
          w.fillStyle = "#6a2fa8";
          w.fillRect(sx - 2, sy - 8 + bob, 4, 1);
          w.fillRect(sx - 2, sy - 6 + bob, 3, 1);
        }
      });
    }

    for (const pk of r.pickups) {
      const bob = Math.sin(pk.t * 6) * 1;
      this.shadow(pk.x, pk.y + 4, 3);
      if (pk.kind === "coin") this.spr("coin", 0, pk.x, pk.y - 1 + bob, 1, false, "img", 1, Math.abs(Math.cos(pk.t * 5)) * 0.8 + 0.2, 1);
      else this.spr("heart", 0, pk.x + 0.5, pk.y - 1 + bob, 1, false, "img");
    }

    type Drawable = { y: number; draw: () => void };
    const list: Drawable[] = [];
    for (const e of this.enemies) list.push({ y: e.y, draw: () => this.drawEnemy(e) });
    if (!this.dead) list.push({ y: this.p.y, draw: () => this.drawPlayer() });
    if (this.p.online && this.peer.hp > 0) list.push({ y: this.peer.y, draw: () => this.drawPeer() });
    list.sort((a, b) => a.y - b.y);
    for (const g of this.ghosts) this.spr("player", g.frame, g.x, g.y - 1, 1, g.flip, "ice", (g.life / 0.22) * 0.5);
    if (this.p.online) for (const g of this.peer.ghosts) this.spr("player", g.frame, g.x, g.y - 1, 1, g.flip, "ice", (g.life / 0.25) * 0.4);
    for (const d of list) d.draw();

    for (const e of this.enemies)
      if (e.kind === "boss" && e.state === "aim") {
        w.save();
        w.globalAlpha = 0.25 + Math.abs(Math.sin(t * 20)) * 0.35;
        w.strokeStyle = "#ff4f7a";
        w.lineWidth = 6;
        w.beginPath();
        w.moveTo(e.x, e.y);
        w.lineTo(e.x + e.aimX * 400, e.y + e.aimY * 400);
        w.stroke();
        w.restore();
      }

    w.save();
    w.globalCompositeOperation = "lighter";
    for (const b of this.bullets) {
      w.globalAlpha = 0.35;
      w.fillStyle = b.color;
      w.beginPath();
      w.arc(b.x, b.y, b.r * 2.2, 0, Math.PI * 2);
      w.fill();
      w.globalAlpha = 0.6;
      w.strokeStyle = b.color;
      w.lineWidth = b.r * 1.2;
      w.beginPath();
      w.moveTo(b.x, b.y);
      w.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
      w.stroke();
    }
    for (const pt of this.particles) {
      if (!pt.glow) continue;
      const a = pt.life / pt.max;
      w.globalAlpha = a;
      if (pt.ring) {
        w.strokeStyle = pt.color;
        w.lineWidth = 2 * a;
        w.beginPath();
        w.arc(pt.x, pt.y, pt.size * (1 - a * 0.7), 0, Math.PI * 2);
        w.stroke();
      } else {
        w.fillStyle = pt.color;
        const s = Math.max(0.5, pt.size * (0.4 + a * 0.6));
        w.fillRect(pt.x - s / 2, pt.y - s / 2, s, s);
      }
    }
    w.restore();
    for (const b of this.bullets) {
      w.fillStyle = b.friendly ? "#ffffff" : b.color;
      w.beginPath();
      w.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      w.fill();
      if (!b.friendly) {
        w.fillStyle = "#ffffff";
        w.beginPath();
        w.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
        w.fill();
      }
    }
    for (const pt of this.particles) {
      if (pt.glow) continue;
      const a = pt.life / pt.max;
      w.globalAlpha = Math.min(1, a * 1.5);
      w.fillStyle = pt.color;
      const s = pt.size * (0.5 + a * 0.5);
      w.fillRect(Math.round(pt.x - s / 2), Math.round(pt.y - s / 2), Math.ceil(s), Math.ceil(s));
    }
    w.globalAlpha = 1;

    const l = this.l;
    l.globalCompositeOperation = "source-over";
    l.clearRect(0, 0, VW, VH);
    l.fillStyle = th.dark;
    l.fillRect(0, 0, VW, VH);
    l.globalCompositeOperation = "destination-out";
    if (!this.dead) this.light(this.p.x, this.p.y, 100 + Math.sin(t * 6) * 3);
    if (this.p.online) this.light(this.peer.x, this.peer.y, 70);
    for (const tc of r.torches) this.light(tc.x, tc.y + 4, 68 + Math.sin(t * 9 + tc.x) * 4, 0.9);
    for (const b of this.bullets) this.light(b.x, b.y, b.friendly ? 22 : 16, 0.7);
    for (const tl of this.tempLights) this.light(tl.x, tl.y, tl.r, tl.life / tl.max);
    if (r.portal) this.light(CX, CY, 80);
    if (r.type === "treasure" && !r.chestOpened) this.light(CX, CY, 40, 0.8);
    for (const e of this.enemies) if (e.kind === "boss" || e.kind === "eye") this.light(e.x, e.y, e.kind === "boss" ? 60 : 26, 0.6);
    w.drawImage(this.lightC, 0, 0);
    w.save();
    w.globalCompositeOperation = "lighter";
    for (const tc of r.torches) this.glow(tc.x, tc.y, 26 + Math.sin(t * 11 + tc.y) * 2, th.torch, 0.22);
    if (r.portal) this.glow(CX, CY, 40, "185,138,255", 0.3);
    for (const tl of this.tempLights) this.glow(tl.x, tl.y, tl.r * 0.5, "255,180,90", (tl.life / tl.max) * 0.5);
    w.restore();

    this.renderScreen();
  }

  private drawPlayer() {
    const p = this.p;
    if (p.invuln > 0 && Math.floor(this.time * 18) % 2 === 0) return;
    const frame = p.moving ? Math.floor(p.animT * 8) % 2 : 0;
    const bob = p.moving ? -Math.abs(Math.sin(p.animT * 16)) : Math.sin(this.time * 3) * 0.5;
    this.shadow(p.x, p.y + 8, 5);
    this.spr("player", frame, p.x, p.y - 1 + bob, 1, p.facing < 0, p.dashT > 0 ? "ice" : "img");
    const ox = p.x + p.aimX * 9;
    const oy = p.y + 1 + p.aimY * 6;
    const w = this.w;
    w.save();
    w.globalCompositeOperation = "lighter";
    w.globalAlpha = 0.5;
    w.fillStyle = p.color;
    w.beginPath();
    w.arc(ox, oy, 3.2, 0, Math.PI * 2);
    w.fill();
    w.restore();
    w.fillStyle = "#e8fbff";
    w.fillRect(Math.round(ox) - 1, Math.round(oy) - 1, 2, 2);
    if (p.aegisT > 0) {
      w.save();
      w.globalCompositeOperation = "lighter";
      w.globalAlpha = 0.3 + Math.sin(this.time * 10) * 0.15;
      w.strokeStyle = "#ffd23f";
      w.lineWidth = 2;
      w.beginPath();
      w.arc(p.x, p.y, 18, 0, Math.PI * 2);
      w.stroke();
      w.restore();
    }
    if (p.volleyT > 0) {
      w.save();
      w.globalCompositeOperation = "lighter";
      w.globalAlpha = 0.4;
      w.fillStyle = "#86e07b";
      w.beginPath();
      w.arc(p.x, p.y - 12, 3 + Math.sin(this.time * 12) * 1, 0, Math.PI * 2);
      w.fill();
      w.restore();
    }
  }

  private drawPeer() {
    const pe = this.peer;
    if (pe.invuln > 0 && Math.floor(this.time * 18) % 2 === 0) return;
    const frame = pe.moving ? Math.floor(pe.animT * 8) % 2 : 0;
    const bob = pe.moving ? -Math.abs(Math.sin(pe.animT * 16)) : Math.sin(this.time * 3) * 0.5;
    this.shadow(pe.x, pe.y + 8, 5);
    this.spr("player", frame, pe.x, pe.y - 1 + bob, 1, pe.facing < 0, "img");
    const ox = pe.x + pe.aimX * 9;
    const oy = pe.y + 1 + pe.aimY * 6;
    const w = this.w;
    w.save();
    w.globalCompositeOperation = "lighter";
    w.globalAlpha = 0.5;
    w.fillStyle = pe.color;
    w.beginPath();
      w.arc(ox, oy, 3.2, 0, Math.PI * 2);
      w.fill();
    w.restore();
    w.fillStyle = "#e8fbff";
    w.fillRect(Math.round(ox) - 1, Math.round(oy) - 1, 2, 2);
    // имя и здоровье союзника
    const w2 = this.w;
    w2.fillStyle = "#0a0610";
    w2.fillRect(Math.round(pe.x - 8), Math.round(pe.y - 16), 16, 3);
    w2.fillStyle = "#86e07b";
    w2.fillRect(Math.round(pe.x - 7), Math.round(pe.y - 15), Math.max(1, Math.round(14 * (pe.hp / 7))), 1);
    w2.fillStyle = "rgba(255,255,255,0.85)";
    w2.font = '7px "Pixelify Sans", monospace';
    w2.textAlign = "center";
    w2.fillText(pe.name, Math.round(pe.x), Math.round(pe.y - 18));
  }

  private drawEnemy(e: Enemy) {
    const base = ENEMY[e.kind];
    const variant = e.flash > 0 ? "flash" : e.frozen > 0 ? "ice" : "img";
    const grow = e.spawnT > 0 ? 1 - e.spawnT / 0.3 : 1;
    const flip = e.facing < 0;
    const sc = base.scale * grow;
    const t = e.t;
    switch (e.kind) {
      case "slime":
      case "bigslime": {
        const hop = e.state === "hop";
        const k = hop ? Math.sin((1 - e.stateT / 0.36) * Math.PI) : 0;
        const sx = hop ? 0.88 : 1.08 + Math.sin(t * 7) * 0.05;
        const sy = hop ? 1.15 : 0.94 - Math.sin(t * 7) * 0.05;
        this.shadow(e.x, e.y + 5 * base.scale, 6 * base.scale * (1 - k * 0.3));
        this.spr("slime", 0, e.x, e.y - k * 6 * base.scale, sc, flip, variant, 1, sx, sy);
        break;
      }
      case "bat": {
        const bob = Math.sin(t * 7) * 2;
        this.shadow(e.x, e.y + 10, 4, 0.25);
        this.spr("bat", Math.floor(t * 10), e.x, e.y - 3 + bob, sc, flip, variant);
        break;
      }
      case "skeleton": {
        this.shadow(e.x, e.y + 8, 5);
        const aiming = e.state === "aim";
        this.spr("skeleton", Math.hypot(e.vx, e.vy) > 5 ? Math.floor(t * 6) : 0, e.x, e.y - 1, sc, flip, aiming && Math.floor(t * 16) % 2 === 0 ? "flash" : variant);
        break;
      }
      case "eye": {
        const bob = Math.sin(t * 2.5 + e.seed) * 2;
        this.shadow(e.x, e.y + 11, 5, 0.25);
        this.spr("eye", 0, e.x, e.y + bob, sc, false, variant);
        if (grow >= 1) {
          const dx = this.p.x - e.x;
          const dy = this.p.y - e.y;
          const d = Math.hypot(dx, dy) || 1;
          const px = e.x + (dx / d) * 3;
          const py = e.y + bob + (dy / d) * 3;
          const w = this.w;
          w.fillStyle = "#b3263a";
          w.beginPath();
          w.arc(px, py, 3.2, 0, Math.PI * 2);
          w.fill();
          w.fillStyle = "#140c1c";
          w.beginPath();
          w.arc(px, py, 1.8, 0, Math.PI * 2);
          w.fill();
          w.fillStyle = "#ffffff";
          w.fillRect(Math.round(px) - 2, Math.round(py) - 2, 1, 1);
        }
        break;
      }
      case "imp": {
        const fuse = e.state === "fuse";
        const pulse = fuse ? 1 + (0.75 - e.stateT) * 0.5 : 1;
        this.shadow(e.x, e.y + 8, 5);
        this.spr("imp", Math.floor(t * 8), e.x, e.y - 1, sc * pulse, flip, fuse && Math.floor(t * 14) % 2 === 0 ? "flash" : variant);
        break;
      }
      case "boss": {
        const bob = Math.sin(t * 2) * 2;
        this.shadow(e.x, e.y + 24, 18, 0.4);
        const aura = e.hp < e.maxHp * 0.5;
        if (aura) {
          const w = this.w;
          w.save();
          w.globalCompositeOperation = "lighter";
          w.globalAlpha = 0.25 + Math.sin(t * 8) * 0.1;
          w.fillStyle = "#ff4f7a";
          w.beginPath();
          w.arc(e.x, e.y + bob, 30, 0, Math.PI * 2);
          w.fill();
          w.restore();
        }
        this.spr("boss", 0, e.x, e.y + bob, sc, flip, e.state === "aim" && Math.floor(t * 14) % 2 === 0 ? "flash" : variant);
        break;
      }
    }
    if (e.kind !== "boss" && e.hp < e.maxHp && grow >= 1) {
      const w = this.w;
      const bw = 14;
      const yy = e.y - e.r * base.scale - 9;
      w.fillStyle = "#140c1c";
      w.fillRect(Math.round(e.x - bw / 2) - 1, Math.round(yy) - 1, bw + 2, 4);
      w.fillStyle = "#ff4f5a";
      w.fillRect(Math.round(e.x - bw / 2), Math.round(yy), Math.max(1, Math.round((bw * e.hp) / e.maxHp)), 2);
    }
  }


  private text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left", alpha = 1) {
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    c.font = `${Math.round(size)}px "Pixelify Sans", ui-monospace, monospace`;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = Math.max(2, size * 0.28);
    c.strokeStyle = "#0a0610";
    c.strokeText(s, x, y);
    c.fillStyle = color;
    c.fillText(s, x, y);
    c.restore();
  }

  private renderScreen() {
    const c = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const scaleX = cw / VW;
    const scaleY = ch / VH;
    const u = Math.min(scaleX, scaleY);
    const ox = 0;
    const oy = 0;
    this.view = { u, ox, oy, sx: scaleX, sy: scaleY };
    c.fillStyle = "#05030a";
    c.fillRect(0, 0, cw, ch);
    const sx = (Math.random() * 2 - 1) * this.shake * u * 0.5;
    const sy = (Math.random() * 2 - 1) * this.shake * u * 0.5;
    c.imageSmoothingEnabled = false;
    c.drawImage(this.world, ox + sx, oy + sy, cw, ch);
    if (this.overdriveFlash > 0) {
      c.fillStyle = `rgba(255,244,205,${Math.min(0.34, this.overdriveFlash * 0.62)})`;
      c.fillRect(0, 0, cw, ch);
    }

    const W = (x: number) => ox + x * scaleX;
    const H = (y: number) => oy + y * scaleY;

    for (const t of this.texts) {
      const a = Math.min(1, (t.life / t.max) * 2);
      this.text(t.text, W(t.x), H(t.y), 7 * u * t.size, t.color, "center", a);
    }
    const r = this.room;
    if (r.type === "shop")
      SHOP_POS.forEach(([px, py], i) => {
        if (r.shopSold[i]) return;
        this.text(`${this.shopPrice(i)}`, W(px + 3), H(py + 16), 6.5 * u, "#ffd23f", "center");
        const coin = this.sprites.coin[0];
        if (coin) c.drawImage(coin.img, W(px - 8), H(py + 13), 6 * u, 6 * u);
      });
    if (r.portal && this.phase === "playing") this.text("Спуститься ниже", W(CX), H(CY - 18), 6.5 * u, "#d9b8ff", "center", 0.7 + Math.sin(this.time * 4) * 0.3);
    if (r.type === "treasure" && !r.chestOpened && this.phase === "playing") this.text("Сундук", W(CX), H(CY - 16), 6 * u, "#ffd23f", "center", 0.8);

    const vig = this.dmgFlash > 0 ? this.dmgFlash * 1.4 : this.p.hp === 1 && !this.dead && this.phase === "playing" ? 0.18 + Math.sin(this.time * 5) * 0.1 : 0;
    if (vig > 0) {
      const g = c.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.3, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
      g.addColorStop(0, "rgba(255,30,60,0)");
      g.addColorStop(1, `rgba(255,30,60,${Math.min(0.6, vig)})`);
      c.fillStyle = g;
      c.fillRect(0, 0, cw, ch);
    }

    // CRT-сканлайны — фирменная пиксельная подача
    if (this.phase !== "title" || true) {
      const step = Math.max(3, Math.round(3 * u));
      c.save();
      c.globalAlpha = 0.1;
      c.fillStyle = "#000000";
      for (let y = oy % step; y < ch; y += step) c.fillRect(0, y, cw, 1);
      c.restore();
    }

    if (this.fade > 0) {
      c.fillStyle = `rgba(5,3,10,${this.fade})`;
      c.fillRect(0, 0, cw, ch);
    }
    if (this.banner.t > 0 && this.phase !== "title") {
      const a = Math.min(1, this.banner.t, (3.2 - this.banner.t) * 2);
      this.text(this.banner.title, cw / 2, H(56), 16 * u, "#ffd23f", "center", a);
      this.text(this.banner.sub, cw / 2, H(72), 8 * u, "#e6dcf7", "center", a);
    }
    if (this.phase !== "title" && this.phase !== "class" && this.phase !== "net") this.renderHUD(u, ox, oy, W, H);

    if (this.mouse.has && this.phase === "playing") {
      const mx = this.mouse.x;
      const my = this.mouse.y;
      const s = 3.5 * u;
      c.save();
      c.strokeStyle = "#0a0610";
      c.lineWidth = Math.max(3, u * 1.2);
      c.beginPath();
      c.arc(mx, my, s, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = "#ffd23f";
      c.lineWidth = Math.max(1.5, u * 0.5);
      c.beginPath();
      c.arc(mx, my, s, 0, Math.PI * 2);
      c.moveTo(mx - s * 1.8, my);
      c.lineTo(mx - s * 0.6, my);
      c.moveTo(mx + s * 0.6, my);
      c.lineTo(mx + s * 1.8, my);
      c.moveTo(mx, my - s * 1.8);
      c.lineTo(mx, my - s * 0.6);
      c.moveTo(mx, my + s * 0.6);
      c.lineTo(mx, my + s * 1.8);
      c.stroke();
      c.restore();
    }
    if (this.touchMove.active) {
      const tm = this.touchMove;
      c.save();
      c.globalAlpha = 0.35;
      c.strokeStyle = "#ffffff";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(tm.ox, tm.oy, 18 * u, 0, Math.PI * 2);
      c.stroke();
      const dx = tm.x - tm.ox;
      const dy = tm.y - tm.oy;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(d, 18 * u) / d;
      c.globalAlpha = 0.6;
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(tm.ox + dx * k, tm.oy + dy * k, 7 * u, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }

  private renderHUD(u: number, ox: number, oy: number, W: (x: number) => number, H: (y: number) => number) {
    const c = this.ctx;
    c.imageSmoothingEnabled = false;
    const heart = this.sprites.heart[0];
    const empty = this.sprites.heartEmpty[0];
    for (let i = 0; i < this.stats.maxHp; i++) {
      const img = i < this.p.hp ? heart : empty;
      if (img) c.drawImage(img.img, W(4 + i * 9), H(3), 8 * u, 8 * u);
    }
    const dk = clamp(1 - this.p.dashCd / this.stats.dashCd, 0, 1);
    c.fillStyle = "#0a0610";
    c.fillRect(W(4), H(12.5), 30 * u, 2.2 * u);
    c.fillStyle = dk >= 1 ? "#6fe3ff" : "#3b5a80";
    c.fillRect(W(4), H(12.5), 30 * u * dk, 2.2 * u);

    // шкала способности (Q)
    const ak = 1 - this.abilityCd / this.abilityCdMax;
    c.fillStyle = "#0a0610";
    c.fillRect(W(4), H(16.5), 30 * u, 2.2 * u);
    c.fillStyle = ak >= 1 ? this.p.color : "#554a66";
    c.fillRect(W(4), H(16.5), 30 * u * clamp(ak, 0, 1), 2.2 * u);
    this.text("Q", W(37), H(17.6), 6 * u, ak >= 1 ? this.p.color : "#6a5f7a", "left");

    // комбо
    if (this.combo >= 3 && this.comboT > 0) {
      const k = clamp(this.comboT / 2.2, 0, 1);
      this.text(`x${this.combo}`, W(4), H(22.5), 7 * u * (1 + (1 - k) * 0.15), this.combo >= 10 ? "#ff8a3d" : "#4fe0d0", "left", 0.4 + k * 0.6);
    }

    const coin = this.sprites.coin[0];
    if (coin) c.drawImage(coin.img, W(4), H(VH - 12), 8 * u, 8 * u);
    this.text(String(this.coins), W(14), H(VH - 8), 7.5 * u, "#ffd23f");
    this.text(`Убито: ${this.kills}`, W(40), H(VH - 8), 6.5 * u, "#e6dcf7");
    this.text(`Этаж ${this.floorIdx + 1}/${FLOORS.length}`, W(VW - 4), H(VH - 8), 7 * u, "#e6dcf7", "right");

    if (this.p.online) {
      this.text(this.peer.name, W(4), H(28), 6 * u, "#ffd23f");
      const pe = this.peer;
      c.fillStyle = "#0a0610";
      c.fillRect(W(4), H(31), 26 * u, 2 * u);
      c.fillStyle = "#86e07b";
      c.fillRect(W(4), H(31), 26 * u * clamp(pe.hp / 7, 0, 1), 2 * u);
    }

    const known = new Set<Room>();
    for (const rm of this.rooms)
      if (rm.visited) {
        known.add(rm);
        for (const d of DIR_LIST) {
          const n = this.map.get(roomKey(rm.gx + DIRS[d].dx, rm.gy + DIRS[d].dy));
          if (n && rm.doors[d]) known.add(n);
        }
      }
    if (known.size) {
      let minX = 99;
      let minY = 99;
      let maxX = -1;
      let maxY = -1;
      for (const rm of known) {
        minX = Math.min(minX, rm.gx);
        minY = Math.min(minY, rm.gy);
        maxX = Math.max(maxX, rm.gx);
        maxY = Math.max(maxY, rm.gy);
      }
      const cwid = 7 * u;
      const chei = 4.5 * u;
      const gap = 1.2 * u;
      const mw = (maxX - minX + 1) * (cwid + gap) + gap;
      const mh = (maxY - minY + 1) * (chei + gap) + gap;
      const mx0 = cw - mw - 3 * u;
      const my0 = oy + 3 * u;
      c.fillStyle = "rgba(8,5,14,0.6)";
      c.fillRect(mx0, my0, mw, mh);
      for (const rm of known) {
        const x = mx0 + gap + (rm.gx - minX) * (cwid + gap);
        const y = my0 + gap + (rm.gy - minY) * (chei + gap);
        c.fillStyle = rm === this.room ? "#ffd23f" : rm.visited ? "#8f84a3" : "#3a2f4a";
        c.fillRect(x, y, cwid, chei);
        const icon = rm.type === "boss" ? "#ff4f5a" : rm.type === "treasure" ? "#ffd23f" : rm.type === "shop" ? "#3fe0a0" : null;
        if (icon && rm !== this.room) {
          c.fillStyle = icon;
          c.fillRect(x + cwid / 2 - u, y + chei / 2 - u, 2 * u, 2 * u);
        }
      }
    }

    const boss = this.enemies.find((e) => e.kind === "boss");
    const bossEntering = this.markers.some((marker) => marker.kind === "boss");
    if (boss || bossEntering) {
      const bossMaxHp = ENEMY.boss.hp * (1 + this.floorIdx * 0.55);
      const bossHp = boss?.hp ?? bossMaxHp;
      const bw = 170 * u;
      const bx = (cw - bw) / 2;
      const by = H(VH - 22);
      c.fillStyle = "#0a0610";
      c.fillRect(bx - 2, by - 2, bw + 4, 5 * u + 4);
      c.fillStyle = "#3a1020";
      c.fillRect(bx, by, bw, 5 * u);
      c.fillStyle = bossHp < bossMaxHp * 0.5 ? "#ff4f7a" : "#c66bff";
      c.fillRect(bx, by, (bw * Math.max(0, bossHp)) / bossMaxHp, 5 * u);
      this.text(FLOORS[this.floorIdx]?.boss ?? "Босс", ox + (VW * u) / 2, by - 5 * u, 7 * u, "#ffffff", "center");
    }
  }
}
