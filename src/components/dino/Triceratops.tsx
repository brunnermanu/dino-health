import { BackAccessory, FaceAccessory, HeadAccessory } from './Accessories';
import { Cheek, EggCap, Eye, Mouth, RubPaw } from './Face';
import { HEAD_SCALE, scaleAround } from './palette';
import { hip, partStyle, type GrownStage, type PoseTable, type SpeciesArtProps } from './types';

const HORN_LENGTH: Record<GrownStage, number> = { hatchling: 5, toddler: 7, teen: 18, adult: 30 };
const FRILL_RADIUS: Record<GrownStage, number> = { hatchling: 20, toddler: 22, teen: 28, adult: 34 };

const POSES: PoseTable = {
  stand: {},
  walk: {},
  sit: { body: 'translate(0px, 14px) rotate(-5deg)', legs: 'scaleY(0.45)', head: 'rotate(-6deg)' },
  lie: { body: 'translate(0px, 20px)', legs: 'scaleY(0.14)', head: 'translate(2px, 6px) rotate(14deg)' },
  sniff: { body: 'rotate(5deg)', head: 'rotate(26deg)' },
};

/** Circle with outward bumps – the triceratops frill. */
function scallopPath(cx: number, cy: number, r: number, bumps: number): string {
  const point = (i: number) => {
    const a = (2 * Math.PI * i) / bumps;
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  };
  const bump = (r * Math.sin(Math.PI / bumps) * 1.15).toFixed(1);
  let d = `M ${point(0)}`;
  for (let i = 1; i <= bumps; i++) d += ` A ${bump} ${bump} 0 0 1 ${point(i)}`;
  return `${d} Z`;
}

/**
 * Triceratops in side view, facing right.
 * Local coordinates: feet on y = 0, roughly centred on x = 0.
 */
export function Triceratops({ stage, pose, expression, palette: p, hat, accessories }: SpeciesArtProps) {
  const horn = HORN_LENGTH[stage];
  const frill = FRILL_RADIUS[stage];
  const adult = stage === 'adult';
  const hornColor = '#fff4dc';
  const t = POSES[pose];

  return (
    <g>
      {/* Far legs */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-b" style={hip(-31, -40)}>
          <rect x={-40} y={-42} width={18} height={40} rx={7} fill={p.dark} />
        </g>
        <g className="leg leg-a" style={hip(31, -40)}>
          <rect x={22} y={-42} width={18} height={40} rx={7} fill={p.dark} />
        </g>
      </g>

      <g className="dino-part" style={partStyle(t.body, 0, -30)}>
        <g className="body-anim" style={hip(0, 0)}>
          <path className="tail" style={hip(-48, -48)} d="M -50 -58 C -75 -58 -95 -40 -110 -20 C -86 -30 -66 -34 -48 -38 Z" fill={p.body} />

          <ellipse cx={-5} cy={-56} rx={adult ? 62 : 58} ry={adult ? 38 : 35} fill={p.body} />
          <ellipse cx={0} cy={-36} rx={42} ry={12} fill={p.belly} stroke="none" />
          <g fill={p.spot} stroke="none">
            <circle cx={-32} cy={-72} r={6} />
            <circle cx={-10} cy={-80} r={7} />
            <circle cx={12} cy={-74} r={5} />
            <circle cx={-22} cy={-56} r={4} />
            {adult && <circle cx={-48} cy={-58} r={4} />}
          </g>

          <BackAccessory item={accessories.back} anchor={{ x: -14, y: -88, size: 28 }} />
          {/* Head with frill */}
          <g transform={scaleAround(45, -60, HEAD_SCALE[stage])}>
            <g className="dino-part head" style={partStyle(t.head, 45, -62)}>
              <path d={scallopPath(50, -76, frill, 11)} fill={p.accent} strokeLinejoin="round" />
              <circle cx={50} cy={-76} r={frill * 0.62} fill={p.belly} stroke="none" opacity={0.55} />
              {adult && (
                <g fill={p.accent} stroke="none">
                  <circle cx={38} cy={-92} r={3.5} />
                  <circle cx={52} cy={-100} r={3.5} />
                  <circle cx={64} cy={-94} r={3.5} />
                </g>
              )}

              <path d={`M 56 -74 L ${56 + horn * 0.55} ${-74 - horn} L 64 -76 Z`} fill="#e9dcc2" />
              <ellipse cx={70} cy={-58} rx={27} ry={20} fill={p.body} />
              <path d="M 88 -66 Q 106 -60 99 -44 Q 92 -48 85 -50 Z" fill={p.dark} />
              <path d={`M 64 -72 L ${64 + horn * 0.6} ${-72 - horn} L 74 -74 Z`} fill={hornColor} />
              <path d={`M 86 -70 L ${90 + horn * 0.15} ${-72 - horn * 0.4} L 94 -68 Z`} fill={hornColor} />

              <Eye cx={70} cy={-62} r={7} expression={expression} lid={p.body} />
              <Cheek cx={80} cy={-52} r={5} expression={expression} />
              <Mouth x={80} y={-47} w={12} expression={expression} />
              {expression === 'rub' && <RubPaw cx={66} cy={-54} r={6} color={p.body} />}
              {hat && <EggCap cx={68} baseY={-76} w={32} tilt={-18} />}
              <FaceAccessory item={accessories.face} anchor={{ cx: 70, cy: -62, r: 7 }} />
              {!hat && <HeadAccessory item={accessories.head} anchor={{ cx: 70, baseY: -76, w: 30, tilt: -14 }} />}
            </g>
          </g>
        </g>
      </g>

      {/* Near legs */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-a" style={hip(-19, -36)}>
          <rect x={-30} y={-38} width={22} height={38} rx={9} fill={p.body} />
          <circle cx={-14} cy={-3} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
        </g>
        <g className="leg leg-b" style={hip(41, -36)}>
          <rect x={30} y={-38} width={22} height={38} rx={9} fill={p.body} />
          <circle cx={46} cy={-3} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
        </g>
      </g>
    </g>
  );
}
