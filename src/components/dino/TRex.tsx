import { BackAccessory, FaceAccessory, HeadAccessory } from './Accessories';
import { Cheek, EggCap, Eye, Mouth, RubPaw } from './Face';
import { HEAD_SCALE, scaleAround } from './palette';
import { hip, isYoung, partStyle, type PoseTable, type SpeciesArtProps } from './types';

/**
 * Pose transforms (local units). Sitting/lying squashes the legs towards the
 * ground and lowers the body by the same amount.
 */
const POSES: PoseTable = {
  stand: {},
  walk: {},
  sit: { body: 'translate(0px, 24px) rotate(-6deg)', legs: 'scaleY(0.38)', head: 'rotate(-7deg)' },
  lie: { body: 'translate(4px, 34px) rotate(4deg)', legs: 'scaleY(0.14)', head: 'translate(0px, 4px) rotate(18deg)' },
  sniff: { body: 'rotate(9deg)', head: 'rotate(26deg)' },
};

/**
 * T-Rex in side view, facing right.
 * Local coordinates: feet on y = 0, roughly centred on x = 0.
 */
export function TRex({ stage, pose, expression, palette: p, hat, accessories }: SpeciesArtProps) {
  const grown = !isYoung(stage);
  const adult = stage === 'adult';
  const t = POSES[pose];

  return (
    <g>
      {/* Far leg */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-b" style={hip(22, -48)}>
          <path d="M 14 -50 L 18 -10 L 34 -10 L 32 -50 Z" fill={p.dark} />
          <ellipse cx={30} cy={-7} rx={13} ry={6} fill={p.dark} />
        </g>
      </g>

      {/* Body incl. tail and head */}
      <g className="dino-part" style={partStyle(t.body, -5, -45)}>
        <g className="body-anim" style={hip(-5, 0)}>
          <path
            className="tail"
            style={hip(-15, -70)}
            d="M -18 -88 C -55 -92 -85 -70 -104 -38 C -75 -52 -45 -56 -15 -52 Z"
            fill={p.body}
          />
          <ellipse cx={34} cy={-108} rx={18} ry={24} fill={p.body} />
          <ellipse cx={5} cy={-78} rx={adult ? 50 : 46} ry={adult ? 43 : 40} transform="rotate(-25 5 -78)" fill={p.body} />
          <ellipse cx={22} cy={-70} rx={24} ry={28} transform="rotate(-25 22 -70)" fill={p.belly} stroke="none" />

          {grown && (
            <g fill="none" stroke={p.dark} strokeWidth={4} strokeLinecap="round">
              <path d="M -24 -100 q 7 8 4 18" />
              <path d="M -6 -112 q 7 8 4 18" />
              {adult && <path d="M 12 -118 q 6 7 4 16" />}
            </g>
          )}
          {adult && (
            <g fill={p.accent}>
              <path d="M -40 -92 l 4 -12 l 8 10 Z" />
              <path d="M -22 -108 l 4 -13 l 9 10 Z" />
              <path d="M -2 -120 l 4 -12 l 9 9 Z" />
            </g>
          )}

          <BackAccessory item={accessories.back} anchor={{ x: -16, y: -100, size: 30, tilt: -25 }} />
          {/* Tiny arm */}
          <ellipse className="arm" style={hip(40, -82)} cx={47} cy={-76} rx={11} ry={5} transform="rotate(40 47 -76)" fill={p.body} />

          {/* Head */}
          <g transform={scaleAround(40, -110, HEAD_SCALE[stage])}>
            <g className="dino-part head" style={partStyle(t.head, 38, -108)}>
              <ellipse cx={70} cy={-105} rx={32} ry={10} fill={p.belly} />
              <path
                d="M 22 -128 C 22 -152 50 -160 75 -155 C 98 -150 110 -139 107 -124 C 104 -112 92 -110 70 -110 L 40 -107 C 28 -107 22 -116 22 -128 Z"
                fill={p.body}
              />
              <ellipse cx={98} cy={-138} rx={2.5} ry={1.8} fill={p.dark} stroke="none" />
              {adult && (expression === 'normal' || expression === 'happy') && (
                <path d="M 49 -146 q 11 -7 22 -1" fill="none" stroke={p.dark} strokeWidth={4} strokeLinecap="round" />
              )}
              <Eye cx={60} cy={-134} r={8} expression={expression} lid={p.body} />
              <Cheek cx={78} cy={-122} r={6} expression={expression} />
              <Mouth x={70} y={-114} w={28} expression={expression} />
              {grown && (expression === 'normal' || expression === 'happy' || expression === 'joy') && (
                <g fill="#fff" strokeWidth={1.2}>
                  <path d="M 76 -113.5 l 3 5 l 3 -5.5 Z" />
                  <path d="M 86 -114 l 3 5 l 3 -5.5 Z" />
                </g>
              )}
              {expression === 'rub' && <RubPaw cx={56} cy={-124} r={7} color={p.body} />}
              {hat && <EggCap cx={62} baseY={-152} w={46} />}
              <FaceAccessory item={accessories.face} anchor={{ cx: 60, cy: -134, r: 8 }} />
              {!hat && <HeadAccessory item={accessories.head} anchor={{ cx: 62, baseY: -152, w: 44 }} />}
            </g>
          </g>
        </g>
      </g>

      {/* Near leg */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-a" style={hip(-8, -55)}>
          <ellipse cx={-8} cy={-50} rx={adult ? 27 : 24} ry={adult ? 29 : 27} fill={p.body} />
          {adult && <path d="M -24 -58 q 12 -10 26 -2" fill="none" stroke={p.dark} strokeWidth={3} strokeLinecap="round" />}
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
