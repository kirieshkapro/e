// ЧАСТЬ 1/2 файла index.tsx

import React, { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import {
  Bomb,
  Circle,
  Copy,
  Crosshair,
  Droplet,
  Eye,
  Heart,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Shield,
  Skull,
  Snowflake,
  Split,
  Sparkles,
  Sword,
  Swords,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Wifi,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Game, type UIState } from "./game";
import { getUpgrade, type UpgradeIcon } from "./upgrades";
import { CLASSES } from "./classes";
import { sfx } from "./sounds";

const ICONS: Record<UpgradeIcon, LucideIcon> = {
  sword: Sword,
  zap: Zap,
  split: Split,
  arrow: Target,
  heart: Heart,
  wind: Wind,
  target: Crosshair,
  repeat: Repeat,
  eye: Eye,
  droplet: Droplet,
  bomb: Bomb,
  snow: Snowflake,
  circle: Circle,
  shield: Shield,
  crosshair: Crosshair,
};

const GAME_KEYS = new Set(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "KeyW", "KeyA", "KeyS", "KeyD", "KeyQ"]);

function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
}

async function copyText(v: string) {
  try {
    await navigator.clipboard.writeText(v);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = v;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

export default function App() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [ui, setUi] = useState<UIState>({ phase: "title", choices: [], source: "", summary: null });
  const [touch, setTouch] = useState(false);
  const [muted, setMuted] = useState(false);
  const [selClass, setSelClass] = useState("mage");
  const [joinCode, setJoinCode] = useState("");
  const [answerCode, setAnswerCode] = useState("");
  const [netBusy, setNetBusy] = useState(false);
  const [netErr, setNetErr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = new Game(canvas, (s) => setUi(s));
    gameRef.current = g;
    const ro = new ResizeObserver(() => g.resize());
    ro.observe(canvas);
    g.resize();
    return () => {
      ro.disconnect();
      g.destroy();
      gameRef.current = null;
    };
  }, []);

  const focus = () => wrapRef.current?.focus();
  const start = () => {
    gameRef.current?.start(selClass);
    focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    gameRef.current?.keyDown(e.code);
  };
  const onKeyUp = (e: KeyboardEvent<HTMLDivElement>) => {
    gameRef.current?.keyUp(e.code);
  };
  const pos = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const k = e.currentTarget.width / (r.width || 1);
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k] as const;
  };

  const phase = ui.phase;
  const s = ui.summary;

  const hostGame = async (stun: boolean) => {
    setNetBusy(true);
    setNetErr("");
    try {
      await gameRef.current?.hostGame(stun);
    } catch (err) {
      setNetErr(err instanceof Error ? err.message : "Не удалось создать игру");
    } finally {
      setNetBusy(false);
    }
  };
  const joinGame = async () => {
    setNetBusy(true);
    setNetErr("");
    try {
      await gameRef.current?.joinGame(joinCode, false);
    } catch (err) {
      setNetErr(err instanceof Error ? err.message : "Не удалось подключиться");
    } finally {
      setNetBusy(false);
    }
  };
  const acceptAnswer = async () => {
    setNetBusy(true);
    setNetErr("");
    try {
      await gameRef.current?.acceptAnswer(answerCode);
    } catch (err) {
      setNetErr(err instanceof Error ? err.message : "Не удалось подтвердить");
    } finally {
      setNetBusy(false);
    }
  };

  const doCopy = async (v: string) => {
    const ok = await copyText(v);
    setCopied(ok);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const toggleMute = () => {
    const m = sfx.toggleMute();
    setMuted(m);
  };

  return (
    <div className="game-app bg-background text-foreground">
      <link
        href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400..700&display=swap"
        rel="stylesheet"
      />
      <main className={`game-main ${phase === "playing" ? "game-main--playing" : ""}`} style={{ fontFamily: '"Pixelify Sans", system-ui, sans-serif' }}>
        {phase !== "playing" && <header className="flex flex-wrap items-end justify-between gap-2 px-1">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-primary md:text-3xl">Глубины Бездны</h1>
            <p className="text-xs text-muted-foreground md:text-sm">Roguelike: 5 этажей, 4 класса, кооп через Radmin VPN, одна жизнь</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="inline-flex items-center gap-2 rounded-md border border-border bg-secondary px-3 py-1 text-sm text-secondary-foreground"
              onClick={toggleMute}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {muted ? "Звук выкл" : "Звук вкл"}
            </button>
            {(phase === "playing" || phase === "paused") && (
              <button
                className="inline-flex items-center gap-2 rounded-md border border-border bg-secondary px-3 py-1 text-sm text-secondary-foreground"
                onClick={() => {
                  gameRef.current?.togglePause();
                  focus();
                }}
              >
                {phase === "paused" ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {phase === "paused" ? "Продолжить" : "Пауза"}
              </button>
            )}
          </div>
        </header>}

        <div
          ref={wrapRef}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onBlur={() => gameRef.current?.clearInput()}
          className={`game-stage relative w-full overflow-hidden rounded-xl border border-border bg-card outline-none ${phase === "playing" ? "game-stage--playing" : ""}`}
          style={{ touchAction: "none" }}
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full"
            style={{ cursor: phase === "playing" ? "crosshair" : "default", imageRendering: "pixelated" }}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              focus();
              if (e.pointerType === "touch") setTouch(true);
              e.currentTarget.setPointerCapture(e.pointerId);
              const [x, y] = pos(e);
              gameRef.current?.pointerDown(e.pointerId, x, y, e.pointerType, e.button);
            }}
            onPointerMove={(e) => {
              const [x, y] = pos(e);
              gameRef.current?.pointerMove(e.pointerId, x, y, e.pointerType);
            }}
            onPointerUp={(e) => gameRef.current?.pointerUp(e.pointerId, e.pointerType)}
            onPointerCancel={(e) => gameRef.current?.pointerUp(e.pointerId, e.pointerType)}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") gameRef.current?.pointerLeave();
            }}
          />

          {phase !== "playing" && (
            <div className="absolute inset-0 flex items-center justify-center overflow-y-auto p-3" style={{ background: "var(--overlay)" }}>
              {phase === "title" && (
                <div className="max-w-md space-y-4 text-center">
                  <div className="flex justify-center">
                    <Skull className="h-10 w-10 text-primary" />
                  </div>
                  <h2 className="text-3xl font-bold text-primary md:text-4xl">ГЛУБИНЫ БЕЗДНЫ</h2>
                  <p className="text-sm text-muted-foreground">
                    Спуститесь через пять этажей подземелья. Выберите героя, зачищайте комнаты, качайте дары и бейте боссов. Смерть окончательна.
                  </p>
                  <div className="flex flex-col gap-2">
                    <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-lg font-bold text-primary-foreground" onClick={() => { gameRef.current?.openClassSelect(); sfx.resume(); }}>
                      <Swords className="h-5 w-5" />
                      Начать забег
                    </button>
                    <button className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-5 py-2 font-bold text-secondary-foreground" onClick={() => { gameRef.current?.openNet(); sfx.resume(); }}>
                      <Users className="h-4 w-4" />
                      Кооп (Radmin VPN / P2P)
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">Enter — начать</p>
                </div>
              )}

              {phase === "class" && (
                <div className="w-full max-w-3xl space-y-3">
                  <div className="text-center">
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">Выберите героя</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:gap-3">
                    {CLASSES.map((c) => (
                      <button
                        key={c.id}
                        className="flex items-center gap-3 rounded-lg border-2 bg-card p-3 text-left text-card-foreground transition-colors hover:bg-secondary"
                        style={{ borderColor: selClass === c.id ? c.color : "var(--border)" }}
                        onClick={() => { setSelClass(c.id); sfx.play("click"); }}
                      >
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md" style={{ background: c.color + "22" }}>
                          <Sparkles className="h-7 w-7" style={{ color: c.color }} />
                        </span>
                        <span className="min-w-0 space-y-1">
                          <span className="block text-base font-bold" style={{ color: c.color }}>{c.name}</span>
                          <span className="block text-xs text-muted-foreground">{c.desc}</span>
                          <span className="block text-xs text-foreground/90">Пассивка: {c.passive}</span>
                          <span className="block text-xs" style={{ color: c.color }}>
                            [Q] {c.ability.name} — {c.ability.desc} (КД {c.ability.cd}с)
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-lg font-bold text-primary-foreground" onClick={start}>
                    <Play className="h-5 w-5" />
                    Спуститься в бездну
                  </button>
                </div>
              )}

              {phase === "net" && (
                <div className="w-full max-w-2xl space-y-3 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <Wifi className="h-6 w-6 text-primary" />
                    <h2 className="text-2xl font-bold text-primary">Кооператив</h2>
                  </div>
                  {ui.netMsg && <p className="text-sm text-muted-foreground">{ui.netMsg}</p>}
                  {netErr && <p className="text-sm text-chart-3">{netErr}</p>}

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="space-y-2 rounded-lg border border-border bg-card p-3 text-left">
                      <p className="text-sm font-bold text-primary">1. Создать (хост)</p>
                      <p className="text-xs text-muted-foreground">Оба ПК должны быть в одной сети Radmin VPN. Нажмите «Создать», отправьте код другу.</p>
                      <div className="flex gap-2">
                        <button className="flex-1 rounded-md bg-primary px-3 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50" disabled={netBusy} onClick={() => hostGame(false)}>
                          Создать (Radmin)
                        </button>
                        <button className="flex-1 rounded-md border border-border bg-secondary px-3 py-2 text-sm font-bold disabled:opacity-50" disabled={netBusy} onClick={() => hostGame(true)}>
                          Через интернет
                        </button>
                      </div>
                      {ui.netRole === "host" && ui.code && (
                        <div className="space-y-2">
                          <p className="text-xs text-muted-foreground">Код приглашения — отправьте его другу:</p>
                          <div className="rounded-md bg-muted p-2 font-mono text-[10px] leading-tight break-all">{ui.code}</div>
                          <button className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-1 text-xs" onClick={() => doCopy(ui.code ?? "")}>
                            <Copy className="h-3 w-3" />
                            {copied ? "Скопировано!" : "Копировать"}
                          </button>
                          <input
                            className="w-full rounded-md border border-border bg-background px-2 py-1 text-sm text-foreground"
                            placeholder="Вставьте код ответа друга"
                            value={answerCode}
                            onChange={(e) => setAnswerCode(e.target.value)}
                          />
                          <button className="w-full rounded-md bg-primary px-3 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50" disabled={netBusy || !answerCode.trim()} onClick={acceptAnswer}>
                            Подтвердить союзника
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 rounded-lg border border-border bg-card p-3 text-left">
                      <p className="text-sm font-bold text-primary">2. Подключиться (гость)</p>
                      <p className="text-xs text-muted-foreground">Вставьте код приглашения от хоста, нажмите «Подключиться» и отправьте ему код ответа.</p>
                      <input
                        className="w-full rounded-md border border-border bg-background px-2 py-1 text-sm text-foreground"
                        placeholder="Код приглашения"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value)}
                      />
                      <button className="w-full rounded-md bg-primary px-3 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50" disabled={netBusy || !joinCode.trim()} onClick={joinGame}>
                        Подключиться
                      </button>
                      {ui.netRole === "guest" && ui.code && (
                        <div className="space-y-2">
                          <p className="text-xs text-muted-foreground">Код ответа — отправьте его создателю:</p>
                          <div className="rounded-md bg-muted p-2 font-mono text-[10px] leading-tight break-all">{ui.code}</div>
                          <button className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-1 text-xs" onClick={() => doCopy(ui.code ?? "")}>
                            <Copy className="h-3 w-3" />
                            {copied ? "Скопировано!" : "Копировать"}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {ui.peerName && (
                    <div className="rounded-lg border border-primary bg-card p-2 text-sm font-bold text-primary">
                      Союзник подключён! Пускайте игру — гость подтянется автоматически.
                    </div>
                  )}
                  <button className="rounded-lg bg-primary px-6 py-2 text-lg font-bold text-primary-foreground" onClick={start}>
                    <Play className="mr-1 inline h-5 w-5" />
                    Начать забег вдвоём
                  </button>
                </div>
              )}

              {phase === "paused" && (
                <div className="space-y-4 text-center">
                  <h2 className="text-3xl font-bold text-primary">Пауза</h2>
                  <button
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 font-bold text-primary-foreground"
                    onClick={() => {
                      gameRef.current?.togglePause();
                      focus();
                    }}
                  >
                    <Play className="h-4 w-4" />
                    Продолжить
                  </button>
                  <p className="text-xs text-muted-foreground">Esc или P</p>
                </div>
              )}

              {phase === "upgrade" && (
                <div className="w-full max-w-3xl space-y-3">
                  <div className="text-center">
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">{ui.source}</p>
                    <h2 className="text-xl font-bold text-primary md:text-2xl">Выберите дар</h2>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 md:gap-3">
                    {ui.choices.map((id, i) => {
                      const up = getUpgrade(id);
                      if (!up) return null;
                      const Icon = ICONS[up.icon];
                      const rarityColor = up.rarity === "легендарное" ? "var(--legendary)" : up.rarity === "редкое" ? "var(--rare)" : "var(--muted-foreground)";
                      return (
                        <button
                          key={id}
                          className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-left text-card-foreground transition-colors hover:bg-secondary sm:flex-col sm:items-center sm:text-center"
                          style={{ borderColor: rarityColor }}
                          onClick={() => {
                            gameRef.current?.pick(i);
                            focus();
                          }}
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
                            <Icon className="h-6 w-6" style={{ color: rarityColor }} />
                          </span>
                          <span className="min-w-0 space-y-1">
                            <span className="block text-sm font-bold">{up.name}</span>
                            <span className="block text-xs text-muted-foreground">{up.desc}</span>
                            <span className="block text-xs" style={{ color: rarityColor }}>
                              [{i + 1}] {up.rarity}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(phase === "dead" || phase === "victory") && s && (
                <div className="w-full max-w-md space-y-3 text-center">
                  <div className="flex justify-center">
                    {s.won ? <Trophy className="h-10 w-10 text-primary" /> : <Skull className="h-10 w-10 text-chart-3" />}
                  </div>
                  <h2 className="text-2xl font-bold text-primary md:text-3xl">{s.won ? "БЕЗДНА ПОКОРЕНА!" : "ВЫ ПАЛИ"}</h2>
                  <p className="text-sm text-muted-foreground">
                    {s.won ? "Князь Бездны повержен. Легенда о вас переживёт века." : `Этаж ${s.floor}: ${s.floorName}`}
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                    {[
                      ["Очки", String(s.score)],
                      ["Рекорд", String(s.best)],
                      ["Убито", String(s.kills)],
                      ["Время", fmtTime(s.time)],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-md bg-muted px-2 py-1">
                        <div className="text-xs text-muted-foreground">{k}</div>
                        <div className="text-lg font-bold text-foreground">{v}</div>
                      </div>
                    ))}
                  </div>
                  {s.upgrades.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      <Sparkles className="mr-1 inline h-3 w-3 text-primary" />
                      {s.upgrades.join(" В· ")}
                    </p>
                  )}
                  <div className="flex justify-center gap-2">
                    <button className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 font-bold text-primary-foreground" onClick={() => { gameRef.current?.openClassSelect(); }}>
                      <RotateCcw className="h-4 w-4" />
                      Новый забег
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {touch && phase === "playing" && (
          <div className="flex justify-end">
            <button
              className="rounded-full bg-accent px-6 py-3 font-bold text-accent-foreground"
              onPointerDown={(e) => {
                e.preventDefault();
                gameRef.current?.dash();
              }}
            >
              Рывок
            </button>
            <button
              className="ml-2 rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground"
              onPointerDown={(e) => {
                e.preventDefault();
                gameRef.current?.keyDown("KeyQ");
              }}
            >
              Q
            </button>
          </div>
        )}

        {phase !== "playing" && <section className="grid grid-cols-2 gap-2 text-xs text-muted-foreground md:grid-cols-4">
          {[
            ["WASD", "движение"],
            ["Мышь / стрелки", "прицел и стрельба"],
            ["Пробел / Shift", "рывок с неуязвимостью"],
            ["Q", "способность класса"],
            ["Esc / P", "пауза"],
            ["M", "звук вкл/выкл"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-md border border-border bg-card px-2 py-1">
              <span className="font-bold text-primary">{k}</span> {v}
            </div>
          ))}
        </section>}
        {phase !== "playing" && touch && <p className="text-xs text-muted-foreground">Касание: левая половина экрана — движение, правая — стрельба с автоприцелом.</p>}
        {phase !== "playing" && <p className="text-xs text-muted-foreground">
          Кооп: оба игрока в одной сети Radmin VPN — «Кооп» на главном экране, обмен кодами — и вы вдвоём в подземелье.
        </p>}
      </main>
    </div>
  );
}