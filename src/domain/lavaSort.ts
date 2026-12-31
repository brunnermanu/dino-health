/**
 * "Lava umfüllen" – a sort puzzle: pour coloured lava between glass tubes until
 * every tube holds only one colour.
 *
 * Rules: you always pour the whole top layer of one colour (as much as fits).
 * Lava may only go into an empty tube or onto the SAME colour – never onto a
 * different one. Levels are generated deterministically from their number
 * (same level = same puzzle) and get harder step by step: more colours.
 *
 * Pure logic, no React – the canvas view lives in components/minigame/LavaGame.tsx.
 */

/** Units of lava per tube. */
export const TUBE_CAPACITY = 4;
/** Number of distinct lava colours (the view maps 0..n-1 to colours). */
export const LAVA_COLORS = 12;

/** A tube, bottom → top; each entry is a colour index. */
export type Tube = number[];

export interface LevelConfig {
  colors: number;
  empty: number;
}

/**
 * Difficulty curve: 3 colours on level 1, one more every 2 levels, then one more
 * every 3 levels up to 12 colours (level 19+). Always 2 spare tubes – with only
 * one, random puzzles are almost never solvable.
 */
export function levelConfig(level: number): LevelConfig {
  const l = Math.max(1, Math.floor(level));
  const colors = l <= 15 ? 3 + Math.floor((l - 1) / 2) : 10 + Math.floor((l - 16) / 3) + 1;
  return { colors: Math.min(LAVA_COLORS, colors), empty: 2 };
}

const top = (tube: Tube) => tube[tube.length - 1];

/** How many units of the same colour lie on top of the tube. */
export function topRun(tube: Tube): number {
  let n = 0;
  for (let i = tube.length - 1; i >= 0 && tube[i] === top(tube); i--) n++;
  return n;
}

/** Lava only goes into an empty tube or onto the same colour – and only if there is room. */
export function canPour(tubes: Tube[], from: number, to: number): boolean {
  if (from === to) return false;
  const a = tubes[from];
  const b = tubes[to];
  if (!a?.length || !b || b.length >= TUBE_CAPACITY) return false;
  return b.length === 0 || top(b) === top(a);
}

/** How many units a pour moves (0 if not allowed). */
export function pourAmount(tubes: Tube[], from: number, to: number): number {
  if (!canPour(tubes, from, to)) return 0;
  return Math.min(topRun(tubes[from]), TUBE_CAPACITY - tubes[to].length);
}

/** Returns the new tubes after a pour (unchanged copy if the pour isn't allowed). */
export function pour(tubes: Tube[], from: number, to: number): Tube[] {
  const n = pourAmount(tubes, from, to);
  const next = tubes.map((t) => [...t]);
  if (!n) return next;
  const moved = next[from].splice(next[from].length - n, n);
  next[to].push(...moved);
  return next;
}

/** Tube is full of one colour. */
export const isTubeDone = (tube: Tube) => tube.length === TUBE_CAPACITY && topRun(tube) === TUBE_CAPACITY;

/** Every tube is empty or full of one colour. */
export const isSolved = (tubes: Tube[]) => tubes.every((t) => t.length === 0 || isTubeDone(t));

/** At least one allowed pour that actually changes something. */
export function hasMoves(tubes: Tube[]): boolean {
  for (let a = 0; a < tubes.length; a++) {
    for (let b = 0; b < tubes.length; b++) {
      if (!canPour(tubes, a, b)) continue;
      // Pouring a single-colour tube into an empty one is pointless.
      if (tubes[b].length === 0 && topRun(tubes[a]) === tubes[a].length) continue;
      return true;
    }
  }
  return false;
}

const key = (tubes: Tube[]) => tubes.map((t) => t.join(',')).sort().join('|');

/**
 * Depth-first solver with a visited set. Returns the number of pours of the
 * solution it found (not necessarily optimal), or null if none was found
 * within `maxNodes` states.
 */
export function solve(tubes: Tube[], maxNodes = 60_000): number | null {
  const seen = new Set<string>();
  let nodes = 0;
  const dfs = (state: Tube[], depth: number): number | null => {
    if (isSolved(state)) return depth;
    if (++nodes > maxNodes) return null;
    const k = key(state);
    if (seen.has(k)) return null;
    seen.add(k);
    // Try pours onto the same colour first, empty tubes last (finds solutions faster).
    const moves: [number, number, number][] = [];
    for (let a = 0; a < state.length; a++) {
      if (!state[a].length || isTubeDone(state[a])) continue;
      let emptyTried = false;
      for (let b = 0; b < state.length; b++) {
        if (!canPour(state, a, b)) continue;
        if (state[b].length === 0) {
          if (emptyTried || topRun(state[a]) === state[a].length) continue; // all empty tubes are equal
          emptyTried = true;
        }
        moves.push([a, b, state[b].length === 0 ? 0 : 1 + pourAmount(state, a, b)]);
      }
    }
    moves.sort((x, y) => y[2] - x[2]);
    for (const [a, b] of moves) {
      const r = dfs(pour(state, a, b), depth + 1);
      if (r !== null) return r;
      if (nodes > maxNodes) return null;
    }
    return null;
  };
  return dfs(tubes, 0);
}

/** Small seeded PRNG (mulberry32) so a level always looks the same. */
export function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Too easy: a tube is already sorted. */
const tooEasy = (tubes: Tube[]) => tubes.some(isTubeDone);

export interface LavaLevel {
  level: number;
  tubes: Tube[];
  /** Pours of the solution the generator found (a rough "par"). */
  par: number;
}

/** Builds the (always solvable) puzzle of a level. */
export function generateLevel(level: number): LavaLevel {
  const { colors, empty } = levelConfig(level);
  const rng = seededRng(level * 7919 + 17);
  for (let attempt = 0; attempt < 200; attempt++) {
    const units = Array.from({ length: colors * TUBE_CAPACITY }, (_, i) => i % colors);
    for (let i = units.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [units[i], units[j]] = [units[j], units[i]];
    }
    const tubes: Tube[] = [];
    for (let c = 0; c < colors; c++) tubes.push(units.slice(c * TUBE_CAPACITY, (c + 1) * TUBE_CAPACITY));
    for (let e = 0; e < empty; e++) tubes.push([]);
    if (tooEasy(tubes)) continue;
    const par = solve(tubes);
    if (par !== null) return { level, tubes, par };
  }
  // Practically unreachable fallback: same colours with 2 spare tubes are always solvable.
  return generateLevel2Spare(level, colors, rng);
}

function generateLevel2Spare(level: number, colors: number, rng: () => number): LavaLevel {
  for (;;) {
    const units = Array.from({ length: colors * TUBE_CAPACITY }, (_, i) => i % colors);
    for (let i = units.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [units[i], units[j]] = [units[j], units[i]];
    }
    const tubes: Tube[] = [];
    for (let c = 0; c < colors; c++) tubes.push(units.slice(c * TUBE_CAPACITY, (c + 1) * TUBE_CAPACITY));
    tubes.push([], []);
    const par = solve(tubes, 200_000);
    if (par !== null) return { level, tubes, par };
  }
}

/** Points for a solved level: grows with the level, small bonus for few pours, minus undos. */
export function levelScore(level: number, moves: number, par: number, undos: number): number {
  const base = 100 + level * 40;
  const bonus = Math.max(0, par - moves) * 10 + Math.max(0, 10 - Math.max(0, moves - par)) * 5;
  return Math.max(50, base + bonus - undos * 10);
}
