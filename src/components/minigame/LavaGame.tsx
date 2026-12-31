import { useCallback, useEffect, useRef, useState, type JSX, type PointerEvent } from 'react';
import { t } from '../../i18n';
import {
  canPour, generateLevel, hasMoves, isSolved, isTubeDone, levelScore, pour, pourAmount, TUBE_CAPACITY, type Tube,
} from '../../domain/lavaSort';
import { drawPopups, GameShell, INK, prefersReducedMotion, useCanvasGame, useLatest, usePhase, type MinigameProps, type Popup, type RunResult } from './shared';

/* Logical playfield (portrait). */
const W = 320;
const H = 420;
const TW = 30; // tube width
const UH = 22; // height of one lava unit
const TH = TUBE_CAPACITY * UH + 14; // tube height (incl. rim)
const LIFT = 16; // selected tube rises
const BTN = { y: 372, h: 36, w: 120 };
const UNDO_X = W / 2 - BTN.w - 8;
const RESTART_X = W / 2 + 8;

/** 12 well distinguishable lava colours (index = colour id of the domain). */
const LAVA = ['#ff2a2a', '#ff8c1a', '#ffe14d', '#9be22d', '#14b85a', '#22d3ee', '#3b6cff', '#9b4dff', '#ff4fb8', '#f4f1ea', '#8b5a2b', '#3a3346'];

interface Stream { from: number; to: number; color: number; t: number }
interface World {
  level: number; par: number; tubes: Tube[]; start: Tube[]; history: Tube[][];
  selected: number | null; moves: number; undos: number; time: number;
  stream: Stream | null; shake: { tube: number; t: number } | null; done: number[]; doneT: number[];
  popups: Popup[]; solved: boolean;
}

function newWorld(level: number): World {
  const { tubes, par } = generateLevel(level);
  return {
    level, par, tubes, start: tubes.map((x) => [...x]), history: [],
    selected: null, moves: 0, undos: 0, time: 0,
    stream: null, shake: null, done: [], doneT: [], popups: [], solved: false,
  };
}

/** Tube positions: one row up to 7 tubes, otherwise two rows. */
function layout(n: number) {
  const rows = n <= 7 ? 1 : 2;
  const perRow = Math.ceil(n / rows);
  const gap = (W - perRow * TW) / (perRow + 1);
  const rowTop = rows === 1 ? [150] : [66, 222];
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / perRow);
    const inRow = row === rows - 1 ? n - row * perRow : perRow;
    // centre a shorter last row
    const offset = (W - (inRow * TW + (inRow - 1) * gap)) / 2;
    return { x: offset + (i % perRow) * (TW + gap), y: rowTop[row] };
  });
}

function tubePath(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const r = TW / 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + TH - r);
  ctx.arc(x + r, y + TH - r, r, Math.PI, 0, true);
  ctx.lineTo(x + TW, y);
}

function drawTube(ctx: CanvasRenderingContext2D, tube: Tube, x: number, y: number, time: number, glow: number, motion: boolean) {
  // glass background
  ctx.save();
  tubePath(ctx, x, y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.clip();
  // lava units, bottom → top
  tube.forEach((c, i) => {
    const uy = y + TH - (i + 1) * UH - 2;
    const g = ctx.createLinearGradient(x, 0, x + TW, 0);
    g.addColorStop(0, LAVA[c]);
    g.addColorStop(0.45, shade(LAVA[c], 0.25));
    g.addColorStop(1, shade(LAVA[c], -0.25));
    ctx.fillStyle = g;
    ctx.fillRect(x, uy, TW, UH + 1);
    // little bubbles
    if (motion) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let b = 0; b < 2; b++) {
        const p = (time * 0.6 + b * 0.5 + i * 0.37 + x * 0.01) % 1;
        ctx.beginPath(); ctx.arc(x + 8 + b * 12, uy + UH - p * UH, 1.6 + b * 0.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
  // shine
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(x + 5, y + 6, 4, TH - 22);
  ctx.restore();
  // outline
  tubePath(ctx, x, y);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = glow > 0 ? `rgba(255,210,63,${0.5 + glow * 0.5})` : 'rgba(255,255,255,0.85)';
  if (glow > 0) { ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 12 * glow; }
  ctx.stroke();
  ctx.shadowBlur = 0;
  // rim
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(x - 3, y - 3, TW + 6, 4);
}

/** Lightens (amt > 0) or darkens a #rrggbb colour. */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function drawButton(ctx: CanvasRenderingContext2D, x: number, label: string, enabled: boolean) {
  ctx.fillStyle = enabled ? '#FFF3D6' : 'rgba(255,243,214,0.4)';
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, BTN.y, BTN.w, BTN.h, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = enabled ? INK : 'rgba(43,40,54,0.5)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + BTN.w / 2, BTN.y + BTN.h / 2 + 5);
  ctx.textAlign = 'left';
}

const inBtn = (x: number, y: number, bx: number) => x >= bx && x <= bx + BTN.w && y >= BTN.y && y <= BTN.y + BTN.h;

export function LavaGame({ highScore, onGameOver, onClose, level: startLevel = 1, onLevel }: MinigameProps): JSX.Element {
  const [level, setLevel] = useState(Math.max(1, startLevel));
  const [initial] = useState(() => newWorld(Math.max(1, startLevel)));
  const world = useRef<World>(initial);
  const [phase, phaseRef, setPhase] = usePhase();
  const [result, setResult] = useState<RunResult>({ score: 0, coins: 0, record: false });
  const props = useLatest({ highScore, onGameOver, onLevel, level });
  const motion = useRef(!prefersReducedMotion()).current;

  const start = useCallback(() => {
    world.current = newWorld(props.current.level);
    setPhase('running');
  }, [props, setPhase]);

  const finish = (w: World) => {
    w.solved = true;
    const score = levelScore(w.level, w.moves, w.par, w.undos);
    setResult({
      score, coins: 0, record: score > props.current.highScore,
      detail: t('arcade.lava.detail', { level: w.level, moves: w.moves }),
    });
    props.current.onGameOver(score, 0);
    props.current.onLevel?.(w.level + 1);
    setLevel(w.level + 1);
    // short moment to enjoy the sorted tubes before the result screen
    window.setTimeout(() => setPhase('over'), motion ? 700 : 0);
  };

  const tap = (i: number) => {
    const w = world.current;
    if (w.solved) return;
    if (w.selected === null) {
      if (w.tubes[i].length && !isTubeDone(w.tubes[i])) w.selected = i;
      return;
    }
    const from = w.selected;
    w.selected = null;
    if (from === i) return;
    if (!canPour(w.tubes, from, i) || !pourAmount(w.tubes, from, i)) {
      w.shake = { tube: i, t: 0 }; // not allowed: lava only onto the same colour (or into an empty tube)
      return;
    }
    const color = w.tubes[from][w.tubes[from].length - 1];
    w.history.push(w.tubes.map((x) => [...x]));
    w.tubes = pour(w.tubes, from, i);
    w.moves++;
    w.stream = { from, to: i, color, t: 0 };
    if (isTubeDone(w.tubes[i]) && !w.done.includes(i)) {
      w.done.push(i); w.doneT.push(0);
      const pos = layout(w.tubes.length)[i];
      w.popups.push({ x: pos.x + TW / 2, y: pos.y - 8, text: '✓', t: 0, color: '#ffd23f' });
    }
    if (isSolved(w.tubes)) finish(w);
  };

  const undo = () => {
    const w = world.current;
    const prev = w.history.pop();
    if (!prev || w.solved) return;
    w.tubes = prev; w.selected = null; w.undos++; w.moves = Math.max(0, w.moves - 1);
    w.done = w.done.filter((i) => isTubeDone(w.tubes[i]));
    w.doneT = w.done.map(() => 1);
  };

  const restart = () => {
    const w = world.current;
    if (w.solved || !w.history.length) return;
    w.tubes = w.start.map((x) => [...x]); w.history = []; w.moves = 0; w.selected = null; w.done = []; w.doneT = [];
  };

  const { canvasRef, wrapRef, toLogical } = useCanvasGame(W, H, (ctx, dt) => {
    const w = world.current;
    w.time += dt;
    // volcanic background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a1f3d'); bg.addColorStop(0.7, '#4a2635'); bg.addColorStop(1, '#6b2f2a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,120,40,0.18)';
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(70, 330); ctx.lineTo(110, 340); ctx.lineTo(160, H); ctx.fill();

    ctx.fillStyle = '#FFF3D6';
    ctx.font = 'bold 13px ui-monospace, Menlo, monospace';
    ctx.fillText(t('arcade.lava.hud', { level: w.level, moves: w.moves }), 12, 24);
    ctx.textAlign = 'right';
    ctx.fillText(`HI ${String(Math.max(props.current.highScore, 0)).padStart(5, '0')}`, W - 12, 24);
    ctx.textAlign = 'left';

    const pos = layout(w.tubes.length);
    if (w.shake) { w.shake.t += dt; if (w.shake.t > 0.35) w.shake = null; }
    w.doneT = w.doneT.map((v) => Math.min(1, v + dt));
    w.tubes.forEach((tube, i) => {
      const p = pos[i];
      const lift = w.selected === i ? LIFT : 0;
      const shake = w.shake?.tube === i ? Math.sin(w.shake.t * 50) * 4 * (1 - w.shake.t / 0.35) : 0;
      const k = w.done.indexOf(i);
      const glow = k >= 0 ? (motion ? 0.6 + 0.4 * Math.sin(w.time * 3 + i) : 1) : 0;
      drawTube(ctx, tube, p.x + shake, p.y - lift, w.time, glow, motion);
      if (w.shake?.tube === i) {
        ctx.strokeStyle = `rgba(255,60,60,${1 - w.shake.t / 0.35})`; ctx.lineWidth = 3;
        tubePath(ctx, p.x + shake, p.y); ctx.stroke();
      }
    });

    // pour stream
    if (w.stream) {
      w.stream.t += dt;
      const a = pos[w.stream.from];
      const b = pos[w.stream.to];
      const k = Math.min(1, w.stream.t / 0.3);
      ctx.strokeStyle = LAVA[w.stream.color]; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.globalAlpha = 1 - Math.max(0, (w.stream.t - 0.3) / 0.15);
      ctx.beginPath();
      ctx.moveTo(a.x + TW / 2, a.y - 6);
      ctx.quadraticCurveTo((a.x + b.x) / 2 + TW / 2, Math.min(a.y, b.y) - 40, a.x + TW / 2 + (b.x - a.x) * k, a.y - 6 + (b.y - a.y) * k + (k < 1 ? 0 : 8));
      ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      if (w.stream.t > 0.45) w.stream = null;
    }
    w.popups = drawPopups(ctx, w.popups, dt);

    if (phaseRef.current === 'running' && !w.solved && !hasMoves(w.tubes)) {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t('arcade.lava.stuck'), W / 2, BTN.y - 14);
      ctx.textAlign = 'left';
    }
    drawButton(ctx, UNDO_X, `↶ ${t('arcade.lava.undo')}`, w.history.length > 0 && !w.solved);
    drawButton(ctx, RESTART_X, `⟲ ${t('arcade.lava.restart')}`, w.history.length > 0 && !w.solved);
  }, 360);

  // keyboard: Z / Backspace = undo, R = restart level
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'running') return;
      if (e.code === 'KeyZ' || e.code === 'Backspace') { e.preventDefault(); undo(); }
      else if (e.code === 'KeyR') { e.preventDefault(); restart(); }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  });

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (phaseRef.current === 'over') return;
    if (phaseRef.current === 'ready') { start(); return; }
    const { x, y } = toLogical(e.clientX, e.clientY);
    if (inBtn(x, y, UNDO_X)) return undo();
    if (inBtn(x, y, RESTART_X)) return restart();
    const w = world.current;
    // generous hit area around each tube
    const hit = layout(w.tubes.length).findIndex((p) => x >= p.x - 10 && x <= p.x + TW + 10 && y >= p.y - LIFT - 14 && y <= p.y + TH + 10);
    if (hit >= 0) tap(hit);
    else w.selected = null;
  };

  return (
    <GameShell
      title={t('minigames.lava.name')}
      phase={phase}
      howTo={t('arcade.lava.howTo')}
      readyTitle={t('arcade.lava.level', { level })}
      overTitle={t('arcade.lava.over')}
      againLabel={t('arcade.lava.next', { level })}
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
