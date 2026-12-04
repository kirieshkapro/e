import type { Stats } from "./upgrades";

export type AbilityId = "nova" | "blink" | "aegis" | "volley";
export type ClassId = "mage" | "rogue" | "paladin" | "hunter";

export type ClassDef = {
  id: ClassId;
  name: string;
  desc: string;
  passive: string;
  color: string;
  stats: (s: Stats) => void;
  ability: { id: AbilityId; name: string; desc: string; cd: number };
};

export const CLASSES: ClassDef[] = [
  {
    id: "mage",
    name: "Магистр Бездны",
    desc: "Хрупкий, но обрушивает на врагов потоки чистой магии.",
    passive: "Снаряды сами ищут цель",
    color: "#6fe3ff",
    stats: (s) => {
      s.damage *= 0.85;
      s.fireRate = 4.2;
      s.homing += 1;
      s.shotSpeed = 205;
    },
    ability: { id: "nova", name: "Звёздный шквал", desc: "Кольцо из 14 снарядов во все стороны", cd: 9 },
  },
  {
    id: "rogue",
    name: "Тенеклинок",
    desc: "Быстрый убийца, скользящий между клинков.",
    passive: "Р ывок ранит врагов на пути",
    color: "#b98aff",
    stats: (s) => {
      s.speed = 98;
      s.dashCd = 0.55;
      s.dashDamage = 1;
      s.crit += 0.1;
      s.fireRate = 3.4;
    },
    ability: { id: "blink", name: "Теневой прыжок", desc: "Прыжок сквозь стены + неуязвимость", cd: 6 },
  },
  {
    id: "paladin",
    name: "Паладин Зари",
    desc: "Крепкий боец передовой линии света.",
    passive: "+2 здоровья, крупные снаряды",
    color: "#ffd23f",
    stats: (s) => {
      s.maxHp = 7;
      s.damage *= 1.15;
      s.speed = 74;
      s.fireRate = 2.7;
      s.size *= 1.2;
    },
    ability: { id: "aegis", name: "Эгида света", desc: "2.5 с неуязвимости и жгучая аура", cd: 12 },
  },
  {
    id: "hunter",
    name: "Охотница Вьюги",
    desc: "Каждый выстрел вЂ” точно в глаз.",
    passive: "Высокий шанс критического урона",
    color: "#86e07b",
    stats: (s) => {
      s.crit += 0.18;
      s.shotSpeed = 235;
      s.range = 215;
      s.fireRate = 3.6;
      s.damage *= 0.95;
    },
    ability: { id: "volley", name: "Град стрел", desc: "2.5 с шквала: +2 снаряда и x2.6 скорострельность", cd: 10 },
  },
];

export function getClass(id: ClassId): ClassDef {
  return CLASSES.find((c) => c.id === id) ?? (CLASSES[0] as ClassDef);
}