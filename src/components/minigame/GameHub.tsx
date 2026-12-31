import { useEffect, useState, type ComponentType, type JSX } from 'react';
import { minigameDescription, minigameName, minigameViews, requirementText, type MinigameId } from '../../domain/catalog/minigames';
import { MINIGAME } from '../../domain/rules';
import type { AppData } from '../../domain/types';
import { fmt, t } from '../../i18n';
import { FossilGame } from './FossilGame';
import { HurdlesGame } from './HurdlesGame';
import { LavaGame } from './LavaGame';
import { MeteorGame } from './MeteorGame';
import { RunnerGame } from './RunnerGame';
import type { MinigameProps } from './shared';
import './arcade.css';

export interface GameHubProps {
  data: AppData;
  color: string;
  accent: string;
  /** Books a finished run; returns the coins actually granted (daily cap). */
  onRecord: (gameId: string, score: number, coins: number) => number;
  /** Level games: stores the level to continue with. */
  onLevel: (gameId: string, level: number) => void;
  onToast: (msg: string) => void;
  onPremium: () => void;
  onClose: () => void;
}

const GAMES: Record<MinigameId, ComponentType<MinigameProps>> = {
  runner: RunnerGame,
  meteor: MeteorGame,
  fossil: FossilGame,
  hurdles: HurdlesGame,
  lava: LavaGame,
};

/** "Dino-Spielhalle": lists the minigames, their unlock progress and today's coin budget. */
export function GameHub({ data, color, accent, onRecord, onLevel, onToast, onPremium, onClose }: GameHubProps): JSX.Element {
  const [playing, setPlaying] = useState<MinigameId | null>(null);
  /** Own toast above the game overlay (the app toast sits below modals). */
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(id);
  }, [notice]);
  const views = minigameViews(data);
  const hidden = views.filter((v) => !v.visible).length;
  const todayCoins = data.dino?.today.minigameCoins ?? 0;
  const capReached = todayCoins >= MINIGAME.maxCoinsPerDay;
  const active = playing ? views.find((v) => v.game.id === playing) : undefined;

  const handleGameOver = (id: MinigameId, score: number, coins: number) => {
    const wasCapped = (data.dino?.today.minigameCoins ?? 0) >= MINIGAME.maxCoinsPerDay;
    const granted = onRecord(id, score, coins);
    const msg = granted > 0 ? t('arcade.coinsWon', { coins: granted }) : wasCapped ? t('arcade.capToast') : t('arcade.noCoins');
    setNotice(msg);
    onToast(msg);
  };

  if (active?.playable) {
    const Game = GAMES[active.game.id];
    return (
      <>
        <Game
          color={color}
          accent={accent}
          highScore={active.highScore}
          onGameOver={(score, coins) => handleGameOver(active.game.id, score, coins)}
          level={data.profile.minigameLevels?.[active.game.id] ?? 1}
          onLevel={(next) => onLevel(active.game.id, next)}
          onClose={() => { setPlaying(null); setNotice(null); }}
        />
        {notice && <div className="arcade-toast" role="status">{notice}</div>}
      </>
    );
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal arcade" role="dialog" aria-modal="true" aria-labelledby="arcade-title" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__close" aria-label={t('arcade.shell.close')} onClick={onClose}>✕</button>
        <h2 id="arcade-title" className="arcade__title">🕹️ {t('arcade.title')}</h2>
        <p className="arcade__subtitle">{t('arcade.subtitle')}</p>

        <div className="arcade__daily">
          <div className="arcade__daily-row">
            <span>{t('arcade.dailyCoins')}</span>
            <strong>🪙 {fmt(todayCoins)} / {fmt(MINIGAME.maxCoinsPerDay)}</strong>
          </div>
          <div className="arcade__bar"><i style={{ width: `${Math.min(100, (todayCoins / MINIGAME.maxCoinsPerDay) * 100)}%` }} /></div>
          {capReached && <p className="arcade__note">{t('arcade.capReached')}</p>}
        </div>

        <ul className="arcade__list">
          {views.filter((v) => v.visible).map((v) => (
            <li key={v.game.id} className={`arcade__game${v.playable ? '' : ' arcade__game--locked'}`}>
              <span className="arcade__emoji" aria-hidden="true">{v.playable ? v.game.emoji : '🔒'}</span>
              <div className="arcade__body">
                <h3>{minigameName(v.game.id)}</h3>
                <p className="arcade__desc">{minigameDescription(v.game.id)}</p>
                {v.playable ? (
                  <p className="arcade__meta">{t('arcade.highScore', { score: v.highScore })}</p>
                ) : (
                  <>
                    <p className="arcade__meta">{requirementText(v.game.requirement)}</p>
                    <div className="arcade__bar arcade__bar--lock"><i style={{ width: `${Math.round(v.ratio * 100)}%` }} /></div>
                    <p className="arcade__meta">{t('arcade.progress', { current: Math.min(v.current, v.game.requirement.value), value: v.game.requirement.value })}</p>
                  </>
                )}
              </div>
              {v.playable && (
                <button type="button" className="btn btn--primary btn--small" onClick={() => setPlaying(v.game.id)}>
                  {t('arcade.play')}
                </button>
              )}
            </li>
          ))}
          {hidden > 0 && (
            <li className="arcade__game arcade__game--teaser">
              <span className="arcade__emoji" aria-hidden="true">✨</span>
              <div className="arcade__body">
                <h3>{t('arcade.teaser', { count: hidden })}</h3>
                <p className="arcade__desc">{t('arcade.teaserText')}</p>
              </div>
              <button type="button" className="btn btn--small btn--coins" onClick={onPremium}>{t('arcade.teaserCta')}</button>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
