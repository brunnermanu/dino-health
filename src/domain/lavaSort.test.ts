import { describe, expect, it } from 'vitest';
import { canPour, generateLevel, hasMoves, isSolved, levelConfig, levelScore, pour, solve, TUBE_CAPACITY, type Tube } from './lavaSort';

describe('lava sort', () => {
  it('only pours onto the same colour or into an empty tube', () => {
    const tubes: Tube[] = [[0, 1], [2, 1], [0, 2], []];
    expect(canPour(tubes, 0, 1)).toBe(true); // 1 onto 1
    expect(canPour(tubes, 0, 2)).toBe(false); // 1 onto 2 – never
    expect(canPour(tubes, 2, 3)).toBe(true); // into the empty tube
    expect(canPour(tubes, 3, 0)).toBe(false); // nothing to pour
    expect(canPour([[0, 0, 0, 0], [0]], 1, 0)).toBe(false); // full
  });

  it('pours the whole top layer as far as it fits', () => {
    const next = pour([[1, 0, 0, 0], [0, 0]], 0, 1);
    expect(next).toEqual([[1, 0], [0, 0, 0, 0]]);
    expect(pour([[0, 1], [2]], 0, 1)).toEqual([[0, 1], [2]]); // not allowed → unchanged
  });

  it('detects solved states and dead ends', () => {
    expect(isSolved([[1, 1, 1, 1], [], [0, 0, 0, 0]])).toBe(true);
    expect(isSolved([[1, 1, 1], [1], [0, 0, 0, 0]])).toBe(false);
    expect(hasMoves([[0, 1, 0, 1], [1, 0, 1, 0]])).toBe(false);
    expect(solve([[0, 1], [1, 0], []].map((t) => [...t, ...t]))).not.toBeNull();
  });

  it('gets harder step by step', () => {
    expect(levelConfig(1)).toEqual({ colors: 3, empty: 2 });
    expect(levelConfig(3).colors).toBe(4);
    expect(levelConfig(15)).toEqual({ colors: 10, empty: 2 });
    expect(levelConfig(16)).toEqual({ colors: 11, empty: 2 });
    expect(levelConfig(40)).toEqual({ colors: 12, empty: 2 });
    for (let l = 2; l < 40; l++) expect(levelConfig(l).colors).toBeGreaterThanOrEqual(levelConfig(l - 1).colors);
  });

  it('generates solvable, unsorted, deterministic levels', () => {
    for (let level = 1; level <= 30; level++) {
      const { tubes, par } = generateLevel(level);
      const { colors, empty } = levelConfig(level);
      expect(tubes).toHaveLength(colors + empty);
      expect(tubes.flat()).toHaveLength(colors * TUBE_CAPACITY);
      expect(isSolved(tubes)).toBe(false);
      expect(par).toBeGreaterThan(0);
      expect(solve(tubes)).not.toBeNull();
    }
    expect(generateLevel(7)).toEqual(generateLevel(7));
  });

  it('scores higher levels higher', () => {
    expect(levelScore(5, 20, 20, 0)).toBeGreaterThan(levelScore(1, 10, 10, 0));
    expect(levelScore(1, 50, 10, 30)).toBe(50);
  });
});
