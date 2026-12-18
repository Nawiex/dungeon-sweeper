import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  DEFAULT_HERO_NAMES,
  FALLBACK_SPRITE_DATA_URI,
  JOB_LIST,
  getHeroPortraitPath,
  getJobDefinition,
} from '../engine';
import type { ConnectionStatus, MultiplayerNotice, UseMultiplayerLobbyResult } from '../hooks/useMultiplayerLobby';

interface MultiplayerScreensProps {
  mp: UseMultiplayerLobbyResult;
}

function ConnectionBadge({
  status,
  serverUrl,
}: {
  status: ConnectionStatus;
  serverUrl: string;
}) {
  const label =
    status === 'connected'
      ? `Conectado · ${serverUrl}`
      : status === 'connecting'
        ? 'Conectando al servidor... si es el primer acceso puede tardar ~30s en despertar'
        : `Sin conexión al servidor (${serverUrl}) — reintentando...`;

  return (
    <div className={`mp-conn-badge is-${status}`}>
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
  if (!notice) return null;
  return (
    <motion.div
      className={`mp-notice-banner is-${notice.tone}`}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      role="status"
    >
      <span>{notice.text}</span>
      <button type="button" className="mp-notice-close" onClick={onDismiss} aria-label="Cerrar aviso">
        ✕
      </button>
    </motion.div>
  );
}

function rollRandomPlayerName(current: string): string {
  const candidates = DEFAULT_HERO_NAMES.filter((n) => n !== current.trim());
  const pool = candidates.length > 0 ? candidates : DEFAULT_HERO_NAMES;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** 1. Multiplayer Submenu: Crear Partida / Unirse a Partida / Volver */
function MultiplayerSubMenu({ mp }: MultiplayerScreensProps) {
  return (
    <motion.section
      className="mp-card is-compact"
      initial={{ scale: 0.92, y: 18, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.94, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 340, damping: 26 }}
      aria-label="Menú Multiplayer LAN"
    >
      <div className="mp-top-bar">
        <button type="button" className="creation-back-btn" onClick={mp.closeMultiplayer}>
          ← Volver
        </button>
        <span className="creation-kicker">MULTIPLAYER LAN (1–4)</span>
        <span className="creation-top-spacer" />
      </div>

      <h2 className="mp-title">Expedición Cooperativa</h2>
      <p className="mp-subtitle">
        Juega en red local Wi-Fi/LAN con hasta 4 jugadores. Crea una sala como Host o únete a una partida activa.
      </p>

      <ConnectionBadge status={mp.connectionStatus} serverUrl={mp.serverUrl} />
      <NoticeBanner notice={mp.notice} onDismiss={mp.clearNotice} />

      <div className="menu-cta-stack">
        <motion.button
          type="button"
          className="primary-cta is-portal menu-main-btn"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={mp.openCreateScreen}
        >
          Crear Partida
        </motion.button>

        <motion.button
          type="button"
          className="menu-lan-btn"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={mp.openJoinScreen}
        >
          <span>Unirse a Partida</span>
          <span className="mp-room-count-pill">{mp.rooms.length}</span>
        </motion.button>

        <button type="button" className="menu-secondary-btn" onClick={mp.closeMultiplayer}>
          Volver al Menú Principal
        </button>
      </div>
    </motion.section>
  );
}

/** 2. Create Room Screen (Player Name + optional Room Name + Private Room checkbox -> Host in Lobby) */
function CreateRoomScreen({ mp }: MultiplayerScreensProps) {
  const [name, setName] = useState<string>(mp.playerName);
  const [roomName, setRoomName] = useState<string>('');
  const [isPrivate, setIsPrivate] = useState<boolean>(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mp.createRoom(name, roomName, isPrivate);
  };

  return (
    <motion.form
      className="mp-card is-compact"
      onSubmit={handleSubmit}
      initial={{ scale: 0.92, y: 18, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.94, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 340, damping: 26 }}
      aria-label="Crear partida LAN"
    >
      <div className="mp-top-bar">
        <button type="button" className="creation-back-btn" onClick={mp.openMultiplayerMenu}>
          ← Volver
        </button>
        <span className="creation-kicker">CREAR SALA LAN</span>
        <span className="creation-top-spacer" />
      </div>

      <h2 className="mp-title">Nueva Sala Cooperativa</h2>
      <ConnectionBadge status={mp.connectionStatus} serverUrl={mp.serverUrl} />
      <NoticeBanner notice={mp.notice} onDismiss={mp.clearNotice} />

      <div className="creation-field">
        <label htmlFor="mp-host-name" className="creation-label">
          Tu Nombre (Host)
        </label>
        <div className="creation-input-row">
          <input
            id="mp-host-name"
            type="text"
            className="creation-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            placeholder="Escribe tu nombre..."
            autoFocus
          />
          <button
            type="button"
            className="random-name-btn"
            onClick={() => setName(rollRandomPlayerName(name))}
          >
            🎲 Aleatorio
          </button>
        </div>
      </div>

      <div className="creation-field">
        <label htmlFor="mp-room-name" className="creation-label">
          Nombre de la Sala (Opcional, máx. 20)
        </label>
        <input
          id="mp-room-name"
          type="text"
          className="creation-input"
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          maxLength={20}
          placeholder={`Sala de ${name.trim() || 'Héroe'}`}
        />
      </div>

      <label className="mp-private-toggle">
        <input
          type="checkbox"
          checked={isPrivate}
          onChange={(e) => setIsPrivate(e.target.checked)}
        />
        <div>
          <strong>🔒 Sala Privada (con código)</strong>
          <span>
            No aparecerá en la lista pública. Comparte el código de 5 caracteres con tus amigos.
          </span>
        </div>
      </label>

      <button
        type="submit"
        className="primary-cta is-portal menu-main-btn"
        disabled={mp.isBusy || mp.connectionStatus !== 'connected'}
      >
        {mp.isBusy ? 'Creando sala...' : 'Crear Sala y Entrar al Lobby'}
      </button>
    </motion.form>
  );
}

/** 3. Join Room Screen: Real-time room list, select room + "Unirse", and "Regresar" */
function JoinRoomScreen({ mp }: MultiplayerScreensProps) {
  const [name, setName] = useState<string>(mp.playerName);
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

  const selectedRoom = mp.rooms.find((r) => r.id === selectedRoomId) ?? null;
  const canJoinSelected = Boolean(
    selectedRoom &&
      mp.connectionStatus === 'connected' &&
      (selectedRoom.canReconnect ||
        (selectedRoom.status === 'LOBBY' && selectedRoom.playerCount < selectedRoom.maxPlayers)),
  );

  return (
    <motion.section
      className="mp-card is-wide"
      initial={{ scale: 0.92, y: 18, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.94, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 340, damping: 26 }}
      aria-label="Unirse a partida LAN"
    >
      <div className="mp-top-bar">
        <button type="button" className="creation-back-btn" onClick={mp.openMultiplayerMenu}>
          ← Regresar
        </button>
        <span className="creation-kicker">UNIRSE A PARTIDA LAN</span>
        <button type="button" className="mp-refresh-btn" onClick={mp.refreshRooms}>
          ↻ Actualizar
        </button>
      </div>

      <h2 className="mp-title">Salas Disponibles en la Red</h2>
      <ConnectionBadge status={mp.connectionStatus} serverUrl={mp.serverUrl} />
      <NoticeBanner notice={mp.notice} onDismiss={mp.clearNotice} />

      <div className="creation-field">
        <label htmlFor="mp-join-name" className="creation-label">
          Tu Nombre de Jugador
        </label>
        <div className="creation-input-row">
          <input
            id="mp-join-name"
            type="text"
            className="creation-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            placeholder="Escribe tu nombre..."
          />
          <button
            type="button"
            className="random-name-btn"
            onClick={() => setName(rollRandomPlayerName(name))}
          >
            🎲 Aleatorio
          </button>
        </div>
      </div>

      <div className="creation-field">
        <label htmlFor="mp-private-code" className="creation-label">
          Unirse con Código (Sala Privada)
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
            placeholder="Ej. K7P2X"
            maxLength={6}
          />
          <button
            type="button"
            className="mp-join-code-btn"
            disabled={privateCode.trim().length < 4 || mp.isBusy || mp.connectionStatus !== 'connected'}
            onClick={() => mp.joinRoom(privateCode.trim(), name)}
          >
            Entrar por Código
          </button>
        </div>
      </div>

      <div className="mp-room-list" role="listbox" aria-label="Lista de salas creadas">
        {mp.rooms.length === 0 ? (
          <div className="mp-empty-rooms">
            <strong>No hay salas creadas en este momento</strong>
            <span>Crea una nueva sala o espera a que el Host abra una en tu red LAN.</span>
          </div>
        ) : (
          mp.rooms.map((room) => {
            const isSelected = selectedRoomId === room.id;
            const isFull = room.playerCount >= room.maxPlayers && !room.canReconnect;
            const isBlocked = room.status !== 'LOBBY' && !room.canReconnect;
            const statusText =
              room.status === 'LOBBY'
                ? 'En Lobby'
                : room.status === 'STARTING_ITEMS'
                  ? 'Ítem Inicial'
                  : 'En Curso';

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
                        Tu sala · Reconectar
                        {room.reconnectExpiresAt
                          ? ` (${Math.max(0, Math.ceil((room.reconnectExpiresAt - nowMs) / 1000))}s)`
                          : ''}
                      </span>
                    )}
                  </div>
                  <span className="mp-room-host">Host: {room.hostName}</span>
                </div>

                <div className="mp-room-meta">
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

      <div className="mp-actions-row">
        <button type="button" className="menu-secondary-btn" onClick={mp.openMultiplayerMenu}>
          Regresar
        </button>
        <button
          type="button"
          className="primary-cta is-portal"
          disabled={!canJoinSelected || mp.isBusy}
          onClick={() => {
            if (selectedRoom) mp.joinRoom(selectedRoom.id, name);
          }}
        >
          {mp.isBusy
            ? 'Entrando...'
            : selectedRoom?.canReconnect
              ? 'Reconectar a Sala'
              : 'Unirse'}
        </button>
      </div>
    </motion.section>
  );
}

/** 4. Real-Time Lobby Screen: Player list, Job picker, Ready toggle, Private Code copy, Host Start / Close Room */
function LobbyScreen({ mp }: MultiplayerScreensProps) {
  const room = mp.currentRoom;
  const local = mp.localPlayer;
  const [copiedCode, setCopiedCode] = useState(false);
  if (!room || !local) return null;

  const connectedPlayers = room.players.filter((p) => p.connected);
  const readyCount = connectedPlayers.filter((p) => p.ready).length;

  const handleCopyCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(room.id);
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <motion.section
      className="mp-card is-lobby"
      initial={{ scale: 0.94, y: 16, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.95, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 340, damping: 26 }}
      aria-label="Lobby de partida"
    >
      <div className="mp-lobby-header">
        <div>
          <div className="mp-room-name-line">
            <span className="mp-room-code">#{room.id}</span>
            {room.isPrivate && <span className="mp-private-badge">🔒 PRIVADA</span>}
            <button
              type="button"
              className="mp-copy-code-btn"
              onClick={handleCopyCode}
              title="Copiar código de sala"
            >
              {copiedCode ? '✓ Copiado' : '📋 Copiar código'}
            </button>
            <h2 className="mp-title" style={{ margin: 0 }}>
              {room.name}
            </h2>
          </div>
          <span className="mp-subtitle">
            {room.isPrivate ? 'Sala Privada' : 'Sala Pública'} · {room.players.length}/{room.maxPlayers} jugadores · {readyCount}/{connectedPlayers.length} listos
          </span>
        </div>
        <ConnectionBadge status={mp.connectionStatus} serverUrl={mp.serverUrl} />
      </div>

      <NoticeBanner notice={mp.notice} onDismiss={mp.clearNotice} />

      {/* Real-time Party Roster */}
      <div className="mp-roster-grid">
        {room.players.map((p) => {
          const isMe = p.sessionId === mp.sessionId;
          const jobDef = getJobDefinition(p.job);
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
                  alt={jobDef.name}
                  width={42}
                  height={42}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_SPRITE_DATA_URI;
                  }}
                />
              </div>

              <div className="mp-player-info">
                <div className="mp-player-name-row">
                  <strong>
                    {p.name} {isMe && <span className="mp-you-tag">(Tú)</span>}
                  </strong>
                  {p.isHost && <span className="mp-host-badge">HOST</span>}
                </div>
                <div className="mp-player-sub-row">
                  <span className={`hud-job-tag is-${p.job.toLowerCase()}`}>{jobDef.name}</span>
                  {!p.connected && <span className="mp-dc-badge">Reconectando...</span>}
                </div>
              </div>

              <span className={`mp-ready-pill ${p.ready ? 'is-ready' : 'is-waiting'}`}>
                {p.ready ? '✓ LISTO' : 'Esperando'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Local Player Job Selector & Ready Toggle */}
      <div className="mp-local-config">
        <div className="creation-label">Elige tu Clase (Job)</div>
        <div className="mp-job-strip">
          {JOB_LIST.map((job) => {
            const active = local.job === job.id;
            return (
              <button
                key={job.id}
                type="button"
                className={`mp-job-btn is-${job.id.toLowerCase()} ${active ? 'is-selected' : ''}`}
                onClick={() => mp.setJob(job.id)}
              >
                <img
                  src={getHeroPortraitPath(job.id)}
                  alt={job.name}
                  width={34}
                  height={34}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_SPRITE_DATA_URI;
                  }}
                />
                <div>
                  <strong>{job.name}</strong>
                  <span>{job.startingBonusLabel}</span>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className={`mp-ready-toggle-btn ${local.ready ? 'is-ready' : ''}`}
          onClick={mp.toggleReady}
        >
          {local.ready ? '✓ Estás Listo (Clic para cancelar)' : 'Marcar como Listo (Ready)'}
        </button>
      </div>

      {/* Footer Actions: Host Start + Close Room, or Guest Leave */}
      <div className="mp-actions-row">
        {mp.isHost ? (
          <>
            <button type="button" className="mp-danger-btn" onClick={mp.closeRoom}>
              Cerrar Sala
            </button>
            <button
              type="button"
              className="primary-cta is-portal"
              disabled={!mp.canStartMatch || mp.isBusy}
              onClick={mp.startMatch}
              title={
                mp.canStartMatch
                  ? 'Iniciar expedición cooperativa'
                  : 'Todos los jugadores conectados deben marcar Ready'
              }
            >
              {mp.canStartMatch
                ? 'Iniciar Partida'
                : `Esperando Ready (${readyCount}/${connectedPlayers.length})`}
            </button>
          </>
        ) : (
          <button type="button" className="menu-secondary-btn" onClick={mp.leaveRoom}>
            Salir del Lobby
          </button>
        )}
      </div>
    </motion.section>
  );
}

/** 5. Hito 6A Cutoff Screen: Synchronized Starting Supply pick -> Hito 6B placeholder */
function StartingItemsScreen({ mp }: MultiplayerScreensProps) {
  const room = mp.currentRoom;
  const local = mp.localPlayer;
  if (!room || !local) return null;

  const connectedPlayers = room.players.filter((p) => p.connected);
  const allPicked =
    connectedPlayers.length > 0 &&
    connectedPlayers.every((p) => p.selectedStartingSupplyId !== null);

  return (
    <motion.section
      className="mp-card is-lobby"
      initial={{ scale: 0.92, y: 18, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.94, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 340, damping: 26 }}
      aria-label="Selección de ítem inicial cooperativa"
    >
      <div className="mp-lobby-header">
        <div>
          <div className="overlay-kicker is-blue" style={{ textAlign: 'left' }}>
            SALA #{room.id} · {room.name.toUpperCase()} · STARTING_ITEMS
          </div>
          <h2 className="mp-title" style={{ margin: '4px 0 0' }}>
            {local.selectedStartingSupplyId
              ? allPicked
                ? 'Generando el Piso 01 cooperativo...'
                : 'Esperando a tus compañeros...'
              : 'Elige tu Suministro Inicial'}
          </h2>
        </div>
        <ConnectionBadge status={mp.connectionStatus} serverUrl={mp.serverUrl} />
      </div>

      {!local.selectedStartingSupplyId ? (
        <>
          <p className="mp-subtitle">
            Cada jugador elige <strong>1 de 3 suministros iniciales</strong> (sin curación) antes de entrar al Piso 01:
          </p>
          <div className="campfire-grid">
            {local.startingSupplyChoices.map((supply, idx) => (
              <motion.button
                key={supply.id}
                type="button"
                className="campfire-card"
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => mp.selectStartingSupply(supply.id)}
              >
                <span className="card-key">[{idx + 1}]</span>
                <span className="campfire-tag">{supply.shortTag}</span>
                <h3>{supply.name}</h3>
                <p>{supply.description}</p>
              </motion.button>
            ))}
          </div>
        </>
      ) : (
        <div className={`mp-hito6b-box ${allPicked ? 'is-all-ready' : ''}`}>
          <div className="mp-hito6b-badge">
            {allPicked ? '✦ ENTRANDO AL DUNGEON' : '⏳ SINCRONIZANDO EQUIPO'}
          </div>
          <strong>
            {allPicked
              ? '¡Todos listos! Descendiendo al Piso 01...'
              : 'Tu suministro inicial quedó registrado. Esperando al resto del party...'}
          </strong>
          <p>
            En cuanto todos elijan su suministro inicial, el servidor generará el dungeon cooperativo escalado para el party.
          </p>
        </div>
      )}

      {/* Party pick status summary */}
      <div className="mp-roster-grid is-compact">
        {room.players.map((p) => {
          const jobDef = getJobDefinition(p.job);
          const chosenObj = p.startingSupplyChoices.find(
            (c) => c.id === p.selectedStartingSupplyId,
          );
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
                  alt={jobDef.name}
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
                  {p.isHost && <span className="mp-host-badge">HOST</span>}
                </div>
                <span className="mp-player-choice-note">
                  {jobDef.name} · {chosenObj ? chosenObj.name : 'Eligiendo ítem...'}
                </span>
              </div>
              <span
                className={`mp-ready-pill ${p.selectedStartingSupplyId ? 'is-ready' : 'is-waiting'}`}
              >
                {p.selectedStartingSupplyId ? '✓ Listo' : '...'}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mp-actions-row">
        {mp.isHost ? (
          <button type="button" className="mp-danger-btn" onClick={mp.closeRoom}>
            Cerrar Sala
          </button>
        ) : (
          <button type="button" className="menu-secondary-btn" onClick={mp.leaveRoom}>
            Salir de la Sala
          </button>
        )}
      </div>
    </motion.section>
  );
}

export function MultiplayerScreens({ mp }: MultiplayerScreensProps) {
  if (mp.view === 'closed' || mp.view === 'in_game') return null;

  return (
    <motion.div
      className="modal-fullscreen-backdrop is-mp-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      {mp.view === 'menu' && <MultiplayerSubMenu mp={mp} />}
      {mp.view === 'create' && <CreateRoomScreen mp={mp} />}
      {mp.view === 'join' && <JoinRoomScreen mp={mp} />}
      {mp.view === 'lobby' && <LobbyScreen mp={mp} />}
      {mp.view === 'starting_items' && <StartingItemsScreen mp={mp} />}
    </motion.div>
  );
}
