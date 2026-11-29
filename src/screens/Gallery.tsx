import type { Activity } from '../behavior/planner';
import { DinoSprite } from '../components/dino/DinoSprite';
import { isSkin, SHOP_ITEMS } from '../domain/catalog/shop';
import { SPECIES, STAGE_LABELS } from '../domain/species';
import type { Mood, Species, Stage } from '../domain/types';

const GROWN: Stage[] = ['hatchling', 'toddler', 'teen', 'adult'];

const COLUMNS: { label: string; activity: Activity; mood: Mood }[] = [
  { label: 'Steht', activity: 'idle', mood: 'normal' },
  { label: 'Läuft', activity: 'walk', mood: 'happy' },
  { label: 'Sitzt', activity: 'sit', mood: 'normal' },
  { label: 'Schnuppert', activity: 'sniff', mood: 'normal' },
  { label: 'Augen reiben', activity: 'rub', mood: 'sleepy' },
  { label: 'Liegt (schlapp)', activity: 'lie', mood: 'tired' },
  { label: 'Schläft', activity: 'sleep', mood: 'normal' },
  { label: 'Jubelt', activity: 'celebrate', mood: 'happy' },
  { label: 'Krank', activity: 'lie', mood: 'sick' },
  { label: 'Hängematte', activity: 'relax', mood: 'relaxed' },
];

const EGGS: { label: string; stage: Stage; progress: number }[] = [
  { label: 'Ei', stage: 'egg', progress: 0 },
  { label: 'Riss', stage: 'cracked', progress: 0.1 },
  { label: 'Mehr Risse', stage: 'cracked', progress: 0.5 },
  { label: 'Kurz vorm Schlüpfen', stage: 'cracked', progress: 0.9 },
];

const cell = { width: 120, height: 120, background: '#fff', border: '1px solid #e6e8df' };
const th = { fontSize: 11, padding: 4 };

/**
 * Artwork overview of every species × stage × pose.
 * Open the app with `?gallery` (optionally `&species=trex`).
 */
export function Gallery() {
  const filter = new URLSearchParams(window.location.search).get('species') as Species | null;
  const species = SPECIES.filter((s) => !filter || s.id === filter);

  return (
    <main style={{ padding: 16, width: 'max-content' }}>
      <h1>Dino-Galerie</h1>
      {species.map((s) => (
        <section key={s.id} style={{ marginTop: 20 }}>
          <h2>{s.label}</h2>
          <table style={{ borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <th style={th}>Eier</th>
                {EGGS.map((e) => (
                  <td key={e.label} style={cell} title={e.label}>
                    <DinoSprite species={s.id} stage={e.stage} mood="normal" hatchProgress={e.progress} />
                  </td>
                ))}
              </tr>
              <tr>
                <th />
                {COLUMNS.map((c) => (
                  <th key={c.label} style={th}>{c.label}</th>
                ))}
              </tr>
              {GROWN.map((stage) => (
                <tr key={stage}>
                  <th style={{ ...th, textAlign: 'right' }}>{STAGE_LABELS[stage]}</th>
                  {COLUMNS.map((c) => (
                    <td key={c.label} style={cell}>
                      <DinoSprite species={s.id} stage={stage} mood={c.mood} activity={c.activity} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <table style={{ borderCollapse: 'collapse', marginTop: 8 }}>
            <tbody>
              <tr>
                <th style={th}>Skins</th>
                {SHOP_ITEMS.filter(isSkin)
                  .filter((skin) => skin.species === s.id)
                  .map((skin) => (
                    <td key={skin.id} style={cell} title={skin.name}>
                      <DinoSprite species={s.id} stage="adult" mood="happy" activity="walk" equipped={{ skin: skin.id }} />
                    </td>
                  ))}
              </tr>
            </tbody>
          </table>
        </section>
      ))}
    </main>
  );
}
