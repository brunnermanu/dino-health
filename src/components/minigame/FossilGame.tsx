import { useCallback, useEffect, useRef, useState, type JSX, type PointerEvent } from 'react';
import { t } from '../../i18n';
import {
  drawHud, drawPopups, GameShell, INK, prefersReducedMotion, useCanvasGame, useLatest, usePhase,
  type MinigameProps, type Popup, type RunResult,
} from './shared';

/* Logical playfield: 4×4 grid of sand tiles = 8 fossil pairs. */
const W = 320;
const H = 370;
const COLS = 4;
const TILE = 70;
const GAP = 6;
const LEFT = (W - (COLS * TILE + (COLS - 1) * GAP)) / 2;
const TOP = 56;
const PAIRS = 8;
const DIG_TIME = 0.4;
const COVER_TIME = 0.25;
const MISMATCH_TIME = 0.75;
const PAIR_POINTS = 50;
const TINTS = ['#F6D7A7', '#CDE7F0', '#E3D4F5', '#D7EFD0', '#F9D2D2', '#FFF0B3', '#D9E4F5', '#F2DCC8'];
const BONE = '#F7F1E1';

type TileState = 'sand' | 'dig' | 'open' | 'found' | 'cover';
interface Tile { kind: number; state: TileState; t: number }
interface World {
  tiles: Tile[]; picks: number[]; mismatch: number; moves: number; pairs: number;
  time: number; endT: number; cursor: number; showCursor: boolean; popups: Popup[]; done: boolean;
}

function newWorld(): World {
  const kinds = Array.from({ length: PAIRS * 2 }, (_, i) => i % PAIRS);
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  return {
    tiles: kinds.map((kind) => ({ kind, state: 'sand', t: 0 })), picks: [], mismatch: 0, moves: 0, pairs: 0,
    time: 0, endT: 0, cursor: 0, showCursor: false, popups: [], done: false,
  };
}

/** Final score: pairs + bonus for few moves (min. 8) and speed. */
function finalScore(w: World) {
  return w.pairs * PAIR_POINTS + Math.max(0, 30 - w.moves) * 30 + Math.max(0, 90 - Math.floor(w.time)) * 5;
}

const tilePos = (i: number) => ({ x: LEFT + (i % COLS) * (TILE + GAP), y: TOP + Math.floor(i / COLS) * (TILE + GAP) });

/* ---------- fossil pictures (centred at 0,0, ~50px) ---------- */

function drawFossil(ctx: CanvasRenderingContext2D, kind: number) {
  ctx.fillStyle = BONE; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  const blob = (x: number, y: number, rx: number, ry: number, rot = 0) => {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  switch (kind) {
    case 0: // bone
      ctx.rotate(-0.6);
      ctx.fillRect(-16, -5, 32, 10); ctx.strokeRect(-16, -5, 32, 10);
      blob(-18, -6, 6, 6); blob(-18, 6, 6, 6); blob(18, -6, 6, 6); blob(18, 6, 6, 6);
      ctx.fillRect(-15, -4, 30, 8);
      break;
    case 1: // dino skull
      ctx.beginPath(); ctx.moveTo(-20, -8); ctx.quadraticCurveTo(-14, -20, 6, -16); ctx.lineTo(22, -4); ctx.lineTo(20, 6); ctx.lineTo(-18, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; blob(-6, -7, 4, 4);
      ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(18, 8); ctx.lineTo(16, 16); ctx.lineTo(-12, 14); ctx.closePath(); ctx.fillStyle = BONE; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-10 + i * 6, 8); ctx.lineTo(-7 + i * 6, 13); ctx.lineTo(-4 + i * 6, 8); ctx.fill(); ctx.stroke(); }
      break;
    case 2: { // ammonite spiral
      blob(0, 0, 20, 20);
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.2) { const r = 18 - a * 1.1; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.stroke();
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 5) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); ctx.stroke(); }
      break;
    }
    case 3: // footprint
      ctx.fillStyle = '#B98A5A';
      blob(0, 8, 9, 11); blob(-12, -10, 4, 10, -0.4); blob(0, -15, 4, 10); blob(12, -10, 4, 10, 0.4);
      break;
    case 4: // tooth
      ctx.beginPath(); ctx.moveTo(-12, -18); ctx.lineTo(12, -18); ctx.quadraticCurveTo(10, 4, 2, 20); ctx.quadraticCurveTo(-6, 4, -12, -18); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(8 - i * 1.5, -10 + i * 7); ctx.lineTo(11 - i * 1.5, -8 + i * 7); ctx.stroke(); }
      break;
    case 5: // egg with crack
      ctx.fillStyle = '#E6EFD8'; blob(0, 2, 15, 20);
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-7, -5); ctx.lineTo(-2, 2); ctx.lineTo(4, -6); ctx.lineTo(9, 1); ctx.lineTo(14, -3); ctx.stroke();
      ctx.fillStyle = '#9BC27A'; blob(-5, 10, 3, 3); blob(6, 12, 2, 2);
      break;
    case 6: // fern leaf imprint
      ctx.fillStyle = '#7DB36A';
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -22); ctx.stroke();
      for (let i = 0; i < 5; i++) { const y = -16 + i * 8; const s = 12 - i; blob(-s / 1.4, y, s / 1.6, 3.5, -0.5); blob(s / 1.4, y, s / 1.6, 3.5, 0.5); }
      break;
    default: // trilobite
      ctx.fillStyle = '#C9B39A';
      blob(0, 0, 15, 21);
      ctx.beginPath(); ctx.moveTo(-5, -18); ctx.lineTo(-5, 18); ctx.moveTo(5, -18); ctx.lineTo(5, 18); ctx.stroke();
      for (let i = 0; i < 6; i++) { const y = -10 + i * 5; ctx.beginPath(); ctx.moveTo(-14, y); ctx.lineTo(14, y); ctx.stroke(); }
      ctx.fillStyle = INK; blob(-8, -14, 1.8, 1.8); blob(8, -14, 1.8, 1.8);
  }
}

function drawSand(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number, alpha: number) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#E9C27A'; ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#C99A4E';
  for (let k = 0; k < 9; k++) {
    const h = (seed * 73 + k * 37) % 97;
    ctx.fillRect(x + 6 + ((h * 7) % (TILE - 14)), y + 6 + ((h * 13) % (TILE - 14)), 3, 2);
  }
  ctx.globalAlpha = 1;
}

function drawBrush(ctx: CanvasRenderingContext2D, x: number, y: number, p: number, still: boolean) {
  const swing = still ? 0 : Math.sin(p * 28) * 12;
  ctx.save();
  ctx.translate(x + TILE / 2 + swing, y + TILE / 2 - 6);
  ctx.rotate(-0.5);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
  ctx.fillStyle = '#A0652E'; ctx.fillRect(-3, -26, 6, 22); ctx.strokeRect(-3, -26, 6, 22);
  ctx.fillStyle = '#F5D76E'; ctx.fillRect(-7, -4, 14, 10); ctx.strokeRect(-7, -4, 14, 10);
  ctx.restore();
}

export function FossilGame({ highScore, onGameOver, onClose }: MinigameProps): JSX.Element {
  const world = useRef<World>(newWorld());
  const [phase, phaseRef, setPhase] = usePhase();
  const [result, setResult] = useState<RunResult>({ score: 0, coins: 0, record: false });
  const props = useLatest({ highScore, onGameOver });
  const reduceMotion = useRef(prefersReducedMotion()).current;

  const start = useCallback(() => { world.current = newWorld(); setPhase('running'); }, [setPhase]);

  const dig = useCallback((i: number) => {
    const w = world.current;
    if (phaseRef.current !== 'running' || w.done) return;
    // tapping on while a wrong pair is shown covers it right away
    if (w.mismatch > 0) {
      for (const p of w.picks) { w.tiles[p].state = 'cover'; w.tiles[p].t = 0; }
      w.picks = []; w.mismatch = 0;
    }
    const tile = w.tiles[i];
    if (tile.state !== 'sand' || w.picks.length >= 2) return;
    tile.state = 'dig'; tile.t = 0;
    w.picks.push(i);
  }, [phaseRef]);

  const update = (w: World, dt: number) => {
    w.time += dt;
    for (const tile of w.tiles) {
      tile.t += dt;
      if (tile.state === 'dig' && tile.t >= DIG_TIME) { tile.state = 'open'; tile.t = 0; }
      if (tile.state === 'cover' && tile.t >= COVER_TIME) { tile.state = 'sand'; tile.t = 0; }
    }
    if (w.mismatch > 0) {
      w.mismatch -= dt;
      if (w.mismatch <= 0) { for (const p of w.picks) { w.tiles[p].state = 'cover'; w.tiles[p].t = 0; } w.picks = []; w.mismatch = 0; }
    } else if (w.picks.length === 2 && w.picks.every((p) => w.tiles[p].state === 'open')) {
      const [a, b] = w.picks;
      w.moves++;
      if (w.tiles[a].kind === w.tiles[b].kind) {
        for (const p of w.picks) { w.tiles[p].state = 'found'; w.tiles[p].t = 0; }
        w.pairs++;
        const pos = tilePos(b);
        w.popups.push({ x: pos.x + TILE / 2, y: pos.y + 10, text: `+${PAIR_POINTS}`, t: 0, color: '#2F8A46' });
        w.picks = [];
        if (w.pairs === PAIRS) w.done = true;
      } else w.mismatch = MISMATCH_TIME;
    }
    if (w.done) {
      w.endT += dt;
      if (w.endT > 0.7) {
        const score = finalScore(w);
        setResult({ score, coins: 0, record: score > props.current.highScore, detail: t('arcade.fossil.detail', { moves: w.moves, seconds: Math.floor(w.time) }) });
        setPhase('over');
        props.current.onGameOver(score, 0);
      }
    }
  };

  const { canvasRef, wrapRef, toLogical } = useCanvasGame(W, H, (ctx, dt) => {
    const w = world.current;
    if (phaseRef.current === 'running') update(w, dt);
    ctx.fillStyle = '#FFF3D6'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#D9B06A'; ctx.fillRect(0, TOP - 10, W, H - TOP + 10);
    ctx.fillStyle = INK;
    ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.fillText(t('arcade.fossil.hud', { moves: w.moves, seconds: Math.floor(w.time) }), 10, 20);
    ctx.fillText(`🦴 ${w.pairs}/${PAIRS}`, 10, 38);

    w.tiles.forEach((tile, i) => {
      const { x, y } = tilePos(i);
      const sandAlpha = tile.state === 'sand' ? 1 : tile.state === 'dig' ? 1 - tile.t / DIG_TIME : tile.state === 'cover' ? tile.t / COVER_TIME : 0;
      if (sandAlpha < 1) {
        ctx.fillStyle = TINTS[tile.kind]; ctx.fillRect(x, y, TILE, TILE);
        ctx.save(); ctx.translate(x + TILE / 2, y + TILE / 2); drawFossil(ctx, tile.kind); ctx.restore();
      }
      if (sandAlpha > 0) drawSand(ctx, x, y, i + 1, sandAlpha);
      ctx.lineWidth = 2;
      ctx.strokeStyle = tile.state === 'found' ? '#2F8A46' : INK;
      ctx.strokeRect(x, y, TILE, TILE);
      if (tile.state === 'dig') {
        drawBrush(ctx, x, y, tile.t, reduceMotion);
        if (!reduceMotion) {
          ctx.fillStyle = 'rgba(201,154,78,0.8)';
          for (let k = 0; k < 5; k++) ctx.fillRect(x + 10 + k * 12, y + TILE - 10 - ((tile.t * 120 + k * 9) % 40), 3, 3);
        }
      }
      if (tile.state === 'found') {
        ctx.fillStyle = '#2F8A46'; ctx.beginPath(); ctx.arc(x + TILE - 9, y + 9, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + TILE - 12, y + 9); ctx.lineTo(x + TILE - 9, y + 12); ctx.lineTo(x + TILE - 5, y + 6); ctx.stroke();
        if (tile.t < 0.4 && !reduceMotion) { ctx.strokeStyle = `rgba(255,210,63,${1 - tile.t / 0.4})`; ctx.lineWidth = 4; ctx.strokeRect(x - 3, y - 3, TILE + 6, TILE + 6); }
      }
      if (w.showCursor && i === w.cursor && phaseRef.current === 'running') {
        ctx.strokeStyle = '#4F9BF0'; ctx.lineWidth = 3; ctx.strokeRect(x - 2, y - 2, TILE + 4, TILE + 4);
      }
    });
    w.popups = drawPopups(ctx, w.popups, dt);
    const score = w.done ? finalScore(w) : w.pairs * PAIR_POINTS;
    drawHud(ctx, W, score, Math.max(props.current.highScore, phaseRef.current === 'over' ? score : 0));
  }, 340);

  // keyboard: arrows move the cursor, Space / Enter digs
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const w = world.current;
      const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS };
      if (e.code in moves) {
        e.preventDefault();
        if (phaseRef.current === 'ready') start();
        w.showCursor = true;
        const next = world.current.cursor + moves[e.code];
        if (next >= 0 && next < PAIRS * 2 && !(Math.abs(moves[e.code]) === 1 && Math.floor(next / COLS) !== Math.floor(world.current.cursor / COLS))) world.current.cursor = next;
      } else if (e.code === 'Space' || (e.code === 'Enter' && phaseRef.current !== 'over')) {
        e.preventDefault();
        if (phaseRef.current === 'ready') { start(); return; }
        w.showCursor = true;
        dig(w.cursor);
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [dig, phaseRef, start]);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (phaseRef.current === 'over') return;
    if (phaseRef.current === 'ready') start();
    const { x, y } = toLogical(e.clientX, e.clientY);
    const col = Math.floor((x - LEFT) / (TILE + GAP));
    const row = Math.floor((y - TOP) / (TILE + GAP));
    if (col < 0 || col >= COLS || row < 0 || row >= COLS) return;
    const pos = tilePos(row * COLS + col);
    if (x > pos.x + TILE || y > pos.y + TILE) return; // in the gap
    world.current.cursor = row * COLS + col;
    world.current.showCursor = false;
    dig(row * COLS + col);
  };

  return (
    <GameShell
      title={t('minigames.fossil.name')}
      phase={phase}
      howTo={t('arcade.fossil.howTo')}
      overTitle={t('arcade.fossil.over')}
      result={result}
      showCoins={false}
      onStart={start}
      onClose={onClose}
      stageRef={wrapRef}
    >
      <canvas ref={canvasRef} className="runner-canvas" onPointerDown={onPointerDown} onContextMenu={(e) => e.preventDefault()} />
    </GameShell>
  );
}
