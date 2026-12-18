import type { AbilityId, JobId } from '../engine';

export type Language = 'es' | 'en';

export interface LocalizedAbilityCopy {
  name: string;
  shortDesc: string;
}

export interface LocalizedJobCopy {
  name: string;
  bonusShort: string;
  roleSummary: string;
  abilities: Record<AbilityId, LocalizedAbilityCopy>;
}

export interface Translations {
  langCode: Language;
  levelPrefix: string;
  // Main Menu
  menu: {
    ariaLabel: string;
    singlePlayer: string;
    multiplayer: string;
    tutorial: string;
    signature: string;
    activeMatchKicker: string;
    reconnectTo: string;
  };
  // New Expedition (SP Setup)
  setup: {
    ariaLabel: string;
    backToMenu: string;
    title: string;
    heroNameLabel: string;
    heroNamePlaceholder: string;
    randomBtn: string;
    randomBtnTitle: string;
    chooseClassLabel: string;
    startExpedition: string;
    enterHint: string;
  };
  // Multiplayer shared & screens
  mp: {
    menuAriaLabel: string;
    backToMenu: string;
    back: string;
    title: string;
    playersRange: string;
    connOnline: string;
    connConnecting: string;
    connOffline: string;
    createGame: string;
    joinGame: string;
    // Create Room
    createAriaLabel: string;
    newRoomTitle: string;
    yourNameLabel: string;
    yourNamePlaceholder: string;
    roomNameLabel: string;
    roomNamePlaceholder: (name: string) => string;
    privateRoomTitle: string;
    privateRoomDesc: string;
    createRoomBtn: string;
    creatingRoomBtn: string;
    // Join Game
    joinAriaLabel: string;
    joinTitle: string;
    joinByCodeLabel: string;
    codePlaceholder: string;
    enterByCodeBtn: string;
    publicRoomsTitle: string;
    refreshBtn: string;
    emptyRoomsText: string;
    hostPrefix: string;
    statusLobby: string;
    statusStarting: string;
    statusInGame: string;
    yourRoomReconnect: string;
    joinSelectedBtn: string;
    joiningBtn: string;
    reconnectBtn: string;
    // Lobby
    lobbyAriaLabel: string;
    publicTag: string;
    privateTag: string;
    playersWord: string;
    readyWord: string;
    copyCode: string;
    copiedCode: string;
    youTag: string;
    hostBadge: string;
    readyBadge: string;
    waitingBadge: string;
    reconnectingBadge: string;
    waitingForPlayer: string;
    chooseClassLabel: string;
    markReadyBtn: string;
    markedReadyBtn: string;
    closeRoomBtn: string;
    startMatchBtn: string;
    waitingReadyBtn: (ready: number, total: number) => string;
    leaveLobbyBtn: string;
    waitingForHostText: (ready: number, total: number) => string;
    // Starting items transition
    startingAriaLabel: string;
    startingTitlePick: string;
    startingTitleGenerating: string;
    startingTitleWaiting: string;
    startingSubtitle: string;
    startingAllReadyBadge: string;
    startingSyncBadge: string;
    startingAllReadyText: string;
    startingWaitingText: string;
    startingWaitingDesc: string;
    pickingItem: string;
    // Notices
    closeNoticeAria: string;
    noticeReconnected: (roomName: string) => string;
    noticeRoomExpired: string;
    noticeHostClosed: string;
    noticeYouClosed: string;
    noticeConnError: string;
    noticeOffline: string;
  };
  jobs: Record<JobId, LocalizedJobCopy>;
}

const ABILITIES_ES: Record<AbilityId, LocalizedAbilityCopy> = {
  crushing_blow: {
    name: 'Golpe Demoledor',
    shortDesc: 'Reduce -1 PWR permanente a un monstruo adyacente.',
  },
  warrior_vigor: {
    name: 'Vigor del Guerrero',
    shortDesc: 'Cura +1 HP automáticamente al completar cada piso.',
  },
  warrior_stun: {
    name: 'Aturdir',
    shortDesc: 'Expulsa a un monstruo en 3×3 despejando su casilla.',
  },
  shadow_hands: {
    name: 'Manos de Sombra',
    shortDesc: 'Desarma una trampa en 3×3 sin gastar ganzúas.',
  },
  trap_master: {
    name: 'Maestro Trampero',
    shortDesc: 'Otorga +3 XP extra por cada trampa desarmada.',
  },
  rogue_sweep: {
    name: 'Barrido',
    shortDesc: 'Revela y escanea amenazas ocultas en el área 3×3.',
  },
  mage_clairvoyance: {
    name: 'Clarividencia',
    shortDesc: 'Explora una casilla a distancia dentro de un área 7×7.',
  },
  arcane_siphon: {
    name: 'Sifón Arcano',
    shortDesc: 'Recupera +1 MP automáticamente al completar cada piso.',
  },
  mage_teleport: {
    name: 'Teletransporte',
    shortDesc: 'Salta a cualquier baldosa transitable en un área 5×5.',
  },
  cleric_heal: {
    name: 'Curar',
    shortDesc: 'Restaura +2 HP a ti o a un aliado dentro de 3×3.',
  },
  blessing_of_luck: {
    name: 'Bendición de Suerte',
    shortDesc: '25% de probabilidad de botín extra al recoger mejoras.',
  },
  power_infusion: {
    name: 'Infusión de Poder',
    shortDesc: 'Otorga +1 PWR a todo el equipo durante el piso actual.',
  },
};

const ABILITIES_EN: Record<AbilityId, LocalizedAbilityCopy> = {
  crushing_blow: {
    name: 'Crushing Blow',
    shortDesc: 'Permanently reduces an adjacent monster’s PWR by 1.',
  },
  warrior_vigor: {
    name: "Warrior's Vigor",
    shortDesc: 'Automatically heals +1 HP upon clearing each floor.',
  },
  warrior_stun: {
    name: 'Stun',
    shortDesc: 'Expels a monster within 3×3 to clear the path.',
  },
  shadow_hands: {
    name: 'Shadow Hands',
    shortDesc: 'Disarms a trap within 3×3 without spending a lockpick.',
  },
  trap_master: {
    name: 'Trap Master',
    shortDesc: 'Grants +3 bonus XP for every disarmed trap.',
  },
  rogue_sweep: {
    name: 'Sweep',
    shortDesc: 'Scans and reveals hidden hazards across the 3×3 area.',
  },
  mage_clairvoyance: {
    name: 'Clairvoyance',
    shortDesc: 'Remotely scouts any tile within a 7×7 radius.',
  },
  arcane_siphon: {
    name: 'Arcane Siphon',
    shortDesc: 'Automatically restores +1 MP upon clearing each floor.',
  },
  mage_teleport: {
    name: 'Teleport',
    shortDesc: 'Blinks to any walkable tile within a 5×5 grid.',
  },
  cleric_heal: {
    name: 'Heal',
    shortDesc: 'Restores +2 HP to yourself or an ally within 3×3.',
  },
  blessing_of_luck: {
    name: 'Blessing of Luck',
    shortDesc: '25% chance to gain bonus loot on pickup.',
  },
  power_infusion: {
    name: 'Power Infusion',
    shortDesc: 'Grants +1 PWR to the entire party for the current floor.',
  },
};

export const TRANSLATIONS: Record<Language, Translations> = {
  es: {
    langCode: 'es',
    levelPrefix: 'Nv',
    menu: {
      ariaLabel: 'Menú Principal de Dungeon Sweeper',
      singlePlayer: 'Un Jugador',
      multiplayer: 'Multijugador',
      tutorial: 'Tutorial',
      signature: 'by nawiex',
      activeMatchKicker: 'PARTIDA ACTIVA',
      reconnectTo: 'Reconectar a',
    },
    setup: {
      ariaLabel: 'Nueva Expedición',
      backToMenu: '← Menú',
      title: 'Nueva Expedición',
      heroNameLabel: 'Nombre del Héroe',
      heroNamePlaceholder: 'Escribe tu nombre...',
      randomBtn: 'Aleatorio',
      randomBtnTitle: 'Generar nombre aleatorio',
      chooseClassLabel: 'Elige tu Clase',
      startExpedition: 'Iniciar Expedición',
      enterHint: '(Enter)',
    },
    mp: {
      menuAriaLabel: 'Menú Multijugador',
      backToMenu: '← Menú',
      back: '← Volver',
      title: 'Multijugador',
      playersRange: '1–4 jugadores',
      connOnline: 'Servidor en línea',
      connConnecting: 'Conectando...',
      connOffline: 'Sin conexión',
      createGame: 'Crear Partida',
      joinGame: 'Unirse a Partida',
      createAriaLabel: 'Nueva Sala',
      newRoomTitle: 'Nueva Sala',
      yourNameLabel: 'Tu Nombre',
      yourNamePlaceholder: 'Escribe tu nombre...',
      roomNameLabel: 'Nombre de la Sala (Opcional)',
      roomNamePlaceholder: (name) => `Sala de ${name || 'Héroe'}`,
      privateRoomTitle: 'Sala Privada',
      privateRoomDesc: 'No aparecerá en la lista pública. Comparte el código para invitar.',
      createRoomBtn: 'Crear Sala',
      creatingRoomBtn: 'Creando sala...',
      joinAriaLabel: 'Unirse a Partida',
      joinTitle: 'Unirse a Partida',
      joinByCodeLabel: 'Unirse con Código (Sala Privada)',
      codePlaceholder: 'Ej. K7P2X',
      enterByCodeBtn: 'Entrar',
      publicRoomsTitle: 'Salas Públicas',
      refreshBtn: '↻ Actualizar',
      emptyRoomsText: 'No hay salas públicas activas. Crea una o únete con un código privado.',
      hostPrefix: 'Anfitrión',
      statusLobby: 'En Lobby',
      statusStarting: 'Ítem Inicial',
      statusInGame: 'En Curso',
      yourRoomReconnect: 'Tu sala · Reconectar',
      joinSelectedBtn: 'Unirse',
      joiningBtn: 'Entrando...',
      reconnectBtn: 'Reconectar',
      lobbyAriaLabel: 'Lobby de Partida',
      publicTag: 'Pública',
      privateTag: 'Privada',
      playersWord: 'jugadores',
      readyWord: 'listos',
      copyCode: 'Copiar código',
      copiedCode: '✓ Copiado',
      youTag: '(Tú)',
      hostBadge: 'ANFITRIÓN',
      readyBadge: '✓ LISTO',
      waitingBadge: 'Esperando',
      reconnectingBadge: 'Reconectando...',
      waitingForPlayer: 'Esperando jugador...',
      chooseClassLabel: 'Elige tu Clase',
      markReadyBtn: '¡Estoy Listo!',
      markedReadyBtn: '✓ Listo',
      closeRoomBtn: 'Cerrar Sala',
      startMatchBtn: 'Iniciar Partida',
      waitingReadyBtn: (ready, total) => `Esperando listos (${ready}/${total})`,
      leaveLobbyBtn: 'Salir',
      waitingForHostText: (ready, total) =>
        `Esperando a que el anfitrión inicie (${ready}/${total})...`,
      startingAriaLabel: 'Selección de suministro inicial',
      startingTitlePick: 'Elige tu Suministro Inicial',
      startingTitleGenerating: 'Generando el Piso 01...',
      startingTitleWaiting: 'Esperando a tus compañeros...',
      startingSubtitle: 'Cada jugador elige 1 de 3 suministros iniciales antes de entrar al Piso 01.',
      startingAllReadyBadge: 'ENTRANDO AL DUNGEON',
      startingSyncBadge: 'SINCRONIZANDO EQUIPO',
      startingAllReadyText: '¡Todos listos! Descendiendo al Piso 01...',
      startingWaitingText: 'Tu suministro quedó registrado. Esperando al resto del equipo...',
      startingWaitingDesc: 'En cuanto todos elijan, comenzará la expedición cooperativa.',
      pickingItem: 'Eligiendo...',
      closeNoticeAria: 'Cerrar aviso',
      noticeReconnected: (roomName) => `Reconectado automáticamente a "${roomName}".`,
      noticeRoomExpired: 'La sala anterior expiró o fue cerrada.',
      noticeHostClosed: 'El anfitrión cerró la sala.',
      noticeYouClosed: 'Has cerrado la sala.',
      noticeConnError: 'No se pudo conectar al servidor. Reintentando en segundo plano...',
      noticeOffline: 'Sin conexión al servidor en este momento.',
    },
    jobs: {
      WARRIOR: {
        name: 'Guerrero',
        bonusShort: '+1 PWR',
        roleSummary:
          'Combatiente resistente que debilita monstruos duros, se cura entre pisos y despeja bloqueos con Aturdir.',
        abilities: ABILITIES_ES,
      },
      ROGUE: {
        name: 'Pícaro',
        bonusShort: '+1 PER',
        roleSummary:
          'Explorador táctico que detecta emboscadas antes, desarma trampas sin ganzúas y gana XP extra.',
        abilities: ABILITIES_ES,
      },
      MAGE: {
        name: 'Mago',
        bonusShort: '+1 MP',
        roleSummary:
          'Controlador arcano con mayor Maná que explora casillas lejanas en 7×7 y salta obstáculos con Teletransporte.',
        abilities: ABILITIES_ES,
      },
      CLERIC: {
        name: 'Clérigo',
        bonusShort: '+1 HP',
        roleSummary:
          'Soporte versátil con más vida, curación directa en 3×3, probabilidad de botín extra y mejoras de poder.',
        abilities: ABILITIES_ES,
      },
    },
  },
  en: {
    langCode: 'en',
    levelPrefix: 'Lv',
    menu: {
      ariaLabel: 'Dungeon Sweeper Main Menu',
      singlePlayer: 'Single Player',
      multiplayer: 'Multiplayer',
      tutorial: 'Tutorial',
      signature: 'by nawiex',
      activeMatchKicker: 'ACTIVE MATCH',
      reconnectTo: 'Reconnect to',
    },
    setup: {
      ariaLabel: 'New Expedition',
      backToMenu: '← Menu',
      title: 'New Expedition',
      heroNameLabel: 'Hero Name',
      heroNamePlaceholder: 'Enter your name...',
      randomBtn: 'Random',
      randomBtnTitle: 'Roll random name',
      chooseClassLabel: 'Choose Your Class',
      startExpedition: 'Start Expedition',
      enterHint: '(Enter)',
    },
    mp: {
      menuAriaLabel: 'Multiplayer Menu',
      backToMenu: '← Menu',
      back: '← Back',
      title: 'Multiplayer',
      playersRange: '1–4 players',
      connOnline: 'Server online',
      connConnecting: 'Connecting...',
      connOffline: 'Offline',
      createGame: 'Create Game',
      joinGame: 'Join Game',
      createAriaLabel: 'New Room',
      newRoomTitle: 'New Room',
      yourNameLabel: 'Your Name',
      yourNamePlaceholder: 'Enter your name...',
      roomNameLabel: 'Room Name (Optional)',
      roomNamePlaceholder: (name) => `${name || 'Hero'}'s Room`,
      privateRoomTitle: 'Private Room',
      privateRoomDesc: 'Hidden from the public list. Share the code to invite friends.',
      createRoomBtn: 'Create Room',
      creatingRoomBtn: 'Creating room...',
      joinAriaLabel: 'Join Game',
      joinTitle: 'Join Game',
      joinByCodeLabel: 'Join by Code (Private Room)',
      codePlaceholder: 'e.g. K7P2X',
      enterByCodeBtn: 'Join',
      publicRoomsTitle: 'Public Rooms',
      refreshBtn: '↻ Refresh',
      emptyRoomsText: 'No active public rooms. Create one or join with a private code.',
      hostPrefix: 'Host',
      statusLobby: 'In Lobby',
      statusStarting: 'Starting Item',
      statusInGame: 'In Progress',
      yourRoomReconnect: 'Your room · Reconnect',
      joinSelectedBtn: 'Join',
      joiningBtn: 'Joining...',
      reconnectBtn: 'Reconnect',
      lobbyAriaLabel: 'Game Lobby',
      publicTag: 'Public',
      privateTag: 'Private',
      playersWord: 'players',
      readyWord: 'ready',
      copyCode: 'Copy code',
      copiedCode: '✓ Copied',
      youTag: '(You)',
      hostBadge: 'HOST',
      readyBadge: '✓ READY',
      waitingBadge: 'Waiting',
      reconnectingBadge: 'Reconnecting...',
      waitingForPlayer: 'Waiting for player...',
      chooseClassLabel: 'Choose Your Class',
      markReadyBtn: "I'm Ready!",
      markedReadyBtn: '✓ Ready',
      closeRoomBtn: 'Close Room',
      startMatchBtn: 'Start Game',
      waitingReadyBtn: (ready, total) => `Waiting for ready (${ready}/${total})`,
      leaveLobbyBtn: 'Leave',
      waitingForHostText: (ready, total) => `Waiting for host to start (${ready}/${total})...`,
      startingAriaLabel: 'Starting supply selection',
      startingTitlePick: 'Choose Your Starting Supply',
      startingTitleGenerating: 'Generating Floor 01...',
      startingTitleWaiting: 'Waiting for teammates...',
      startingSubtitle: 'Each player picks 1 of 3 starting supplies before entering Floor 01.',
      startingAllReadyBadge: 'ENTERING DUNGEON',
      startingSyncBadge: 'SYNCING PARTY',
      startingAllReadyText: 'Everyone ready! Descending to Floor 01...',
      startingWaitingText: 'Your supply is locked in. Waiting for the rest of the party...',
      startingWaitingDesc: 'The expedition will begin as soon as everyone picks.',
      pickingItem: 'Choosing...',
      closeNoticeAria: 'Dismiss notice',
      noticeReconnected: (roomName) => `Automatically reconnected to "${roomName}".`,
      noticeRoomExpired: 'The previous room expired or was closed.',
      noticeHostClosed: 'The host closed the room.',
      noticeYouClosed: 'You closed the room.',
      noticeConnError: 'Could not reach the server. Retrying in the background...',
      noticeOffline: 'Currently offline from the server.',
    },
    jobs: {
      WARRIOR: {
        name: 'Warrior',
        bonusShort: '+1 PWR',
        roleSummary:
          'Resilient fighter who weakens tough monsters, heals between floors, and clears roadblocks with Stun.',
        abilities: ABILITIES_EN,
      },
      ROGUE: {
        name: 'Rogue',
        bonusShort: '+1 PER',
        roleSummary:
          'Tactical scout who spots ambushes early, disarms traps without lockpicks, and earns bonus XP.',
        abilities: ABILITIES_EN,
      },
      MAGE: {
        name: 'Mage',
        bonusShort: '+1 MP',
        roleSummary:
          'Arcane controller with extra Mana who scouts distant 7×7 tiles and bypasses hazards via Teleport.',
        abilities: ABILITIES_EN,
      },
      CLERIC: {
        name: 'Cleric',
        bonusShort: '+1 HP',
        roleSummary:
          'Versatile support with extra Health, direct 3×3 healing, bonus loot chances, and party-wide power buffs.',
        abilities: ABILITIES_EN,
      },
    },
  },
};

const LANG_STORAGE_KEY = 'dungeon_sweeper_lang';

export function detectInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'es';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors
  }
  const browserLang =
    typeof navigator !== 'undefined' && typeof navigator.language === 'string'
      ? navigator.language.toLowerCase()
      : 'es';
  return browserLang.startsWith('es') ? 'es' : 'en';
}

export function persistLanguage(lang: Language): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}
