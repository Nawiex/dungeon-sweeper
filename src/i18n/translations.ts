import type { AbilityId, CampfireSupplyId, ItemId, JobId, MonsterTrait } from '../engine';

export type Language = 'es' | 'en';

export interface LocalizedAbilityCopy {
  name: string;
  shortDesc: string;
  /** Natural 2-line cause-and-effect tooltip (spatial phrasing, no technical jargon). */
  tooltipDesc: string;
}

export interface LocalizedItemCopy {
  name: string;
  shortTag: string;
  shortDesc: string;
}

export interface LocalizedSupplyCopy {
  name: string;
  shortTag: string;
  destination: 'inventory' | 'instant';
}

export interface InGameTranslations {
  tooltipCategories: {
    stat: string;
    item: string;
    active: string;
    passive: string;
    ultimate: string;
    action: string;
    monster: string;
  };
  hud: {
    floorWord: string;
    sealsLabel: (broken: number, total: number) => string;
    portalOpen: string;
    portalHidden: string;
    portalRevealed: string;
    secretOpen: string;
    pingTitle: string;
    legendDesktop: { red: string; yellow: string; blue: string };
    legendMobile: { red: string; yellow: string; blue: string };
    mixesBtn: string;
    mixesTitle: string;
    mixOrange: string;
    mixPurple: string;
    mixGreen: string;
    mixWhite: string;
    mixAllThree: string;
  };
  toolbar: {
    logBtn: string;
    logTitle: string;
    logSub: string;
    logTooltipDesc: string;
    eventsCount: (n: number) => string;
    touchTitle: string;
    touchActive: string;
    touchPc: string;
    touchDesc: string;
    tutorialTitle: string;
    tutorialDesc: string;
    audioTitle: string;
    audioMuted: string;
    audioMuteAll: string;
    audioUnmuteAll: string;
    audioMusic: string;
    audioSfx: string;
    audioDesc: string;
    exitTitleSp: string;
    exitTitleMp: string;
    exitConfirmTitle: string;
    exitConfirmDescSp: string;
    exitConfirmDescMp: string;
    exitTooltipSp: string;
    exitTooltipMp: string;
    cancel: string;
    confirmExit: string;
    logCategories: {
      combat: string;
      perception: string;
      trap: string;
      loot: string;
    };
  };
  heroHud: {
    ghostTag: string;
    levelUpBtn: string;
    xpTitle: (level: number) => string;
    xpDesc: (hpRec: number, mpRec: number) => string;
    hpTitle: string;
    hpDesc: string;
    mpTitle: string;
    mpDesc: string;
    powerLabel: string;
    powerTitle: string;
    powerDesc: string;
    perceptionLabel: string;
    perceptionTitle: string;
    perceptionDesc: string;
    baseStat: string;
    tempFloorNote: string;
    shieldLabel: string;
    unlocksLabel: string;
  };
  inventory: {
    useBtn: string;
    dropBtn: string;
    quickUseHint: (slots: number) => string;
    emptySlotTitle: (slot: number) => string;
    emptySlotDesc: string;
    items: Record<ItemId, LocalizedItemCopy>;
  };
  dock: {
    runeLabel: string;
    runeTitle: string;
    runeDesc: string;
    disarmTitle: string;
    disarmDesc: string;
    lockpicksCount: (n: number) => string;
    newBadge: string;
    passiveTag: string;
    passiveActive: string;
    lockedAt: (lvl: number) => string;
    available: string;
    targetingActive: string;
    noMana: (cost: number) => string;
    alreadyActiveFloor: string;
    tapHighlighted: string;
    cancel: string;
  };
  monsterCard: {
    tierPrefix: string;
    shadowBadge: string;
    shadowTitle: string;
    shadowGuardianTitle: string;
    shadowDesc: string;
    shadowGuardianDesc: string;
    shadowHint: string;
    guardianBadge: string;
    guardianDesc: string;
    verdictSafeWin: string;
    verdictLosePrefix: string;
    verdictWeaken: string;
    verdictBreakArmor: string;
    verdictShieldAbsorb: string;
    damageChip: (dmg: number) => string;
    stealthChip: (stl: number) => string;
    traits: Record<MonsterTrait, { name: string; desc: string }>;
  };
  supplies: {
    startingKicker: (jobName: string) => string;
    clearedKicker: (floor: number) => string;
    startingTitle: string;
    clearedTitle: (nextFloor: number) => string;
    toInventory: string;
    instantEffect: string;
    choosePrefix: string;
    chooseIdle: string;
    mpWaitingTitle: string;
    mpChoosing: string;
    mpReady: string;
    items: Record<CampfireSupplyId, LocalizedSupplyCopy>;
  };
  decisions: {
    portalTitle: (nextFloor: number) => string;
    portalEffectSp: (floor: number, xp: number) => string;
    portalEffectMp: (floor: number, xp: number) => string;
    keepExploring: string;
    descend: string;
    sealedTitle: string;
    sealedEffect: (broken: number, total: number) => string;
    wellTitle: string;
    wellFullWarning: string;
    wellLeave: string;
    wellDrink: string;
  };
  levelUp: {
    levelTag: (lvl: number) => string;
    pendingTag: (n: number) => string;
    title: string;
    recoveryLine: (hp: number, mp: number) => string;
    ghostLine: string;
    newSkillKicker: string;
    activeCost: (mp: number) => string;
    passiveLabel: string;
    statPower: string;
    statPerception: string;
    statVitality: string;
    statMana: string;
    maxLine: (from: number, to: number) => string;
  };
  death: {
    partyFallen: (count: number) => string;
    floorStat: string;
    levelStat: string;
    monstersStat: string;
    trapsStat: string;
    viewMapGhost: string;
    spectateTeam: string;
    newExpedition: string;
    returnLobbyHost: string;
    waitingHost: string;
    monsterEpitaphs: readonly string[];
    trapEpitaphs: readonly string[];
    ghostBarSp: string;
    ghostBarMp: string;
    viewSummary: string;
  };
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
  inGame: InGameTranslations;
}

const ABILITIES_ES: Record<AbilityId, LocalizedAbilityCopy> = {
  crushing_blow: {
    name: 'Golpe Demoledor',
    shortDesc: '-1 PWR permanente a un monstruo en 3×3',
    tooltipDesc:
      'Golpea a un monstruo en casillas adyacentes para reducir su poder en -1 de forma permanente.\nIdeal para volver vencibles a los enemigos más fuertes.',
  },
  warrior_vigor: {
    name: 'Vigor del Guerrero',
    shortDesc: 'Cura +1 HP al completar cada piso',
    tooltipDesc:
      'Recuperas +1 HP automáticamente cada vez que cruzas el portal al siguiente piso.\nTe mantiene en pie sin depender tanto de pociones.',
  },
  warrior_stun: {
    name: 'Aturdir',
    shortDesc: 'Expulsa a un monstruo en 3×3 (0 XP)',
    tooltipDesc:
      'Expulsa del tablero a un monstruo en casillas adyacentes sin recibir daño.\nDespeja el paso al instante, pero no otorga experiencia.',
  },
  shadow_hands: {
    name: 'Manos de Sombra',
    shortDesc: 'Desarma trampas en 3×3 sin gastar ganzúa',
    tooltipDesc:
      'Desarma una trampa en casillas adyacentes sin gastar ni romper tus ganzúas.\nSi había un monstruo oculto, lo revela sin herirte.',
  },
  trap_master: {
    name: 'Maestro Trampero',
    shortDesc: 'Otorga +3 XP extra por trampa desarmada',
    tooltipDesc:
      'Ganas +3 XP adicionales cada vez que desarmas una trampa con éxito.\nAcelera tus subidas de nivel limpiando peligros del camino.',
  },
  rogue_sweep: {
    name: 'Barrido',
    shortDesc: 'Escanea peligros en 3×3 con +2 PER',
    tooltipDesc:
      'Inspecciona todas las casillas adyacentes a tu alrededor con +2 de Percepción extra.\nRevela emboscadores ocultos antes de dar un paso en falso.',
  },
  mage_clairvoyance: {
    name: 'Clarividencia',
    shortDesc: 'Explora una casilla a distancia (7×7)',
    tooltipDesc:
      'Revela una casilla lejana hasta a 3 casillas de distancia sin moverte ni recibir daño.\nTambién detecta monstruos alrededor del punto explorado.',
  },
  arcane_siphon: {
    name: 'Sifón Arcano',
    shortDesc: 'Recupera +1 MP al completar cada piso',
    tooltipDesc:
      'Recuperas +1 MP automáticamente cada vez que completas un piso.\nSostiene tus hechizos durante expediciones largas.',
  },
  mage_teleport: {
    name: 'Teletransporte',
    shortDesc: 'Salta a una casilla libre en 5×5',
    tooltipDesc:
      'Salta directamente a cualquier baldosa transitable hasta a 2 casillas de distancia.\nTe permite cruzar muros, huecos o rodear peligros.',
  },
  cleric_heal: {
    name: 'Curar',
    shortDesc: 'Cura +2 HP a ti o un aliado en 3×3',
    tooltipDesc:
      'Restaura +2 HP al instante sobre ti mismo o un aliado en casillas adyacentes.\nMantiene vivo al equipo tras combates difíciles.',
  },
  blessing_of_luck: {
    name: 'Bendición de Suerte',
    shortDesc: '25% de botín extra para el equipo',
    tooltipDesc:
      'Cada vez que recoges botín tienes un 25% de probabilidad de recibir un recurso extra.\nEn cooperativo, tu aura beneficia a todo el equipo.',
  },
  power_infusion: {
    name: 'Infusión de Poder',
    shortDesc: '+1 PWR a todo el equipo en el piso',
    tooltipDesc:
      'Otorga +1 PWR temporal a todo el equipo vivo durante el resto del piso actual.\nSe reinicia al descender y no se acumula consigo mismo.',
  },
};

const ABILITIES_EN: Record<AbilityId, LocalizedAbilityCopy> = {
  crushing_blow: {
    name: 'Crushing Blow',
    shortDesc: '-1 permanent PWR to a monster in 3×3',
    tooltipDesc:
      'Strikes a monster on adjacent tiles to permanently reduce its power by 1.\nTurns tougher enemies into safe wins.',
  },
  warrior_vigor: {
    name: "Warrior's Vigor",
    shortDesc: 'Heals +1 HP upon clearing each floor',
    tooltipDesc:
      'Automatically restores +1 HP every time you descend through the portal.\nKeeps you healthy without relying solely on potions.',
  },
  warrior_stun: {
    name: 'Stun',
    shortDesc: 'Expels a monster in 3×3 (0 XP)',
    tooltipDesc:
      'Expels a monster on adjacent tiles off the board without taking damage.\nClears blocked paths instantly, granting 0 XP.',
  },
  shadow_hands: {
    name: 'Shadow Hands',
    shortDesc: 'Disarms traps in 3×3 without lockpicks',
    tooltipDesc:
      'Disarms a hidden trap on adjacent tiles without spending a lockpick.\nIf a monster hides there, reveals it safely without damage.',
  },
  trap_master: {
    name: 'Trap Master',
    shortDesc: '+3 bonus XP per disarmed trap',
    tooltipDesc:
      'Grants +3 bonus XP every time you successfully disarm a trap.\nSpeeds up level-ups while clearing hazards.',
  },
  rogue_sweep: {
    name: 'Sweep',
    shortDesc: 'Scans 3×3 hazards with +2 PER',
    tooltipDesc:
      'Scans all adjacent tiles around you with +2 bonus Perception.\nExposes hidden ambushers before you step into danger.',
  },
  mage_clairvoyance: {
    name: 'Clairvoyance',
    shortDesc: 'Scouts a distant tile within 7×7',
    tooltipDesc:
      'Safely reveals any tile up to 3 tiles away without moving or taking damage.\nAlso detects nearby monsters around that spot.',
  },
  arcane_siphon: {
    name: 'Arcane Siphon',
    shortDesc: 'Restores +1 MP upon clearing each floor',
    tooltipDesc:
      'Automatically restores +1 MP every time you clear a floor.\nKeeps your spellcasting fueled on deep runs.',
  },
  mage_teleport: {
    name: 'Teleport',
    shortDesc: 'Blinks to any open tile in 5×5',
    tooltipDesc:
      'Leaps directly to any walkable tile up to 2 tiles away.\nLets you cross gaps, walls, or bypass tight corridors.',
  },
  cleric_heal: {
    name: 'Heal',
    shortDesc: 'Heals +2 HP to self or ally in 3×3',
    tooltipDesc:
      'Instantly restores +2 HP to yourself or an ally on adjacent tiles.\nKeeps the party standing through tough fights.',
  },
  blessing_of_luck: {
    name: 'Blessing of Luck',
    shortDesc: '25% chance for bonus party loot',
    tooltipDesc:
      'Gives a 25% chance to earn an extra reward whenever loot is picked up.\nIn multiplayer, your luck aura benefits the entire party.',
  },
  power_infusion: {
    name: 'Power Infusion',
    shortDesc: '+1 PWR to the whole party this floor',
    tooltipDesc:
      'Grants +1 temporary PWR to all living party members for the current floor.\nResets on descent and does not stack with itself.',
  },
};

const IN_GAME_ES: InGameTranslations = {
  tooltipCategories: {
    stat: 'STAT',
    item: 'ÍTEM',
    active: 'ACTIVO',
    passive: 'PASIVA',
    ultimate: 'ULTIMATE',
    action: 'ACCIÓN',
    monster: 'MONSTRUO',
  },
  hud: {
    floorWord: 'PISO',
    sealsLabel: (broken, total) => `Sellos ${broken}/${total}`,
    portalOpen: 'Portal abierto',
    portalHidden: 'Portal oculto',
    portalRevealed: 'Portal revelado',
    secretOpen: 'Pasaje abierto',
    pingTitle: 'Latencia de red',
    legendDesktop: {
      red: 'Monstruos / Trampas',
      yellow: 'Ítems / Pozos',
      blue: 'Salida / Secretos',
    },
    legendMobile: {
      red: 'Peligro',
      yellow: 'Botín',
      blue: 'Salida',
    },
    mixesBtn: '+ Mezclas',
    mixesTitle: 'Mezclas del radar',
    mixOrange: 'Peligro + Botín',
    mixPurple: 'Peligro + Salida',
    mixGreen: 'Botín + Salida',
    mixWhite: 'Los 3 a la vez',
    mixAllThree: 'Los 3',
  },
  toolbar: {
    logBtn: 'Bitácora',
    logTitle: 'Bitácora',
    logSub: 'Historial de la expedición',
    logTooltipDesc: 'Abre el registro de combates, trampas y botín de esta partida.',
    eventsCount: (n) => `${n} eventos`,
    touchTitle: 'Modo Táctil',
    touchActive: 'Activo',
    touchPc: 'PC',
    touchDesc: 'Activa o desactiva la cruceta virtual y los controles táctiles en pantalla.',
    tutorialTitle: 'Cómo Jugar',
    tutorialDesc: 'Abre la guía ilustrada de colores, controles, percepción y clases.',
    audioTitle: 'Audio',
    audioMuted: 'Silenciado',
    audioMuteAll: 'Silenciar todo',
    audioUnmuteAll: 'Activar todo',
    audioMusic: 'Música',
    audioSfx: 'Efectos',
    audioDesc: 'Ajusta el volumen de la música y los efectos de sonido.',
    exitTitleSp: 'Salir de la expedición',
    exitTitleMp: 'Abandonar partida',
    exitConfirmTitle: '¿Salir de la mazmorra?',
    exitConfirmDescSp: 'Abandonarás esta partida y volverás a la selección de héroe.',
    exitConfirmDescMp: 'Saldrás de inmediato, se liberará tu casilla y tu equipo podrá seguir jugando.',
    exitTooltipSp: 'Termina la partida actual y regresa para iniciar una nueva expedición.',
    exitTooltipMp: 'Abandona la partida cooperativa de inmediato sin bloquear al equipo.',
    cancel: 'Cancelar',
    confirmExit: 'Salir',
    logCategories: {
      combat: 'Combate',
      perception: 'Percepción',
      trap: 'Trampa',
      loot: 'Botín',
    },
  },
  heroHud: {
    ghostTag: 'FANTASMA',
    levelUpBtn: '¡SUBE DE NIVEL!',
    xpTitle: (lvl) => `Experiencia · Nivel ${lvl}`,
    xpDesc: (hpRec, mpRec) =>
      `Gana XP venciendo monstruos, desarmando trampas o completando pisos.\nAl subir de nivel mejoras un stat y recuperas +${hpRec} HP y +${mpRec} MP.`,
    hpTitle: 'Salud y Escudo',
    hpDesc:
      'Si tu salud llega a 0 termina tu expedición.\nEl escudo azul absorbe golpes antes de dañar tu salud.',
    mpTitle: 'Maná (MP)',
    mpDesc:
      'Energía para lanzar la Runa de Exploración y tus habilidades activas.\nSe recupera con pociones, pozos mágicos o al subir de nivel.',
    powerLabel: 'POWER',
    powerTitle: 'Fuerza de Combate',
    powerDesc:
      'Si tu fuerza iguala o supera la del monstruo, lo vences sin sufrir daño.\nSi es menor, recibes el golpe pero lo debilitas permanentemente.',
    perceptionLabel: 'PERCEPCIÓN',
    perceptionTitle: 'Detección Cercana',
    perceptionDesc:
      'Al caminar, detectas automáticamente monstruos ocultos en casillas adyacentes.\nCuanta más Percepción tengas, antes verás su fuerza real en lugar de una sombra.',
    baseStat: 'Base',
    tempFloorNote: 'Los bonos temporales se reinician al bajar de piso.',
    shieldLabel: 'Escudo',
    unlocksLabel: 'Habilidades',
  },
  inventory: {
    useBtn: 'Usar',
    dropBtn: 'Soltar',
    quickUseHint: (slots) => `1–${slots} Usar`,
    emptySlotTitle: (slot) => `Ranura ${slot}`,
    emptySlotDesc: 'Guarda aquí pociones, elixires y pergaminos que encuentres en el piso.',
    items: {
      arcane_shield: {
        name: 'Escudo Arcano',
        shortTag: '+1 Escudo',
        shortDesc: 'Añade +1 escudo azul que absorbe daño.',
      },
      magic_pouch: {
        name: 'Bolsa Mágica',
        shortTag: '+1 Espacio',
        shortDesc: 'Aumenta permanentemente un espacio de inventario.',
      },
      health_potion: {
        name: 'Poción de Vida',
        shortTag: '+2 HP',
        shortDesc: 'Restaura +2 HP al instante.',
      },
      mana_potion: {
        name: 'Poción de Maná',
        shortTag: '+2 MP',
        shortDesc: 'Restaura +2 MP al instante.',
      },
      radar_scroll: {
        name: 'Pergamino de Radar',
        shortTag: 'Radar 3×3',
        shortDesc: 'Revela trampas y monstruos en casillas adyacentes.',
      },
      power_elixir: {
        name: 'Elixir de Fuerza',
        shortTag: '+1 PWR · 1 piso',
        shortDesc: 'Otorga +1 PWR durante todo el piso actual.',
      },
      clarity_elixir: {
        name: 'Elixir de Claridad',
        shortTag: '+2 PER · 1 piso',
        shortDesc: 'Otorga +2 PER durante este piso y escanea a tu alrededor.',
      },
      phoenix_scroll: {
        name: 'Pergamino de Fénix',
        shortTag: 'Revive',
        shortDesc: 'Evita tu muerte o revive a un aliado caído con 3 HP y 3 MP.',
      },
      scroll_power: {
        name: 'Pergamino de Fuerza',
        shortTag: '+1 PWR perm.',
        shortDesc: 'Aumenta permanentemente +1 PWR al usarlo.',
      },
      scroll_perception: {
        name: 'Pergamino de Percepción',
        shortTag: '+1 PER perm.',
        shortDesc: 'Aumenta permanentemente +1 PER al usarlo.',
      },
      scroll_vitality: {
        name: 'Pergamino de Vitalidad',
        shortTag: '+1 HP máx.',
        shortDesc: 'Aumenta +1 HP máximo y cura +1 HP.',
      },
      scroll_mana: {
        name: 'Pergamino de Maná',
        shortTag: '+1 MP máx.',
        shortDesc: 'Aumenta +1 MP máximo y restaura +1 MP.',
      },
    },
  },
  dock: {
    runeLabel: 'RUNA',
    runeTitle: 'Runa de Exploración',
    runeDesc:
      'Inspecciona una casilla adyacente por 1 MP: revela baldosas seguras, marca trampas o descubre monstruos.\nÚsala una segunda vez sobre una sombra (?) para ver su fuerza exacta.',
    disarmTitle: 'Ganzúas (Desarmar)',
    disarmDesc:
      'Desarma una trampa oculta en casillas adyacentes ganando XP y abriendo paso.\nGasta 1 ganzúa por intento; si había un monstruo, lo revela sin herirte.',
    lockpicksCount: (n) => `${n} ${n === 1 ? 'ganzúa' : 'ganzúas'}`,
    newBadge: '¡NUEVO!',
    passiveTag: 'PASIVA',
    passiveActive: 'Activa siempre',
    lockedAt: (lvl) => `Desbloqueo en Nivel ${lvl}`,
    available: 'Lista para usar',
    targetingActive: 'Elige una casilla objetivo',
    noMana: (cost) => `Necesitas ${cost} MP`,
    alreadyActiveFloor: 'Ya activa en este piso',
    tapHighlighted: 'Toca una casilla resaltada',
    cancel: 'Cancelar',
  },
  monsterCard: {
    tierPrefix: 'Tier',
    shadowBadge: 'SOMBRA',
    shadowTitle: 'Monstruo en las Sombras',
    shadowGuardianTitle: 'Guardián en las Sombras',
    shadowDesc: 'Has detectado un enemigo oculto, pero aún no conoces su fuerza real.',
    shadowGuardianDesc: 'Su aura azul revela que custodia un sello del portal de este piso.',
    shadowHint: 'Usa la Runa (1 MP) sobre esta casilla para revelar sus stats reales.',
    guardianBadge: 'GUARDIÁN',
    guardianDesc: 'Derrotarlo rompe 1 sello del portal para todo el equipo.',
    verdictSafeWin: '✓ Victoria segura · 0 daño',
    verdictLosePrefix: '⚠ Pierdes',
    verdictWeaken: 'Lo debilitas (-1 PWR)',
    verdictBreakArmor: 'Rompes su Armadura',
    verdictShieldAbsorb: 'Escudo absorbe el golpe',
    damageChip: (dmg) => `Daño: ${dmg} HP`,
    stealthChip: (stl) => `SIG ${stl}`,
    traits: {
      BRUTAL: { name: 'Brutal', desc: 'Inflige 2 HP de daño si pierdes el choque.' },
      ARMORED: { name: 'Armadura', desc: 'Bloquea el primer -1 PWR al rebotar y se rompe.' },
      MANA_DRAIN: { name: 'Drenaje', desc: 'Roba 1 MP adicional si pierdes el choque.' },
    },
  },
  supplies: {
    startingKicker: (jobName) => `PISO 01 · ${jobName.toUpperCase()}`,
    clearedKicker: (floor) => `PISO ${String(floor).padStart(2, '0')} COMPLETADO`,
    startingTitle: 'Elige tu Suministro Inicial',
    clearedTitle: (nextFloor) => `Descanso · Piso ${String(nextFloor).padStart(2, '0')}`,
    toInventory: 'Al inventario',
    instantEffect: 'Efecto inmediato',
    choosePrefix: 'Elegir:',
    chooseIdle: 'Selecciona una opción',
    mpWaitingTitle: 'Suministro elegido · Esperando al equipo...',
    mpChoosing: 'Eligiendo...',
    mpReady: '✓ Listo',
    items: {
      heal_2_hp: { name: 'Descanso Reparador', shortTag: '+2 HP · +2 MP', destination: 'instant' },
      add_2_lockpicks: { name: 'Estuche de Ganzúas', shortTag: '+2 Ganzúas', destination: 'instant' },
      add_1_shield: { name: 'Bendición Arcana', shortTag: '+1 Escudo', destination: 'instant' },
      give_health_potion: { name: 'Poción de Vida', shortTag: '+2 HP', destination: 'inventory' },
      give_mana_potion: { name: 'Poción de Maná', shortTag: '+2 MP', destination: 'inventory' },
      give_radar_scroll: { name: 'Pergamino de Radar', shortTag: 'Radar 3×3', destination: 'inventory' },
      give_power_elixir: { name: 'Elixir de Fuerza', shortTag: '+1 PWR · 1 piso', destination: 'inventory' },
      give_clarity_elixir: { name: 'Elixir de Claridad', shortTag: '+2 PER · 1 piso', destination: 'inventory' },
      give_phoenix_scroll: { name: 'Pergamino de Fénix', shortTag: 'Revive', destination: 'inventory' },
    },
  },
  decisions: {
    portalTitle: (nextFloor) => `¿Descender al Piso ${String(nextFloor).padStart(2, '0')}?`,
    portalEffectSp: (floor, xp) =>
      `Completarás el Piso ${String(floor).padStart(2, '0')} · +${xp} XP`,
    portalEffectMp: (floor, xp) =>
      `Entrarás al portal del Piso ${String(floor).padStart(2, '0')} · +${xp} XP al completar`,
    keepExploring: 'Seguir explorando',
    descend: 'Descender',
    sealedTitle: 'Portal Sellado',
    sealedEffect: (broken, total) =>
      `Sellos rotos: ${broken}/${total} · Busca Altares azules o Guardianes con aura azul.`,
    wellTitle: 'Pozo Mágico',
    wellFullWarning: 'Tu salud y maná ya están al máximo. Puedes dejarlo para después.',
    wellLeave: 'Dejarlo',
    wellDrink: 'Beber',
  },
  levelUp: {
    levelTag: (lvl) => `NIVEL ${lvl}`,
    pendingTag: (n) => `${n} pendientes`,
    title: 'Elige tu Mejora',
    recoveryLine: (hp, mp) => `✦ +${hp} HP · +${mp} MP al reclamar`,
    ghostLine: 'Modo Fantasma · Mejoras el stat sin recuperar salud hasta revivir',
    newSkillKicker: 'NUEVA HABILIDAD DESBLOQUEADA',
    activeCost: (mp) => `Activo · ${mp} MP`,
    passiveLabel: 'Pasiva',
    statPower: 'POWER',
    statPerception: 'PERCEPCIÓN',
    statVitality: 'VITALIDAD',
    statMana: 'MANÁ',
    maxLine: (from, to) => `Máx. ${from} → ${to}`,
  },
  death: {
    partyFallen: (count) => `Equipo Caído (${count}P)`,
    floorStat: 'Piso',
    levelStat: 'Nivel',
    monstersStat: 'Monstruos',
    trapsStat: 'Trampas',
    viewMapGhost: 'Ver mapa (Fantasma)',
    spectateTeam: 'Observar al equipo',
    newExpedition: 'Nueva Expedición',
    returnLobbyHost: 'Volver al Lobby',
    waitingHost: 'Esperando a que el anfitrión vuelva al Lobby...',
    monsterEpitaphs: [
      'Subestimó la mordida de la oscuridad.',
      'La valentía superó por poco a su Power.',
      'Aquí yace alguien que juró tener suficiente escudo.',
      'Las sombras de este piso no negocian.',
      'Un paso valiente, un choque desafortunado.',
    ],
    trapEpitaphs: [
      'El suelo hizo clic antes de que terminara de pensar.',
      'Quizá esa baldosa sí necesitaba una ganzúa.',
      'Confió en su instinto. El mecanismo no estaba de acuerdo.',
      'Las runas rojas intentaron advertirlo.',
      'Un paso elegante directo hacia el abismo.',
    ],
    ghostBarSp: 'Modo Fantasma · Usa WASD para explorar el mapa',
    ghostBarMp: 'Modo Fantasma · Esperando un Pergamino de Fénix',
    viewSummary: 'Ver Resumen',
  },
};

const IN_GAME_EN: InGameTranslations = {
  tooltipCategories: {
    stat: 'STAT',
    item: 'ITEM',
    active: 'ACTIVE',
    passive: 'PASSIVE',
    ultimate: 'ULTIMATE',
    action: 'ACTION',
    monster: 'MONSTER',
  },
  hud: {
    floorWord: 'FLOOR',
    sealsLabel: (broken, total) => `Seals ${broken}/${total}`,
    portalOpen: 'Portal open',
    portalHidden: 'Portal hidden',
    portalRevealed: 'Portal revealed',
    secretOpen: 'Secret open',
    pingTitle: 'Network latency',
    legendDesktop: {
      red: 'Monsters / Traps',
      yellow: 'Items / Wells',
      blue: 'Exit / Secrets',
    },
    legendMobile: {
      red: 'Danger',
      yellow: 'Loot',
      blue: 'Exit',
    },
    mixesBtn: '+ Mixes',
    mixesTitle: 'Radar color mixes',
    mixOrange: 'Danger + Loot',
    mixPurple: 'Danger + Exit',
    mixGreen: 'Loot + Exit',
    mixWhite: 'All 3 nearby',
    mixAllThree: 'All 3',
  },
  toolbar: {
    logBtn: 'Log',
    logTitle: 'Run Log',
    logSub: 'Full expedition history',
    logTooltipDesc: 'Opens the history of combat, traps, and loot from this run.',
    eventsCount: (n) => `${n} events`,
    touchTitle: 'Touch Mode',
    touchActive: 'On',
    touchPc: 'PC',
    touchDesc: 'Toggles the virtual D-Pad and touch controls on screen.',
    tutorialTitle: 'How to Play',
    tutorialDesc: 'Opens the illustrated guide for colors, controls, perception, and classes.',
    audioTitle: 'Audio',
    audioMuted: 'Muted',
    audioMuteAll: 'Mute all',
    audioUnmuteAll: 'Unmute all',
    audioMusic: 'Music',
    audioSfx: 'Effects',
    audioDesc: 'Adjust music and sound effects volume.',
    exitTitleSp: 'Leave expedition',
    exitTitleMp: 'Leave match',
    exitConfirmTitle: 'Leave the dungeon?',
    exitConfirmDescSp: 'Ends the current run and returns to Hero Selection.',
    exitConfirmDescMp: 'Leaves immediately, frees your tile, and lets your party continue.',
    exitTooltipSp: 'Abandons the current run to start a fresh expedition.',
    exitTooltipMp: 'Leaves the cooperative match immediately without blocking the party.',
    cancel: 'Cancel',
    confirmExit: 'Leave',
    logCategories: {
      combat: 'Combat',
      perception: 'Perception',
      trap: 'Trap',
      loot: 'Loot',
    },
  },
  heroHud: {
    ghostTag: 'GHOST',
    levelUpBtn: 'LEVEL UP!',
    xpTitle: (lvl) => `Experience · Level ${lvl}`,
    xpDesc: (hpRec, mpRec) =>
      `Earn XP by defeating monsters, disarming traps, or clearing floors.\nLeveling up upgrades a stat and restores +${hpRec} HP and +${mpRec} MP.`,
    hpTitle: 'Health & Shield',
    hpDesc:
      'If your health reaches 0, your expedition ends.\nBlue Shield points absorb incoming hits before your health.',
    mpTitle: 'Mana (MP)',
    mpDesc:
      'Used to cast the Exploration Rune and active class powers.\nRestored via Mana Potions, Magic Wells, or leveling up.',
    powerLabel: 'POWER',
    powerTitle: 'Combat Power',
    powerDesc:
      'If your Power meets or exceeds a monster’s Power, you defeat it with 0 damage.\nOtherwise you take a hit while permanently weakening it.',
    perceptionLabel: 'PERCEPTION',
    perceptionTitle: 'Nearby Detection',
    perceptionDesc:
      'Walking automatically detects hidden monsters on adjacent tiles around you.\nHigher Perception reveals their exact strength instead of a shadow.',
    baseStat: 'Base',
    tempFloorNote: 'Temporary buffs reset when descending to the next floor.',
    shieldLabel: 'Shield',
    unlocksLabel: 'Skills',
  },
  inventory: {
    useBtn: 'Use',
    dropBtn: 'Drop',
    quickUseHint: (slots) => `1–${slots} Use`,
    emptySlotTitle: (slot) => `Slot ${slot}`,
    emptySlotDesc: 'Stores potions, elixirs, and scrolls found on the floor.',
    items: {
      arcane_shield: {
        name: 'Arcane Shield',
        shortTag: '+1 Shield',
        shortDesc: 'Adds +1 blue shield to absorb damage.',
      },
      magic_pouch: {
        name: 'Magic Pouch',
        shortTag: '+1 Slot',
        shortDesc: 'Permanently expands inventory capacity by 1.',
      },
      health_potion: {
        name: 'Health Potion',
        shortTag: '+2 HP',
        shortDesc: 'Instantly restores +2 HP.',
      },
      mana_potion: {
        name: 'Mana Potion',
        shortTag: '+2 MP',
        shortDesc: 'Instantly restores +2 MP.',
      },
      radar_scroll: {
        name: 'Radar Scroll',
        shortTag: '3×3 Radar',
        shortDesc: 'Reveals traps and monsters on adjacent tiles.',
      },
      power_elixir: {
        name: 'Elixir of Power',
        shortTag: '+1 PWR · 1 floor',
        shortDesc: 'Grants +1 PWR for the entire current floor.',
      },
      clarity_elixir: {
        name: 'Elixir of Clarity',
        shortTag: '+2 PER · 1 floor',
        shortDesc: 'Grants +2 PER for this floor and scans around you.',
      },
      phoenix_scroll: {
        name: 'Phoenix Scroll',
        shortTag: 'Revive',
        shortDesc: 'Prevents death or revives a fallen ally with 3 HP & 3 MP.',
      },
      scroll_power: {
        name: 'Scroll of Power',
        shortTag: '+1 PWR perm.',
        shortDesc: 'Permanently increases Power by +1.',
      },
      scroll_perception: {
        name: 'Scroll of Perception',
        shortTag: '+1 PER perm.',
        shortDesc: 'Permanently increases Perception by +1.',
      },
      scroll_vitality: {
        name: 'Scroll of Vitality',
        shortTag: '+1 Max HP',
        shortDesc: 'Increases Max HP by +1 and heals +1 HP.',
      },
      scroll_mana: {
        name: 'Scroll of Mana',
        shortTag: '+1 Max MP',
        shortDesc: 'Increases Max MP by +1 and restores +1 MP.',
      },
    },
  },
  dock: {
    runeLabel: 'RUNE',
    runeTitle: 'Exploration Rune',
    runeDesc:
      'Inspects an adjacent tile for 1 MP: reveals safe tiles, marks traps, or spots hidden monsters.\nCast a second time on a Shadow (?) to reveal its exact stats.',
    disarmTitle: 'Lockpicks (Disarm)',
    disarmDesc:
      'Disarms a hidden trap on adjacent tiles for XP and safe passage.\nSpends 1 lockpick; if a monster hides there, reveals it without damage.',
    lockpicksCount: (n) => `${n} ${n === 1 ? 'lockpick' : 'lockpicks'}`,
    newBadge: 'NEW!',
    passiveTag: 'PASSIVE',
    passiveActive: 'Always active',
    lockedAt: (lvl) => `Unlocks at Level ${lvl}`,
    available: 'Ready to cast',
    targetingActive: 'Select a target tile',
    noMana: (cost) => `Requires ${cost} MP`,
    alreadyActiveFloor: 'Already active this floor',
    tapHighlighted: 'Tap a highlighted tile',
    cancel: 'Cancel',
  },
  monsterCard: {
    tierPrefix: 'Tier',
    shadowBadge: 'SHADOW',
    shadowTitle: 'Monster in Shadows',
    shadowGuardianTitle: 'Shadow Guardian',
    shadowDesc: 'You spotted a lurking enemy, but its exact strength is still unknown.',
    shadowGuardianDesc: 'Its blue aura shows it guards one of this floor’s portal seals.',
    shadowHint: 'Cast the Rune (1 MP) on this tile to reveal its true stats.',
    guardianBadge: 'GUARDIAN',
    guardianDesc: 'Defeating it breaks 1 portal seal for the entire party.',
    verdictSafeWin: '✓ Safe victory · 0 damage',
    verdictLosePrefix: '⚠ You lose',
    verdictWeaken: 'Weakens it (-1 PWR)',
    verdictBreakArmor: 'Breaks its Armor',
    verdictShieldAbsorb: 'Shield absorbs the hit',
    damageChip: (dmg) => `Damage: ${dmg} HP`,
    stealthChip: (stl) => `STL ${stl}`,
    traits: {
      BRUTAL: { name: 'Brutal', desc: 'Deals 2 HP damage if you lose the clash.' },
      ARMORED: { name: 'Armored', desc: 'Blocks the first -1 PWR weaken and breaks.' },
      MANA_DRAIN: { name: 'Mana Drain', desc: 'Drains 1 extra MP if you lose the clash.' },
    },
  },
  supplies: {
    startingKicker: (jobName) => `FLOOR 01 · ${jobName.toUpperCase()}`,
    clearedKicker: (floor) => `FLOOR ${String(floor).padStart(2, '0')} CLEARED`,
    startingTitle: 'Choose Your Starting Supply',
    clearedTitle: (nextFloor) => `Rest · Floor ${String(nextFloor).padStart(2, '0')}`,
    toInventory: 'To inventory',
    instantEffect: 'Instant effect',
    choosePrefix: 'Choose:',
    chooseIdle: 'Select an option',
    mpWaitingTitle: 'Supply chosen · Waiting for party...',
    mpChoosing: 'Choosing...',
    mpReady: '✓ Ready',
    items: {
      heal_2_hp: { name: 'Restorative Rest', shortTag: '+2 HP · +2 MP', destination: 'instant' },
      add_2_lockpicks: { name: 'Lockpick Kit', shortTag: '+2 Lockpicks', destination: 'instant' },
      add_1_shield: { name: 'Arcane Blessing', shortTag: '+1 Shield', destination: 'instant' },
      give_health_potion: { name: 'Health Potion', shortTag: '+2 HP', destination: 'inventory' },
      give_mana_potion: { name: 'Mana Potion', shortTag: '+2 MP', destination: 'inventory' },
      give_radar_scroll: { name: 'Radar Scroll', shortTag: '3×3 Radar', destination: 'inventory' },
      give_power_elixir: { name: 'Elixir of Power', shortTag: '+1 PWR · 1 floor', destination: 'inventory' },
      give_clarity_elixir: { name: 'Elixir of Clarity', shortTag: '+2 PER · 1 floor', destination: 'inventory' },
      give_phoenix_scroll: { name: 'Phoenix Scroll', shortTag: 'Revive', destination: 'inventory' },
    },
  },
  decisions: {
    portalTitle: (nextFloor) => `Descend to Floor ${String(nextFloor).padStart(2, '0')}?`,
    portalEffectSp: (floor, xp) =>
      `You will clear Floor ${String(floor).padStart(2, '0')} · +${xp} XP`,
    portalEffectMp: (floor, xp) =>
      `Enter Floor ${String(floor).padStart(2, '0')} portal · +${xp} XP on clear`,
    keepExploring: 'Keep exploring',
    descend: 'Descend',
    sealedTitle: 'Sealed Portal',
    sealedEffect: (broken, total) =>
      `Seals broken: ${broken}/${total} · Find Blue Altars or Guardians with a blue aura.`,
    wellTitle: 'Magic Well',
    wellFullWarning: 'Your Health and Mana are already full. You can save it for later.',
    wellLeave: 'Leave it',
    wellDrink: 'Drink',
  },
  levelUp: {
    levelTag: (lvl) => `LEVEL ${lvl}`,
    pendingTag: (n) => `${n} pending`,
    title: 'Choose Your Upgrade',
    recoveryLine: (hp, mp) => `✦ +${hp} HP · +${mp} MP on claim`,
    ghostLine: 'Ghost Mode · Upgrade your stat (no HP recovery until revived)',
    newSkillKicker: 'NEW SKILL UNLOCKED',
    activeCost: (mp) => `Active · ${mp} MP`,
    passiveLabel: 'Passive',
    statPower: 'POWER',
    statPerception: 'PERCEPTION',
    statVitality: 'VITALITY',
    statMana: 'MANA',
    maxLine: (from, to) => `Max ${from} → ${to}`,
  },
  death: {
    partyFallen: (count) => `Party Fallen (${count}P)`,
    floorStat: 'Floor',
    levelStat: 'Level',
    monstersStat: 'Monsters',
    trapsStat: 'Traps',
    viewMapGhost: 'View Map (Ghost)',
    spectateTeam: 'Spectate Team',
    newExpedition: 'New Expedition',
    returnLobbyHost: 'Return to Lobby',
    waitingHost: 'Waiting for host to return to Lobby...',
    monsterEpitaphs: [
      'Underestimated the bite of the dark.',
      'Courage slightly outpaced their Power.',
      'Swore they had one more Shield left.',
      'The shadows of this floor do not negotiate.',
      'A bold step, an unfortunate clash.',
    ],
    trapEpitaphs: [
      'The stone clicked before the thought finished.',
      'Perhaps that tile really did need a lockpick.',
      'Trusted instinct. The mechanism disagreed.',
      'The red runes tried to warn them.',
      'A graceful step straight into the abyss.',
    ],
    ghostBarSp: 'Ghost Mode · Use WASD to inspect the map',
    ghostBarMp: 'Ghost Mode · Waiting for a Phoenix Scroll',
    viewSummary: 'View Summary',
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
      enterHint: 'Enter',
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
    inGame: IN_GAME_ES,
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
      enterHint: 'Enter',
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
    inGame: IN_GAME_EN,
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
