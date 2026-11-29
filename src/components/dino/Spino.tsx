import { BackAccessory, FaceAccessory, HeadAccessory } from './Accessories';
import { Cheek, EggCap, Eye, Mouth, RubPaw } from './Face';
import { HEAD_SCALE, scaleAround } from './palette';
import { hip, isYoung, partStyle, type GrownStage, type PoseTable, type SpeciesArtProps } from './types';

/** Height of the back sail – a little fin for babies, a huge sail for adults. */
const SAIL_HEIGHT: Record<GrownStage, number> = { hatchling: 10, toddler: 14, teen: 32, adult: 50 };

const POSES: PoseTable = {
  stand: {},
  walk: {},
  sit: { body: 'translate(0px, 24px) rotate(-6deg)', legs: 'scaleY(0.38)', head: 'rotate(-7deg)' },
  lie: { body: 'translate(4px, 34px) rotate(4deg)', legs: 'scaleY(0.14)', head: 'translate(0px, 4px) rotate(16deg)' },
  sniff: { body: 'rotate(9deg)', head: 'rotate(24deg)' },
};

/** Sail spines: [x at the base, share of the full height]. */
const RIBS: [number, number][] = [
  [-38, 0.55],
  [-24, 0.85],
  [-8, 1],
  [8, 0.9],
  [20, 0.6],
];

/**
 * Spinosaurus in side view, facing right: a biped with a big sail on its back,
 * a long crocodile-like snout and a long paddle tail.
 * Local coordinates: feet on y = 0, roughly centred on x = 0.
 */
export function Spino({ stage, pose, expression, palette: p, hat, accessories }: SpeciesArtProps) {
  const grown = !isYoung(stage);
  const adult = stage === 'adult';
  const h = SAIL_HEIGHT[stage];
  const t = POSES[pose];
  // Sail base follows the back from (-48, -86) to (30, -118).
  const baseY = (x: number) => -86 - ((x + 48) / 78) * 32;

  return (
    <g>
      {/* Far leg */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-b" style={hip(22, -48)}>
          <path d="M 14 -50 L 18 -10 L 34 -10 L 32 -50 Z" fill={p.dark} />
          <ellipse cx={30} cy={-7} rx={13} ry={6} fill={p.dark} />
        </g>
      </g>

      {/* Body incl. sail, tail and head */}
      <g className="dino-part" style={partStyle(t.body, -5, -45)}>
        <g className="body-anim" style={hip(-5, 0)}>
          <path
            className="tail"
            style={hip(-15, -70)}
            d="M -18 -90 C -58 -98 -94 -78 -118 -50 C -104 -52 -96 -48 -92 -52 C -70 -58 -45 -58 -15 -52 Z"
            fill={p.body}
          />

          {/* Sail (behind the body) */}
          <path
            d={`M -52 -82 C -46 ${-96 - h * 0.7} -26 ${-104 - h} -6 ${-110 - h} C 14 ${-114 - h * 0.95} 30 ${-116 - h * 0.6} 34 -116 Z`}
            fill={p.accent}
          />
          {grown && (
            <g fill="none" stroke={p.dark} strokeWidth={2.5} strokeLinecap="round" opacity={0.55}>
              {RIBS.map(([x, share]) => (
                <path key={x} d={`M ${x} ${baseY(x)} L ${x + 2} ${baseY(x) - h * share * 0.92}`} />
              ))}
            </g>
          )}

          <ellipse cx={34} cy={-108} rx={18} ry={24} fill={p.body} />
          <ellipse cx={5} cy={-78} rx={adult ? 50 : 46} ry={adult ? 42 : 39} transform="rotate(-25 5 -78)" fill={p.body} />
          <ellipse cx={22} cy={-70} rx={24} ry={27} transform="rotate(-25 22 -70)" fill={p.belly} stroke="none" />

          <g fill={p.spot} stroke="none">
            <ellipse cx={-28} cy={-80} rx={6} ry={4} transform="rotate(-20 -28 -80)" />
            <ellipse cx={-12} cy={-90} rx={5} ry={3.5} transform="rotate(-25 -12 -90)" />
            {grown && <ellipse cx={-48} cy={-66} rx={5} ry={3.5} transform="rotate(-10 -48 -66)" />}
            {adult && <ellipse cx={-70} cy={-62} rx={4.5} ry={3} />}
          </g>

          <BackAccessory item={accessories.back} anchor={{ x: -20, y: -92, size: 30, tilt: -25 }} />
          {/* Arm with claws */}
          <g className="arm" style={hip(40, -84)}>
            <ellipse cx={48} cy={-74} rx={13} ry={5.5} transform="rotate(48 48 -74)" fill={p.body} />
            {grown && <path d="M 54 -64 l 2 6 M 50 -63 l 0 6" fill="none" strokeWidth={2} strokeLinecap="round" />}
          </g>

          {/* Head with long snout */}
          <g transform={scaleAround(40, -112, HEAD_SCALE[stage])}>
            <g className="dino-part head" style={partStyle(t.head, 38, -110)}>
              <path
                d="M 24 -128 C 24 -150 48 -156 66 -150 C 80 -146 90 -138 110 -133 C 120 -131 120 -119 108 -117 L 44 -108 C 30 -108 24 -116 24 -128 Z"
                fill={p.body}
              />
              <path d="M 60 -112 C 78 -112 94 -114 108 -117 C 98 -110 80 -106 62 -106 Z" fill={p.belly} strokeWidth={2} />
              <ellipse cx={104} cy={-130} rx={2.2} ry={1.6} fill={p.dark} stroke="none" />
              {grown && <path d="M 40 -150 q 6 -10 14 -4" fill={p.accent} strokeWidth={2.5} />}
              {adult && (expression === 'normal' || expression === 'happy') && (
                <path d="M 46 -146 q 10 -6 20 -1" fill="none" stroke={p.dark} strokeWidth={3.5} strokeLinecap="round" />
              )}
              <Eye cx={56} cy={-134} r={8} expression={expression} lid={p.body} />
              <Cheek cx={72} cy={-122} r={5.5} expression={expression} />
              <Mouth x={74} y={-115} w={28} expression={expression} />
              {grown && (expression === 'normal' || expression === 'happy' || expression === 'joy') && (
                <g fill="#fff" strokeWidth={1.2}>
                  <path d="M 82 -115 l 2.5 4.5 l 2.5 -5 Z" />
                  <path d="M 89 -115.5 l 2.5 4.5 l 2.5 -5 Z" />
                  <path d="M 96 -116 l 2.5 4.5 l 2.5 -5 Z" />
                </g>
              )}
              {expression === 'rub' && <RubPaw cx={52} cy={-124} r={7} color={p.body} />}
              {hat && <EggCap cx={52} baseY={-150} w={42} />}
              <FaceAccessory item={accessories.face} anchor={{ cx: 56, cy: -134, r: 8 }} />
              {!hat && <HeadAccessory item={accessories.head} anchor={{ cx: 52, baseY: -151, w: 40, tilt: -4 }} />}
            </g>
          </g>
        </g>
      </g>

      {/* Near leg */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-a" style={hip(-8, -55)}>
          <ellipse cx={-8} cy={-50} rx={adult ? 27 : 24} ry={adult ? 29 : 27} fill={p.body} />
          <path d="M -18 -32 L -20 -8 L -2 -8 L 2 -32 Z" fill={p.body} />
          <ellipse cx={-6} cy={-6} rx={17} ry={7} fill={p.body} />
          {grown && (
            <g fill="#fffaf0" strokeWidth={1.5}>
              <circle cx={6} cy={-5} r={2.5} />
              <circle cx={11} cy={-7} r={2.5} />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}
