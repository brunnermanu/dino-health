import { useCallback, useEffect, useRef, useState, type JSX, type PointerEvent } from 'react';
import { t } from '../../i18n';
import { drawCoin, drawDino, drawHud, GameShell, INK, rand, type MinigameProps, type Phase, type RunResult } from './shared';

export type RunnerGameProps = MinigameProps;

/* Logical playfield; the canvas is scaled to fit its CSS width. */
const W = 480;
const H = 200;
const GROUND = 168;
const PX = 56; // player x
const GRAVITY = 2100;
const JUMP_V = -600;
const HOLD_GRAVITY = 0.45; // gravity factor while jump is held (rising)
const MAX_HOLD = 0.2;
/** A tap this long before landing still jumps (feels less “eaten”). */
const JUMP_BUFFER = 0.15;
const START_SPEED = 250;
const MAX_SPEED = 620;
type ObstacleKind = 'rock' | 'fern' | 'ferns' | 'bug' | 'smoke';
interface Obstacle { kind: ObstacleKind; x: number; y: number; w: number; h: number; t: number }
interface Coin { x: number; y: number; taken: boolean }
interface Cloud { x: number; y: number; s: number }
interface Pebble { x: number; y: number; w: number }

interface World {
  y: number; vy: number; onGround: boolean; holding: boolean; holdT: number; ducking: boolean; buffer: number;
  speed: number; dist: number; coins: number; runT: number;
  obstacles: Obstacle[]; coinList: Coin[]; clouds: Cloud[]; pebbles: Pebble[];
  nextObstacle: number; nextCoin: number;
}

function newWorld(): World {
  return {
    y: GROUND, vy: 0, onGround: true, holding: false, holdT: 0, ducking: false, buffer: 0,
    speed: START_SPEED, dist: 0, coins: 0, runT: 0,
    obstacles: [], coinList: [],
    clouds: Array.from({ length: 4 }, (_, i) => ({ x: i * 130 + rand(0, 60), y: rand(18, 70), s: rand(0.7, 1.2) })),
    pebbles: Array.from({ length: 18 }, () => ({ x: rand(0, W), y: rand(GROUND + 5, H - 6), w: rand(2, 5) })),
    nextObstacle: 1.1, nextCoin: 0.8,
  };
}

function makeObstacle(speed: number): Obstacle {
  const roll = Math.random();
  const airborneOk = speed > 320;
  if (airborneOk && roll < 0.2) {
    const low = Math.random() < 0.5;
    return { kind: 'bug', x: W + 20, y: GROUND - (low ? 30 : 54), w: 22, h: 14, t: 0 };
  }
  if (airborneOk && roll < 0.3) return { kind: 'smoke', x: W + 20, y: GROUND - rand(26, 44), w: 18, h: 18, t: 0 };
  if (roll < 0.55) return { kind: 'rock', x: W + 20, y: GROUND - 18, w: 24, h: 18, t: 0 };
  if (roll < 0.82) return { kind: 'fern', x: W + 20, y: GROUND - 30, w: 18, h: 30, t: 0 };
  return { kind: 'ferns', x: W + 20, y: GROUND - 26, w: 34, h: 26, t: 0 };
}

/* ---------- drawing ---------- */

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle) {
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  const { x, y, w, h } = o;
  switch (o.kind) {
    case 'rock':
      ctx.fillStyle = '#9A93A8';
      ctx.beginPath();
      ctx.moveTo(x, y + h); ctx.lineTo(x + 3, y + 6); ctx.lineTo(x + 10, y); ctx.lineTo(x + 19, y + 3); ctx.lineTo(x + w, y + h);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#C4BED0'; ctx.fillRect(x + 8, y + 4, 5, 3);
      break;
    case 'fern':
    case 'ferns': {
      const count = o.kind === 'fern' ? 1 : 2;
      for (let i = 0; i < count; i++) {
        const fx = x + i * 16 + 9;
        ctx.fillStyle = '#3E9B5A';
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(fx, y + h);
          ctx.quadraticCurveTo(fx + k * 12, y + h * 0.5, fx + k * 7, y + (k === 0 ? 0 : 8));
          ctx.quadraticCurveTo(fx + k * 2, y + h * 0.6, fx, y + h);
          ctx.fill(); ctx.stroke();
        }
      }
      break;
    }
    case 'bug': {
      const flap = Math.sin(o.t * 30) > 0;
      ctx.fillStyle = 'rgba(220,240,255,0.85)';
      ctx.fillRect(x + 6, flap ? y - 7 : y + 2, 10, 6); ctx.strokeRect(x + 6, flap ? y - 7 : y + 2, 10, 6);
      ctx.fillStyle = '#7A4FB5';
      ctx.fillRect(x, y + 3, w, 8); ctx.strokeRect(x, y + 3, w, 8);
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 2, y + 4, 3, 3);
      break;
    }
    case 'smoke':
      ctx.fillStyle = '#6B6575';
      ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2 + Math.sin(o.t * 6) * 2, w / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F08A4B'; ctx.fillRect(x + 6, y + 6, 4, 4);
      break;
  }
  ctx.restore();
}

function drawCloud(ctx: CanvasRenderingContext2D, c: Cloud) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const s = c.s;
  ctx.fillRect(c.x, c.y, 34 * s, 8 * s);
  ctx.fillRect(c.x + 8 * s, c.y - 6 * s, 16 * s, 6 * s);
}

/* ---------- component ---------- */

export function RunnerGame({ color, accent, highScore, onGameOver, onClose }: RunnerGameProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const world = useRef<World>(newWorld());
  const phaseRef = useRef<Phase>('ready');
  const [phase, setPhase] = useState<Phase>('ready');
  const [result, setResult] = useState<RunResult>({ score: 0, coins: 0, record: false });
  const props = useRef({ color, accent, highScore, onGameOver });
  props.current = { color, accent, highScore, onGameOver };

  const setPhaseBoth = (p: Phase) => { phaseRef.current = p; setPhase(p); };

  const start = useCallback(() => {
    world.current = newWorld();
    setPhaseBoth('running');
  }, []);

  const jumpDown = useCallback(() => {
    if (phaseRef.current === 'ready') { start(); return; }
    if (phaseRef.current !== 'running') return;
    const w = world.current;
    w.holding = true;
    if (w.onGround) { w.vy = JUMP_V; w.onGround = false; w.holdT = 0; w.ducking = false; }
    else w.buffer = JUMP_BUFFER;
  }, [start]);
  const jumpUp = useCallback(() => { world.current.holding = false; }, []);

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) jumpDown(); }
      else if (e.code === 'ArrowDown') { e.preventDefault(); if (phaseRef.current === 'running') world.current.ducking = true; }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') jumpUp();
      else if (e.code === 'ArrowDown') world.current.ducking = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [jumpDown, jumpUp]);

  // canvas sizing + game loop
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let scale = 1;

    const resize = () => {
      const cssW = Math.min(480, (wrapRef.current?.clientWidth ?? W));
      const cssH = (cssW * H) / W;
      const dpr = window.devicePixelRatio || 1;
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      scale = (cssW / W) * dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = performance.now();
    const onVisibility = () => { last = performance.now(); world.current.holding = false; };
    document.addEventListener('visibilitychange', onVisibility);

    const update = (dt: number) => {
      const w = world.current;
      w.runT += dt;
      w.speed = Math.min(MAX_SPEED, START_SPEED + w.runT * 9);
      const dx = w.speed * dt;
      w.dist += dx;

      // player physics (variable jump height while holding)
      if (!w.onGround) {
        const rising = w.vy < 0;
        const g = rising && w.holding && w.holdT < MAX_HOLD ? GRAVITY * HOLD_GRAVITY : GRAVITY * (w.ducking ? 2.2 : 1);
        if (rising && w.holding) w.holdT += dt;
        w.vy += g * dt;
        w.y += w.vy * dt;
        if (w.y >= GROUND) { w.y = GROUND; w.vy = 0; w.onGround = true; }
      }
      if (w.buffer > 0) {
        w.buffer -= dt;
        if (w.onGround) { w.buffer = 0; w.vy = JUMP_V; w.onGround = false; w.holdT = 0; w.ducking = false; }
      }

      // spawning
      w.nextObstacle -= dt;
      if (w.nextObstacle <= 0) {
        w.obstacles.push(makeObstacle(w.speed));
        const gap = rand(0.85, 1.6) * Math.max(0.6, START_SPEED / w.speed + 0.25);
        w.nextObstacle = Math.max(0.55, gap);
      }
      w.nextCoin -= dt;
      if (w.nextCoin <= 0) {
        const n = 3 + Math.floor(Math.random() * 3);
        const baseY = GROUND - rand(50, 85);
        for (let i = 0; i < n; i++) w.coinList.push({ x: W + 20 + i * 18, y: baseY - Math.sin((i / (n - 1)) * Math.PI) * 12, taken: false });
        w.nextCoin = rand(1.6, 3.2);
      }

      for (const o of w.obstacles) { o.x -= dx * (o.kind === 'bug' ? 1.12 : 1); o.t += dt; }
      w.obstacles = w.obstacles.filter((o) => o.x + o.w > -10);
      for (const c of w.coinList) c.x -= dx;
      w.coinList = w.coinList.filter((c) => c.x > -10 && !c.taken);
      for (const p of w.pebbles) { p.x -= dx; if (p.x < -6) { p.x = W + rand(0, 40); p.y = rand(GROUND + 5, H - 6); } }
      if (!reduceMotion) for (const c of w.clouds) { c.x -= dx * 0.15 * c.s; if (c.x < -50) { c.x = W + rand(0, 80); c.y = rand(18, 70); } }

      // collisions (slightly forgiving hitbox)
      const ph = w.ducking && w.onGround ? 22 : 36;
      const pw = w.ducking && w.onGround ? 40 : 28;
      const box = { x: PX - 2 + 3, y: w.y - ph + 3, w: pw - 6, h: ph - 5 };
      for (const c of w.coinList) {
        if (c.x > box.x - 6 && c.x < box.x + box.w + 6 && c.y > box.y - 6 && c.y < box.y + box.h + 6) { c.taken = true; w.coins++; }
      }
      for (const o of w.obstacles) {
        const inset = 3;
        if (box.x < o.x + o.w - inset && box.x + box.w > o.x + inset && box.y < o.y + o.h - inset && box.y + box.h > o.y + inset) {
          const score = Math.floor(w.dist / 10);
          setResult({ score, coins: w.coins, record: score > props.current.highScore });
          setPhaseBoth('over');
          props.current.onGameOver(score, w.coins);
          return;
        }
      }
    };

    const render = () => {
      const w = world.current;
      const { color: col, accent: acc, highScore: hi } = props.current;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
      sky.addColorStop(0, '#BFE6FF'); sky.addColorStop(1, '#FFF3D6');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // distant volcano
      ctx.fillStyle = '#E8CDB0';
      ctx.beginPath(); ctx.moveTo(300, GROUND); ctx.lineTo(360, GROUND - 70); ctx.lineTo(378, GROUND - 70); ctx.lineTo(440, GROUND); ctx.fill();
      for (const c of w.clouds) drawCloud(ctx, c);
      // ground
      ctx.fillStyle = '#F2D59A'; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = INK; ctx.fillRect(0, GROUND, W, 2);
      ctx.fillStyle = '#B99761';
      for (const p of w.pebbles) ctx.fillRect(p.x, p.y, p.w, 2);

      for (const c of w.coinList) drawCoin(ctx, c.x, c.y, w.runT);
      for (const o of w.obstacles) drawObstacle(ctx, o);
      const running = phaseRef.current === 'running';
      const frame = running && w.onGround ? Math.floor(w.dist / 28) % 2 : 0;
      drawDino(ctx, PX, w.y, col, acc, frame, w.ducking && w.onGround, phaseRef.current === 'over');

      drawHud(ctx, W, Math.floor(w.dist / 10), Math.max(hi, phaseRef.current === 'over' ? Math.floor(w.dist / 10) : 0), w.coins);
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!document.hidden && phaseRef.current === 'running') update(dt);
      render();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (phaseRef.current === 'over') return;
    jumpDown();
  };

  return (
    <GameShell
      title={t('minigames.runner.name')}
      phase={phase}
      howTo={t('arcade.runner.howTo')}
      overTitle={t('arcade.runner.over')}
      result={result}
      onStart={start}
      onClose={onClose}
      stageRef={wrapRef}
    >
      <canvas
        ref={canvasRef}
        className="runner-canvas"
        onPointerDown={onPointerDown}
        onPointerUp={jumpUp}
        onPointerCancel={jumpUp}
        onPointerLeave={jumpUp}
        onContextMenu={(e) => e.preventDefault()}
      />
    </GameShell>
  );
}
