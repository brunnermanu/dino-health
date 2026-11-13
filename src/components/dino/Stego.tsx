import { BackAccessory, FaceAccessory, HeadAccessory } from './Accessories';
import { Cheek, EggCap, Eye, Mouth, RubPaw } from './Face';
import { HEAD_SCALE, scaleAround } from './palette';
import { hip, partStyle, type GrownStage, type PoseTable, type SpeciesArtProps } from './types';

/** Height of the tallest back plate – the plates grow with the dino. */
const PLATE_SIZE: Record<GrownStage, number> = { hatchling: 10, toddler: 12, teen: 19, adult: 27 };
/** Length of the tail spikes ("thagomizer"). */
const SPIKE_LENGTH: Record<GrownStage, number> = { hatchling: 5, toddler: 7, teen: 12, adult: 17 };

const POSES: PoseTable = {
  stand: {},
  walk: {},
  sit: { body: 'translate(0px, 14px) rotate(-8deg)', legs: 'scaleY(0.45)', head: 'rotate(-8deg)' },
  lie: { body: 'translate(0px, 22px)', legs: 'scaleY(0.14)', head: 'translate(2px, 5px) rotate(12deg)' },
  sniff: { body: 'rotate(5deg)', head: 'rotate(24deg)' },
};

/** Hatchlings peek out of their shell, so their head sits higher. */
const HEAD_LIFT: Record<GrownStage, number> = { hatchling: -14, toddler: 0, teen: 0, adult: 0 };

const headTransform = (stage: GrownStage) =>
  [HEAD_LIFT[stage] ? `translate(0 ${HEAD_LIFT[stage]})` : '', scaleAround(50, -52, HEAD_SCALE[stage]) ?? ''].join(' ').trim() || undefined;

/** Body ellipse – slightly tilted so the back is highest above the hips. */
const BODY = { cx: -8, cy: -64, tilt: 8 };

/** Relative size of each plate along the back (tail → neck). */
const PLATE_PROFILE = [0.55, 0.85, 1, 0.9, 0.7, 0.45];
/** Ellipse angles (deg) where the plates sit. */
const PLATE_ANGLES = [-160, -136, -112, -88, -64, -42];

interface Plate {
  x: number;
  y: number;
  rot: number;
  h: number;
}

/** Places the back plates on the (rotated) body ellipse, pointing outwards. */
function plates(rx: number, ry: number, size: number): Plate[] {
  const tilt = (BODY.tilt * Math.PI) / 180;
  return PLATE_ANGLES.map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const ex = rx * Math.cos(a);
    const ey = ry * Math.sin(a);
    let nx = Math.cos(a) / rx;
    let ny = Math.sin(a) / ry;
    const len = Math.hypot(nx, ny);
    nx /= len;
    ny /= len;
    // Sink the plate base a little into the body.
    const bx = ex - nx * 5;
    const by = ey - ny * 5;
    const rotX = bx * Math.cos(tilt) - by * Math.sin(tilt);
    const rotY = bx * Math.sin(tilt) + by * Math.cos(tilt);
    const normalAngle = (Math.atan2(ny, nx) * 180) / Math.PI + BODY.tilt;
    return { x: BODY.cx + rotX, y: BODY.cy + rotY, rot: normalAngle + 90, h: size * PLATE_PROFILE[i] + 4 };
  });
}

/** Rounded kite pointing up from (0, 0). */
const platePath = (h: number) => {
  const w = h * 0.48;
  return `M ${-w} 0 Q ${-w * 1.05} ${-h * 0.62} 0 ${-h} Q ${w * 1.05} ${-h * 0.62} ${w} 0 Z`;
};

/**
 * Stegosaurus in side view, facing right.
 * Local coordinates: feet on y = 0, roughly centred on x = 0.
 */
export function Stego({ stage, pose, expression, palette: p, hat, accessories }: SpeciesArtProps) {
  const adult = stage === 'adult';
  const grown = stage === 'teen' || adult;
  const rx = adult ? 58 : 54;
  const ry = adult ? 38 : 35;
  const spike = SPIKE_LENGTH[stage];
  const bone = '#fff4dc';
  const t = POSES[pose];

  return (
    <g>
      {/* Far legs */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-b" style={hip(-38, -46)}>
          <rect x={-47} y={-48} width={18} height={46} rx={8} fill={p.dark} />
        </g>
        <g className="leg leg-a" style={hip(28, -36)}>
          <rect x={20} y={-38} width={16} height={36} rx={7} fill={p.dark} />
        </g>
      </g>

      <g className="dino-part" style={partStyle(t.body, 0, -30)}>
        <g className="body-anim" style={hip(-8, 0)}>
          {/* Tail with spikes */}
          <g className="tail" style={hip(-56, -66)}>
            <g fill={bone}>
              <path d={`M -112 -54 L ${-118 - spike * 0.5} ${-58 - spike} L -104 -58 Z`} />
              <path d={`M -100 -60 L ${-102 - spike * 0.35} ${-64 - spike} L -92 -63 Z`} />
              {grown && <path d={`M -114 -50 L ${-122 - spike * 0.7} ${-50 - spike * 0.45} L -116 -46 Z`} />}
            </g>
            <path d="M -50 -84 C -82 -86 -104 -72 -124 -50 C -102 -54 -80 -52 -52 -48 Z" fill={p.body} />
          </g>

          {/* Glowing back plates (behind the body) */}
          {plates(rx, ry, PLATE_SIZE[stage]).map((pl, i) => (
            <g key={i} transform={`translate(${pl.x.toFixed(1)} ${pl.y.toFixed(1)}) rotate(${pl.rot.toFixed(1)})`}>
              <path d={platePath(pl.h)} fill={p.accent} />
              <path d={platePath(pl.h * 0.55)} transform={`translate(0 ${-pl.h * 0.18})`} fill="#fff" opacity={0.4} stroke="none" />
            </g>
          ))}

          {/* Neck + head, carried low (drawn behind the body so the neck grows out of it) */}
          <g transform={headTransform(stage)}>
            <g className="dino-part head" style={partStyle(t.head, 44, -58)}>
              <path d="M 24 -80 Q 58 -78 72 -62 L 72 -36 Q 46 -32 26 -42 Z" fill={p.body} />
              <ellipse cx={79} cy={-50} rx={23} ry={18} fill={p.body} />
              <ellipse cx={96} cy={-43} rx={12} ry={10.5} fill={p.body} />
              <path d="M 87 -36 Q 97 -32 107 -39" fill="none" stroke={p.dark} strokeWidth={2.5} strokeLinecap="round" />
              <ellipse cx={103} cy={-47} rx={2} ry={1.5} fill={p.dark} stroke="none" />
              {adult && <path d="M 70 -64 q 7 -5 15 -2" fill="none" stroke={p.dark} strokeWidth={3} strokeLinecap="round" />}
              <Eye cx={80} cy={-53} r={7} expression={expression} lid={p.body} />
              <Cheek cx={91} cy={-42} r={5} expression={expression} />
              <Mouth x={89} y={-37} w={12} expression={expression} />
              {expression === 'rub' && <RubPaw cx={75} cy={-44} r={6} color={p.body} />}
              {hat && <EggCap cx={79} baseY={-65} w={32} tilt={-10} />}
              <FaceAccessory item={accessories.face} anchor={{ cx: 80, cy: -53, r: 7 }} />
              {!hat && <HeadAccessory item={accessories.head} anchor={{ cx: 79, baseY: -66, w: 30, tilt: -8 }} />}
            </g>
          </g>

          <ellipse cx={BODY.cx} cy={BODY.cy} rx={rx} ry={ry} transform={`rotate(${BODY.tilt} ${BODY.cx} ${BODY.cy})`} fill={p.body} />
          <ellipse cx={-2} cy={-38} rx={40} ry={10} transform={`rotate(${BODY.tilt} -2 -38)`} fill={p.belly} stroke="none" />
          <g fill={p.spot} stroke="none">
            <circle cx={-34} cy={-76} r={5} />
            <circle cx={-14} cy={-82} r={6} />
            <circle cx={6} cy={-74} r={4.5} />
            <circle cx={-26} cy={-58} r={3.5} />
            {adult && <circle cx={20} cy={-62} r={3.5} />}
          </g>

          <BackAccessory item={accessories.back} anchor={{ x: -16, y: -74, size: 28, tilt: 6 }} />

        </g>
      </g>

      {/* Near legs – long hind legs, short front legs */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-a" style={hip(-27, -48)}>
          <rect x={-39} y={-50} width={24} height={50} rx={10} fill={p.body} />
          <circle cx={-22} cy={-3} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
          <circle cx={-16} cy={-4} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
        </g>
        <g className="leg leg-b" style={hip(36, -36)}>
          <rect x={27} y={-38} width={19} height={38} rx={8} fill={p.body} />
          <circle cx={41} cy={-3} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
        </g>
      </g>
    </g>
  );
}
