import { BackAccessory, FaceAccessory, HeadAccessory } from './Accessories';
import { Cheek, EggCap, Eye, Mouth, RubPaw } from './Face';
import { HEAD_SCALE, scaleAround } from './palette';
import { hip, isYoung, partStyle, type GrownStage, type PoseTable, type SpeciesArtProps } from './types';

/** Length of the feathers on the head – fluffy tufts for babies, a proud crest for adults. */
const CREST: Record<GrownStage, number> = { hatchling: 7, toddler: 9, teen: 14, adult: 19 };

const POSES: PoseTable = {
  stand: {},
  walk: {},
  sit: { body: 'translate(0px, 22px) rotate(-5deg)', legs: 'scaleY(0.4)', head: 'rotate(-8deg)' },
  lie: { body: 'translate(4px, 32px) rotate(3deg)', legs: 'scaleY(0.14)', head: 'translate(0px, 4px) rotate(16deg)' },
  sniff: { body: 'rotate(10deg)', head: 'rotate(26deg)' },
};

/**
 * Velociraptor in side view, facing right: a slim, feathered sprinter with a
 * long stiff tail, feathered arms and the famous sickle claw.
 * Local coordinates: feet on y = 0, roughly centred on x = 0.
 */
export function Raptor({ stage, pose, expression, palette: p, hat, accessories }: SpeciesArtProps) {
  const grown = !isYoung(stage);
  const adult = stage === 'adult';
  const c = CREST[stage];
  const t = POSES[pose];

  return (
    <g>
      {/* Far leg */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-b" style={hip(18, -50)}>
          <path d="M 12 -52 L 16 -10 L 28 -10 L 28 -52 Z" fill={p.dark} />
          <ellipse cx={26} cy={-6} rx={12} ry={5.5} fill={p.dark} />
        </g>
      </g>

      {/* Body incl. tail and head */}
      <g className="dino-part" style={partStyle(t.body, -5, -45)}>
        <g className="body-anim" style={hip(-5, 0)}>
          {/* Long, stiff tail with a feather tip */}
          <g className="tail" style={hip(-20, -80)}>
            <path d="M -112 -96 q -12 4 -16 12 q 11 0 18 -2 q -9 8 -9 14 q 11 -6 16 -12 Z" fill={p.accent} />
            <path d="M -22 -98 C -58 -102 -90 -100 -116 -94 C -92 -80 -60 -72 -18 -64 Z" fill={p.body} />
            {grown && (
              <g fill="none" stroke={p.spot} strokeWidth={4} strokeLinecap="round">
                <path d="M -56 -98 l 2 10" />
                <path d="M -76 -97 l 2 9" />
                <path d="M -96 -96 l 2 7" />
              </g>
            )}
          </g>
          {/* Neck */}
          <path d="M 14 -98 Q 26 -122 44 -128 L 56 -114 Q 42 -104 36 -80 Z" fill={p.body} />
          <ellipse cx={2} cy={-76} rx={adult ? 44 : 41} ry={adult ? 31 : 30} transform="rotate(-16 2 -76)" fill={p.body} />
          <ellipse cx={16} cy={-66} rx={22} ry={19} transform="rotate(-20 16 -66)" fill={p.belly} stroke="none" />

          {/* Feathers along the back */}
          <g fill={p.accent} strokeWidth={2}>
            <path d="M -36 -94 q -6 -12 4 -16 q 2 8 6 14 Z" />
            <path d="M -16 -100 q -6 -12 4 -16 q 2 8 6 14 Z" />
            {grown && <path d="M 4 -104 q -5 -11 4 -15 q 2 7 5 13 Z" />}
          </g>

          <BackAccessory item={accessories.back} anchor={{ x: -16, y: -92, size: 28, tilt: -14 }} />
          {/* Feathered arm */}
          <g className="arm" style={hip(32, -82)}>
            <path d="M 30 -84 Q 52 -80 54 -62 Q 44 -58 32 -70 Z" fill={p.accent} strokeWidth={2.5} />
            <ellipse cx={40} cy={-74} rx={13} ry={6} transform="rotate(40 40 -74)" fill={p.body} />
            {grown && <path d="M 48 -64 l 4 5 M 44 -63 l 2 6" fill="none" strokeWidth={2} strokeLinecap="round" />}
          </g>

          {/* Head */}
          <g transform={scaleAround(46, -120, HEAD_SCALE[stage])}>
            <g className="dino-part head" style={partStyle(t.head, 44, -118)}>
              {/* Feather crest */}
              <g fill={p.accent} strokeWidth={2}>
                <path d={`M 38 -134 q ${-c * 0.7} ${-c * 0.9} ${-c * 1.1} ${-c * 0.3} q ${c * 0.5} ${c * 0.4} ${c * 1.1} ${c * 0.8} Z`} />
                <path d={`M 42 -140 q ${-c * 0.4} ${-c * 1.1} ${-c * 0.9} ${-c * 0.8} q ${c * 0.4} ${c * 0.6} ${c * 0.9} ${c * 1.1} Z`} />
              </g>
              <path
                d="M 32 -126 C 32 -144 56 -148 74 -142 C 90 -137 104 -130 104 -121 C 104 -114 94 -112 76 -112 L 46 -110 C 36 -110 32 -116 32 -126 Z"
                fill={p.body}
              />
              <ellipse cx={99} cy={-126} rx={2} ry={1.5} fill={p.dark} stroke="none" />
              {adult && (expression === 'normal' || expression === 'happy') && (
                <path d="M 48 -142 q 10 -5 20 0" fill="none" stroke={p.dark} strokeWidth={3.5} strokeLinecap="round" />
              )}
              <Eye cx={58} cy={-130} r={8} expression={expression} lid={p.body} />
              <Cheek cx={74} cy={-120} r={5.5} expression={expression} />
              <Mouth x={76} y={-114} w={24} expression={expression} />
              {grown && (expression === 'normal' || expression === 'happy' || expression === 'joy') && (
                <g fill="#fff" strokeWidth={1.2}>
                  <path d="M 84 -113.5 l 2.5 4.5 l 2.5 -5 Z" />
                  <path d="M 93 -114 l 2.5 4.5 l 2.5 -5 Z" />
                </g>
              )}
              {expression === 'rub' && <RubPaw cx={54} cy={-121} r={6.5} color={p.body} />}
              {hat && <EggCap cx={56} baseY={-144} w={36} />}
              <FaceAccessory item={accessories.face} anchor={{ cx: 58, cy: -130, r: 8 }} />
              {!hat && <HeadAccessory item={accessories.head} anchor={{ cx: 58, baseY: -145, w: 34, tilt: -4 }} />}
            </g>
          </g>
        </g>
      </g>

      {/* Near leg with sickle claw */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-a" style={hip(-10, -54)}>
          <ellipse cx={-10} cy={-50} rx={adult ? 22 : 20} ry={adult ? 26 : 24} fill={p.body} />
          <path d="M -18 -32 L -20 -8 L -6 -8 L -2 -32 Z" fill={p.body} />
          <ellipse cx={-8} cy={-5} rx={15} ry={6} fill={p.body} />
          {grown && <path d="M -4 -10 q 4 -10 10 -8 q -4 2 -6 9 Z" fill="#fffaf0" strokeWidth={1.5} />}
          {grown && <circle cx={6} cy={-4} r={2.3} fill="#fffaf0" strokeWidth={1.5} />}
        </g>
      </g>
    </g>
  );
}
