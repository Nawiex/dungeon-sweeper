import { useEffect, useState } from 'react';
import {
  FALLBACK_SPRITE_DATA_URI,
  getHeroPortraitPath,
} from '../engine';
import type { HeroState } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import type { LobbyPlayer } from '../net/protocol';
import { GhostLinearIcon } from './FloorOverlay';

interface PartyPanelOverlayProps {
  party: readonly HeroState[];
  localHeroId: string;
  roomPlayers?: readonly LobbyPlayer[];
}

/**
 * Compact Multiplayer Party Mini-Panel placed cleanly below the top-left Hero HUD.
 * Fully localized ES/EN via useI18n().
 */
export function PartyPanelOverlay({
  party,
  localHeroId,
  roomPlayers = [],
}: PartyPanelOverlayProps) {
  const { t } = useI18n();
  const pp = t.inGame.partyPanel;
  const allies = party.filter((m) => m.id !== localHeroId);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const hasDisconnectTimer = roomPlayers.some(
    (p) => !p.connected && p.reconnectExpiresAt !== null,
  );

  useEffect(() => {
    if (!hasDisconnectTimer) return undefined;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasDisconnectTimer]);

  if (allies.length === 0) return null;

  const roomMap = new Map(roomPlayers.map((p) => [p.sessionId, p]));
  const aliveCount = party.filter((m) => !m.isGhost).length;

  return (
    <aside className="party-mini-panel" aria-label={pp.ariaLabel}>
      <div className="party-mini-header">
        <span>{pp.title(party.length)}</span>
        <span>{pp.aliveCount(aliveCount)}</span>
      </div>

      <div className="party-mini-list">
        {allies.map((ally) => {
          const jobName = t.jobs[ally.job].name;
          const roomSeat = roomMap.get(ally.id);
          const isOffline = roomSeat ? !roomSeat.connected : false;
          const remainingSec =
            isOffline && roomSeat?.reconnectExpiresAt
              ? Math.max(0, Math.ceil((roomSeat.reconnectExpiresAt - nowMs) / 1000))
              : null;

          const hpPct = ally.maxHp > 0 ? Math.round((ally.hp / ally.maxHp) * 100) : 0;
          const mpPct = ally.maxMana > 0 ? Math.round((ally.mana / ally.maxMana) * 100) : 0;

          const statusClass = isOffline
            ? 'is-offline'
            : ally.isGhost
              ? 'is-ghost'
              : ally.atExitPortal
                ? 'is-portal'
                : 'is-alive';

          const statusLabel = isOffline
            ? remainingSec !== null
              ? pp.offlineTimer(remainingSec)
              : pp.offline
            : ally.isGhost
              ? pp.ghost
              : ally.atExitPortal
                ? `✦ ${pp.inPortal}`
                : pp.alive;

          return (
            <div
              key={ally.id}
              className={`party-ally-row ${ally.isGhost ? 'is-ghost' : ''} ${
                isOffline ? 'is-offline' : ''
              }`}
            >
              <img
                src={getHeroPortraitPath(ally.job)}
                alt={jobName}
                width={30}
                height={30}
                className="party-ally-portrait"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_SPRITE_DATA_URI;
                }}
              />

              <div className="party-ally-meta">
                <div className="party-ally-top">
                  <strong>{ally.name}</strong>
                  <div className="party-ally-badges">
                    {ally.isCursed && !ally.isGhost && (
                      <span className="party-status-pill is-cursed">{pp.cursedTag}</span>
                    )}
                    {ally.isBlinded && !ally.isGhost && (
                      <span className="party-status-pill is-blinded">{pp.blindedTag}</span>
                    )}
                    <span className={`party-status-pill ${statusClass}`}>
                      {ally.isGhost && !isOffline && <GhostLinearIcon size={11} />}
                      <span>{statusLabel}</span>
                    </span>
                  </div>
                </div>

                <div className="party-mini-bars">
                  <div className="pm-bar-track is-hp" title={`HP ${ally.hp}/${ally.maxHp}`}>
                    <div className="pm-bar-fill is-hp" style={{ width: `${hpPct}%` }} />
                    <span>
                      {ally.hp}/{ally.maxHp}
                      {ally.shield > 0 ? `+${ally.shield}` : ''}
                    </span>
                  </div>
                  <div className="pm-bar-track is-mp" title={`MP ${ally.mana}/${ally.maxMana}`}>
                    <div className="pm-bar-fill is-mp" style={{ width: `${mpPct}%` }} />
                    <span>
                      {ally.mana}/{ally.maxMana}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
