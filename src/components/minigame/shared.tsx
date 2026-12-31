/**
 * Shared bits of the dino minigames: overlay chrome (ready / game-over screens),
 * a canvas + requestAnimationFrame hook and a few drawing helpers.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type JSX, type ReactNode, type RefObject } from 'react';
import { fmt, t } from '../../i18n';
import './runner.css';

export interface MinigameProps {
  /** Body colour of the player dino (from the active dino's palette). */
  color: string;
  /** Accent colour (back spikes etc.). */
  accent: string;
  /** Best score so far (shown as HI). */
  highScore: number;
  /** Called once when a run / round ends. */
  onGameOver: (score: number, coins: number) => void;
  onClose: () => void;
  /** Level games only: level to continue with (starts at 1). */
  level?: number;
  /** Level games only: a level was solved – `next` is the level to continue with. */
  onLevel?: (next: number) => void;
}

export type Phase = 'ready' | 'running' | 'over';
export interface RunResult { score: number; coins: number; record: boolean; detail?: string }

export const INK = '#2B2836';
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

/** Always-current ref to a value (for use inside the game loop). */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useLayoutEffect(() => { ref.current = value; });
  return ref;
}

/** Phase as state (for rendering) + ref (for the loop). */
export function usePhase(): [Phase, RefObject<Phase>, (p: Phase) => void] {
  const ref = useRef<Phase>('ready');
  const [phase, setState] = useState<Phase>('ready');
  const set = useCallback((p: Phase) => { ref.current = p; setState(p); }, []);
  return [phase, ref, set];
}

/**
 * Sizes the canvas to its wrapper (keeping the logical W×H ratio, also capped by
 * the viewport height) and runs a rAF loop with delta time. The loop stops when
 * the component unmounts (overlay closed) and while the document is hidden.
 * `frame` gets a context already scaled to logical units.
 */
export function useCanvasGame(W: number, H: number, frame: (ctx: CanvasRenderingContext2D, dt: number) => void, maxWidth = W) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const frameRef = useLatest(frame);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let scale = 1;
    const resize = () => {
      const maxH = Math.max(180, window.innerHeight - 150);
      const cssW = Math.min(maxWidth, wrapRef.current?.clientWidth ?? W, (maxH * W) / H);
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
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      frameRef.current(ctx, dt);
      raf = requestAnimationFrame(loop);
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); }
    };
    raf = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [W, H, maxWidth, frameRef]);

  /** Client coordinates → logical playfield coordinates. */
  const toLogical = useCallback((clientX: number, clientY: number) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H };
  }, [W, H]);

  return { canvasRef, wrapRef, toLogical };
}

/* ---------- overlay chrome ---------- */

interface ShellProps {
  title: string;
  phase: Phase;
  /** Short "how to play" text on the ready screen. */
  howTo: string;
  overTitle: string;
  result: RunResult;
  /** Show the collected-coins line on the game-over screen. */
  showCoins?: boolean;
  /** Label of the "again" button (e.g. "Next level"). */
  againLabel?: string;
  /** Extra line on the ready screen (e.g. "Level 5"). */
  readyTitle?: string;
  onStart: () => void;
  onClose: () => void;
  stageRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

export function GameShell({ title, phase, howTo, overTitle, result, showCoins = true, againLabel, readyTitle, onStart, onClose, stageRef, children }: ShellProps): JSX.Element {
  const latest = useLatest({ phase, onStart, onClose });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape') latest.current.onClose();
      else if (e.code === 'Enter' && latest.current.phase === 'over') { e.preventDefault(); latest.current.onStart(); }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [latest]);

  return (
    <div className="runner-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="runner-panel">
        <div className="runner-header">
          <h2 className="runner-title">{title}</h2>
          <button type="button" className="runner-close" aria-label={t('arcade.shell.close')} onClick={onClose}>✕</button>
        </div>
        <div className="runner-stage" ref={stageRef}>
          {children}
          {phase === 'ready' && (
            <div className="runner-screen runner-screen--ready" aria-live="polite">
              {readyTitle && <p className="runner-big">{readyTitle}</p>}
              <p className="runner-big">{t('arcade.shell.tapToStart')}</p>
              <p className="runner-hint">{howTo}</p>
            </div>
          )}
          {phase === 'over' && (
            <div className="runner-screen" aria-live="polite">
              <p className="runner-big">{overTitle}</p>
              <p>{t('arcade.shell.score')}: <strong>{fmt(result.score)}</strong>{result.record && ` · ${t('arcade.shell.record')}`}</p>
              {showCoins && <p>{t('arcade.shell.coins')}: <strong>{fmt(result.coins)}</strong></p>}
              {result.detail && <p className="runner-hint">{result.detail}</p>}
              <div className="runner-buttons">
                <button type="button" className="runner-again" onClick={onStart} autoFocus>{againLabel ?? t('arcade.shell.again')}</button>
                <button type="button" className="runner-again runner-again--close" onClick={onClose}>{t('arcade.shell.close')}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- drawing helpers ---------- */

/** Blocky side-view dino; `footY` is the ground line, the body spans x-8 … x+30. */
export function drawDino(
  ctx: CanvasRenderingContext2D, x: number, footY: number, color: string, accent: string,
  frame: number, ducking: boolean, dead: boolean, facing: 1 | -1 = 1,
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(footY));
  if (facing < 0) { ctx.translate(22, 0); ctx.scale(-1, 1); }
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  const box = (bx: number, by: number, bw: number, bh: number, fill: string) => {
    ctx.fillStyle = fill; ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
  };
  const l1 = frame === 0 ? 0 : -3;
  const l2 = frame === 0 ? -3 : 0;
  box(4, -8 + l1, 6, 8, color);
  box(16, -8 + l2, 6, 8, color);
  if (ducking) {
    for (let i = 0; i < 4; i++) box(-2 + i * 7, -24, 5, 4, accent);
    box(-6, -20, 30, 14, color);
    box(22, -22, 16, 12, color);
    ctx.fillStyle = '#F6E7A8'; ctx.fillRect(4, -10, 16, 3);
    drawEye(ctx, 31, -18, dead);
  } else {
    for (let i = 0; i < 3; i++) box(-1 + i * 6, -33 + i * 2, 5, 5, accent);
    box(-8, -22, 8, 6, color);
    box(-2, -28, 26, 20, color);
    ctx.fillStyle = '#F6E7A8'; ctx.fillRect(10, -20, 12, 10);
    box(12, -40, 18, 15, color);
    box(22, -18, 5, 3, color);
    drawEye(ctx, 23, -35, dead);
    ctx.fillStyle = INK; ctx.fillRect(25, -29, 4, 1.5);
  }
  ctx.restore();
}

function drawEye(ctx: CanvasRenderingContext2D, x: number, y: number, dead: boolean) {
  ctx.fillStyle = INK;
  if (dead) {
    ctx.fillRect(x - 1, y - 1, 5, 1.5); ctx.fillRect(x + 1, y - 3, 1.5, 5);
  } else {
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 2, 5, 5);
    ctx.fillStyle = INK; ctx.fillRect(x + 1, y - 1, 3, 3);
  }
}

/** Spinning gold coin. */
export function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const sx = Math.abs(Math.cos(time * 4 + x * 0.05));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.max(0.25, sx), 1);
  ctx.fillStyle = '#FFD23F'; ctx.strokeStyle = '#B8860B'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFF3B0'; ctx.fillRect(-1, -3, 2, 6);
  ctx.restore();
}

/** Score + HI (top right) and an optional coin counter (top left). */
export function drawHud(ctx: CanvasRenderingContext2D, W: number, score: number, hi: number, coins?: number) {
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`HI ${String(Math.max(hi, 0)).padStart(5, '0')}  ${String(score).padStart(5, '0')}`, W - 10, 20);
  ctx.textAlign = 'left';
  if (coins !== undefined) {
    ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(16, 16, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.fillText(`× ${coins}`, 26, 20);
  }
}

/** Floating "+25" style texts. */
export interface Popup { x: number; y: number; text: string; t: number; color: string }
export function drawPopups(ctx: CanvasRenderingContext2D, popups: Popup[], dt: number): Popup[] {
  ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  for (const p of popups) {
    p.t += dt;
    ctx.globalAlpha = Math.max(0, 1 - p.t / 0.8);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y - p.t * 30);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  return popups.filter((p) => p.t < 0.8);
}
