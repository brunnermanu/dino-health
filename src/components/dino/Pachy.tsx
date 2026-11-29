import { BackAccessory, FaceAccessory, HeadAccessory } from './Accessories';
import { Cheek, EggCap, Eye, Mouth, RubPaw } from './Face';
import { HEAD_SCALE, scaleAround } from './palette';
import { hip, isYoung, partStyle, type GrownStage, type PoseTable, type SpeciesArtProps } from './types';

/** Radius of the skull dome – the signature "helmet" grows thick and round. */
const DOME: Record<GrownStage, number> = { hatchling: 13, toddler: 15, teen: 19, adult: 23 };

const POSES: PoseTable = {
  stand: {},
  walk: {},
  sit: { body: 'translate(0px, 24px) rotate(-6deg)', legs: 'scaleY(0.38)', head: 'rotate(-7deg)' },
  lie: { body: 'translate(4px, 34px) rotate(4deg)', legs: 'scaleY(0.14)', head: 'translate(0px, 4px) rotate(18deg)' },
  sniff: { body: 'rotate(10deg)', head: 'rotate(26deg)' },
};

/** Bony knobs around the back of the dome: [x, y, r]. */
const KNOBS: [number, number, number][] = [
  [30, -146, 3.2],
  [27, -137, 3],
  [31, -128, 2.6],
  [38, -153, 2.8],
];

/**
 * Pachycephalosaurus in side view, facing right: an upright biped with a
 * thick, domed skull ringed by little bony knobs.
 * Local coordinates: feet on y = 0, roughly centred on x = 0.
 */
export function Pachy({ stage, pose, expression, palette: p, hat, accessories }: SpeciesArtProps) {
  const grown = !isYoung(stage);
  const adult = stage === 'adult';
  const d = DOME[stage];
  const t = POSES[pose];
  const domeTop = -146 - d * 0.8;

  return (
    <g>
      {/* Far leg */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-b" style={hip(20, -50)}>
          <path d="M 12 -52 L 16 -10 L 32 -10 L 30 -52 Z" fill={p.dark} />
          <ellipse cx={28} cy={-7} rx={13} ry={6} fill={p.dark} />
        </g>
      </g>

      {/* Body incl. tail and head */}
      <g className="dino-part" style={partStyle(t.body, -5, -45)}>
        <g className="body-anim" style={hip(-5, 0)}>
          <path
            className="tail"
            style={hip(-20, -74)}
            d="M -22 -96 C -58 -100 -90 -84 -114 -58 C -86 -64 -56 -62 -18 -58 Z"
            fill={p.body}
          />
          {/* Neck */}
          <path d="M 12 -104 Q 26 -128 42 -132 L 56 -118 Q 42 -106 34 -84 Z" fill={p.body} />
          <ellipse cx={2} cy={-78} rx={adult ? 47 : 44} ry={adult ? 40 : 37} transform="rotate(-28 2 -78)" fill={p.body} />
          <ellipse cx={16} cy={-68} rx={22} ry={26} transform="rotate(-28 16 -68)" fill={p.belly} stroke="none" />

          {/* Stripes across the back */}
          <g fill="none" stroke={p.spot} strokeWidth={5} strokeLinecap="round">
            <path d="M -30 -104 q 4 10 2 20" />
            <path d="M -12 -112 q 4 10 2 20" />
            {grown && <path d="M -48 -92 q 4 9 2 18" />}
            {adult && <path d="M 6 -116 q 3 8 2 16" />}
          </g>

          <BackAccessory item={accessories.back} anchor={{ x: -18, y: -96, size: 30, tilt: -22 }} />
          {/* Little arm */}
          <g className="arm" style={hip(30, -86)}>
            <ellipse cx={36} cy={-77} rx={11} ry={6} transform="rotate(58 36 -77)" fill={p.body} />
          </g>

          {/* Head with domed skull */}
          <g transform={scaleAround(46, -124, HEAD_SCALE[stage])}>
            <g className="dino-part head" style={partStyle(t.head, 44, -122)}>
              {/* Dome (behind the face, sticks out on top) */}
              <ellipse cx={46} cy={-146} rx={d} ry={d * 0.8} fill={p.accent} />
              {grown && (
                <g fill={p.belly} strokeWidth={2}>
                  {KNOBS.map(([x, y, r]) => (
                    <circle key={`${x}${y}`} cx={x - (d - DOME.adult) * 0.4} cy={y} r={adult ? r : r * 0.8} />
                  ))}
                </g>
              )}
              <ellipse cx={72} cy={-122} rx={14} ry={9.5} fill={p.belly} />
              <ellipse cx={52} cy={-130} rx={24} ry={17} fill={p.body} />
              <path
                d={`M ${46 - d * 0.55} ${-146 - d * 0.45} q ${d * 0.4} ${-d * 0.3} ${d * 0.85} ${-d * 0.2}`}
                fill="none"
                stroke="#fff"
                strokeOpacity={0.6}
                strokeWidth={3}
                strokeLinecap="round"
              />
              <ellipse cx={82} cy={-125} rx={2} ry={1.5} fill={p.dark} stroke="none" />
              <Eye cx={56} cy={-131} r={8} expression={expression} lid={p.body} />
              <Cheek cx={66} cy={-120} r={5.5} expression={expression} />
              <Mouth x={67} y={-116} w={16} expression={expression} />
              {expression === 'rub' && <RubPaw cx={52} cy={-121} r={6.5} color={p.body} />}
              {hat && <EggCap cx={46} baseY={domeTop + 3} w={34} />}
              <FaceAccessory item={accessories.face} anchor={{ cx: 56, cy: -131, r: 8 }} />
              {!hat && <HeadAccessory item={accessories.head} anchor={{ cx: 46, baseY: domeTop + 2, w: 34, tilt: -4 }} />}
            </g>
          </g>
        </g>
      </g>

      {/* Near leg */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-a" style={hip(-10, -56)}>
          <ellipse cx={-10} cy={-52} rx={adult ? 26 : 23} ry={adult ? 28 : 26} fill={p.body} />
          <path d="M -20 -32 L -22 -8 L -4 -8 L 0 -32 Z" fill={p.body} />
          <ellipse cx={-8} cy={-6} rx={17} ry={7} fill={p.body} />
          {grown && (
            <g fill="#fffaf0" strokeWidth={1.5}>
              <circle cx={4} cy={-5} r={2.5} />
              <circle cx={9} cy={-7} r={2.5} />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}
