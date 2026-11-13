import { BackAccessory, FaceAccessory, HeadAccessory } from './Accessories';
import { Cheek, EggCap, Eye, Mouth, RubPaw } from './Face';
import { HEAD_SCALE, scaleAround } from './palette';
import { hip, partStyle, type GrownStage, type PoseTable, type SpeciesArtProps } from './types';

/** Head position per stage – the neck grows with the dino. */
const HEAD_POS: Record<GrownStage, { x: number; y: number }> = {
  hatchling: { x: 40, y: -112 },
  toddler: { x: 40, y: -112 },
  teen: { x: 44, y: -130 },
  adult: { x: 52, y: -160 },
};

/** Neck base – pivot for lowering the neck. */
const NECK_X = 8;
const NECK_Y = -72;

const POSES: PoseTable = {
  stand: {},
  walk: {},
  sit: { body: 'translate(0px, 15px) rotate(-5deg)', legs: 'scaleY(0.45)', neck: 'rotate(-6deg)' },
  lie: { body: 'translate(0px, 22px)', legs: 'scaleY(0.14)', neck: 'rotate(56deg)', head: 'rotate(-46deg)' },
  sniff: { body: 'rotate(4deg)', neck: 'rotate(56deg)', head: 'rotate(-20deg)' },
};

/**
 * Brachiosaurus ("Langhals") in side view, facing right.
 * Local coordinates: feet on y = 0, roughly centred on x = 0.
 */
export function Brachio({ stage, pose, expression, palette: p, hat, accessories }: SpeciesArtProps) {
  const { x: hx, y: hy } = HEAD_POS[stage];
  const adult = stage === 'adult';
  const midY = (hy - 70) / 2;
  const t = POSES[pose];

  return (
    <g>
      {/* Far legs */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-b" style={hip(-37, -40)}>
          <rect x={-46} y={-42} width={17} height={40} rx={7} fill={p.dark} />
        </g>
        <g className="leg leg-a" style={hip(26, -46)}>
          <rect x={18} y={-48} width={17} height={46} rx={7} fill={p.dark} />
        </g>
      </g>

      <g className="dino-part" style={partStyle(t.body, -30, -40)}>
        <g className="body-anim" style={hip(-12, 0)}>
          <path className="tail" style={hip(-55, -52)} d="M -55 -62 C -85 -62 -110 -45 -120 -18 C -98 -34 -78 -42 -55 -45 Z" fill={p.body} />

          {/* Neck + head */}
          <g className="dino-part neck" style={partStyle(t.neck, NECK_X, NECK_Y)}>
            <path
              d={`M 0 -78 Q ${hx - 26} ${midY - 6} ${hx - 10} ${hy + 2} L ${hx + 8} ${hy + 6} Q ${hx - 2} ${midY + 22} 34 -58 Z`}
              fill={p.body}
            />
            <path d={`M ${hx - 2} ${hy + 10} Q ${hx - 10} ${midY + 18} 26 -64`} fill="none" stroke={p.belly} strokeWidth={5} strokeLinecap="round" />

            <g transform={scaleAround(hx, hy + 8, HEAD_SCALE[stage])}>
              <g className="dino-part head" style={partStyle(t.head, hx, hy + 6)}>
                <circle cx={hx + 2} cy={hy - 9} r={9} fill={p.body} />
                <ellipse cx={hx + 9} cy={hy} rx={20} ry={13} fill={p.body} />
                <ellipse cx={hx + 4} cy={hy - 15} rx={2} ry={1.5} fill={p.dark} stroke="none" />
                {adult && <path d={`M ${hx - 6} ${hy - 14} q 5 -6 12 -4`} fill="none" stroke={p.accent} strokeWidth={3} strokeLinecap="round" />}
                <Eye cx={hx + 6} cy={hy - 3} r={5.5} expression={expression} lid={p.body} />
                <Cheek cx={hx + 16} cy={hy + 3} r={4} expression={expression} />
                <Mouth x={hx + 16} y={hy + 6} w={11} expression={expression} />
                {expression === 'rub' && <RubPaw cx={hx + 2} cy={hy + 4} r={5} color={p.body} />}
                {hat && <EggCap cx={hx + 3} baseY={hy - 14} w={26} />}
                <FaceAccessory item={accessories.face} anchor={{ cx: hx + 6, cy: hy - 3, r: 5.5 }} />
                {!hat && <HeadAccessory item={accessories.head} anchor={{ cx: hx + 4, baseY: hy - 16, w: 26 }} />}
              </g>
            </g>
          </g>

          <ellipse cx={-12} cy={-58} rx={adult ? 56 : 52} ry={adult ? 36 : 33} fill={p.body} />
          <ellipse cx={-8} cy={-40} rx={36} ry={11} fill={p.belly} stroke="none" />
          <g fill={p.spot} stroke="none">
            <circle cx={-36} cy={-72} r={6} />
            <circle cx={-14} cy={-82} r={5} />
            <circle cx={-26} cy={-58} r={4} />
            {(stage === 'teen' || adult) && <circle cx={6} cy={-74} r={4.5} />}
            {adult && <circle cx={-52} cy={-56} r={4} />}
          </g>
          <BackAccessory item={accessories.back} anchor={{ x: -20, y: -86, size: 28 }} />
        </g>
      </g>

      {/* Near legs */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-a" style={hip(-28, -38)}>
          <rect x={-38} y={-40} width={21} height={40} rx={9} fill={p.body} />
          <circle cx={-22} cy={-3} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
        </g>
        <g className="leg leg-b" style={hip(34, -46)}>
          <rect x={24} y={-48} width={21} height={48} rx={9} fill={p.body} />
          <circle cx={40} cy={-3} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
        </g>
      </g>
    </g>
  );
}
