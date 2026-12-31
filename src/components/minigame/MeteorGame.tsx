import { useCallback, useEffect, useRef, useState, type JSX, type PointerEvent } from 'react';
import { t } from '../../i18n';
import {
  clamp, drawCoin, drawDino, drawHud, drawPopups, GameShell, INK, prefersReducedMotion, rand, useCanvasGame, useLatest, usePhase,
  type MinigameProps, type Popup, type RunResult,
} from './shared';

/* Logical playfield (portrait). */
const W = 300;
const H = 400;
const GROUND = 360;
const KEY_SPEED = 210;
/** Holding a finger left / right of the dino walks it that way – slow enough to stop precisely. */
const HOLD_SPEED = 190;
/** Dragging moves the dino relatively (like a trackpad), so the finger never covers it … */
const DRAG_GAIN = 1.3;
/** … capped so it can't teleport into a meteor. */
const DRAG_SPEED = 460;
/** Finger travel (logical px) that turns a hold into a drag. */
const DRAG_THRESHOLD = 6;
const DINO_HALF = 10; // hitbox half width (sprite ≈ 26 px, a little forgiving)
const BERRY_POINTS = 20;

interface Meteor { x: number; y: number; r: number; vy: number }
interface Item { kind: 'berry' | 'coin'; x: number; y: number; vy: number }
interface Spark { x: number; y: number; vx: number; vy: number; t: number }
interface World {
  x: number; dir: number; hold: number; target: number | null; facing: 1 | -1; moving: boolean;
  t: number; berries: number; coins: number; shake: number; dead: boolean;
  meteors: Meteor[]; items: Item[]; sparks: Spark[]; popups: Popup[];
  nextMeteor: number; nextBerry: number; nextCoin: number;
}

const newWorld = (): World => ({
  x: W / 2, dir: 0, hold: 0, target: null, facing: 1, moving: false,
  t: 0, berries: 0, coins: 0, shake: 0, dead: false,
  meteors: [], items: [], sparks: [], popups: [],
  nextMeteor: 0.8, nextBerry: 1.2, nextCoin: 3,
});

const scoreOf = (w: World) => Math.floor(w.t * 10) + w.berries * BERRY_POINTS;

function drawMeteor(ctx: CanvasRenderingContext2D, m: Meteor) {
  const trail = ctx.createLinearGradient(m.x, m.y - m.r * 4, m.x, m.y);
  trail.addColorStop(0, 'rgba(255,170,60,0)');
  trail.addColorStop(1, 'rgba(255,140,40,0.85)');
  ctx.fillStyle = trail;
  ctx.beginPath(); ctx.moveTo(m.x - m.r * 0.8, m.y); ctx.lineTo(m.x, m.y - m.r * 4.5); ctx.lineTo(m.x + m.r * 0.8, m.y); ctx.fill();
  ctx.fillStyle = '#6B4A3A'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F08A4B';
  ctx.fillRect(m.x - m.r * 0.4, m.y - m.r * 0.3, m.r * 0.35, m.r * 0.35);
  ctx.fillRect(m.x + m.r * 0.15, m.y + m.r * 0.15, m.r * 0.3, m.r * 0.3);
}

function drawBerry(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
  ctx.fillStyle = '#C2307A';
  for (const [dx, dy] of [[-4, 2], [4, 2], [0, -3]]) {
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#3E9B5A'; ctx.fillRect(x - 1, y - 11, 3, 5);
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 5, y, 2, 2);
}

export function MeteorGame({ color, accent, highScore, onGameOver, onClose }: MinigameProps): JSX.Element {
  const world = useRef<World>(newWorld());
  const [phase, phaseRef, setPhase] = usePhase();
  const [result, setResult] = useState<RunResult>({ score: 0, coins: 0, record: false });
  const props = useLatest({ color, accent, highScore, onGameOver });
  const reduceMotion = useRef(prefersReducedMotion()).current;

  const start = useCallback(() => { world.current = newWorld(); setPhase('running'); }, [setPhase]);

  const die = (w: World) => {
    const score = scoreOf(w);
    w.dead = true;
    if (!reduceMotion) w.shake = 0.35;
    setResult({ score, coins: w.coins, record: score > props.current.highScore });
    setPhase('over');
    props.current.onGameOver(score, w.coins);
  };

  const update = (w: World, dt: number) => {
    w.t += dt;
    // movement: keys, then drag target, then hold direction. Everything stops the moment you let go.
    const cx = w.x;
    if (w.dir !== 0) { w.x += w.dir * KEY_SPEED * dt; w.target = null; }
    else if (w.target !== null) {
      const d = w.target - w.x;
      const step = DRAG_SPEED * dt;
      w.x = Math.abs(d) <= step ? w.target : w.x + Math.sign(d) * step;
    } else if (w.hold !== 0) w.x += w.hold * HOLD_SPEED * dt;
    w.x = clamp(w.x, 18, W - 18);
    w.moving = Math.abs(w.x - cx) > 0.01;
    if (w.moving) w.facing = w.x > cx ? 1 : -1;

    // spawning – faster and denser over time
    const fall = Math.min(360, 130 + w.t * 4);
    w.nextMeteor -= dt;
    if (w.nextMeteor <= 0) {
      const n = w.t > 25 && Math.random() < 0.3 ? 2 : 1;
      for (let i = 0; i < n; i++) w.meteors.push({ x: rand(12, W - 12), y: -20 - i * 40, r: rand(8, 14), vy: fall + rand(0, 50) });
      w.nextMeteor = Math.max(0.24, 0.9 - w.t * 0.012) * rand(0.8, 1.2);
    }
    w.nextBerry -= dt;
    if (w.nextBerry <= 0) { w.items.push({ kind: 'berry', x: rand(14, W - 14), y: -12, vy: 110 + w.t * 1.5 }); w.nextBerry = rand(1.3, 2.3); }
    w.nextCoin -= dt;
    if (w.nextCoin <= 0) { w.items.push({ kind: 'coin', x: rand(14, W - 14), y: -12, vy: 120 + w.t * 1.5 }); w.nextCoin = rand(3, 5); }

    const box = { l: w.x - DINO_HALF, r: w.x + DINO_HALF, top: GROUND - 32 };
    for (const m of w.meteors) {
      m.y += m.vy * dt;
      const nx = clamp(m.x, box.l, box.r);
      const ny = clamp(m.y, box.top, GROUND);
      if ((m.x - nx) ** 2 + (m.y - ny) ** 2 < (m.r * 0.75) ** 2) { die(w); return; }
      if (m.y >= GROUND - 2) {
        for (let i = 0; i < 6; i++) w.sparks.push({ x: m.x, y: GROUND - 2, vx: rand(-90, 90), vy: rand(-160, -60), t: 0 });
      }
    }
    w.meteors = w.meteors.filter((m) => m.y < GROUND - 2);
    for (const it of w.items) {
      it.y += it.vy * dt;
      if (it.x > box.l - 8 && it.x < box.r + 8 && it.y > box.top - 6 && it.y < GROUND) {
        if (it.kind === 'berry') { w.berries++; w.popups.push({ x: it.x, y: it.y, text: `+${BERRY_POINTS}`, t: 0, color: '#C2307A' }); }
        else { w.coins++; w.popups.push({ x: it.x, y: it.y, text: '+1', t: 0, color: '#B8860B' }); }
        it.y = H + 99;
      }
    }
    w.items = w.items.filter((it) => it.y < GROUND + 6);
  };

  const { canvasRef, wrapRef, toLogical } = useCanvasGame(W, H, (ctx, dt) => {
    const w = world.current;
    if (phaseRef.current === 'running') update(w, dt);
    for (const s of w.sparks) { s.t += dt; s.x += s.vx * dt; s.vy += 500 * dt; s.y += s.vy * dt; }
    w.sparks = w.sparks.filter((s) => s.t < 0.5);

    ctx.save();
    if (w.shake > 0) { w.shake -= dt; ctx.translate(rand(-4, 4), rand(-4, 4)); }
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#5B4B8A'); sky.addColorStop(0.6, '#E58F6B'); sky.addColorStop(1, '#FFD9A0');
    ctx.fillStyle = sky; ctx.fillRect(-6, -6, W + 12, H + 12);
    ctx.fillStyle = '#7A4E5E';
    ctx.beginPath(); ctx.moveTo(40, GROUND); ctx.lineTo(120, GROUND - 90); ctx.lineTo(150, GROUND - 90); ctx.lineTo(240, GROUND); ctx.fill();
    ctx.fillStyle = '#F2D59A'; ctx.fillRect(-6, GROUND, W + 12, H - GROUND + 6);
    ctx.fillStyle = INK; ctx.fillRect(-6, GROUND, W + 12, 2);
    // warning shadows of incoming meteors
    for (const m of w.meteors) {
      const a = clamp(m.y / GROUND, 0, 1);
      ctx.fillStyle = `rgba(43,40,54,${0.15 + a * 0.35})`;
      ctx.beginPath(); ctx.ellipse(m.x, GROUND + 6, m.r * (0.5 + a * 0.7), 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (const it of w.items) {
      if (it.kind === 'berry') drawBerry(ctx, it.x, it.y);
      else drawCoin(ctx, it.x, it.y, w.t);
    }
    for (const m of w.meteors) drawMeteor(ctx, m);
    ctx.fillStyle = '#F08A4B';
    for (const s of w.sparks) ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    const frame = w.moving ? Math.floor(w.t * 10) % 2 : 0;
    drawDino(ctx, w.x - 11, GROUND, props.current.color, props.current.accent, frame, false, w.dead, w.facing);
    w.popups = drawPopups(ctx, w.popups, dt);
    ctx.restore();
    const score = scoreOf(w);
    drawHud(ctx, W, score, Math.max(props.current.highScore, w.dead ? score : 0), w.coins);
  }, 360);

  // keyboard
  useEffect(() => {
    const keys = new Set<string>();
    const sync = () => { world.current.dir = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0); };
    const name = (code: string) => (code === 'ArrowLeft' || code === 'KeyA' ? 'left' : code === 'ArrowRight' || code === 'KeyD' ? 'right' : null);
    const down = (e: KeyboardEvent) => {
      const k = name(e.code);
      if (k) { e.preventDefault(); keys.add(k); sync(); if (phaseRef.current === 'ready') start(); }
      else if (e.code === 'Space' && phaseRef.current === 'ready') { e.preventDefault(); start(); }
    };
    const up = (e: KeyboardEvent) => { const k = name(e.code); if (k) { keys.delete(k); sync(); } };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [phaseRef, start]);

  // pointer: hold left / right of the dino = walk that way; drag = move relatively (finger stays off the dino).
  // Letting go stops the dino immediately – no running on into a meteor.
  const gesture = useRef<{ startX: number; dinoX: number; dragging: boolean } | null>(null);
  const logicalX = (e: PointerEvent<HTMLCanvasElement>) => toLogical(e.clientX, e.clientY).x;
  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (phaseRef.current === 'over') return;
    if (phaseRef.current === 'ready') start();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const w = world.current;
    const x = logicalX(e);
    gesture.current = { startX: x, dinoX: w.x, dragging: false };
    w.target = null;
    w.hold = Math.abs(x - w.x) < DINO_HALF ? 0 : Math.sign(x - w.x);
  };
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const g = gesture.current;
    if (!g || phaseRef.current !== 'running') return;
    const w = world.current;
    const dx = logicalX(e) - g.startX;
    if (!g.dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      // switch to drag: continue from where the dino is right now
      g.dragging = true; g.startX += dx; g.dinoX = w.x; w.hold = 0;
      return;
    }
    w.target = clamp(g.dinoX + dx * DRAG_GAIN, 18, W - 18);
  };
  const release = () => {
    gesture.current = null;
    const w = world.current;
    w.hold = 0; w.target = null;
  };

  return (
    <GameShell
      title={t('minigames.meteor.name')}
      phase={phase}
      howTo={t('arcade.meteor.howTo', { points: BERRY_POINTS })}
      overTitle={t('arcade.meteor.over')}
      result={result}
      onStart={start}
      onClose={onClose}
      stageRef={wrapRef}
    >
      <canvas
        ref={canvasRef}
        className="runner-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(e) => e.preventDefault()}
      />
    </GameShell>
  );
}
