/**
 * Depth sorting of the home meadow: background dinos and the seasonal
 * decoration (trees, bushes, forest …) are painted by their foot line, so a
 * dino that stands further back walks *behind* a tree instead of over it.
 *
 * Coordinates: the decoration uses a 100 × 82 viewBox (= the scene's aspect
 * ratio), y grows downwards – a larger y is nearer to the viewer.
 * The rows are the walking lanes of the background dinos (see BackgroundDinos).
 */

export const VIEW_HEIGHT = 82;

/** Rows on the meadow: feet height in % of the scene (from the bottom) and sprite width in %. 0 = near. */
export const MEADOW_ROWS = [
  { feet: 27, width: 25 },
  { feet: 32, width: 21.5 },
  { feet: 36.5, width: 18 },
] as const;

/** Foot line of a row in viewBox units. */
export const rowFeetY = (row: number) => VIEW_HEIGHT * (1 - MEADOW_ROWS[row].feet / 100);

/** Number of dino rows standing behind something whose base (foot line) lies at y. */
export const meadowBand = (baseY: number) => MEADOW_ROWS.filter((_, r) => rowFeetY(r) < baseY).length;

/** Number of decoration layers (one in front of / behind every row). */
export const MEADOW_BANDS = MEADOW_ROWS.length + 1;

/** z-index of a decoration layer – even numbers … */
export const bandZ = (band: number) => band * 2;

/** … and the dinos of a row in between (odd numbers). */
export const rowZ = (row: number) => bandZ(meadowBand(rowFeetY(row))) + 1;

/** Falling leaves / snow: in front of the whole meadow (the active dino is drawn outside of it). */
export const FX_Z = bandZ(MEADOW_BANDS);
