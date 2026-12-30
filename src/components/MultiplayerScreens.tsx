import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  FALLBACK_SPRITE_DATA_URI,
  JOB_LIST,
  getHeroPortraitPath,
} from '../engine';
import type { ExpeditionLength } from '../engine';
import type { ConnectionStatus, MultiplayerNotice, UseMultiplayerLobbyResult } from '../hooks/useMultiplayerLobby';
import { useI18n } from '../i18n/I18nProvider';
import { getOrInitHeroName, rollRandomHeroName, saveHeroName } from '../utils/playerNameStorage';
import { AbilityIcon } from './ActionDock';
import { SupplyCardSvg } from './FloorOverlay';
import { QuickMuteButton } from './RunLogPanel';

interface MultiplayerScreensProps {
  mp: UseMultiplayerLobbyResult;
}

/**
 * Clean player-facing connection pill (NEVER displays server URLs or technical hostnames).
 */
function ConnectionPill({ status }: { status: ConnectionStatus }) {
  const { t } = useI18n();
  const label =
    status === 'connected'
      ? t.mp.connOnline
      : status === 'connecting'
        ? t.mp.connConnecting
        : t.mp.connOffline;

  return (
    <div className={`mp-conn-pill is-${status}`} role="status">
      <span className="mp-conn-dot" />
      <span>{label}</span>
    </div>
  );
}

function NoticeBanner({
  notice,
  onDismiss,
}: {
  notice: MultiplayerNotice | null;
  onDismiss: () => void;
}) {
  const { t } = useI18n();
  if (!notice) return null;
  return (
    <div className={`mp-notice-banner is-${notice.tone}`} role="status">
      <span>{notice.text}</span>
      <button
        type="button"
        className="mp-notice-close"
        onClick={onDismiss}
        aria-label={t.mp.closeNoticeAria}
      >
        ✕
      </button>
    </div>
  );
}

/** Shared compact top-right Mute + ES|EN bar inside Multiplayer Lobby & screens. */
function LobbyUtilityBar() {
  const { lang, setLang } = useI18n();
  return (
    <div className="mp-utility-bar">
      <QuickMuteButton variant="menu" />
      <div className="lang-switcher is-inline" role="group" aria-label="Language selector">
        <button
          type="button"
          className={`lang-pill-btn ${lang === 'es' ? 'is-active' : ''}`}
          aria-pressed={lang === 'es'}
          onClick={() => setLang('es')}
        >
          ES
        </button>
        <span className="lang-divider" aria-hidden="true" />
        <button
          type="button"
          className={`lang-pill-btn ${lang === 'en' ? 'is-active' : ''}`}
          aria-pressed={lang === 'en'}
          onClick={() => setLang('en')}
        >
          EN
        </button>
      </div>
    </div>
  );
}

/** C. Multiplayer Submenu: Clean Header, URL-free Connection Pill, 2 Action Buttons */
function MultiplayerSubMenu({ mp }: MultiplayerScreensProps) {
  const { t } = useI18n();
  const publicCount = mp.rooms.length;

  return (
    <motion.section
      className="mp-card is-compact is-flat-panel"
      initial={{ scale: 0.96, y: 12, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.96, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      aria-label={t.mp.menuAriaLabel}
    >
      <header className="screen-header-row">
        <button type="button" className="screen-back-btn" onClick={mp.closeMultiplayer}>
          {t.mp.backToMenu}
        </button>
        <div className="screen-header-center">
          <h2 className="screen-header-title">{t.mp.title}</h2>
          <span className="screen-header-sub">{t.mp.playersRange}</span>
        </div>
        <span className="screen-header-spacer" />
      </header>

      <div className="mp-status-row-center">
        <ConnectionPill status={mp.connectionStatus} />
      </div>

      <NoticeBanner notice={mp.notice} onDismiss={mp.clearNotice} />

      <div className="mp-menu-actions">
        <button
          type="button"
          className="flat-cta is-cyan"
          onClick={mp.openCreateScreen}
        >
          {t.mp.createGame}
        </button>

        <button
          type="button"
          className="flat-cta is-purple mp-join-action-btn"
          onClick={mp.openJoinScreen}
        >
          <span>{t.mp.joinGame}</span>
          {publicCount > 0 && <span className="mp-room-count-badge">{publicCount}</span>}
        </button>
      </div>
    </motion.section>
  );
}

/** D. Create Room Screen: Clean Form, Custom Toggle Switch Card, Solid CTA */
function CreateRoomScreen({ mp }: MultiplayerScreensProps) {
  const { t } = useI18n();
  const [name, setName] = useState<string>(() => {
    const clean = mp.playerName.trim();
    return clean.length > 0 && clean.toLowerCase() !== 'kaelen' ? clean : getOrInitHeroName();
  });
  const [roomName, setRoomName] = useState<string>('');
  const [isPrivate, setIsPrivate] = useState<boolean>(false);

  const handleNameChange = (next: string) => {
    setName(next);
    if (next.trim().length > 0) {
      mp.setPlayerName(next);
    }
  };

  const handleRollRandom = () => {
    const picked = rollRandomHeroName(name);
    setName(picked);
    mp.setPlayerName(picked);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const finalName = saveHeroName(name) || getOrInitHeroName();
    const finalRoomName = roomName.trim() || t.mp.roomNamePlaceholder(finalName);
    mp.createRoom(finalName, finalRoomName, isPrivate);
  };

  return (
    <motion.form
      className="mp-card is-compact is-flat-panel"
      onSubmit={handleSubmit}
      initial={{ scale: 0.96, y: 12, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.96, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      aria-label={t.mp.createAriaLabel}
    >
      <header className="screen-header-row">
        <button type="button" className="screen-back-btn" onClick={mp.openMultiplayerMenu}>
          {t.mp.back}
        </button>
        <h2 className="screen-header-title">{t.mp.newRoomTitle}</h2>
        <span className="screen-header-spacer" />
      </header>

      {mp.connectionStatus !== 'connected' && (
        <div className="mp-status-row-center">
          <ConnectionPill status={mp.connectionStatus} />
        </div>
      )}

      <NoticeBanner notice={mp.notice} onDismiss={mp.clearNotice} />

      <div className="creation-field">
        <label htmlFor="mp-host-name" className="creation-label">
          {t.mp.yourNameLabel}
        </label>
        <div className="creation-input-row">
          <input
            id="mp-host-name"
            type="text"
            className="creation-input"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            maxLength={20}
            placeholder={t.mp.yourNamePlaceholder}
          />
          <button
            type="button"
            className="random-name-btn"
            onClick={handleRollRandom}
            title={t.setup.randomBtnTitle}
          >
            🎲 {t.setup.randomBtn}
          </button>
        </div>
      </div>

      <div className="creation-field">
        <label htmlFor="mp-room-name" className="creation-label">
          {t.mp.roomNameLabel}
        </label>
        <input
          id="mp-room-name"
          type="text"
          className="creation-input"
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          maxLength={20}
          placeholder={t.mp.roomNamePlaceholder(name.trim())}
        />
      </div>

      {/* Fully Clickable Private Room Card with Styled Switch */}
      <button
        type="button"
        role="switch"
        aria-checked={isPrivate}
        className={`mp-switch-card ${isPrivate ? 'is-on' : ''}`}
        onClick={() => setIsPrivate((prev) => !prev)}
      >
        <div className="mp-switch-copy">
          <strong>{t.mp.privateRoomTitle}</strong>
          <span>{t.mp.privateRoomDesc}</span>
        </div>
        <span className={`mp-toggle-track ${isPrivate ? 'is-on' : ''}`} aria-hidden="true">
          <span className="mp-toggle-thumb" />
        </span>
      </button>

      <button
        type="submit"
        className="flat-cta is-cyan"
        disabled={mp.isBusy || mp.connectionStatus !== 'connected'}
      >
        {mp.isBusy ? t.mp.creatingRoomBtn : t.mp.createRoomBtn}
      </button>
    </motion.form>
  );
}

/** E. Join Game Screen: Unified Back, Private Code Input, Public Rooms w/ Inline Refresh, Single Join CTA */
function JoinRoomScreen({ mp }: MultiplayerScreensProps) {
  const { t } = useI18n();
  const [name, setName] = useState<string>(() => {
    const clean = mp.playerName.trim();
    return clean.length > 0 && clean.toLowerCase() !== 'kaelen' ? clean : getOrInitHeroName();
  });
  const [privateCode, setPrivateCode] = useState<string>('');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const hasReconnectDeadlines = mp.rooms.some((r) => r.reconnectExpiresAt !== null);
  useEffect(() => {
    if (!hasReconnectDeadlines) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasReconnectDeadlines]);

  useEffect(() => {
    if (selectedRoomId && !mp.rooms.some((r) => r.id === selectedRoomId)) {
      setSelectedRoomId(null);
    }
  }, [mp.rooms, selectedRoomId]);

  const handleNameChange = (next: string) => {
    setName(next);
    if (next.trim().length > 0) {
      mp.setPlayerName(next);
    }
  };

  const handleRollRandom = () => {
    const picked = rollRandomHeroName(name);
    setName(picked);
    mp.setPlayerName(picked);
  };

  const selectedRoom = mp.rooms.find((r) => r.id === selectedRoomId) ?? null;
  const canJoinSelected = Boolean(
    selectedRoom &&
      mp.connectionStatus === 'connected' &&
      (selectedRoom.canReconnect ||
        (selectedRoom.status === 'LOBBY' && selectedRoom.playerCount < selectedRoom.maxPlayers)),
  );

  return (
    <motion.section
      className="mp-card is-wide is-flat-panel"
      initial={{ scale: 0.96, y: 12, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.96, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      aria-label={t.mp.joinAriaLabel}
    >
      <header className="screen-header-row">
        <button type="button" className="screen-back-btn" onClick={mp.openMultiplayerMenu}>
          {t.mp.back}
        </button>
        <h2 className="screen-header-title">{t.mp.joinTitle}</h2>
        <span className="screen-header-spacer" />
      </header>

      {mp.connectionStatus !== 'connected' && (
        <div className="mp-status-row-center">
          <ConnectionPill status={mp.connectionStatus} />
        </div>
      )}

      <NoticeBanner notice={mp.notice} onDismiss={mp.clearNotice} />

      <div className="mp-join-inputs-grid">
        <div className="creation-field">
          <label htmlFor="mp-join-name" className="creation-label">
            {t.mp.yourNameLabel}
          </label>
          <div className="creation-input-row">
            <input
              id="mp-join-name"
              type="text"
              className="creation-input"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              maxLength={20}
              placeholder={t.mp.yourNamePlaceholder}
            />
            <button
              type="button"
              className="random-name-btn"
              onClick={handleRollRandom}
              title={t.setup.randomBtnTitle}
            >
              🎲 {t.setup.randomBtn}
            </button>
          </div>
        </div>

        <div className="creation-field">
          <label htmlFor="mp-private-code" className="creation-label">
            {t.mp.joinByCodeLabel}
          </label>
          <div className="creation-input-row">
            <input
              id="mp-private-code"
              type="text"
              className="creation-input mp-code-input"
              value={privateCode}
              onChange={(e) =>
                setPrivateCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
              }
              placeholder={t.mp.codePlaceholder}
              maxLength={6}
            />
            <button
              type="button"
              className="mp-join-code-btn"
              disabled={privateCode.trim().length < 4 || mp.isBusy || mp.connectionStatus !== 'connected'}
              onClick={() => mp.joinRoom(privateCode.trim(), saveHeroName(name) || getOrInitHeroName())}
            >
              {t.mp.enterByCodeBtn}
            </button>
          </div>
        </div>
      </div>

      {/* Public Rooms Section Header with Integrated Refresh */}
      <div className="mp-list-section">
        <div className="mp-list-header">
          <span className="creation-label">{t.mp.publicRoomsTitle}</span>
          <button type="button" className="mp-refresh-btn" onClick={mp.refreshRooms}>
            {t.mp.refreshBtn}
          </button>
        </div>

        <div className="mp-room-list" role="listbox" aria-label={t.mp.publicRoomsTitle}>
          {mp.rooms.length === 0 ? (
            <div className="mp-empty-rooms">
              <span>{t.mp.emptyRoomsText}</span>
            </div>
          ) : (
            mp.rooms.map((room) => {
              const isSelected = selectedRoomId === room.id;
              const isFull = room.playerCount >= room.maxPlayers && !room.canReconnect;
              const isBlocked = room.status !== 'LOBBY' && !room.canReconnect;
              const statusText =
                room.status === 'LOBBY'
                  ? t.mp.statusLobby
                  : room.status === 'STARTING_ITEMS'
                    ? t.mp.statusStarting
                    : t.mp.statusInGame;

              return (
                <button
                  key={room.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`mp-room-row ${isSelected ? 'is-selected' : ''} ${
                    isFull || isBlocked ? 'is-unavailable' : ''
                  }`}
                  onClick={() => setSelectedRoomId(room.id)}
                >
                  <div className="mp-room-main">
                    <div className="mp-room-name-line">
                      <span className="mp-room-code">#{room.id}</span>
                      <strong>{room.name}</strong>
                      {room.canReconnect && (
                        <span className="mp-reconnect-pill">
                          {t.mp.yourRoomReconnect}
                          {room.reconnectExpiresAt
                            ? ` (${Math.max(0, Math.ceil((room.reconnectExpiresAt - nowMs) / 1000))}s)`
                            : ''}
                        </span>
                      )}
                    </div>
                    <span className="mp-room-host">
                      {t.mp.hostPrefix}: {room.hostName}
                    </span>
                  </div>

                  <div className="mp-room-meta">
                    <span className="mp-length-badge">
                      {t.setup.expeditionLengths[room.expeditionLength ?? 'MEDIUM'].badge}
                    </span>
                    <span className={`mp-status-pill is-${room.status.toLowerCase()}`}>
                      {statusText}
                    </span>
                    <span className="mp-count-pill">
                      {room.playerCount}/{room.maxPlayers}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Single Bottom CTA: Dimmed/Disabled until a room is selected */}
      <button
        type="button"
        className="flat-cta is-cyan"
        disabled={!canJoinSelected || mp.isBusy}
        onClick={() => {
          if (selectedRoom) {
            mp.joinRoom(selectedRoom.id, saveHeroName(name) || getOrInitHeroName());
          }
        }}
      >
        {mp.isBusy
          ? t.mp.joiningBtn
          : selectedRoom?.canReconnect
            ? t.mp.reconnectBtn
            : t.mp.joinSelectedBtn}
      </button>
    </motion.section>
  );
}

/** F. Lobby Screen (Host & Guest): 2-Block Header, Fixed 2x2 Roster, Class Picker, Clear Hierarchy */
function LobbyScreen({ mp }: MultiplayerScreensProps) {
  const { t } = useI18n();
  const room = mp.currentRoom;
  const local = mp.localPlayer;
  const [copiedCode, setCopiedCode] = useState(false);
  if (!room || !local) return null;

  const connectedPlayers = room.players.filter((p) => p.connected);
  const localJob = JOB_LIST.find((job) => job.id === local.job) ?? JOB_LIST[0];
  const localJobCopy = t.jobs[local.job];
  const readyCount = connectedPlayers.filter((p) => p.ready).length;
  const maxSlots = Math.max(4, room.maxPlayers);
  const emptySlotCount = Math.max(0, maxSlots - room.players.length);

  const handleCopyCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(room.id);
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <motion.section
      className="mp-card is-lobby is-flat-panel"
      initial={{ scale: 0.96, y: 12, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.96, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      aria-label={t.mp.lobbyAriaLabel}
    >
      {/* 2-Block Lobby Header: Left Room Info | Right Prominent Invite Code Block */}
      <header className="mp-lobby-top">
        <div className="mp-lobby-title-block">
          <h2 className="mp-lobby-room-title">{room.name}</h2>
          <span className="mp-lobby-room-meta">
            {room.isPrivate ? t.mp.privateTag : t.mp.publicTag} · {room.players.length}/
            {room.maxPlayers} {t.mp.playersWord} · {readyCount}/{connectedPlayers.length}{' '}
            {t.mp.readyWord}
          </span>
        </div>

        <div className="mp-lobby-top-right">
          <LobbyUtilityBar />
          <div className="mp-invite-block">
            <span className="mp-invite-code">#{room.id}</span>
            <button
              type="button"
              className={`mp-invite-copy-btn ${copiedCode ? 'is-copied' : ''}`}
              onClick={handleCopyCode}
            >
              {copiedCode ? t.mp.copiedCode : t.mp.copyCode}
            </button>
          </div>
        </div>
      </header>

      {mp.connectionStatus !== 'connected' && (
        <div className="mp-status-row-center">
          <ConnectionPill status={mp.connectionStatus} />
        </div>
      )}

      <NoticeBanner notice={mp.notice} onDismiss={mp.clearNotice} />

      {/* Fixed 2x2 Team Roster Grid (always 4 slots) */}
      <div className="mp-roster-grid is-fixed-2x2">
        {room.players.map((p) => {
          const isMe = p.sessionId === mp.sessionId;
          const jobCopy = t.jobs[p.job];
          return (
            <div
              key={p.sessionId}
              className={`mp-player-card ${isMe ? 'is-me' : ''} ${
                p.ready ? 'is-ready' : ''
              } ${!p.connected ? 'is-offline' : ''}`}
            >
              <div className={`mp-player-portrait is-${p.job.toLowerCase()}`}>
                <img
                  src={getHeroPortraitPath(p.job)}
                  alt={jobCopy.name}
                  width={40}
                  height={40}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_SPRITE_DATA_URI;
                  }}
                />
              </div>

              <div className="mp-player-info">
                <div className="mp-player-name-row">
                  <strong>
                    {p.name} {isMe && <span className="mp-you-tag">{t.mp.youTag}</span>}
                  </strong>
                  {p.isHost && <span className="mp-host-badge">{t.mp.hostBadge}</span>}
                </div>
                <div className="mp-player-sub-row">
                  <span className={`hud-job-tag is-${p.job.toLowerCase()}`}>{jobCopy.name}</span>
                  {!p.connected && <span className="mp-dc-badge">{t.mp.reconnectingBadge}</span>}
                </div>
              </div>

              <span className={`mp-ready-pill ${p.ready ? 'is-ready' : 'is-waiting'}`}>
                {p.ready ? t.mp.readyBadge : t.mp.waitingBadge}
              </span>
            </div>
          );
        })}

        {Array.from({ length: emptySlotCount }).map((_, idx) => (
          <div key={`empty-slot-${idx}`} className="mp-player-card is-empty-slot">
            <span className="mp-empty-slot-label">{t.mp.waitingForPlayer}</span>
          </div>
        ))}
      </div>

      {/* Expedition Length Selector (Host interactive; Guests read-only live synced) */}
      <div className="mp-length-config">
        <div className="mp-length-head">
          <span className="creation-label">{t.setup.expeditionLengthLabel}</span>
          {!mp.isHost && (
            <span className="mp-length-readonly-hint">{t.mp.hostControlsLength}</span>
          )}
        </div>
        <div
          className="expedition-length-grid is-lobby-compact"
          role="radiogroup"
          aria-label={t.setup.expeditionLengthLabel}
        >
          {(['SHORT', 'MEDIUM', 'LONG'] as readonly ExpeditionLength[]).map((len) => {
            const active = (room.expeditionLength ?? 'MEDIUM') === len;
            const copy = t.setup.expeditionLengths[len];
            return (
              <button
                key={len}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!mp.isHost}
                className={`expedition-length-pill is-${len.toLowerCase()} ${
                  active ? 'is-selected' : ''
                } ${!mp.isHost ? 'is-readonly' : ''}`}
                onClick={() => {
                  if (mp.isHost) mp.setExpeditionLength(len);
                }}
              >
                <strong>{copy.name}</strong>
                <span>{copy.sub}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Class Picker + Prominent Ready Toggle */}
      <div className="mp-local-config">
        <span className="creation-label">{t.mp.chooseClassLabel}</span>
        <div className="mp-job-strip">
          {JOB_LIST.map((job) => {
            const active = local.job === job.id;
            const jobCopy = t.jobs[job.id];
            return (
              <button
                key={job.id}
                type="button"
                aria-pressed={active}
                className={`mp-job-btn is-${job.id.toLowerCase()} ${active ? 'is-selected' : 'is-dimmed'}`}
                onClick={() => mp.setJob(job.id)}
              >
                <img
                  src={getHeroPortraitPath(job.id)}
                  alt={jobCopy.name}
                  width={34}
                  height={34}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_SPRITE_DATA_URI;
                  }}
                />
                <div className="mp-job-meta">
                  <strong>{jobCopy.name}</strong>
                  <span>{jobCopy.bonusShort}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className={`mp-job-ability-strip is-${local.job.toLowerCase()}`}>
          {localJob.abilities.map((ability) => {
            const copy = localJobCopy.abilities[ability.id];
            return (
              <div className="mp-job-ability" key={ability.id}>
                <AbilityIcon abilityId={ability.id} size={24} />
                <span className="jp-lvl">
                  {t.levelPrefix} {ability.unlockLevel}
                </span>
                <strong>{copy.name}</strong>
                <span className="mp-job-ability-desc">{copy.shortDesc}</span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className={`mp-ready-toggle-btn ${local.ready ? 'is-confirmed' : 'is-attention'}`}
          onClick={mp.toggleReady}
        >
          {local.ready ? t.mp.markedReadyBtn : t.mp.markReadyBtn}
        </button>
      </div>

      {/* Clear Bottom Footer Bar: Host (Close Room + Start Game) vs Guest (Leave + Status Text) */}
      <footer className="mp-lobby-footer">
        {mp.isHost ? (
          <>
            <button type="button" className="mp-ghost-danger-btn" onClick={mp.closeRoom}>
              {t.mp.closeRoomBtn}
            </button>
            <button
              type="button"
              className="flat-cta is-cyan mp-start-match-btn"
              disabled={!mp.canStartMatch || mp.isBusy}
              onClick={mp.startMatch}
            >
              {mp.canStartMatch
                ? t.mp.startMatchBtn
                : t.mp.waitingReadyBtn(readyCount, connectedPlayers.length)}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="mp-ghost-leave-btn" onClick={mp.leaveRoom}>
              {t.mp.leaveLobbyBtn}
            </button>
            <span className="mp-guest-wait-text">
              {t.mp.waitingForHostText(readyCount, connectedPlayers.length)}
            </span>
          </>
        )}
      </footer>
    </motion.section>
  );
}

/** Synchronized Starting Supply Screen (cleanly aligned with flat i18n styling) */
function StartingItemsScreen({ mp }: MultiplayerScreensProps) {
  const { t } = useI18n();
  const sup = t.inGame.supplies;
  const room = mp.currentRoom;
  const local = mp.localPlayer;

  // Silent PC keyboard shortcuts: 1-3 pick starting supply immediately
  useEffect(() => {
    if (!local || local.selectedStartingSupplyId) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const idx = Number(event.key) - 1;
      if (idx >= 0 && idx < local.startingSupplyChoices.length) {
        event.preventDefault();
        mp.selectStartingSupply(local.startingSupplyChoices[idx].id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [local, mp]);

  if (!room || !local) return null;

  const connectedPlayers = room.players.filter((p) => p.connected);
  const allPicked =
    connectedPlayers.length > 0 &&
    connectedPlayers.every((p) => p.selectedStartingSupplyId !== null);

  return (
    <motion.section
      className="mp-card is-lobby is-flat-panel"
      initial={{ scale: 0.96, y: 12, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.96, opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      aria-label={t.mp.startingAriaLabel}
    >
      <header className="mp-lobby-top">
        <div className="mp-lobby-title-block">
          <h2 className="mp-lobby-room-title">
            {local.selectedStartingSupplyId
              ? allPicked
                ? t.mp.startingTitleGenerating
                : t.mp.startingTitleWaiting
              : t.mp.startingTitlePick}
          </h2>
          <span className="mp-lobby-room-meta">
            #{room.id} · {room.name}
          </span>
        </div>
        <div className="mp-lobby-top-right">
          <LobbyUtilityBar />
          {mp.connectionStatus !== 'connected' && <ConnectionPill status={mp.connectionStatus} />}
        </div>
      </header>

      {!local.selectedStartingSupplyId ? (
        <>
          <p className="mp-subtitle">{t.mp.startingSubtitle}</p>
          <div className="campfire-grid is-clean-3col">
            {local.startingSupplyChoices.map((supply) => {
              const copy = sup.items[supply.id];
              const destText =
                copy.destination === 'inventory' ? sup.toInventory : sup.instantEffect;
              return (
                <button
                  key={supply.id}
                  type="button"
                  className={`campfire-card is-clean-card ${
                    supply.id === 'give_phoenix_feather' ? 'is-phoenix-supply' : ''
                  }`}
                  onClick={() => mp.selectStartingSupply(supply.id)}
                >
                  <div className="supply-card-icon">
                    <SupplyCardSvg id={supply.id} />
                  </div>
                  <h3>{copy.name}</h3>
                  <span className="campfire-tag">{copy.shortTag}</span>
                  <span className="supply-dest-line">{destText}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className={`mp-hito6b-box ${allPicked ? 'is-all-ready' : ''}`}>
          <div className="mp-hito6b-badge">
            {allPicked ? t.mp.startingAllReadyBadge : t.mp.startingSyncBadge}
          </div>
          <strong>{allPicked ? t.mp.startingAllReadyText : t.mp.startingWaitingText}</strong>
          <p>{t.mp.startingWaitingDesc}</p>
        </div>
      )}

      <div className="mp-roster-grid is-fixed-2x2">
        {room.players.map((p) => {
          const jobCopy = t.jobs[p.job];
          const chosenCopy = p.selectedStartingSupplyId
            ? sup.items[p.selectedStartingSupplyId]
            : null;
          return (
            <div
              key={p.sessionId}
              className={`mp-player-card ${p.selectedStartingSupplyId ? 'is-ready' : ''} ${
                !p.connected ? 'is-offline' : ''
              }`}
            >
              <div className={`mp-player-portrait is-${p.job.toLowerCase()}`}>
                <img
                  src={getHeroPortraitPath(p.job)}
                  alt={jobCopy.name}
                  width={36}
                  height={36}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_SPRITE_DATA_URI;
                  }}
                />
              </div>
              <div className="mp-player-info">
                <div className="mp-player-name-row">
                  <strong>{p.name}</strong>
                  {p.isHost && <span className="mp-host-badge">{t.mp.hostBadge}</span>}
                </div>
                <span className="mp-player-choice-note">
                  {jobCopy.name} · {chosenCopy ? chosenCopy.name : t.mp.pickingItem}
                </span>
              </div>
              <span
                className={`mp-ready-pill ${p.selectedStartingSupplyId ? 'is-ready' : 'is-waiting'}`}
              >
                {p.selectedStartingSupplyId ? t.mp.markedReadyBtn : '...'}
              </span>
            </div>
          );
        })}
      </div>

      <footer className="mp-lobby-footer">
        {mp.isHost ? (
          <button type="button" className="mp-ghost-danger-btn" onClick={mp.closeRoom}>
            {t.mp.closeRoomBtn}
          </button>
        ) : (
          <button type="button" className="mp-ghost-leave-btn" onClick={mp.leaveRoom}>
            {t.mp.leaveLobbyBtn}
          </button>
        )}
      </footer>
    </motion.section>
  );
}

export function MultiplayerScreens({ mp }: MultiplayerScreensProps) {
  if (mp.view === 'closed' || mp.view === 'in_game') return null;

  return (
    <motion.div
      className="modal-fullscreen-backdrop is-menu-backdrop is-mp-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      {mp.view === 'menu' && <MultiplayerSubMenu mp={mp} />}
      {mp.view === 'create' && <CreateRoomScreen mp={mp} />}
      {mp.view === 'join' && <JoinRoomScreen mp={mp} />}
      {mp.view === 'lobby' && <LobbyScreen mp={mp} />}
      {mp.view === 'starting_items' && <StartingItemsScreen mp={mp} />}
    </motion.div>
  );
}
