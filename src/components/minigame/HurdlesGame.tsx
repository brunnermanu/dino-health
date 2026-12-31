import { useCallback, useEffect, useRef, useState, type JSX, type PointerEvent } from 'react';
import { t } from '../../i18n';
import {
  drawCoin, drawDino, drawHud, drawPopups, GameShell, INK, prefersReducedMotion, rand, useCanvasGame, useLatest, usePhase,
  type MinigameProps, type Popup, type RunResult,
} from './shared';

/* Logical playfield (side view). */
const W = 400;
const H = 240;
const GROUND = 200;
const PX = 60; // player x (body spans PX-8 … PX+30)
const PCX = PX + 11; // player centre
const GRAVITY = 1500;
const JUMP_V = -410; // ≈ 0.55 s airtime, apex ≈ 56 px
/** A jump tap this long before landing is kept and fires on touchdown. */
const JUMP_BUFFER = 0.15;
const DUCK_TIME = 0.55;
const LEAD = 0.26; // ideal seconds between action and obstacle centre reaching the dino
const PERFECT = 0.07;
const GOOD = 0.15;
const LIVES = 3;
const POINTS = { perfect: 10, good: 6, ok: 3 } as const;
/** One char per beat: L log, C log with coins, B branch, P pterodactyl, . rest */
const PATTERNS = ['L.L.', 'L.B.', 'B.L.', 'P.L.', 'C.', 'B.P.', 'L...P.', 'C.B.', 'P.P.L.', 'L.C.'];

type Kind = 'log' | 'branch' | 'ptero';
type Judgement = keyof typeof POINTS;
interface Obstacle { kind: Kind; x: number; y: number; w: number; h: number; judged: Judgement | null; hit: boolean; passed: boolean }
interface Coin { x: number; y: number; taken: boolean }
interface World {
  y: number; vy: number; onGround: boolean; duckT: number; duckHeld: boolean; buffer: number;
  t: number; speed: number; beatT: number; beat: number; queue: string[];
  obstacles: Obstacle[]; coinList: Coin[]; ticks: number[]; popups: Popup[];
  lives: number; invuln: number; combo: number; score: number; coins: number; shake: number; dead: boolean;
}

const newWorld = (): World => ({
  y: GROUND, vy: 0, onGround: true, duckT: 0, duckHeld: false, buffer: 0,
  t: 0, speed: 200, beatT: 1, beat: 0, queue: ['.', '.'],
  obstacles: [], coinList: [], ticks: [], popups: [],
  lives: LIVES, invuln: 0, combo: 0, score: 0, coins: 0, shake: 0, dead: false,
});

const multiplier = (combo: number) => Math.min(4, 1 + Math.floor(combo / 4));
const needsJump = (k: Kind) => k === 'log';

function spawn(w: World, ch: string) {
  const x = W + 20;
  if (ch === 'L' || ch === 'C') w.obstacles.push({ kind: 'log', x, y: GROUND - 18, w: 26, h: 18, judged: null, hit: false, passed: false });
  if (ch === 'C') for (const [dx, dy] of [[-14, 42], [13, 60], [40, 42]]) w.coinList.push({ x: x + dx, y: GROUND - dy, taken: false });
  if (ch === 'B') w.obstacles.push({ kind: 'branch', x, y: 0, w: 30, h: GROUND - 30, judged: null, hit: false, passed: false });
  if (ch === 'P') w.obstacles.push({ kind: 'ptero', x, y: GROUND - 54, w: 34, h: 24, judged: null, hit: false, passed: false });
}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle, time: number) {
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  const { x, y, w, h } = o;
  if (o.kind === 'log') {
    ctx.fillStyle = '#9C6B3E'; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#E2B47C'; ctx.beginPath(); ctx.ellipse(x + w, y + h / 2, 5, h / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + w, y + h / 2, 2, 4, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (o.kind === 'branch') {
    ctx.fillStyle = '#7A5230'; ctx.fillRect(x + w / 2 - 4, y, 8, h - 8); ctx.strokeRect(x + w / 2 - 4, y, 8, h - 8);
    ctx.fillStyle = '#3E9B5A';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.ellipse(x + (i % 2 ? w - 6 : 6), y + h - 10 - i * 22, 9, 5, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + h - 6, 13, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    const flap = Math.sin(time * 14) > 0;
    ctx.fillStyle = '#9B6BFF';
    ctx.beginPath(); ctx.moveTo(x + 8, y + 12); ctx.lineTo(x + 18, flap ? y - 6 : y + 26); ctx.lineTo(x + 26, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + 17, y + 13, 13, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F5B43C'; ctx.beginPath(); ctx.moveTo(x + 2, y + 10); ctx.lineTo(x - 8, y + 14); ctx.lineTo(x + 3, y + 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 6, y + 9, 3, 3);
  }
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, full: boolean) {
  ctx.fillStyle = full ? '#EF5B6E' : 'rgba(43,40,54,0.2)';
  ctx.beginPath();
  ctx.moveTo(x, y + 4); ctx.bezierCurveTo(x, y - 2, x - 8, y - 2, x - 8, y + 3); ctx.bezierCurveTo(x - 8, y + 8, x, y + 11, x, y + 13);
  ctx.bezierCurveTo(x, y + 11, x + 8, y + 8, x + 8, y + 3); ctx.bezierCurveTo(x + 8, y - 2, x, y - 2, x, y + 4);
  ctx.fill();
}

export function HurdlesGame({ color, accent, highScore, onGameOver, onClose }: MinigameProps): JSX.Element {
  const world = useRef<World>(newWorld());
  const [phase, phaseRef, setPhase] = usePhase();
  const [result, setResult] = useState<RunResult>({ score: 0, coins: 0, record: false });
  const props = useLatest({ color, accent, highScore, onGameOver });
  const reduceMotion = useRef(prefersReducedMotion()).current;

  const start = useCallback(() => { world.current = newWorld(); setPhase('running'); }, [setPhase]);

  /** Rates the timing against the next obstacle that needs this action. */
  const judge = (w: World, jump: boolean) => {
    const o = w.obstacles.find((ob) => !ob.passed && !ob.judged && (ob.x + ob.w / 2 - PCX) / w.speed > -0.05);
    if (!o || needsJump(o.kind) !== jump) return;
    const lead = (o.x + o.w / 2 - PCX) / w.speed;
    if (lead > 0.6) return;
    const off = Math.abs(lead - LEAD);
    o.judged = off < PERFECT ? 'perfect' : off < GOOD ? 'good' : 'ok';
  };

  const act = useCallback((action: 'jump' | 'duck') => {
    if (phaseRef.current === 'ready') { start(); return; }
    if (phaseRef.current !== 'running') return;
    const w = world.current;
    if (action === 'jump') {
      if (!w.onGround) { w.buffer = JUMP_BUFFER; return; }
      w.vy = JUMP_V; w.onGround = false; w.duckT = 0;
      judge(w, true);
    } else {
      w.duckT = DUCK_TIME;
      judge(w, false);
    }
  }, [phaseRef, start]);

  const update = (w: World, dt: number) => {
    w.t += dt;
    w.speed = Math.min(380, 200 + w.t * 2.5);
    const bpm = Math.min(140, 96 + w.t * 0.6);
    const dx = w.speed * dt;
    w.beatT -= dt;
    if (w.beatT <= 0) {
      w.beatT += 60 / bpm;
      w.beat++;
      if (w.queue.length === 0) w.queue = [...PATTERNS[Math.floor(Math.random() * PATTERNS.length)], '.', '.'];
      spawn(w, w.queue.shift()!);
      w.ticks.push(W + 20);
    }
    // player
    if (w.duckHeld) w.duckT = Math.max(w.duckT, 0.12);
    w.duckT = Math.max(0, w.duckT - dt);
    if (!w.onGround) {
      w.vy += GRAVITY * (w.duckT > 0 ? 2.5 : 1) * dt;
      w.y += w.vy * dt;
      if (w.y >= GROUND) { w.y = GROUND; w.vy = 0; w.onGround = true; }
    }
    if (w.buffer > 0) {
      w.buffer -= dt;
      if (w.onGround) { w.buffer = 0; w.vy = JUMP_V; w.onGround = false; w.duckT = 0; judge(w, true); }
    }
    w.invuln = Math.max(0, w.invuln - dt);
    for (const o of w.obstacles) o.x -= dx;
    for (const c of w.coinList) c.x -= dx;
    w.ticks = w.ticks.map((x) => x - dx).filter((x) => x > -10);

    const ducking = w.duckT > 0 && w.onGround;
    const ph = ducking ? 22 : 38;
    const box = { l: PX - 2, r: PX + (ducking ? 34 : 26), top: w.y - ph, bottom: w.y - 2 };
    for (const c of w.coinList) {
      if (!c.taken && c.x > box.l - 6 && c.x < box.r + 6 && c.y > box.top - 6 && c.y < box.bottom + 6) {
        c.taken = true; w.coins++; w.popups.push({ x: c.x, y: c.y, text: '+1', t: 0, color: '#B8860B' });
      }
    }
    w.coinList = w.coinList.filter((c) => !c.taken && c.x > -10);
    for (const o of w.obstacles) {
      if (o.hit || o.passed) continue;
      if (w.invuln <= 0 && box.l < o.x + o.w - 3 && box.r > o.x + 3 && box.top < o.y + o.h - 2 && box.bottom > o.y + 2) {
        o.hit = true; w.lives--; w.combo = 0; w.invuln = 1.2;
        if (!reduceMotion) w.shake = 0.3;
        if (w.lives <= 0) {
          w.dead = true;
          setResult({ score: w.score, coins: w.coins, record: w.score > props.current.highScore });
          setPhase('over');
          props.current.onGameOver(w.score, w.coins);
          return;
        }
      } else if (o.x + o.w < box.l) {
        o.passed = true;
        const j = o.judged ?? 'ok';
        w.combo = j === 'perfect' ? w.combo + 1 : j === 'good' ? w.combo : 0;
        const mult = multiplier(w.combo);
        w.score += POINTS[j] * mult;
        const label = j === 'ok' ? `+${POINTS[j] * mult}` : `${t(`arcade.hurdles.${j}`)} +${POINTS[j] * mult}`;
        w.popups.push({ x: PCX + 10, y: w.y - 50, text: label, t: 0, color: j === 'perfect' ? '#2F8A46' : INK });
      }
    }
    w.obstacles = w.obstacles.filter((o) => o.x + o.w > -12);
  };

  const { canvasRef, wrapRef, toLogical } = useCanvasGame(W, H, (ctx, dt) => {
    const w = world.current;
    const running = phaseRef.current === 'running';
    if (running) update(w, dt);
    ctx.save();
    if (w.shake > 0) { w.shake -= dt; ctx.translate(rand(-3, 3), rand(-3, 3)); }
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#A8E0C8'); sky.addColorStop(1, '#F6F3C8');
    ctx.fillStyle = sky; ctx.fillRect(-5, -5, W + 10, H + 10);
    ctx.fillStyle = '#8CC79A';
    const hill = reduceMotion ? 0 : (w.t * w.speed * 0.2) % 200;
    for (let i = -1; i < 4; i++) { ctx.beginPath(); ctx.ellipse(i * 200 - hill + 100, GROUND, 120, 50, 0, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = '#C9A86A'; ctx.fillRect(-5, GROUND, W + 10, H - GROUND + 5);
    ctx.fillStyle = INK; ctx.fillRect(-5, GROUND, W + 10, 2);
    ctx.fillStyle = 'rgba(43,40,54,0.35)';
    for (const x of w.ticks) ctx.fillRect(x, GROUND + 4, 3, 8);
    // timing marker: act when an obstacle's middle crosses it
    const mx = PCX + LEAD * w.speed;
    ctx.fillStyle = 'rgba(63,174,90,0.18)'; ctx.fillRect(mx - PERFECT * w.speed, GROUND + 2, PERFECT * w.speed * 2, H - GROUND);
    ctx.fillStyle = '#3FAE5A'; ctx.fillRect(mx - 1, GROUND + 2, 3, H - GROUND);

    for (const c of w.coinList) drawCoin(ctx, c.x, c.y, w.t);
    for (const o of w.obstacles) drawObstacle(ctx, o, w.t);
    const blink = w.invuln > 0 && Math.floor(w.invuln * 10) % 2 === 0;
    if (blink) ctx.globalAlpha = reduceMotion ? 0.6 : 0.25;
    const frame = running && w.onGround ? Math.floor(w.t * 9) % 2 : 0;
    drawDino(ctx, PX, w.y, props.current.color, props.current.accent, frame, w.duckT > 0 && w.onGround, w.dead);
    ctx.globalAlpha = 1;
    w.popups = drawPopups(ctx, w.popups, dt);
    ctx.restore();

    drawHud(ctx, W, w.score, Math.max(props.current.highScore, w.dead ? w.score : 0), w.coins);
    for (let i = 0; i < LIVES; i++) drawHeart(ctx, 16 + i * 20, 28, i < w.lives);
    const mult = multiplier(w.combo);
    if (mult > 1) {
      ctx.font = 'bold 14px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#2F8A46';
      ctx.fillText(t('arcade.hurdles.combo', { mult }), W / 2, 20); ctx.textAlign = 'left';
    }
  });

  // keyboard: ↑ / Space / W = jump, ↓ / S = duck (hold to stay down)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') { e.preventDefault(); if (!e.repeat) act('jump'); }
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        if (!e.repeat) act('duck');
        world.current.duckHeld = phaseRef.current === 'running';
      }
    };
    const up = (e: KeyboardEvent) => { if (e.code === 'ArrowDown' || e.code === 'KeyS') world.current.duckHeld = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [act, phaseRef]);

  // pointer: tap upper half = jump, lower half = duck (hold); swipes up / down work too
  const gesture = useRef<{ y: number; swiped: boolean } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (phaseRef.current === 'over') return;
    const wasReady = phaseRef.current === 'ready';
    const { y } = toLogical(e.clientX, e.clientY);
    act(y < H / 2 ? 'jump' : 'duck');
    if (wasReady) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    gesture.current = { y, swiped: false };
    world.current.duckHeld = y >= H / 2;
  };
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const g = gesture.current;
    if (!g || g.swiped) return;
    const dy = toLogical(e.clientX, e.clientY).y - g.y;
    if (Math.abs(dy) < 24) return;
    g.swiped = true;
    world.current.duckHeld = dy > 0;
    if (dy < 0) act('jump');
    else if (world.current.duckT <= 0 || !world.current.onGround) act('duck');
  };
  const release = () => { gesture.current = null; world.current.duckHeld = false; };

  return (
    <GameShell
      title={t('minigames.hurdles.name')}
      phase={phase}
      howTo={t('arcade.hurdles.howTo')}
      overTitle={t('arcade.hurdles.over')}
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
