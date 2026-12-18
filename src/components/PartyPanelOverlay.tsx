import { useEffect, useState } from 'react';
import {
  FALLBACK_SPRITE_DATA_URI,
  getHeroPortraitPath,
  getJobDefinition,
} from '../engine';
import type { HeroState } from '../engine';
import type { LobbyPlayer } from '../net/protocol';

interface PartyPanelOverlayProps {
  party: readonly HeroState[];
  localHeroId: string;
  roomPlayers?: readonly LobbyPlayer[];
}

/**
 * Compact Multiplayer Party Mini-Panel placed cleanly below the top-left Hero HUD.
 * Shows each teammate's Job, HP/MP bars, and live status:
 * Vivo / Fantasma / En Portal / Desconectado - 59s.
 */
export function PartyPanelOverlay({
  party,
  localHeroId,
  roomPlayers = [],
}: PartyPanelOverlayProps) {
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

  return (
    <aside className="party-mini-panel" aria-label="Estado del equipo">
      <div className="party-mini-header">
        <span>PARTY ({party.length}P)</span>
        <span>{party.filter((m) => !m.isGhost).length} vivos</span>
      </div>

      <div className="party-mini-list">
        {allies.map((ally) => {
          const jobDef = getJobDefinition(ally.job);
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
              ? `Desconectado - ${remainingSec}s`
              : 'Desconectado'
            : ally.isGhost
              ? '👻 Fantasma'
              : ally.atExitPortal
                ? '✦ En Portal'
                : 'Vivo';

          return (
            <div
              key={ally.id}
              className={`party-ally-row ${ally.isGhost ? 'is-ghost' : ''} ${
                isOffline ? 'is-offline' : ''
              }`}
            >
              <img
                src={getHeroPortraitPath(ally.job)}
                alt={jobDef.name}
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
                  <span className={`party-status-pill ${statusClass}`}>{statusLabel}</span>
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
