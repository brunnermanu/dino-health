import { Eye } from './Face';
import { INK, type DinoPalette } from './palette';

const EGG_PATH = 'M 0 -112 C 38 -112 56 -56 51 -32 C 46 -8 26 0 0 0 C -26 0 -46 -8 -51 -32 C -56 -56 -38 -112 0 -112 Z';

/** Cracks appear one after another while the cracked egg gets closer to hatching. */
const CRACKS = [
  { at: 0, d: 'M -26 -58 l 8 7 l 7 -8 l 8 7 l 7 -6 l 6 5' },
  { at: 0.35, d: 'M 12 -88 l 6 8 l -5 7 l 9 7' },
  { at: 0.7, d: 'M -34 -32 l 10 -5 l 5 8 l 10 -7 l 7 6 l 9 -6' },
];

function Spots({ color }: { color: string }) {
  return (
    <g fill={color} stroke="none" opacity={0.9}>
      <ellipse cx={-18} cy={-80} rx={9} ry={7} />
      <ellipse cx={20} cy={-62} rx={11} ry={8} />
      <ellipse cx={-24} cy={-26} rx={8} ry={6} />
      <ellipse cx={14} cy={-22} rx={6} ry={5} />
      <ellipse cx={4} cy={-98} rx={5} ry={4} />
    </g>
  );
}

interface EggProps {
  palette: DinoPalette;
  cracked: boolean;
  /** 0..1 – progress inside the cracked stage; more cracks, then peeking eyes. */
  progress: number;
}

/** Local coordinates: bottom of the egg on y = 0. */
export function Egg({ palette: p, cracked, progress }: EggProps) {
  const peeking = cracked && progress >= 0.85;
  return (
    <g>
      <path d={EGG_PATH} fill="#fffaf0" />
      <Spots color={p.body} />
      {cracked &&
        CRACKS.filter((c) => progress >= c.at).map((c) => (
          <path key={c.at} d={c.d} fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      {peeking && (
        <g>
          <path d="M -22 -62 Q 0 -74 22 -60 L 20 -46 Q 0 -54 -20 -48 Z" fill={INK} stroke="none" opacity={0.85} />
          <Eye cx={-9} cy={-55} r={4.5} expression="normal" lid={INK} />
          <Eye cx={9} cy={-55} r={4.5} expression="normal" lid={INK} />
        </g>
      )}
    </g>
  );
}

/**
 * Broken egg for the hatchling stage, drawn in viewBox coordinates.
 * `back` goes behind the dino, `front` in front of it.
 */
export function ShellBack() {
  return <ellipse cx={100} cy={150} rx={44} ry={9} fill="#e9dfc8" />;
}

export function ShellFront({ palette: p }: { palette: DinoPalette }) {
  const teeth = [52, 60, 68, 77, 86, 94, 102, 110, 118, 126, 134, 142, 148];
  const rim = teeth.map((x, i) => `L ${x} ${i % 2 ? 142 : 152}`).join(' ');
  return (
    <g>
      <path d={`M 52 150 ${rim} C 150 176 132 190 100 190 C 68 190 50 176 52 150 Z`} fill="#fffaf0" strokeLinejoin="round" />
      <g fill={p.body} stroke="none" opacity={0.85}>
        <ellipse cx={74} cy={168} rx={7} ry={5} />
        <ellipse cx={118} cy={174} rx={9} ry={6} />
        <ellipse cx={100} cy={160} rx={4} ry={3} />
      </g>
    </g>
  );
}
