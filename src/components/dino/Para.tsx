import { BackAccessory, FaceAccessory, HeadAccessory } from './Accessories';
import { Cheek, EggCap, Eye, Mouth, RubPaw } from './Face';
import { HEAD_SCALE, scaleAround } from './palette';
import { hip, isYoung, partStyle, type GrownStage, type PoseTable, type SpeciesArtProps } from './types';

/** Length of the backward head crest – the signature "trumpet" grows a lot. */
const CREST_LENGTH: Record<GrownStage, number> = { hatchling: 7, toddler: 10, teen: 28, adult: 44 };
const CREST_WIDTH: Record<GrownStage, number> = { hatchling: 10, toddler: 10, teen: 11, adult: 12 };

/** Tube pointing along +x from (0, 0), gently arched and rounded at the end. */
function crestPath(l: number, w: number): string {
  const bend = l * 0.08;
  const r = w * 0.55;
  return `M -4 ${w / 2} Q ${l / 2} ${w / 2 + bend} ${l} ${r} A ${r} ${r} 0 0 0 ${l} ${-r} Q ${l / 2} ${-w / 2 + bend} -4 ${-w / 2} Z`;
}

const POSES: PoseTable = {
  stand: {},
  walk: {},
  sit: { body: 'translate(0px, 24px) rotate(-6deg)', legs: 'scaleY(0.38)', head: 'rotate(-7deg)' },
  lie: { body: 'translate(4px, 34px) rotate(4deg)', legs: 'scaleY(0.14)', head: 'translate(0px, 4px) rotate(18deg)' },
  sniff: { body: 'rotate(10deg)', head: 'rotate(24deg)' },
};

/**
 * Parasaurolophus in side view, facing right: a duck-billed biped with a long
 * tube-shaped crest sweeping back from the head.
 * Local coordinates: feet on y = 0, roughly centred on x = 0.
 */
export function Para({ stage, pose, expression, palette: p, hat, accessories }: SpeciesArtProps) {
  const grown = !isYoung(stage);
  const adult = stage === 'adult';
  const crest = CREST_LENGTH[stage];
  const cw = CREST_WIDTH[stage];
  const t = POSES[pose];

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
            style={hip(-20, -78)}
            d="M -24 -98 C -60 -104 -94 -92 -122 -70 C -92 -74 -58 -70 -20 -62 Z"
            fill={p.body}
          />
          {/* Neck */}
          <path d="M 14 -108 Q 30 -130 46 -132 L 58 -118 Q 44 -108 36 -84 Z" fill={p.body} />
          <ellipse cx={2} cy={-78} rx={adult ? 48 : 45} ry={adult ? 37 : 35} transform="rotate(-18 2 -78)" fill={p.body} />
          <ellipse cx={16} cy={-68} rx={22} ry={25} transform="rotate(-25 16 -68)" fill={p.belly} stroke="none" />

          <g fill={p.spot} stroke="none">
            <ellipse cx={-30} cy={-98} rx={6} ry={4} transform="rotate(-10 -30 -98)" />
            <ellipse cx={-12} cy={-106} rx={6} ry={4} transform="rotate(-18 -12 -106)" />
            <ellipse cx={6} cy={-108} rx={5} ry={3.5} transform="rotate(-26 6 -108)" />
            {grown && <ellipse cx={-46} cy={-88} rx={5} ry={3.5} />}
            {adult && <ellipse cx={-62} cy={-82} rx={4.5} ry={3} />}
          </g>

          <BackAccessory item={accessories.back} anchor={{ x: -18, y: -94, size: 30, tilt: -18 }} />
          {/* Little arm hanging down */}
          <g className="arm" style={hip(30, -84)}>
            <ellipse cx={35} cy={-75} rx={11} ry={6} transform="rotate(62 35 -75)" fill={p.body} />
          </g>

          {/* Head */}
          <g transform={scaleAround(44, -120, HEAD_SCALE[stage])}>
            <g className="dino-part head" style={partStyle(t.head, 42, -118)}>
              {/* Crest sweeping back */}
              <g transform={`translate(44 -140) rotate(${adult ? 198 : 202})`}>
                <path d={crestPath(crest, cw)} fill={p.accent} />
                {grown && <path d={`M 4 ${-cw * 0.15} L ${crest - 2} ${-cw * 0.15}`} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={2.5} strokeLinecap="round" />}
              </g>
              {/* Duck bill */}
              <ellipse cx={75} cy={-120} rx={16} ry={9} fill={p.belly} />
              <ellipse cx={52} cy={-128} rx={24} ry={17} fill={p.body} />
              <ellipse cx={85} cy={-123} rx={2} ry={1.5} fill={p.dark} stroke="none" />
              {adult && (expression === 'normal' || expression === 'happy') && (
                <path d="M 42 -144 q 9 -5 19 -2" fill="none" stroke={p.dark} strokeWidth={3} strokeLinecap="round" />
              )}
              <Eye cx={54} cy={-131} r={8} expression={expression} lid={p.body} />
              <Cheek cx={65} cy={-120} r={5.5} expression={expression} />
              <Mouth x={67} y={-116} w={17} expression={expression} />
              {expression === 'rub' && <RubPaw cx={50} cy={-121} r={6.5} color={p.body} />}
              {hat && <EggCap cx={53} baseY={-143} w={34} />}
              <FaceAccessory item={accessories.face} anchor={{ cx: 54, cy: -131, r: 8 }} />
              {!hat && <HeadAccessory item={accessories.head} anchor={{ cx: 54, baseY: -144, w: 32, tilt: -8 }} />}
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
          <g fill={p.belly} strokeWidth={1.5}>
            <circle cx={2} cy={-4} r={2.5} />
            <circle cx={7} cy={-6} r={2.5} />
            {grown && <circle cx={-3} cy={-3} r={2.5} />}
          </g>
        </g>
      </g>
    </g>
  );
}
