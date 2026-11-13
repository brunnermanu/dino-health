import { BackAccessory, FaceAccessory, HeadAccessory } from './Accessories';
import { Cheek, EggCap, Eye, Mouth, RubPaw } from './Face';
import { HEAD_SCALE, scaleAround } from './palette';
import { hip, isYoung, partStyle, type GrownStage, type PoseTable, type SpeciesArtProps } from './types';

/** Radius of the tail club – a tiny knob for babies, a mighty mace for adults. */
const CLUB_SIZE: Record<GrownStage, number> = { hatchling: 7, toddler: 8, teen: 12, adult: 16 };
/** Length of the shoulder / hip spikes. */
const SPIKE_LENGTH: Record<GrownStage, number> = { hatchling: 4, toddler: 5, teen: 9, adult: 13 };

/** Hatchlings peek out of their shell, so their head sits higher. */
const HEAD_LIFT: Record<GrownStage, number> = { hatchling: -18, toddler: 0, teen: 0, adult: 0 };

const headTransform = (stage: GrownStage) =>
  [HEAD_LIFT[stage] ? `translate(0 ${HEAD_LIFT[stage]})` : '', scaleAround(52, -42, HEAD_SCALE[stage]) ?? ''].join(' ').trim() || undefined;

const POSES: PoseTable = {
  stand: {},
  walk: {},
  sit: { body: 'translate(0px, 10px) rotate(-5deg)', legs: 'scaleY(0.4)', head: 'rotate(-6deg)' },
  lie: { body: 'translate(0px, 16px)', legs: 'scaleY(0.14)', head: 'translate(2px, 4px) rotate(10deg)' },
  sniff: { body: 'rotate(4deg)', head: 'rotate(20deg)' },
};

/** Osteoderm knobs on the armour: [x, y, r]. */
const KNOBS_TOP: [number, number, number][] = [
  [-46, -66, 5],
  [-26, -76, 6],
  [-4, -78, 6],
  [18, -72, 5.5],
  [36, -60, 4.5],
];
const KNOBS_LOW: [number, number, number][] = [
  [-54, -46, 4],
  [-36, -54, 4.5],
  [-14, -58, 5],
  [8, -56, 4.5],
  [28, -48, 4],
];

/**
 * Ankylosaurus in side view, facing right: a low, wide armoured tank with a
 * tail club.
 * Local coordinates: feet on y = 0, roughly centred on x = 0.
 */
export function Ankylo({ stage, pose, expression, palette: p, hat, accessories }: SpeciesArtProps) {
  const young = isYoung(stage);
  const adult = stage === 'adult';
  const club = CLUB_SIZE[stage];
  const spike = SPIKE_LENGTH[stage];
  const bone = '#fff4dc';
  const top = adult ? -86 : -82;
  const t = POSES[pose];

  return (
    <g>
      {/* Far legs */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-b" style={hip(-44, -32)}>
          <rect x={-53} y={-34} width={19} height={32} rx={8} fill={p.dark} />
        </g>
        <g className="leg leg-a" style={hip(26, -32)}>
          <rect x={17} y={-34} width={19} height={32} rx={8} fill={p.dark} />
        </g>
      </g>

      <g className="dino-part" style={partStyle(t.body, 0, -20)}>
        <g className="body-anim" style={hip(-6, 0)}>
          {/* Tail with club */}
          <g className="tail" style={hip(-56, -44)}>
            <path d="M -56 -58 C -80 -58 -100 -52 -114 -44 C -102 -34 -80 -32 -56 -34 Z" fill={p.body} />
            <ellipse cx={-112 - club * 0.6} cy={-41} rx={club} ry={club * 0.78} fill={p.dark} />
            <ellipse cx={-110 - club * 0.2} cy={-41} rx={club * 0.7} ry={club * 0.6} fill={p.dark} />
            {!young && <path d={`M ${-112 - club * 0.9} ${-41 - club * 0.5} q ${club * 0.5} ${-club * 0.25} ${club} 0`} fill="none" stroke={p.accent} strokeWidth={3} strokeLinecap="round" />}
          </g>

          {/* Side spikes (behind the armour) */}
          <g fill={bone}>
            <path d={`M 24 -76 L ${34 + spike * 0.4} ${-80 - spike} L 38 -70 Z`} />
            <path d={`M -58 -56 L ${-68 - spike} ${-60 - spike * 0.6} L -64 -44 Z`} />
            {!young && <path d={`M -62 -40 L ${-72 - spike} ${-38 - spike * 0.2} L -64 -32 Z`} />}
          </g>

          {/* Armoured dome */}
          <path
            d={`M -68 -32 C -70 ${top + 10} -36 ${top} -6 ${top} C 26 ${top} 56 ${top + 12} 54 -32 C 30 -22 -44 -22 -68 -32 Z`}
            fill={p.body}
          />
          <ellipse cx={-8} cy={-29} rx={44} ry={6} fill={p.belly} stroke="none" />
          <g fill="none" stroke={p.dark} strokeWidth={3} strokeLinecap="round">
            <path d="M -38 -74 q 6 18 4 44" />
            <path d="M -14 -82 q 4 22 2 54" />
            <path d="M 12 -80 q 2 22 -2 52" />
            {adult && <path d="M -62 -50 Q -6 -40 52 -52" />}
          </g>
          <g fill={!young ? p.accent : p.spot} strokeWidth={2}>
            {KNOBS_TOP.map(([x, y, r]) => (
              <circle key={x} cx={x} cy={y + (adult ? -4 : 0)} r={young ? r * 0.75 : r} />
            ))}
          </g>
          {!young && (
            <g fill={p.dark} stroke="none" opacity={0.55}>
              {KNOBS_LOW.map(([x, y, r]) => (
                <circle key={x} cx={x} cy={y} r={r} />
              ))}
            </g>
          )}

          <BackAccessory item={accessories.back} anchor={{ x: -12, y: -64, size: 26 }} />

          {/* Head, low and wide */}
          <g transform={headTransform(stage)}>
            <g className="dino-part head" style={partStyle(t.head, 52, -44)}>
              {!young && (
                <g fill={bone}>
                  <path d={`M 58 -56 L ${50 - spike * 0.5} ${-64 - spike * 0.6} L 68 -62 Z`} />
                  <path d={`M 58 -32 L ${50 - spike * 0.6} ${-26 + spike * 0.3} L 64 -26 Z`} />
                </g>
              )}
              <ellipse cx={74} cy={-44} rx={26} ry={19} fill={p.body} />
              <ellipse cx={93} cy={-38} rx={12} ry={11} fill={p.body} />
              <ellipse cx={101} cy={-42} rx={2} ry={1.5} fill={p.dark} stroke="none" />
              {!young && (
                <g fill={p.spot} stroke="none">
                  <circle cx={64} cy={-57} r={2.5} />
                  <circle cx={72} cy={-60} r={2.5} />
                  <circle cx={80} cy={-59} r={2.5} />
                </g>
              )}
              <Eye cx={76} cy={-47} r={8} expression={expression} lid={p.body} />
              <Cheek cx={84} cy={-36} r={5} expression={expression} />
              <Mouth x={86} y={-30} w={12} expression={expression} />
              {expression === 'rub' && <RubPaw cx={71} cy={-38} r={6.5} color={p.body} />}
              {hat && <EggCap cx={74} baseY={-62} w={34} tilt={-10} />}
              <FaceAccessory item={accessories.face} anchor={{ cx: 76, cy: -47, r: 8 }} />
              {!hat && <HeadAccessory item={accessories.head} anchor={{ cx: 74, baseY: -63, w: 32, tilt: -6 }} />}
            </g>
          </g>
        </g>
      </g>

      {/* Near legs – short and stubby */}
      <g className="dino-part" style={partStyle(t.legs, 0, 0)}>
        <g className="leg leg-a" style={hip(-27, -32)}>
          <rect x={-39} y={-34} width={24} height={34} rx={10} fill={p.body} />
          <circle cx={-22} cy={-3} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
          <circle cx={-16} cy={-4} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
        </g>
        <g className="leg leg-b" style={hip(41, -32)}>
          <rect x={29} y={-34} width={24} height={34} rx={10} fill={p.body} />
          <circle cx={46} cy={-3} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
          <circle cx={52} cy={-4} r={2.5} fill="#fffaf0" strokeWidth={1.5} />
        </g>
      </g>
    </g>
  );
}
