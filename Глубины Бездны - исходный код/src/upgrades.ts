export type Stats = {
  maxHp: number;
  speed: number;
  damage: number;
  fireRate: number;
  shotSpeed: number;
  range: number;
  multishot: number;
  pierce: number;
  bounce: number;
  homing: number;
  crit: number;
  explosive: number;
  freeze: number;
  size: number;
  dashCd: number;
  dashDamage: number;
  bloodlust: number;
};

export const baseStats = (): Stats => ({
  maxHp: 5,
  speed: 92,
  damage: 1.15,
  fireRate: 4.4,
  shotSpeed: 190,
  range: 175,
  multishot: 1,
  pierce: 0,
  bounce: 0,
  homing: 0,
  crit: 0.05,
  explosive: 0,
  freeze: 0,
  size: 1,
  dashCd: 0.85,
  dashDamage: 0,
  bloodlust: 0,
});

export type UpgradeIcon =
  | "sword"
  | "zap"
  | "split"
  | "arrow"
  | "heart"
  | "wind"
  | "target"
  | "repeat"
  | "eye"
  | "droplet"
  | "bomb"
  | "snow"
  | "circle"
  | "shield"
  | "crosshair";

export type Upgrade = {
  id: string;
  name: string;
  desc: string;
  icon: UpgradeIcon;
  rarity: "обычное" | "редкое" | "легендарное";
  unique?: boolean;
  apply: (s: Stats) => void;
};

export const UPGRADES: Upgrade[] = [
  { id: "sharp", name: "Острые чары", desc: "Урон +30%", icon: "sword", rarity: "обычное", apply: (s) => (s.damage *= 1.3) },
  { id: "haste", name: "Быстрые руки", desc: "Скорострельность +22%", icon: "zap", rarity: "обычное", apply: (s) => (s.fireRate *= 1.22) },
  {
    id: "multi",
    name: "Расщепление",
    desc: "+1 снаряд за выстрел, урон −10%",
    icon: "split",
    rarity: "редкое",
    apply: (s) => {
      s.multishot += 1;
      s.damage *= 0.9;
    },
  },
  { id: "pierce", name: "Пронзающий луч", desc: "Снаряды пробивают ещё одного врага", icon: "arrow", rarity: "обычное", apply: (s) => (s.pierce += 1) },
  { id: "heart", name: "Сердце дракона", desc: "+1 к макс. здоровью и полное лечение", icon: "heart", rarity: "обычное", apply: (s) => (s.maxHp += 1) },
  {
    id: "boots",
    name: "Сапоги ветра",
    desc: "Скорость +12%, рывок перезаряжается на 20% быстрее",
    icon: "wind",
    rarity: "обычное",
    apply: (s) => {
      s.speed *= 1.12;
      s.dashCd *= 0.8;
    },
  },
  { id: "homing", name: "Глаз охотника", desc: "Снаряды наводятся на врагов", icon: "target", rarity: "редкое", apply: (s) => (s.homing += 1) },
  { id: "bounce", name: "Рикошет", desc: "Снаряды отскакивают от стен 2 раза", icon: "repeat", rarity: "обычное", apply: (s) => (s.bounce += 2) },
  { id: "crit", name: "Око удачи", desc: "Шанс крита +12% (двойной урон)", icon: "eye", rarity: "обычное", apply: (s) => (s.crit += 0.12) },
  { id: "blood", name: "Жажда крови", desc: "Каждые 12 убийств лечат 1 сердце", icon: "droplet", rarity: "редкое", unique: true, apply: (s) => (s.bloodlust = 1) },
  { id: "boom", name: "Взрывные руны", desc: "Попадания взрываются: 60% урона по области", icon: "bomb", rarity: "легендарное", apply: (s) => (s.explosive += 1) },
  { id: "frost", name: "Ледяное касание", desc: "Попадания замедляют врагов", icon: "snow", rarity: "редкое", unique: true, apply: (s) => (s.freeze = 1) },
  {
    id: "big",
    name: "Большие сферы",
    desc: "Размер снарядов +40%, урон +15%",
    icon: "circle",
    rarity: "обычное",
    apply: (s) => {
      s.size *= 1.4;
      s.damage *= 1.15;
    },
  },
  { id: "spikes", name: "Шипастый рывок", desc: "Рывок ранит врагов на пути", icon: "shield", rarity: "редкое", unique: true, apply: (s) => (s.dashDamage = 1) },
  {
    id: "range",
    name: "Дальний взор",
    desc: "Дальность и скорость снарядов +25%",
    icon: "crosshair",
    rarity: "обычное",
    apply: (s) => {
      s.range *= 1.25;
      s.shotSpeed *= 1.25;
    },
  },
];

export type UpgradeId = string;

export function getUpgrade(id: UpgradeId) {
  return UPGRADES.find((u) => u.id === id);
}

export function rollUpgrades(n: number, taken: UpgradeId[]): UpgradeId[] {
  const pool = UPGRADES.filter((u) => !(u.unique && taken.includes(u.id))).map((u) => u.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = pool[i] as string;
    pool[i] = pool[j] as string;
    pool[j] = t;
  }
  return pool.slice(0, n);
}
