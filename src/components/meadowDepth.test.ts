import { describe, expect, it } from 'vitest';
import { bandZ, FX_Z, MEADOW_ROWS, meadowBand, rowFeetY, rowZ } from './meadowDepth';

describe('meadow depth sorting', () => {
  it('nearer rows are painted above farther rows', () => {
    expect(rowZ(0)).toBeGreaterThan(rowZ(1));
    expect(rowZ(1)).toBeGreaterThan(rowZ(2));
  });

  it('a tree standing in front of every row hides all background dinos', () => {
    const bigTreeBase = 61; // SeasonalBackdrop: <Tree base={61} />
    for (let r = 0; r < MEADOW_ROWS.length; r++) expect(bandZ(meadowBand(bigTreeBase))).toBeGreaterThan(rowZ(r));
  });

  it('something between two rows is in front of the far row and behind the near row', () => {
    const between = (rowFeetY(0) + rowFeetY(1)) / 2;
    const z = bandZ(meadowBand(between));
    expect(z).toBeGreaterThan(rowZ(1));
    expect(z).toBeLessThan(rowZ(0));
  });

  it('something on the horizon stays behind every row, falling leaves above all', () => {
    for (let r = 0; r < MEADOW_ROWS.length; r++) {
      expect(bandZ(meadowBand(40))).toBeLessThan(rowZ(r));
      expect(FX_Z).toBeGreaterThan(rowZ(r));
    }
  });
});
