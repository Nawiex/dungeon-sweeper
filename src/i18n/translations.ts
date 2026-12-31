import type {
  AbilityId,
  BiomeId,
  BiomeRoomEffect,
  CampfireSupplyId,
  EquipmentSlotId,
  ExpeditionLength,
  ItemId,
  JobId,
  MonsterTrait,
  TrapVariant,
  TutorialStepId,
} from '../engine';

export type Language = 'es' | 'en';

export interface LocalizedAbilityCopy {
  name: string;
  shortDesc: string;
  /** Natural 2-line cause-and-effect tooltip (spatial phrasing, no technical jargon). */
  tooltipDesc: string;
}

export interface LocalizedItemCopy {
  name: string;
  slotLabel: string;
  shortTag: string;
  shortDesc: string;
}

export interface LocalizedSupplyCopy {
  name: string;
  shortTag: string;
  destination: 'inventory' | 'instant';
}

export interface TutorialTranslations {
  ariaLabel: string;
  closeAria: string;
  prevBtn: string;
  nextBtn: string;
  playBtn: string;
  slideDotAria: (num: number, title: string) => string;
  slide1: {
    eyebrow: string;
    title: string;
    subtitle: string;
    startTag: string;
    trapTag: string;
    portalTag: string;
    detourCaption: string;
  };
  slide2: {
    eyebrow: string;
    title: string;
    subtitle: string;
    gridCaption: string;
    primariesHeading: string;
    redLabel: string;
    yellowLabel: string;
    blueLabel: string;
    mixesHeading: string;
    mixOrange: string;
    mixPurple: string;
    mixGreen: string;
    mixWhite: string;
  };
  slide3: {
    eyebrow: string;
    title: string;
    subtitle: string;
    trapTitle: string;
    trapTag: string;
    trapStep: string;
    trapSolve: string;
    monsterTitle: string;
    monsterTag: string;
    monsterStep: string;
    monsterSolve: string;
  };
  slide4: {
    eyebrow: string;
    title: string;
    subtitle: string;
    moveTitle: string;
    movePcBadge: string;
    moveTouchBadge: string;
    moveDesc: string;
    disarmTitle: string;
    disarmPcBadge: string;
    disarmTouchBadge: string;
    disarmDesc: string;
    runeTitle: string;
    runePcBadge: string;
    runeTouchBadge: string;
    runeDesc: string;
    itemsTitle: string;
    itemsPcBadge: string;
    itemsTouchBadge: string;
    itemsDesc: string;
  };
  slide5: {
    eyebrow: string;
    title: string;
    subtitle: string;
    combatHeading: string;
    winVerdict: string;
    loseVerdict: string;
    detectionHeading: string;
    hiddenLabel: string;
    hiddenNote: string;
    shadowLabel: string;
    shadowNote: string;
    revealedLabel: string;
    revealedNote: string;
    detectionTip: string;
  };
  slide6: {
    eyebrow: string;
    title: string;
    subtitle: string;
    hpName: string;
    hpDesc: string;
    mpName: string;
    mpDesc: string;
    powerName: string;
    powerDesc: string;
    perceptionName: string;
    perceptionDesc: string;
  };
  slide7: {
    eyebrow: string;
    title: string;
    subtitle: string;
    lv2Tag: string;
    lv2Desc: string;
    lv4Tag: string;
    lv4Desc: string;
    lv7Tag: string;
    lv7Desc: string;
  };
}

export interface InGameTranslations {
  powerShort: string;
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
    floorShortPrefix: string;
    endlessSuffix: string;
    sealsLabel: (broken: number, total: number) => string;
    bossAltarsLabel: (active: number, total: number) => string;
    bossVulnerable: string;
    minorAltarActive: string;
    portalOpen: string;
    portalHidden: string;
    portalRevealed: string;
    secretOpen: string;
    pingTitle: string;
    zoomResetTooltip: string;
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
    audioMuteLabel: string;
    audioUnmuteLabel: string;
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
    curseBadge: string;
    curseTitle: string;
    curseDesc: string;
    blindBadge: string;
    blindTitle: string;
    blindDesc: string;
    shadowCloakBadge: (name: string, charges: number) => string;
    shadowCloakCharges: (charges: number) => string;
    shadowCloakDesc: string;
    collapseCardAria: string;
    expandCardAria: string;
    goldLabel: string;
    goldTitle: string;
    goldDesc: string;
    equipmentTitle: string;
    equipmentDesc: string;
    equipmentSlots: Record<EquipmentSlotId, string>;
  };
  settings: {
    btnTitle: string;
    btnDesc: string;
    title: string;
    sectionViewHud: string;
    sectionRadar: string;
    hudSizeLabel: string;
    mapZoomLabel: string;
    resetBtn: string;
    heroCardLabel: string;
    heroCardFull: string;
    heroCardMini: string;
    sectionControls: string;
    languageLabel: string;
    touchModeLabel: string;
    fullscreenLabel: string;
    tutorialBtn: string;
    stateOn: string;
    stateOff: string;
    sectionAudio: string;
  };
  partyPanel: {
    ariaLabel: string;
    title: (count: number) => string;
    aliveCount: (alive: number) => string;
    alive: string;
    ghost: string;
    inPortal: string;
    offline: string;
    offlineTimer: (sec: number) => string;
    cursedTag: string;
    blindedTag: string;
  };
  toasts: {
    ariaLabel: string;
    lockpicks: (amount: number, total: number) => string;
    itemCollected: (name: string) => string;
    itemUsed: (name: string, detail: string) => string;
    itemDropped: (name: string) => string;
    inventoryFull: (name: string) => string;
    fullHp: string;
    fullMana: string;
    alreadyActiveFloor: (name: string) => string;
    noFallenAllies: string;
    maxShield: string;
    partyAlreadyShielded: string;
    antimagicShieldCast: string;
    noStatusAilments: string;
    noVenomTargets: string;
    noDispelTargets: string;
    noBanishTargets: string;
    fullHpAndMana: string;
    equipmentMaxTier: string;
    bossesImmuneToStun: string;
    goldCollected: (amount: number) => string;
    equipmentUpgraded: (name: string, tier: string) => string;
    dispelRemovedTrait: (trait: string) => string;
    dispelWeakenedRoom: (trait: string) => string;
    banishExpelled: (name: string) => string;
    shopBought: (label: string, price: number) => string;
    shopSold: (name: string, gold: number) => string;
    venomApplied: (name: string, loss: number, newPower: number, improvised?: boolean) => string;
    statCapReached: (nextLvl: number) => string;
    curseApplied: string;
    curseCleansed: string;
    blindApplied: string;
    blindCleansed: string;
    shieldBlockedCurse: string;
    shieldBlockedBlind: string;
    shieldBlockedDrain: string;
    shieldBlockedBoth: string;
    magicPouchLeftForParty: string;
    magicPouchConverted: (lockpicks: number, mana: number) => string;
    wellDrunk: (detail: string) => string;
    wellDrunkMp: (heroName: string, detail: string) => string;
    runeTrap: string;
    runeShadow: string;
    runePortal: string;
    runeLoot: string;
    runeSafe: string;
    runeMonster: (name: string, power: number) => string;
    clericLuck: (detail: string) => string;
    portalUnlocked: string;
    portalSealBroken: (broken: number, total: number) => string;
    portalRevealed: string;
    bannerPortalUnlockedTitle: string;
    bannerSealBrokenTitle: (broken: number, total: number) => string;
    bannerSealGuardianSub: (hero: string, name: string) => string;
    bannerSealSwitchSub: (hero: string, name: string) => string;
    bannerPortalRevealedTitle: string;
    bannerPortalRevealedSub: (hero: string, name: string) => string;
    bannerSecretRoomTitle: string;
    bannerSecretPassageTitle: string;
    bannerSecretSub: (hero: string) => string;
    levelUpReady: (lvl: number) => string;
    edgePortalRevealed: string;
    edgeSecretRoom: string;
    edgeSecretPassage: string;
    secretRoomOpened: string;
    secretPassageOpened: string;
    phoenixAuto: (heroName: string, hp: number, mp: number) => string;
    phoenixAlly: (caster: string, target: string) => string;
    dispelHero: (targetName: string) => string;
    dispelMonster: (name: string) => string;
    dispelTrap: string;
    shadowHandsNoTrap: string;
    shadowHandsMonster: string;
    ritualAltarDestroyed: (altarName: string, remaining: number, isMinor: boolean) => string;
    ritualAltarBanner: (isMinor: boolean) => string;
    bossDefeated: (bossName: string) => string;
    bossDefeatedBanner: (bossName: string) => string;
    passiveObjectiveHeal: (heroName: string, amount: number) => string;
    mageArcaneRuneReveal: (name: string, power: number) => string;
    abilityUsed: (name: string, detail: string) => string;
  };
  inventory: {
    useBtn: string;
    poisonBtn: string;
    dropBtn: string;
    readOnlyNote: string;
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
    armedBanners: Record<
      | 'disable_device'
      | 'rune_seal'
      | 'crushing_blow'
      | 'warrior_stun'
      | 'shadow_hands'
      | 'mage_dispel'
      | 'cleric_heal'
      | 'venom_vial'
      | 'dispel_scroll'
      | 'banish_scroll',
      string
    >;
    runeFarSightBanner: string;
  };
  sealedMenu: {
    title: string;
    removeSeal: string;
    disarm: string;
  };
  monsterCard: {
    tierPrefix: string;
    shadowBadge: string;
    shadowTitle: string;
    shadowGuardianTitle: string;
    shadowBossTitle: string;
    shadowDesc: string;
    shadowGuardianDesc: string;
    shadowBossDesc: string;
    shadowHint: string;
    guardianBadge: string;
    guardianDesc: string;
    bossBadge: string;
    bossPowerBreakdown: (base: number, bonus: number, count: number) => string;
    bossStealthBreakdown: (base: number, bonus: number) => string;
    bossHintActiveAltars: (remaining: number) => string;
    bossHintVulnerable: string;
    bossNoStunNote: string;
    bossPhaseLabel: (phase: number) => string;
    miniBossBadge: string;
    multiTileFlanksRemaining: (remaining: number, total: number) => string;
    multiTileCoreLockedFlanks: (remaining: number) => string;
    multiTileCoreLockedAltars: (remaining: number) => string;
    multiTileCoreVulnerable: string;
    multiTileImmuneNotice: string;
    multiTilePhase2BannerTitle: (name: string) => string;
    multiTilePhase2BannerSub: string;
    multiTileCoreInvulnToast: (name: string, flanks: number, altars: number) => string;
    multiTileFlankDefeatedToast: (flank: string, name: string, remaining: number, exposed: boolean) => string;
    multiTileMiniBossDefeatedToast: (name: string, xp: number, gold: number, dropName?: string) => string;
    verdictSafeWin: string;
    verdictWinPrefix: string;
    verdictWinCurseTag: string;
    verdictWinBlindTag: string;
    verdictWinShieldBlocks: (blocked: string) => string;
    verdictShieldCurseTag: string;
    verdictShieldBlindTag: string;
    verdictShieldDrainTag: string;
    verdictLosePrefix: string;
    verdictWeaken: string;
    verdictBreakArmor: string;
    verdictShieldAbsorb: string;
    damageChip: (dmg: number) => string;
    stealthChip: (stl: number) => string;
    names: Record<string, string>;
    breakdown: {
      base: string;
      elite: string;
      champion: string;
      commander: string;
      avatar: string;
      ambusher: string;
      altar: string;
      weakened: string;
    };
    traits: Record<MonsterTrait, { name: string; desc: string }>;
  };
  trapCard: {
    categoryLabel: string;
    disarmHint: string;
    dispelHint: string;
    variants: Record<TrapVariant, { name: string; badge: string; desc: string }>;
  };
  biomes: {
    names: Record<BiomeId, string>;
    noActiveEffects: string;
    disableByAltarHint: string;
    roomPills: Record<BiomeRoomEffect, string>;
    overgrowthLabel: string;
    silenceActivePill: string;
    lavaTooltipTitle: string;
    lavaTooltipDesc: string;
    mirrorTooltipTitle: string;
    mirrorTooltipDesc: string;
    mirrorDirLabels: Record<'N' | 'S' | 'E' | 'W', string>;
    mirrorTooltipDescDir: (dir?: 'N' | 'S' | 'E' | 'W') => string;
    effects: Record<BiomeRoomEffect, { name: string; desc: string }>;
    altarActivated: (altarName: string) => string;
    altarBanner: (altarName: string) => string;
    iceCracked: (remaining: number) => string;
    iceBroken: string;
    lavaDamaged: (dmg: number) => string;
    lavaDetected: string;
    cannotDisarmLava: string;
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
  shop: {
    eyebrow: (floor: number) => string;
    title: string;
    greetings: string[];
    nextFloorBonus: (xp: number, gold: number) => string;
    goldBadge: (gold: number) => string;
    readyBtn: (nextFloor: number) => string;
    waitingTitle: string;
    readyTag: string;
    shoppingTag: string;
    soldBadge: string;
    ghostPhoenixBadge: string;
    ghostBanner: string;
    ghostReviveQueued: (nextFloor: number) => string;
    buyBtn: string;
    unaffordable: string;
    invFull: string;
    invTitle: (used: number, max: number) => string;
    invEmpty: string;
    sellBtn: (gold: number) => string;
    sellHintPc: string;
    sellHintTouch: string;
    services: {
      lockpicks: { name: string; shortTag: string; desc: string };
      rest_heal: { name: string; shortTag: string; desc: string };
      magic_pouch: { name: string; shortTag: string; desc: string };
    };
  };
  kingsGem: {
    title: string;
    subtitle: string;
    cappedLabel: string;
    cancelBtn: string;
  };
  decisions: {
    portalTitle: (nextFloor: number) => string;
    portalEffectSp: (floor: number, xp: number) => string;
    portalEffectMp: (floor: number, xp: number) => string;
    keepExploring: string;
    descend: string;
    sealedTitle: string;
    sealedEffect: (broken: number, total: number) => string;
    sealedByBossTitle: string;
    sealedByBossEffect: (bossName: string, remainingAltars: number) => string;
    wellTitle: string;
    wellFullWarning: string;
    wellFullButCursed: string;
    wellFullButBlinded: string;
    wellCleanseBadge: string;
    wellCleanseBlindBadge: string;
    wellLeave: string;
    wellDrink: string;
    portalWaitSelf: (ready: number, alive: number) => string;
    portalWaitOthers: (ready: number, alive: number, names: string) => string;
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
    capReachedLine: (nextLvl: number) => string;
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
  victory: {
    kicker: (lengthName: string, floor: number) => string;
    title: string;
    subtitleSp: (heroName: string, floor: number) => string;
    subtitleMp: (count: number, floor: number) => string;
    finishNewBtn: string;
    returnLobbyBtn: string;
    continueEndlessBtn: string;
    endlessNote: string;
    waitingHostVictory: string;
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
    whatsNewAria: string;
    activeMatchKicker: string;
    reconnectTo: string;
  };
  whatsNew: {
    title: string;
    subtitle: string;
    latestBadge: string;
    close: string;
    closeAria: string;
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
    expeditionLengthLabel: string;
    expeditionLengths: Record<ExpeditionLength, { name: string; sub: string; badge: string }>;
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
    hostControlsLength: string;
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
  tutorial: TutorialTranslations;
  tutorialFloor: {
    promptTitle: string;
    promptDesc: string;
    playFloor0Btn: string;
    skipToFloor1Btn: string;
    dontShowAgain: string;
    chooserTitle: string;
    chooserInteractiveTitle: string;
    chooserInteractiveBadge: string;
    chooserInteractiveDesc: string;
    chooserSlidesTitle: string;
    chooserSlidesDesc: string;
    floorBadge: string;
    skipBtn: string;
    stepProgress: (step: number, total: number) => string;
    guardTrapWarn: string;
    guardGolemWarn: string;
    replenishLockpicks: string;
    replenishMana: string;
    completeKicker: string;
    completeTitle: string;
    completeDesc: string;
    startRealRunBtn: string;
    backToMenuBtn: string;
    steps: Record<TutorialStepId, { title: string; pc: string; touch: string }>;
  };
}

const ABILITIES_ES: Record<AbilityId, LocalizedAbilityCopy> = {
  crushing_blow: {
    name: 'Golpe Demoledor',
    shortDesc: '-1 POD permanente a un monstruo adyacente',
    tooltipDesc:
      'Golpea a un monstruo en casillas adyacentes para reducir su poder en -1 de forma permanente.\nIdeal para volver vencibles a los enemigos más fuertes.',
  },
  warrior_vigor: {
    name: 'Regeneración de Combate',
    shortDesc: '+1 HP al bajar piso o cumplir objetivo mayor',
    tooltipDesc:
      'Recuperas +1 HP al completar cada piso y cuando el equipo destruye un Altar de Ritual o vence a un Guardián o Boss.\nTe mantiene en pie sin depender tanto de pociones.',
  },
  warrior_stun: {
    name: 'Aturdir',
    shortDesc: 'Expulsa a un monstruo adyacente (0 XP)',
    tooltipDesc:
      'Expulsa del tablero a un monstruo común en casillas adyacentes sin recibir daño (no afecta a Bosses).\nDespeja el paso al instante, pero no otorga experiencia.',
  },
  shadow_hands: {
    name: 'Manos de Sombra',
    shortDesc: 'Desarma trampas adyacentes sin gastar ganzúas',
    tooltipDesc:
      'Desarma una trampa en casillas adyacentes sin gastar ni romper tus ganzúas.\nSi había un monstruo oculto, lo revela sin herirte.',
  },
  master_alchemist: {
    name: 'Maestro Alquimista',
    shortDesc: 'Lanza pociones de Vida o Maná como Veneno contra enemigos (-2 POD)',
    tooltipDesc:
      'Desde Nv 5, lanza una Poción de Vida o de Maná como Veneno contra enemigos: reduce permanentemente -2 POD (mín. 1) dentro del mismo alcance. El uso normal y los atajos 1–4 siguen sin cambios.',
  },
  rogue_shadow_cloak: {
    name: 'Capa de Sombras',
    shortDesc: '4 Cargas: Atraviesa monstruos y trampas sin sufrir daño, revelándolos',
    tooltipDesc:
      'Activa 4 Cargas por 2 MP. Atraviesa monstruos y trampas sin sufrir daño, revelándolos al cruzarlos. Caminar por casillas seguras no consume cargas. Pulsa E o toca el badge para cancelar sin recuperar Maná.',
  },
  mage_dispel: {
    name: 'Disipar',
    shortDesc: 'Elimina 1 rasgo al azar, trampa especial o Maldición',
    tooltipDesc:
      'Elimina 1 rasgo al azar de un monstruo o convierte cualquier trampa especial (Letal, Drenaje, Maldita o Cegadora) en Normal hasta a 2 casillas.\nTambién limpia Maldición y Ceguera sobre ti o un aliado.',
  },
  mage_far_sight: {
    name: 'Runa Arcana',
    shortDesc: 'Runa a distancia que revela monstruos ocultos por completo',
    tooltipDesc:
      'Runa a distancia que revela monstruos ocultos por completo en 1 uso, sin depender de la fase de Sombra (?).',
  },
  mage_antimagic_shield: {
    name: 'Escudo Antimágico',
    shortDesc: 'Escudo Arcano a todo el equipo vivo',
    tooltipDesc:
      'Envuelve al instante a todos los miembros vivos del equipo en un Escudo Arcano (1 carga) que absorbe daño y bloquea efectos negativos.\nNo se puede lanzar si todo el equipo ya tiene escudo.',
  },
  cleric_heal: {
    name: 'Curar',
    shortDesc: 'Cura +2 HP a ti mismo o a un aliado adyacente',
    tooltipDesc:
      'Restaura +2 HP al instante sobre ti mismo o un aliado en casillas adyacentes.\nMantiene vivo al equipo tras combates difíciles.',
  },
  blessing_of_luck: {
    name: 'Fortuna',
    shortDesc: '25% de ítem extra para ti con cada botín del equipo',
    tooltipDesc:
      'Cuando cualquier miembro del equipo recoge botín amarillo, tienes un 25% de probabilidad de recibir un ítem extra en tu inventario (o en tu casilla si está lleno).',
  },
  power_infusion: {
    name: 'Infusión de Poder',
    shortDesc: '+1 POD a todo el equipo en el piso',
    tooltipDesc:
      'Otorga +1 POD temporal a todo el equipo vivo durante el resto del piso actual.\nSe reinicia al descender y no se acumula consigo mismo.',
  },
};

const ABILITIES_EN: Record<AbilityId, LocalizedAbilityCopy> = {
  crushing_blow: {
    name: 'Crushing Blow',
    shortDesc: '-1 permanent PWR to an adjacent monster',
    tooltipDesc:
      'Strikes a monster on adjacent tiles to permanently reduce its power by 1.\nTurns tougher enemies into safe wins.',
  },
  warrior_vigor: {
    name: 'Combat Regeneration',
    shortDesc: '+1 HP on floor clear or major objective',
    tooltipDesc:
      'Automatically restores +1 HP on floor clear and whenever the party destroys a Ritual Altar or defeats a Guardian or Boss.\nKeeps you healthy without relying solely on potions.',
  },
  warrior_stun: {
    name: 'Stun',
    shortDesc: 'Expels an adjacent monster (0 XP)',
    tooltipDesc:
      'Expels a non-Boss monster on adjacent tiles off the board without taking damage.\nClears blocked paths instantly, granting 0 XP.',
  },
  shadow_hands: {
    name: 'Shadow Hands',
    shortDesc: 'Disarms adjacent traps without lockpicks',
    tooltipDesc:
      'Disarms a hidden trap on adjacent tiles without spending a lockpick.\nIf a monster hides there, reveals it safely without damage.',
  },
  master_alchemist: {
    name: 'Master Alchemist',
    shortDesc: 'Toss Health or Mana potions as Poison on enemies (-2 PWR)',
    tooltipDesc:
      'At Lv 5, toss a Health or Mana potion as Poison on enemies: permanently reduce a monster’s PWR by 2 (min 1) within the same range. Normal potion use and hotkeys 1–4 remain unchanged.',
  },
  rogue_shadow_cloak: {
    name: 'Cloak of Shadows',
    shortDesc: '4 Charges: Walk through monsters and traps without taking damage, revealing them',
    tooltipDesc:
      'Grants 4 Charges for 2 MP. Walk through monsters and traps without taking damage, revealing them. Safe tiles do not use charges. Press E or tap the status badge to cancel without refunding Mana.',
  },
  mage_dispel: {
    name: 'Dispel',
    shortDesc: 'Removes 1 random trait, special trap, or Curse',
    tooltipDesc:
      'Removes 1 random trait from a monster or turns any revealed special trap (Deadly, Drain, Cursed, or Blinding) into a Normal trap up to 2 tiles away.\nAlso cleanses Curse and Blindness from yourself or an ally.',
  },
  mage_far_sight: {
    name: 'Arcane Rune',
    shortDesc: 'Ranged Rune that fully reveals hidden monsters in 1 cast',
    tooltipDesc:
      'Ranged Rune that fully reveals hidden monsters in 1 cast, skipping the Shadow (?) phase.',
  },
  mage_antimagic_shield: {
    name: 'Antimagic Shield',
    shortDesc: 'Arcane Shield for the entire living party',
    tooltipDesc:
      'Instantly grants Arcane Shield (1 charge) to every living party member, absorbing hits and blocking negative effects.\nCannot be cast if the entire party is already shielded.',
  },
  cleric_heal: {
    name: 'Heal',
    shortDesc: 'Heals +2 HP to self or an adjacent ally',
    tooltipDesc:
      'Instantly restores +2 HP to yourself or an ally on adjacent tiles.\nKeeps the party standing through tough fights.',
  },
  blessing_of_luck: {
    name: 'Fortune',
    shortDesc: '25% personal bonus item on any party loot',
    tooltipDesc:
      'Whenever any party member collects yellow loot, you have a 25% chance to receive an extra item in your inventory (or dropped on your tile if full).',
  },
  power_infusion: {
    name: 'Power Infusion',
    shortDesc: '+1 PWR to the whole party this floor',
    tooltipDesc:
      'Grants +1 temporary PWR to all living party members for the current floor.\nResets on descent and does not stack with itself.',
  },
};

const IN_GAME_ES: InGameTranslations = {
  powerShort: 'POD',
  tooltipCategories: {
    stat: 'ATRIBUTO',
    item: 'ÍTEM',
    active: 'ACTIVO',
    passive: 'PASIVA',
    ultimate: 'ULTIMATE',
    action: 'ACCIÓN',
    monster: 'MONSTRUO',
  },
  hud: {
    floorWord: 'PISO',
    floorShortPrefix: 'P',
    endlessSuffix: '∞',
    sealsLabel: (broken, total) => `Sellos ${broken}/${total}`,
    bossAltarsLabel: (active, total) => `Boss · ${active}/${total} Altares`,
    bossVulnerable: 'Boss vulnerable',
    minorAltarActive: 'Altar menor activo',
    portalOpen: 'Portal abierto',
    portalHidden: 'Portal oculto',
    portalRevealed: 'Portal revelado',
    secretOpen: 'Pasaje abierto',
    pingTitle: 'Latencia de red',
    zoomResetTooltip: 'Restablecer zoom al 100%',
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
    audioMuteLabel: 'Silenciar audio',
    audioUnmuteLabel: 'Activar audio',
    audioMuteAll: 'Silenciar todo',
    audioUnmuteAll: 'Activar todo',
    audioMusic: 'Música',
    audioSfx: 'Efectos',
    audioDesc: 'Silencia o activa la música y los efectos de sonido con un toque.',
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
      `Gana XP venciendo monstruos, desarmando trampas o completando pisos.\nAl subir de nivel mejoras un atributo y recuperas +${hpRec} HP y +${mpRec} MP.`,
    hpTitle: 'Salud y Escudo',
    hpDesc:
      'Si tu salud llega a 0 termina tu expedición.\nEl Escudo Arcano absorbe daño y bloquea efectos negativos (Maldición y Drenaje).',
    mpTitle: 'Maná (MP)',
    mpDesc:
      'Energía para lanzar la Runa de Exploración y tus habilidades activas.\nSe recupera con pociones, pozos mágicos o al subir de nivel.',
    powerLabel: 'PODER',
    powerTitle: 'Poder de Combate',
    powerDesc:
      'Si tu poder iguala o supera el del monstruo, lo vences sin sufrir daño.\nSi es menor, recibes el golpe pero lo debilitas permanentemente.',
    perceptionLabel: 'PERCEPCIÓN',
    perceptionTitle: 'Detección Cercana',
    perceptionDesc:
      'Al caminar, detectas automáticamente monstruos ocultos en casillas adyacentes.\nCuanta más Percepción tengas, antes verás su poder real en lugar de una sombra.',
    baseStat: 'Base',
    tempFloorNote: 'Los bonos temporales se reinician al bajar de piso.',
    shieldLabel: 'Escudo',
    unlocksLabel: 'Habilidades',
    curseBadge: 'Maldición (-2 POD)',
    curseTitle: 'Maldición Activa',
    curseDesc:
      'Reduce tu Poder efectivo en -2 (mín. 1) durante el resto del piso.\nLímpiala en un Pozo Mágico, con Disipar del Mago, Elixir de Purificación o al bajar de piso.',
    blindBadge: 'Ceguera (-2 PER)',
    blindTitle: 'Ceguera Activa',
    blindDesc:
      'Reduce tu Percepción efectiva en -2 (mín. 0) durante el resto del piso.\nLímpiala en un Pozo Mágico, con Disipar, Elixir de Purificación o al bajar de piso.',
    shadowCloakBadge: (name, charges) => `${name} · ${charges}`,
    shadowCloakCharges: (charges) => `${charges} ${charges === 1 ? 'carga' : 'cargas'}`,
    shadowCloakDesc: 'Toca para cancelar la Capa de Sombras sin recuperar Maná.',
    collapseCardAria: 'Contraer tarjeta de héroe',
    expandCardAria: 'Expandir tarjeta de héroe',
    goldLabel: 'ORO',
    goldTitle: 'Oro',
    goldDesc: 'Se gana derrotando monstruos, desarmando trampas, abriendo tesoros y completando pisos.\nÚsalo en la Tienda entre pisos.',
    equipmentTitle: 'Equipo Rúnico',
    equipmentDesc: 'Cada nivel de equipo (I / II / III) eleva en +1 el límite máximo de ese atributo.',
    equipmentSlots: {
      sword: 'Espada',
      lenses: 'Lentes',
      armor: 'Armadura',
      crown: 'Corona',
    },
  },
  settings: {
    btnTitle: 'Ajustes',
    btnDesc: 'Configura tamaño del HUD, zoom del mapa, controles, idioma y audio.',
    title: 'Ajustes',
    sectionViewHud: 'Vista y HUD',
    sectionRadar: 'Referencia del Radar',
    hudSizeLabel: 'Tamaño HUD',
    mapZoomLabel: 'Zoom del Mapa',
    resetBtn: 'Reset',
    heroCardLabel: 'Tarjeta de Héroe',
    heroCardFull: 'Completa',
    heroCardMini: 'Mini',
    sectionControls: 'Controles e Idioma',
    languageLabel: 'Idioma',
    touchModeLabel: 'Modo Táctil',
    fullscreenLabel: 'Pantalla Completa',
    tutorialBtn: 'Cómo Jugar',
    stateOn: 'Activo',
    stateOff: 'Inactivo',
    sectionAudio: 'Audio',
  },
  partyPanel: {
    ariaLabel: 'Estado del equipo',
    title: (count) => `EQUIPO (${count}P)`,
    aliveCount: (alive) => `${alive} ${alive === 1 ? 'vivo' : 'vivos'}`,
    alive: 'Vivo',
    ghost: 'Fantasma',
    inPortal: 'En Portal',
    offline: 'Desconectado',
    offlineTimer: (sec) => `Desconectado - ${sec}s`,
    cursedTag: 'Maldito',
    blindedTag: 'Cegado',
  },
  toasts: {
    ariaLabel: 'Notificaciones rápidas',
    lockpicks: (amount, total) => `+${amount} ${amount === 1 ? 'Ganzúa' : 'Ganzúas'} (${total})`,
    itemCollected: (name) => `Recogido: ${name}`,
    itemUsed: (name, detail) => `${name} (${detail})`,
    itemDropped: (name) => `Soltado: ${name}`,
    inventoryFull: (name) => `Inventario lleno (${name})`,
    fullHp: 'Tu salud ya está al máximo',
    fullMana: 'Tu maná ya está al máximo',
    alreadyActiveFloor: (name) => `${name} ya está activo en este piso`,
    noFallenAllies: 'No hay aliados caídos para revivir',
    maxShield: 'Tu Escudo Arcano ya está al máximo (1)',
    partyAlreadyShielded: 'Todo el equipo ya tiene Escudo Arcano',
    antimagicShieldCast: 'Escudo Antimágico: todo el equipo protegido',
    noStatusAilments: 'No tienes Maldición ni Ceguera activa',
    noVenomTargets: 'No hay monstruos debilitables cerca (POD > 1 o Sombríos)',
    noDispelTargets: 'No hay objetivos válidos para Dispel en 5×5',
    noBanishTargets: 'No hay monstruos desterrables en 3×3',
    fullHpAndMana: 'Tu HP y MP ya están al máximo',
    equipmentMaxTier: 'Ese equipo ya alcanzó el Tier III (máximo)',
    bossesImmuneToStun: 'Los Bosses son inmunes a Aturdir',
    goldCollected: (amount) => `Bolsa de oro: +${amount} oro`,
    equipmentUpgraded: (name, tier) => `${name} → Tier ${tier} (+1 tope)`,
    dispelRemovedTrait: (trait) => `Dispel eliminó ${trait}`,
    dispelWeakenedRoom: (trait) => `Dispel eliminó ${trait} · ¡Aura de sala debilitada!`,
    banishExpelled: (name) => `${name} desterrado (0 XP)`,
    shopBought: (label, price) => `Compraste ${label} (-${price} oro)`,
    shopSold: (name, gold) => `Vendiste ${name} (+${gold} oro)`,
    venomApplied: (name, loss, newPower, improvised = false) =>
      `${improvised ? 'Veneno improvisado' : 'Vial de Veneno'}: ${name} -${loss} POD (ahora ${newPower})`,
    statCapReached: (nextLvl) => `Tope alcanzado para tu nivel actual (sube en Nv ${nextLvl})`,
    curseApplied: 'Maldición aplicada (-2 POD este piso)',
    curseCleansed: 'Maldición limpiada',
    blindApplied: 'Ceguera aplicada (-2 PER este piso)',
    blindCleansed: 'Ceguera limpiada',
    shieldBlockedCurse: 'Escudo absorbió Maldición',
    shieldBlockedBlind: 'Escudo absorbió Ceguera',
    shieldBlockedDrain: 'Escudo absorbió Drenaje',
    shieldBlockedBoth: 'Escudo absorbió efectos negativos',
    magicPouchLeftForParty: 'Mochila al máximo (8/8): queda en el suelo para el equipo',
    magicPouchConverted: (lockpicks, mana) =>
      `Mochila 8/8: Bolsa convertida en +${lockpicks} Ganzúa${mana > 0 ? ` y +${mana} MP` : ''}`,
    wellDrunk: (detail) => `Pozo Mágico: ${detail}`,
    wellDrunkMp: (heroName, detail) => `${heroName} bebió del Pozo (${detail})`,
    runeTrap: 'Runa: Trampa revelada y sellada',
    runeShadow: 'Runa: Monstruo Sombrío (?)',
    runePortal: 'Runa: Portal revelado',
    runeLoot: 'Runa: Botín revelado',
    runeSafe: 'Runa: Casilla segura revelada',
    runeMonster: (name, power) => `Runa reveló a ${name} (POD ${power})`,
    clericLuck: (detail) => `Fortuna: ${detail}`,
    portalUnlocked: '¡Todos los sellos rotos! Portal abierto',
    portalSealBroken: (broken, total) => `Sello del portal roto (${broken}/${total})`,
    portalRevealed: '¡Portal revelado en el mapa!',
    bannerPortalUnlockedTitle: '¡Portal desbloqueado!',
    bannerSealBrokenTitle: (broken, total) => `Sello roto (${broken}/${total})`,
    bannerSealGuardianSub: (hero, name) => `${hero} derrotó a ${name}`,
    bannerSealSwitchSub: (hero, name) => `${hero} activó ${name}`,
    bannerPortalRevealedTitle: '¡Portal revelado!',
    bannerPortalRevealedSub: (hero, name) => `${hero} activó ${name}`,
    bannerSecretRoomTitle: '¡Sala secreta abierta!',
    bannerSecretPassageTitle: '¡Pasaje secreto abierto!',
    bannerSecretSub: (hero) => `${hero} activó un interruptor secreto`,
    levelUpReady: (lvl) => `¡Subiste a Nivel ${lvl}!`,
    edgePortalRevealed: 'Portal revelado',
    edgeSecretRoom: 'Sala secreta',
    edgeSecretPassage: 'Pasaje secreto',
    secretRoomOpened: '¡Sala secreta desbloqueada!',
    secretPassageOpened: '¡Pasaje secreto abierto!',
    phoenixAuto: (heroName, hp, mp) => `Pluma de Fénix salvó a ${heroName} (${hp} HP / ${mp} MP)`,
    phoenixAlly: (caster, target) => `${caster} revivió a ${target} con Pluma de Fénix`,
    dispelHero: (targetName) => `Disipar: Maldición limpiada de ${targetName}`,
    dispelMonster: (name) => `Disipar: Rasgos eliminados de ${name}`,
    dispelTrap: 'Disipar: Trampa purificada',
    shadowHandsNoTrap: 'Sin trampa en esta casilla (sin gastar ganzúa)',
    shadowHandsMonster: '¡Era un monstruo! Revelado sin gastar ganzúa',
    ritualAltarDestroyed: (altarName, remaining, isMinor) =>
      isMinor
        ? `${altarName} destruido · Monstruos debilitados (-1 POD)`
        : remaining > 0
          ? `${altarName} destruido · Quedan ${remaining} Altares`
          : `${altarName} destruido · ¡Boss vulnerable!`,
    ritualAltarBanner: (isMinor) =>
      isMinor
        ? '⚡ Altar de Ritual Menor destruido · Enemigos debilitados'
        : '⚡ Altar de Ritual destruido · Boss debilitado',
    bossDefeated: (bossName) => `¡${bossName} derrotado! Portal del piso abierto`,
    bossDefeatedBanner: (bossName) => `☠ ¡${bossName} derrotado! · Portal abierto`,
    passiveObjectiveHeal: (heroName, amount) =>
      `Regeneración de Combate (${heroName}): +${amount} HP`,
    mageArcaneRuneReveal: (name, power) => `Runa Arcana reveló a ${name} (POD ${power})`,
    abilityUsed: (name, detail) => `${name}: ${detail}`,
  },
  inventory: {
    useBtn: 'Usar',
    poisonBtn: 'Veneno',
    dropBtn: 'Soltar',
    readOnlyNote: 'Solo lectura en Modo Fantasma',
    quickUseHint: (slots) => `1–${slots} Usar`,
    emptySlotTitle: (slot) => `Ranura ${slot}`,
    emptySlotDesc: 'Guarda aquí pociones, elixires y pergaminos que encuentres en el piso.',
    items: {
      arcane_shield: {
        name: 'Escudo Arcano',
        slotLabel: 'Escudo',
        shortTag: '+1 Escudo',
        shortDesc: 'Añade +1 escudo azul que absorbe daño y bloquea Maldición/Drenaje.',
      },
      magic_pouch: {
        name: 'Bolsa Mágica',
        slotLabel: 'Bolsa',
        shortTag: '+1 Espacio',
        shortDesc: 'Aumenta permanentemente un espacio de inventario.',
      },
      health_potion: {
        name: 'Poción de Vida',
        slotLabel: 'Poción HP',
        shortTag: '+2 HP',
        shortDesc: 'Restaura +2 HP al instante.',
      },
      mana_potion: {
        name: 'Poción de Maná',
        slotLabel: 'Poción MP',
        shortTag: '+2 MP',
        shortDesc: 'Restaura +2 MP al instante.',
      },
      radar_scroll: {
        name: 'Pergamino de Radar',
        slotLabel: 'Radar',
        shortTag: 'Radar cercano',
        shortDesc: 'Revela trampas y monstruos en casillas adyacentes.',
      },
      power_elixir: {
        name: 'Elixir de Fuerza',
        slotLabel: 'Poder',
        shortTag: '+1 POD · 1 piso',
        shortDesc: 'Otorga +1 POD durante todo el piso actual.',
      },
      clarity_elixir: {
        name: 'Elixir de Claridad',
        slotLabel: 'Claridad',
        shortTag: '+2 PER · 1 piso',
        shortDesc: 'Otorga +2 PER durante este piso y escanea a tu alrededor.',
      },
      cleanse_elixir: {
        name: 'Elixir de Purificación',
        slotLabel: 'Purificar',
        shortTag: 'Autolimpieza',
        shortDesc: 'Uso personal: elimina Maldición y Ceguera activas en ti al instante.',
      },
      venom_vial: {
        name: 'Vial de Veneno',
        slotLabel: 'Veneno',
        shortTag: '-2 POD · alcance 2',
        shortDesc: 'Reduce permanentemente -2 POD (mín. 1) a un monstruo revelado o sombrío a hasta 2 casillas.',
      },
      shield_scroll: {
        name: 'Pergamino de Escudo',
        slotLabel: 'Escudo',
        shortTag: '+1 Escudo',
        shortDesc: 'Al usarlo otorga +1 Escudo Arcano que absorbe daño y bloquea estados.',
      },
      phoenix_feather: {
        name: 'Pluma de Fénix',
        slotLabel: 'Revivir',
        shortTag: 'Revive',
        shortDesc: 'Evita tu muerte o revive a un aliado caído con 3 HP y 3 MP.',
      },
      recovery_potion: {
        name: 'Poción de Recuperación',
        slotLabel: 'Recup.',
        shortTag: '+2 HP / +2 MP',
        shortDesc: 'Restaura +2 HP y +2 MP al instante.',
      },
      dispel_scroll: {
        name: 'Pergamino de Dispel',
        slotLabel: 'Dispel',
        shortTag: 'Dispel 5×5',
        shortDesc: 'Elimina 1 rasgo al azar de un monstruo, purifica una trampa especial o limpia estados.',
      },
      banish_scroll: {
        name: 'Pergamino de Destierro',
        slotLabel: 'Destierro',
        shortTag: 'Destierro 3×3',
        shortDesc: 'Expulsa a un monstruo adyacente (0 XP) y recalcula el radar. No afecta Bosses.',
      },
      gem_power: {
        name: 'Gema de Poder',
        slotLabel: 'Gema POD',
        shortTag: '+1 POD perm.',
        shortDesc: 'Gema épica: aumenta permanentemente +1 POD (respeta tope).',
      },
      gem_perception: {
        name: 'Gema de Percepción',
        slotLabel: 'Gema PER',
        shortTag: '+1 PER perm.',
        shortDesc: 'Gema épica: aumenta permanentemente +1 PER (respeta tope).',
      },
      gem_vitality: {
        name: 'Gema de Vitalidad',
        slotLabel: 'Gema HP',
        shortTag: '+1 HP máx.',
        shortDesc: 'Gema épica: aumenta +1 HP máximo y cura +1 HP.',
      },
      gem_mana: {
        name: 'Gema de Maná',
        slotLabel: 'Gema MP',
        shortTag: '+1 MP máx.',
        shortDesc: 'Gema épica: aumenta +1 MP máximo y restaura +1 MP.',
      },
      kings_gem: {
        name: 'Gema del Rey',
        slotLabel: 'Gema Rey',
        shortTag: '+1 Elegir',
        shortDesc: 'Legendaria: elige qué atributo permanente (POD, PER, HP o MP) subir en +1.',
      },
      runic_sword: {
        name: 'Espada Rúnica',
        slotLabel: 'Espada',
        shortTag: 'Tope POD +1',
        shortDesc: 'Equipo rúnico: sube +1 el tope máximo de POD (Tier I → III).',
      },
      arcane_lenses: {
        name: 'Lentes Arcanos',
        slotLabel: 'Lentes',
        shortTag: 'Tope PER +1',
        shortDesc: 'Equipo rúnico: sube +1 el tope máximo de PER (Tier I → III).',
      },
      runic_armor: {
        name: 'Armadura Rúnica',
        slotLabel: 'Armadura',
        shortTag: 'Tope HP +1',
        shortDesc: 'Equipo rúnico: sube +1 el tope máximo de HP (Tier I → III).',
      },
      magic_crown: {
        name: 'Corona Mágica',
        slotLabel: 'Corona',
        shortTag: 'Tope MP +1',
        shortDesc: 'Equipo rúnico: sube +1 el tope máximo de MP (Tier I → III).',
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
    armedBanners: {
      disable_device:
        'Ganzúas (1 Ganzúa) — Elige una casilla oculta adyacente para desarmar (Esc / Clic Der cancelar)',
      rune_seal:
        'Runa de Exploración (1 MP) — Clic Izq en una casilla adyacente para revelar (Esc / Clic Der cancelar)',
      crushing_blow:
        'Golpe Demoledor (1 MP, -1 POD) — Clic en un monstruo revelado adyacente (Esc / Clic Der cancelar)',
      warrior_stun:
        'Aturdir (2 MP) — Clic en un monstruo revelado o sombrío adyacente para expulsarlo (Esc / Clic Der cancelar)',
      shadow_hands:
        'Manos de Sombra (1 MP) — Clic Izq en una casilla oculta adyacente sin gastar ganzúa (Esc / Clic Der cancelar)',
      mage_dispel:
        'Disipar (1 MP) — Clic Izq en un monstruo (quita 1 rasgo al azar), trampa especial o héroe maldito en 5×5 (Esc / Clic Der cancelar)',
      cleric_heal:
        'Curar (1 MP, +2 HP) — Clic sobre tu héroe o un aliado adyacente (Esc / Clic Der cancelar)',
      venom_vial:
        'Vial de Veneno (alcance 2, -2 POD) — Clic Izq en un monstruo revelado (POD > 1) o sombrío (Esc / Clic Der cancelar)',
      dispel_scroll:
        'Pergamino de Dispel — Clic Izq en un monstruo (quita 1 rasgo al azar), trampa especial o héroe maldito en 5×5 (Esc / Clic Der cancelar)',
      banish_scroll:
        'Pergamino de Destierro — Clic Izq en un monstruo adyacente (3×3) para expulsarlo (0 XP) (Esc / Clic Der cancelar)',
    },
    runeFarSightBanner:
      'Runa Arcana (1 MP) — Clic Izq en cualquier casilla resaltada para revelar a distancia (Esc / Clic Der cancelar)',
  },
  sealedMenu: {
    title: 'Sello Rúnico',
    removeSeal: 'Quitar Sello',
    disarm: 'Desarmar',
  },
  monsterCard: {
    tierPrefix: 'Tier',
    shadowBadge: 'SOMBRA',
    shadowTitle: 'Monstruo en las Sombras',
    shadowGuardianTitle: 'Guardián en las Sombras',
    shadowBossTitle: 'Jefe en las Sombras',
    shadowDesc: 'Has detectado un enemigo oculto, pero aún no conoces su poder real.',
    shadowGuardianDesc: 'Su aura azul revela que custodia un sello del portal de este piso.',
    shadowBossDesc: 'El Boss de este piso se oculta bajo un velo. Destruye los Altares del Velo (azules) para exponerlo.',
    shadowHint: 'Usa la Runa (1 MP) sobre esta casilla para revelar su poder real.',
    guardianBadge: 'GUARDIÁN',
    guardianDesc: 'Derrotarlo rompe 1 sello del portal para todo el equipo.',
    bossBadge: 'BOSS',
    bossPowerBreakdown: (base, bonus, count) =>
      `Base ${base} + ${bonus} por ${count} ${count === 1 ? 'Altar' : 'Altares'}`,
    bossStealthBreakdown: (base, bonus) => `SIG Base ${base} + ${bonus} por Altares del Velo`,
    bossHintActiveAltars: (remaining) =>
      `Destruye ${remaining === 1 ? 'el Altar de Ritual restante' : `los ${remaining} Altares de Ritual`} (señal azul) para debilitarlo antes de atacar.`,
    bossHintVulnerable: 'Todos los Altares destruidos · Derrota al Boss para abrir el Portal.',
    bossNoStunNote: 'Inmune a Aturdir / Destierro',
    bossPhaseLabel: (phase) => `FASE ${phase}`,
    miniBossBadge: 'MINI-BOSS 2×2',
    multiTileFlanksRemaining: (remaining, total) => `Flancos activos: ${remaining}/${total}`,
    multiTileCoreLockedFlanks: (remaining) =>
      `Núcleo invulnerable · Derrota ${remaining === 1 ? 'el flanco restante' : `los ${remaining} flancos`} primero.`,
    multiTileCoreLockedAltars: (remaining) =>
      `Núcleo protegido · Destruye ${remaining === 1 ? 'el Altar de Ritual restante' : `los ${remaining} Altares`} primero.`,
    multiTileCoreVulnerable: '¡Núcleo EXPUESTO! Ataca desde cualquier casilla adyacente.',
    multiTileImmuneNotice: 'Inmune a Aturdir (Guerrero) y Pergamino de Destierro.',
    multiTilePhase2BannerTitle: (name) => `¡FASE 2 · ${name.toUpperCase()}!`,
    multiTilePhase2BannerSub: 'Empuja al equipo a las entradas, cubre la Arena de niebla y activa Maestro Trampero.',
    multiTileCoreInvulnToast: (name, flanks, altars) => {
      const parts: string[] = [];
      if (flanks > 0) parts.push(`${flanks} flanco${flanks === 1 ? '' : 's'}`);
      if (altars > 0) parts.push(`${altars} altar${altars === 1 ? '' : 'es'}`);
      return `🛡 ${name} invulnerable (restan ${parts.join(' y ')})`;
    },
    multiTileFlankDefeatedToast: (flank, name, remaining, exposed) =>
      exposed
        ? `⚔ ${flank} destruido · ¡Núcleo expuesto!`
        : `⚔ ${flank} de ${name} destruido (${remaining} rest.)`,
    multiTileMiniBossDefeatedToast: (name, xp, gold, dropName) =>
      dropName
        ? `★ ${name} derrotado · +${xp} XP · +${gold} oro · Soltó ${dropName}`
        : `★ ${name} derrotado · +${xp} XP · +${gold} oro`,
    verdictSafeWin: '✓ Victoria segura · 0 daño',
    verdictWinPrefix: '✓ Victoria',
    verdictWinCurseTag: 'Maldición (-2 POD)',
    verdictWinBlindTag: 'Ceguera (-2 PER)',
    verdictWinShieldBlocks: (blocked) => `✓ Victoria · 🛡 Consume 1 Escudo (bloquea ${blocked})`,
    verdictShieldCurseTag: 'Maldición',
    verdictShieldBlindTag: 'Ceguera',
    verdictShieldDrainTag: '-1 MP',
    verdictLosePrefix: '⚠ Pierdes',
    verdictWeaken: 'Lo debilitas (-1 POD)',
    verdictBreakArmor: 'Rompes su Armadura',
    verdictShieldAbsorb: 'Escudo absorbe el golpe',
    damageChip: (dmg) => `Daño: ${dmg} HP`,
    stealthChip: (stl) => `SIG ${stl}`,
    names: {
      slime_indigo: 'Slime Índigo',
      shadow_bat: 'Murciélago Sombrío',
      goblin_stalker: 'Goblin Acechador',
      runic_skeleton: 'Esqueleto Rúnico',
      crystal_mimic: 'Mímico de Cristal',
      abyss_golem: 'Gólem Abisal',
      void_wraith: 'Espectro del Vacío',
      frost_stalker: 'Acechador de Escarcha',
      astral_lich: 'Liche Astral',
      eclipse_acolyte: 'Acólito del Eclipse',
      eclipse_titan: 'Titán del Eclipse',
      abyssal_archlich: 'Archiliche Abisal',
      magma_colossus: 'Coloso de Magma',
      void_overlord: 'Señor del Vacío',
      crystal_hydra: 'Hidra Cristalina',
      zombie: 'Zombie',
      bandit: 'Bandido',
      dark_fairy: 'Hada Oscura',
      orc: 'Orco',
      giant_toad: 'Sapo Gigante',
      giant_spider: 'Araña Gigante',
      shadow_wolf: 'Lobo Sombrío',
      mummy: 'Momia',
      gargoyle: 'Gárgola',
      earth_elemental: 'Elemental de Tierra',
      water_elemental: 'Elemental de Agua',
      winter_wolf: 'Lobo Albino',
      swamp_witch: 'Bruja del Pantano',
      lesser_demon: 'Demonio Menor',
      ice_elemental: 'Elemental de Hielo',
      fire_elemental: 'Elemental de Fuego',
      fallen_knight: 'Caballero Caído',
      vampire: 'Vampiro',
      void_knight: 'Caballero del Vacío',
      giant_turtle: 'Tortuga Gigante',
      guardian_tree: 'Árbol Guardián',
      giant: 'Gigante',
      yeti: 'Yeti',
      fire_giant: 'Gigante de Fuego',
      red_dragon: 'Dragón Rojo',
      crystal_dragon: 'Dragón de Cristal',
      abyssal_dragon: 'Dragón Abisal',
      boss_ritual_lord: 'Señor del Ritual',
      boss_shadow_stalker: 'Acechador de las Sombras',
      boss_abyss_sovereign: 'Soberano del Abismo',
    },
    breakdown: {
      base: 'Base',
      elite: 'Élite',
      champion: 'Campeón',
      commander: 'Comandante',
      avatar: 'Avatar',
      ambusher: 'Emboscador',
      altar: 'Altar',
      weakened: 'Debilitado',
    },
    traits: {
      BRUTAL: { name: 'Brutal', desc: 'Inflige 2 HP de daño si pierdes el choque.' },
      ARMORED: { name: 'Armadura', desc: 'Bloquea el primer -1 POD al rebotar y se rompe.' },
      MANA_DRAIN: {
        name: 'Drenaje',
        desc: 'Roba 1 MP siempre al combatir (al ganar o rebotar), salvo que se disipe.',
      },
      CURSED: { name: 'Maldito', desc: 'Al vencerlo aplica Maldición (-2 POD el resto del piso).' },
      BLINDING: { name: 'Cegador', desc: 'Al combatirlo aplica Ceguera (-2 PER el resto del piso, mín. 0).' },
      ELITE: { name: 'Élite', desc: '+1 POD y mayor recompensa de XP y Oro.' },
      CHAMPION: { name: 'Campeón', desc: '+2 POD y gran recompensa de XP y Oro.' },
      COMMANDER: { name: 'Comandante', desc: 'Aura de sala: +1 POD a los demás monstruos de esta sala.' },
      AMBUSHER: { name: 'Emboscador', desc: 'Aura de sala: +1 SIG a los demás monstruos de esta sala.' },
      TRAPMASTER: { name: 'M. Trampero', desc: 'Aura de sala: mejora las trampas normales de esta sala.' },
      AVATAR: { name: 'Avatar', desc: '+1 POD por cada otro monstruo vivo en esta sala.' },
    },
  },
  trapCard: {
    categoryLabel: 'TRAMPA',
    disarmHint: 'Desármala con Ganzúa (0 daño y ganas XP).',
    dispelHint: 'Disipar del Mago la convierte en Trampa Normal.',
    variants: {
      NORMAL: {
        name: 'Trampa Normal',
        badge: '1 HP',
        desc: 'Inflige 1 HP de daño al pisarla (el Escudo absorbe primero).',
      },
      DEADLY: {
        name: 'Trampa Letal',
        badge: '2 HP',
        desc: 'Inflige 2 HP de daño al pisarla (el Escudo absorbe primero).',
      },
      DRAIN: {
        name: 'Trampa de Drenaje',
        badge: '1 HP · -1 MP',
        desc: 'Inflige 1 HP de daño y drena -1 MP al pisarla.',
      },
      CURSED: {
        name: 'Trampa Maldita',
        badge: '1 HP · Maldición',
        desc: 'Inflige 1 HP de daño y aplica Maldición (-2 POD el resto del piso).',
      },
      BLINDING: {
        name: 'Trampa Cegadora',
        badge: '1 HP · Ceguera',
        desc: 'Inflige 1 HP de daño y aplica Ceguera (-2 PER el resto del piso, mín. 0).',
      },
    },
  },
  biomes: {
    names: {
      CATACOMBS: 'Catacumbas',
      ENCHANTED_FOREST: 'Bosque Encantado',
      SPORE_SWAMP: 'Pantano de Esporas',
      FROZEN_PEAK: 'Cumbre Helada',
      VOLCANIC_ABYSS: 'Abismo Volcánico',
    },
    noActiveEffects: 'Solo ambiente visual en este piso (sin efectos de sala activos).',
    disableByAltarHint: 'Activa el Altar/Switch Azul en esta sala o en una contigua para desactivarlo.',
    roomPills: {
      DARKNESS: '🌑 Oscuridad · Visión 5×5',
      TRAPS_DENSE: '⚠ Trampas Densas',
      OVERGROWTH: '🌿 Maleza · Enemigos +1 SIG',
      SILENCE_ZONE: '🔇 Zona de Silencio · +1 MP',
      SPORE_FOG: '🍄 Niebla de Esporas · Radar sin color',
      TOXIC_MIASMA: '☠ Miasma Tóxico',
      FRAGILE_ICE: '❄ Hielo Quebradizo',
      CRYSTAL_MIRROR: '🪞 Sala Espejo',
      LAVA_TILES: '🔥 Suelo de Lava',
    },
    overgrowthLabel: 'Maleza',
    silenceActivePill: 'Zona de Silencio · +1 MP',
    lavaTooltipTitle: 'Baldosa de Lava',
    lavaTooltipDesc: 'Inflige 1 HP (absorbible por Escudo) cada vez que pasas sobre ella. No se puede desarmar con Ganzúa.',
    mirrorTooltipTitle: 'Baldosa Espejo',
    mirrorTooltipDesc: 'Refleja la casilla vecina ortogonal (ilusión inofensiva). Desactiva el Cristal Espejo para restaurarla.',
    mirrorDirLabels: { N: 'Norte (↑)', S: 'Sur (↓)', E: 'Este (→)', W: 'Oeste (←)' },
    mirrorTooltipDescDir: (dir) => {
      const labels = { N: 'Norte (↑)', S: 'Sur (↓)', E: 'Este (→)', W: 'Oeste (←)' };
      const label = dir ? labels[dir] : 'vecina';
      return `Refleja la casilla adyacente al ${label} (ilusión inofensiva, sin combate). Desactiva el Cristal Espejo para restaurar la pista real.`;
    },
    effects: {
      DARKNESS: { name: 'Oscuridad', desc: 'Visión limitada a 5×5 dentro de la sala hasta encender el Brasero.' },
      TRAPS_DENSE: { name: 'Mecanismos Antiguos', desc: 'Mayor probabilidad de trampas especiales en la sala.' },
      OVERGROWTH: { name: 'Maleza', desc: '+1 SIGILO a los monstruos de la sala hasta desactivar el Tótem.' },
      SILENCE_ZONE: { name: 'Zona de Silencio', desc: 'Runa y habilidades cuestan +1 MP dentro de la sala.' },
      SPORE_FOG: { name: 'Niebla de Esporas', desc: 'Radar en gris neutro en la sala hasta activar el Altar de Purga.' },
      TOXIC_MIASMA: { name: 'Ecosistema Tóxico', desc: 'Más rasgos y trampas de Maldición y Drenaje en la sala.' },
      FRAGILE_ICE: { name: 'Hielo Quebradizo', desc: 'Se rompe tras 3 pasos, volviéndose intransitable.' },
      CRYSTAL_MIRROR: { name: 'Salas Espejo', desc: 'Algunas baldosas reflejan la pista de una casilla vecina.' },
      LAVA_TILES: { name: 'Baldosas de Lava', desc: 'Dañan 1 HP en cada paso y no se pueden desarmar.' },
    },
    altarActivated: (name) => `${name} activado · Efecto de sala desactivado`,
    altarBanner: (name) => `🔥 ${name} activado`,
    iceCracked: (rem) => `Hielo agrietado (${rem} usos)`,
    iceBroken: 'Hielo roto · Bloqueado',
    lavaDamaged: (dmg) => `Lava: -${dmg} HP`,
    lavaDetected: 'Lava detectada (no desarmable)',
    cannotDisarmLava: 'No puedes desarmar Lava con Ganzúa',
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
      add_2_lockpicks: { name: 'Estuche de Ganzúas', shortTag: '+3 Ganzúas', destination: 'instant' },
      give_shield_scroll: {
        name: 'Pergamino de Escudo',
        shortTag: '+1 Escudo',
        destination: 'inventory',
      },
      give_health_potion: { name: 'Poción de Vida', shortTag: '+2 HP', destination: 'inventory' },
      give_mana_potion: { name: 'Poción de Maná', shortTag: '+2 MP', destination: 'inventory' },
      give_radar_scroll: { name: 'Pergamino de Radar', shortTag: 'Radar cercano', destination: 'inventory' },
      give_power_elixir: { name: 'Elixir de Fuerza', shortTag: '+1 POD · 1 piso', destination: 'inventory' },
      give_clarity_elixir: { name: 'Elixir de Claridad', shortTag: '+2 PER · 1 piso', destination: 'inventory' },
      give_cleanse_elixir: { name: 'Elixir de Purificación', shortTag: 'Autolimpieza', destination: 'inventory' },
      give_venom_vial: { name: 'Vial de Veneno', shortTag: '-2 POD · alcance 2', destination: 'inventory' },
      give_phoenix_feather: { name: 'Pluma de Fénix', shortTag: 'Revive', destination: 'inventory' },
    },
  },
  shop: {
    eyebrow: (floor) => `PISO ${String(floor).padStart(2, '0')} COMPLETADO · MERCADER`,
    title: 'Tienda de la Expedición',
    greetings: [
      '¿Qué vas a llevar hoy, aventurero?',
      '¡Oro fresco, pociones frescas!',
      '¡Si no te alcanza, véndeme tus chucherías!',
      'Trato hecho: sin devoluciones.',
    ],
    nextFloorBonus: (xp, gold) => `+${xp} XP · +${gold} Oro`,
    goldBadge: (gold) => `${gold} Oro`,
    readyBtn: (nextFloor) => `Listo · Piso ${String(nextFloor).padStart(2, '0')} →`,
    waitingTitle: 'Esperando al resto del equipo...',
    readyTag: 'Listo',
    shoppingTag: 'Comprando',
    soldBadge: 'Vendido',
    ghostPhoenixBadge: 'SALVAVIDAS',
    ghostBanner: 'Estás en Modo Fantasma: vende ítems o ahorra para comprar la Pluma de Fénix y revivir al bajar.',
    ghostReviveQueued: (nextFloor) =>
      `✓ Pluma de Fénix comprada: revivirás (3 HP / 3 MP) al iniciar el Piso ${String(nextFloor).padStart(2, '0')}.`,
    buyBtn: 'Comprar',
    unaffordable: 'Oro insuf.',
    invFull: 'Inv. lleno',
    invTitle: (used, max) => `Tu Inventario (${used}/${max})`,
    invEmpty: 'Sin ítems para vender',
    sellBtn: (gold) => `Vender (+${gold} Oro)`,
    sellHintPc: 'Clic Der o selecciona para vender (50%)',
    sellHintTouch: 'Toca un ítem para vender (50%)',
    services: {
      lockpicks: { name: 'Estuche de Ganzúas', shortTag: '+3 Ganzúas', desc: 'Añade 3 ganzúas al instante.' },
      rest_heal: { name: 'Descanso del Mercader', shortTag: '+2 HP · +2 MP', desc: 'Recupera +2 HP y +2 MP al instante.' },
      magic_pouch: { name: 'Bolsa Mágica', shortTag: '+1 Espacio', desc: 'Expande +1 espacio de inventario (máx. 8).' },
    },
  },
  kingsGem: {
    title: 'Gema del Rey',
    subtitle: 'Elige qué atributo permanente subir en +1',
    cappedLabel: 'Tope',
    cancelBtn: 'Cancelar',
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
    sealedByBossTitle: 'Portal Sellado por el Boss',
    sealedByBossEffect: (bossName, remainingAltars) =>
      remainingAltars > 0
        ? `Derrota a ${bossName} para abrir el portal · Destruye ${remainingAltars} ${remainingAltars === 1 ? 'Altar azul' : 'Altares azules'} para debilitarlo.`
        : `Todos los Altares fueron destruidos · Derrota a ${bossName} para desbloquear el portal.`,
    wellTitle: 'Pozo Mágico',
    wellFullWarning: 'Tu salud y maná ya están al máximo. Puedes dejarlo para después.',
    wellFullButCursed: 'Tu salud y maná están llenos, pero beber limpiará tu estado negativo activo.',
    wellFullButBlinded: 'Tu salud y maná están llenos, pero beber limpiará tu Ceguera activa.',
    wellCleanseBadge: '✦ Limpia Maldición',
    wellCleanseBlindBadge: '✦ Limpia Ceguera',
    wellLeave: 'Dejarlo',
    wellDrink: 'Beber',
    portalWaitSelf: (ready, alive) =>
      `Estás en el portal · Esperando al equipo (${ready}/${alive} vivos)`,
    portalWaitOthers: (ready, alive, names) =>
      `Esperando en el portal (${ready}/${alive} vivos): ${names}`,
  },
  levelUp: {
    levelTag: (lvl) => `NIVEL ${lvl}`,
    pendingTag: (n) => `${n} pendientes`,
    title: 'Elige tu Mejora',
    recoveryLine: (hp, mp) => `✦ +${hp} HP · +${mp} MP al reclamar`,
    ghostLine: 'Modo Fantasma · Mejoras el atributo sin recuperar salud hasta revivir',
    newSkillKicker: 'NUEVA HABILIDAD DESBLOQUEADA',
    activeCost: (mp) => `Activo · ${mp} MP`,
    passiveLabel: 'Pasiva',
    statPower: 'PODER',
    statPerception: 'PERCEPCIÓN',
    statVitality: 'VITALIDAD',
    statMana: 'MANÁ',
    maxLine: (from, to) => `Máx. ${from} → ${to}`,
    capReachedLine: (nextLvl) => `Tope actual · sube en Nv ${nextLvl}`,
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
      'La valentía superó por poco a su Poder.',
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
    ghostBarSp: 'Modo Fantasma · Explora el dungeon libremente',
    ghostBarMp: 'Modo Fantasma · Esperando resurrección con Fénix',
    viewSummary: 'Ver Resumen',
  },
  victory: {
    kicker: (lengthName, floor) => `EXPEDICIÓN ${lengthName.toUpperCase()} · PISO ${String(floor).padStart(2, '0')}`,
    title: '¡EXPEDICIÓN COMPLETADA!',
    subtitleSp: (heroName, floor) =>
      `${heroName} venció al Boss final y conquistó los ${floor} pisos de la mazmorra.`,
    subtitleMp: (count, floor) =>
      `El equipo (${count}P) venció al Boss final y conquistó los ${floor} pisos de la mazmorra.`,
    finishNewBtn: 'Finalizar / Nueva Expedición',
    returnLobbyBtn: 'Finalizar / Volver al Lobby',
    continueEndlessBtn: 'Continuar en Modo Infinito',
    endlessNote: 'Bosses recurrentes cada 5 pisos · Sigue descendiendo sin límite',
    waitingHostVictory: 'Esperando a que el anfitrión decida continuar en Modo Infinito o volver al Lobby...',
  },
};

const IN_GAME_EN: InGameTranslations = {
  powerShort: 'PWR',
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
    floorShortPrefix: 'F',
    endlessSuffix: '∞',
    sealsLabel: (broken, total) => `Seals ${broken}/${total}`,
    bossAltarsLabel: (active, total) => `Boss · ${active}/${total} Altars`,
    bossVulnerable: 'Boss vulnerable',
    minorAltarActive: 'Minor Altar active',
    portalOpen: 'Portal open',
    portalHidden: 'Portal hidden',
    portalRevealed: 'Portal revealed',
    secretOpen: 'Secret open',
    pingTitle: 'Network latency',
    zoomResetTooltip: 'Reset map zoom to 100%',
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
    audioMuteLabel: 'Mute audio',
    audioUnmuteLabel: 'Unmute audio',
    audioMuteAll: 'Mute all',
    audioUnmuteAll: 'Unmute all',
    audioMusic: 'Music',
    audioSfx: 'Effects',
    audioDesc: 'Mute or unmute music and sound effects with one tap.',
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
      'If your health reaches 0, your expedition ends.\nArcane Shield absorbs incoming hits and blocks negative effects (Curse & Drain).',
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
    curseBadge: 'Cursed (-2 PWR)',
    curseTitle: 'Active Curse',
    curseDesc:
      'Reduces your effective Power by -2 (min 1) for the rest of this floor.\nCleanse it at a Magic Well, with Mage Dispel, Cleanse Elixir, or by descending.',
    blindBadge: 'Blinded (-2 PER)',
    blindTitle: 'Active Blindness',
    blindDesc:
      'Reduces your effective Perception by -2 (min 0) for the rest of this floor.\nCleanse it at a Magic Well, with Dispel, Cleanse Elixir, or by descending.',
    shadowCloakBadge: (name, charges) => `${name} · ${charges}`,
    shadowCloakCharges: (charges) => `${charges} ${charges === 1 ? 'charge' : 'charges'}`,
    shadowCloakDesc: 'Tap to cancel Cloak of Shadows without refunding Mana.',
    collapseCardAria: 'Collapse hero card',
    expandCardAria: 'Expand hero card',
    goldLabel: 'GOLD',
    goldTitle: 'Gold',
    goldDesc: 'Earned from monsters, traps, treasures, and floor clears.\nSpend it at the Merchant Shop between floors.',
    equipmentTitle: 'Runic Equipment',
    equipmentDesc: 'Each gear tier (I / II / III) raises that stat cap by +1.',
    equipmentSlots: {
      sword: 'Sword',
      lenses: 'Lenses',
      armor: 'Armor',
      crown: 'Crown',
    },
  },
  settings: {
    btnTitle: 'Settings',
    btnDesc: 'Configure HUD size, map zoom, controls, language, and audio.',
    title: 'Settings',
    sectionViewHud: 'View & HUD',
    sectionRadar: 'Radar Reference',
    hudSizeLabel: 'HUD Size',
    mapZoomLabel: 'Map Zoom',
    resetBtn: 'Reset',
    heroCardLabel: 'Hero Card',
    heroCardFull: 'Full',
    heroCardMini: 'Mini',
    sectionControls: 'Controls & Language',
    languageLabel: 'Language',
    touchModeLabel: 'Touch Mode',
    fullscreenLabel: 'Fullscreen',
    tutorialBtn: 'How to Play',
    stateOn: 'On',
    stateOff: 'Off',
    sectionAudio: 'Audio',
  },
  partyPanel: {
    ariaLabel: 'Party status',
    title: (count) => `PARTY (${count}P)`,
    aliveCount: (alive) => `${alive} alive`,
    alive: 'Alive',
    ghost: 'Ghost',
    inPortal: 'At Portal',
    offline: 'Disconnected',
    offlineTimer: (sec) => `Disconnected - ${sec}s`,
    cursedTag: 'Cursed',
    blindedTag: 'Blinded',
  },
  toasts: {
    ariaLabel: 'Quick notifications',
    lockpicks: (amount, total) => `+${amount} ${amount === 1 ? 'Lockpick' : 'Lockpicks'} (${total})`,
    itemCollected: (name) => `Picked up: ${name}`,
    itemUsed: (name, detail) => `${name} (${detail})`,
    itemDropped: (name) => `Dropped: ${name}`,
    inventoryFull: (name) => `Inventory full (${name})`,
    fullHp: 'Your Health is already full',
    fullMana: 'Your Mana is already full',
    alreadyActiveFloor: (name) => `${name} is already active on this floor`,
    noFallenAllies: 'No fallen allies to revive',
    maxShield: 'Your Arcane Shield is already full (1)',
    partyAlreadyShielded: 'Party already shielded',
    antimagicShieldCast: 'Antimagic Shield: party shielded',
    noStatusAilments: 'You have no active Curse or Blindness',
    noVenomTargets: 'No monsters to weaken nearby (PWR > 1 or Shadow)',
    noDispelTargets: 'No valid Dispel targets within 5×5',
    noBanishTargets: 'No monsters to banish within 3×3',
    fullHpAndMana: 'Your HP and MP are already full',
    equipmentMaxTier: 'That gear is already at max Tier III',
    bossesImmuneToStun: 'Bosses are immune to Stun',
    goldCollected: (amount) => `Gold pouch: +${amount} gold`,
    equipmentUpgraded: (name, tier) => `${name} → Tier ${tier} (+1 cap)`,
    dispelRemovedTrait: (trait) => `Dispel removed ${trait}`,
    dispelWeakenedRoom: (trait) => `Dispel removed ${trait} · Room aura weakened!`,
    banishExpelled: (name) => `${name} banished (0 XP)`,
    shopBought: (label, price) => `Bought ${label} (-${price} gold)`,
    shopSold: (name, gold) => `Sold ${name} (+${gold} gold)`,
    venomApplied: (name, loss, newPower, improvised = false) =>
      `${improvised ? 'Improvised Poison' : 'Venom Vial'}: ${name} -${loss} PWR (now ${newPower})`,
    statCapReached: (nextLvl) => `Cap reached for your current level (raises at Lv ${nextLvl})`,
    curseApplied: 'Curse applied (-2 PWR this floor)',
    curseCleansed: 'Curse cleansed',
    blindApplied: 'Blinded applied (-2 PER this floor)',
    blindCleansed: 'Blindness cleansed',
    shieldBlockedCurse: 'Shield absorbed Curse',
    shieldBlockedBlind: 'Shield absorbed Blindness',
    shieldBlockedDrain: 'Shield absorbed Drain',
    shieldBlockedBoth: 'Shield absorbed negative effects',
    magicPouchLeftForParty: 'Bag maxed (8/8): left on the floor for your party',
    magicPouchConverted: (lockpicks, mana) =>
      `Bag 8/8: Pouch converted into +${lockpicks} Lockpick${mana > 0 ? ` & +${mana} MP` : ''}`,
    wellDrunk: (detail) => `Magic Well: ${detail}`,
    wellDrunkMp: (heroName, detail) => `${heroName} drank from the Well (${detail})`,
    runeTrap: 'Rune: Trap revealed & sealed',
    runeShadow: 'Rune: Shadow Monster (?)',
    runePortal: 'Rune: Portal revealed',
    runeLoot: 'Rune: Loot revealed',
    runeSafe: 'Rune: Safe tile revealed',
    runeMonster: (name, power) => `Rune revealed ${name} (PWR ${power})`,
    clericLuck: (detail) => `Blessing of Luck: ${detail}`,
    portalUnlocked: 'All seals broken! Portal unlocked',
    portalSealBroken: (broken, total) => `Portal seal broken (${broken}/${total})`,
    portalRevealed: 'Portal revealed on the map!',
    bannerPortalUnlockedTitle: 'Portal unlocked!',
    bannerSealBrokenTitle: (broken, total) => `Seal broken (${broken}/${total})`,
    bannerSealGuardianSub: (hero, name) => `${hero} defeated ${name}`,
    bannerSealSwitchSub: (hero, name) => `${hero} activated ${name}`,
    bannerPortalRevealedTitle: 'Portal revealed!',
    bannerPortalRevealedSub: (hero, name) => `${hero} activated ${name}`,
    bannerSecretRoomTitle: 'Secret chamber opened!',
    bannerSecretPassageTitle: 'Secret passage opened!',
    bannerSecretSub: (hero) => `${hero} triggered a secret switch`,
    levelUpReady: (lvl) => `Reached Level ${lvl}!`,
    edgePortalRevealed: 'Portal revealed',
    edgeSecretRoom: 'Secret room',
    edgeSecretPassage: 'Secret passage',
    secretRoomOpened: 'Secret room unlocked!',
    secretPassageOpened: 'Secret passage opened!',
    phoenixAuto: (heroName, hp, mp) => `Phoenix Feather saved ${heroName} (${hp} HP / ${mp} MP)`,
    phoenixAlly: (caster, target) => `${caster} revived ${target} with Phoenix Feather`,
    dispelHero: (targetName) => `Dispel: Curse cleansed from ${targetName}`,
    dispelMonster: (name) => `Dispel: Traits stripped from ${name}`,
    dispelTrap: 'Dispel: Special trap purified',
    shadowHandsNoTrap: 'No trap here (no lockpick spent)',
    shadowHandsMonster: 'It was a monster! Revealed without spending a lockpick',
    ritualAltarDestroyed: (altarName, remaining, isMinor) =>
      isMinor
        ? `${altarName} destroyed · Monsters weakened (-1 PWR)`
        : remaining > 0
          ? `${altarName} destroyed · ${remaining} ${remaining === 1 ? 'Altar' : 'Altars'} left`
          : `${altarName} destroyed · Boss vulnerable!`,
    ritualAltarBanner: (isMinor) =>
      isMinor
        ? '⚡ Minor Ritual Altar destroyed · Enemies weakened'
        : '⚡ Ritual Altar destroyed · Boss weakened',
    bossDefeated: (bossName) => `${bossName} defeated! Floor portal unlocked`,
    bossDefeatedBanner: (bossName) => `☠ ${bossName} defeated! · Portal unlocked`,
    passiveObjectiveHeal: (heroName, amount) =>
      `Combat Regeneration (${heroName}): +${amount} HP`,
    mageArcaneRuneReveal: (name, power) => `Arcane Rune revealed ${name} (PWR ${power})`,
    abilityUsed: (name, detail) => `${name}: ${detail}`,
  },
  inventory: {
    useBtn: 'Use',
    poisonBtn: 'Poison',
    dropBtn: 'Drop',
    readOnlyNote: 'Read-only in Ghost Mode',
    quickUseHint: (slots) => `1–${slots} Use`,
    emptySlotTitle: (slot) => `Slot ${slot}`,
    emptySlotDesc: 'Stores potions, elixirs, and scrolls found on the floor.',
    items: {
      arcane_shield: {
        name: 'Arcane Shield',
        slotLabel: 'Shield',
        shortTag: '+1 Shield',
        shortDesc: 'Adds +1 blue shield that absorbs damage and blocks Curse/Drain.',
      },
      magic_pouch: {
        name: 'Magic Pouch',
        slotLabel: 'Pouch',
        shortTag: '+1 Slot',
        shortDesc: 'Permanently expands inventory capacity by 1.',
      },
      health_potion: {
        name: 'Health Potion',
        slotLabel: 'HP Pot',
        shortTag: '+2 HP',
        shortDesc: 'Instantly restores +2 HP.',
      },
      mana_potion: {
        name: 'Mana Potion',
        slotLabel: 'MP Pot',
        shortTag: '+2 MP',
        shortDesc: 'Instantly restores +2 MP.',
      },
      radar_scroll: {
        name: 'Radar Scroll',
        slotLabel: 'Radar',
        shortTag: 'Nearby Radar',
        shortDesc: 'Reveals traps and monsters on adjacent tiles.',
      },
      power_elixir: {
        name: 'Elixir of Power',
        slotLabel: 'Power',
        shortTag: '+1 PWR · 1 floor',
        shortDesc: 'Grants +1 PWR for the entire current floor.',
      },
      clarity_elixir: {
        name: 'Elixir of Clarity',
        slotLabel: 'Clarity',
        shortTag: '+2 PER · 1 floor',
        shortDesc: 'Grants +2 PER for this floor and scans around you.',
      },
      cleanse_elixir: {
        name: 'Cleanse Elixir',
        slotLabel: 'Cleanse',
        shortTag: 'Self Cleanse',
        shortDesc: 'Self-use: instantly removes active Curse and Blindness from you.',
      },
      venom_vial: {
        name: 'Venom Vial',
        slotLabel: 'Venom',
        shortTag: '-2 PWR · range 2',
        shortDesc: 'Permanently reduces a revealed or shadow monster’s Power by -2 (min 1) up to 2 tiles away.',
      },
      shield_scroll: {
        name: 'Scroll of Shield',
        slotLabel: 'Shield',
        shortTag: '+1 Shield',
        shortDesc: 'Grants +1 Arcane Shield on use, absorbing damage and blocking debuffs.',
      },
      phoenix_feather: {
        name: 'Phoenix Feather',
        slotLabel: 'Revive',
        shortTag: 'Revive',
        shortDesc: 'Prevents death or revives a fallen ally with 3 HP & 3 MP.',
      },
      recovery_potion: {
        name: 'Recovery Potion',
        slotLabel: 'Recov.',
        shortTag: '+2 HP / +2 MP',
        shortDesc: 'Restores +2 HP and +2 MP instantly.',
      },
      dispel_scroll: {
        name: 'Scroll of Dispel',
        slotLabel: 'Dispel',
        shortTag: 'Dispel 5×5',
        shortDesc: 'Removes 1 random trait from a monster, purifies a special trap, or cleanses ailments.',
      },
      banish_scroll: {
        name: 'Scroll of Banish',
        slotLabel: 'Banish',
        shortTag: 'Banish 3×3',
        shortDesc: 'Expels an adjacent monster (0 XP) and updates radar. Bosses are immune.',
      },
      gem_power: {
        name: 'Power Gem',
        slotLabel: 'PWR Gem',
        shortTag: '+1 PWR perm.',
        shortDesc: 'Epic gem: permanently increases Power by +1 (respects cap).',
      },
      gem_perception: {
        name: 'Perception Gem',
        slotLabel: 'PER Gem',
        shortTag: '+1 PER perm.',
        shortDesc: 'Epic gem: permanently increases Perception by +1 (respects cap).',
      },
      gem_vitality: {
        name: 'Vitality Gem',
        slotLabel: 'HP Gem',
        shortTag: '+1 Max HP',
        shortDesc: 'Epic gem: increases Max HP by +1 and heals +1 HP.',
      },
      gem_mana: {
        name: 'Mana Gem',
        slotLabel: 'MP Gem',
        shortTag: '+1 Max MP',
        shortDesc: 'Epic gem: increases Max MP by +1 and restores +1 MP.',
      },
      kings_gem: {
        name: "King's Gem",
        slotLabel: 'King Gem',
        shortTag: '+1 Choose',
        shortDesc: 'Legendary: choose which permanent stat (PWR, PER, HP, or MP) to raise by +1.',
      },
      runic_sword: {
        name: 'Runic Sword',
        slotLabel: 'Sword',
        shortTag: 'PWR Cap +1',
        shortDesc: 'Runic gear: raises max PWR cap by +1 (Tier I → III).',
      },
      arcane_lenses: {
        name: 'Arcane Lenses',
        slotLabel: 'Lenses',
        shortTag: 'PER Cap +1',
        shortDesc: 'Runic gear: raises max PER cap by +1 (Tier I → III).',
      },
      runic_armor: {
        name: 'Runic Armor',
        slotLabel: 'Armor',
        shortTag: 'HP Cap +1',
        shortDesc: 'Runic gear: raises max HP cap by +1 (Tier I → III).',
      },
      magic_crown: {
        name: 'Magic Crown',
        slotLabel: 'Crown',
        shortTag: 'MP Cap +1',
        shortDesc: 'Runic gear: raises max MP cap by +1 (Tier I → III).',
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
    armedBanners: {
      disable_device:
        'Lockpicks (1 Lockpick) — Select an adjacent hidden tile to disarm (Esc / Right-click cancel)',
      rune_seal:
        'Exploration Rune (1 MP) — Left-click an adjacent tile to reveal (Esc / Right-click cancel)',
      crushing_blow:
        'Crushing Blow (1 MP, -1 PWR) — Click an adjacent revealed monster (Esc / Right-click cancel)',
      warrior_stun:
        'Stun (2 MP) — Click an adjacent revealed or shadow monster to expel it (Esc / Right-click cancel)',
      shadow_hands:
        'Shadow Hands (1 MP) — Left-click an adjacent hidden tile without spending lockpicks (Esc / Right-click cancel)',
      mage_dispel:
        'Dispel (1 MP) — Left-click a monster (removes 1 random trait), special trap, or cursed hero in 5×5 (Esc / Right-click cancel)',
      cleric_heal:
        'Heal (1 MP, +2 HP) — Click your hero or an adjacent ally (Esc / Right-click cancel)',
      venom_vial:
        'Venom Vial (range 2, -2 PWR) — Left-click a revealed (PWR > 1) or shadow monster (Esc / Right-click cancel)',
      dispel_scroll:
        'Scroll of Dispel — Left-click a monster (removes 1 random trait), special trap, or cursed hero in 5×5 (Esc / Right-click cancel)',
      banish_scroll:
        'Scroll of Banish — Left-click an adjacent monster (3×3) to expel it (0 XP) (Esc / Right-click cancel)',
    },
    runeFarSightBanner:
      'Arcane Rune (1 MP) — Left-click any highlighted tile to reveal at range (Esc / Right-click cancel)',
  },
  sealedMenu: {
    title: 'Rune Seal',
    removeSeal: 'Remove Seal',
    disarm: 'Disarm',
  },
  monsterCard: {
    tierPrefix: 'Tier',
    shadowBadge: 'SHADOW',
    shadowTitle: 'Monster in Shadows',
    shadowGuardianTitle: 'Shadow Guardian',
    shadowBossTitle: 'Boss in Shadows',
    shadowDesc: 'You spotted a lurking enemy, but its exact strength is still unknown.',
    shadowGuardianDesc: 'Its blue aura shows it guards one of this floor’s portal seals.',
    shadowBossDesc: 'This floor’s Boss lurks behind a veil. Destroy Blue Veil Altars to expose it.',
    shadowHint: 'Cast the Rune (1 MP) on this tile to reveal its true stats.',
    guardianBadge: 'GUARDIAN',
    guardianDesc: 'Defeating it breaks 1 portal seal for the entire party.',
    bossBadge: 'BOSS',
    bossPowerBreakdown: (base, bonus, count) =>
      `Base ${base} + ${bonus} from ${count} ${count === 1 ? 'Altar' : 'Altars'}`,
    bossStealthBreakdown: (base, bonus) => `Base STL ${base} + ${bonus} from Veil Altars`,
    bossHintActiveAltars: (remaining) =>
      `Destroy the ${remaining} remaining Ritual ${remaining === 1 ? 'Altar' : 'Altars'} (blue signal) to weaken it before engaging.`,
    bossHintVulnerable: 'All Altars destroyed · Defeat the Boss to unlock the Portal.',
    bossNoStunNote: 'Immune to Stun / Banish',
    bossPhaseLabel: (phase) => `PHASE ${phase}`,
    miniBossBadge: 'MINI-BOSS 2×2',
    multiTileFlanksRemaining: (remaining, total) => `Active flanks: ${remaining}/${total}`,
    multiTileCoreLockedFlanks: (remaining) =>
      `Core invulnerable · Defeat the remaining ${remaining} ${remaining === 1 ? 'flank' : 'flanks'} first.`,
    multiTileCoreLockedAltars: (remaining) =>
      `Core shielded · Destroy the remaining ${remaining} Ritual ${remaining === 1 ? 'Altar' : 'Altars'} first.`,
    multiTileCoreVulnerable: 'Core EXPOSED! Attack from any adjacent tile.',
    multiTileImmuneNotice: 'Immune to Stun (Warrior) and Scroll of Banish.',
    multiTilePhase2BannerTitle: (name) => `PHASE 2 · ${name.toUpperCase()}!`,
    multiTilePhase2BannerSub: 'Party pushed to entrances, Arena re-fogged with hazards, Trapmaster active.',
    multiTileCoreInvulnToast: (name, flanks, altars) => {
      const parts: string[] = [];
      if (flanks > 0) parts.push(`${flanks} ${flanks === 1 ? 'flank' : 'flanks'}`);
      if (altars > 0) parts.push(`${altars} ${altars === 1 ? 'altar' : 'altars'}`);
      return `🛡 ${name} invulnerable (${parts.join(' & ')} left)`;
    },
    multiTileFlankDefeatedToast: (flank, name, remaining, exposed) =>
      exposed
        ? `⚔ ${flank} destroyed · Core exposed!`
        : `⚔ ${flank} of ${name} destroyed (${remaining} left)`,
    multiTileMiniBossDefeatedToast: (name, xp, gold, dropName) =>
      dropName
        ? `★ ${name} defeated · +${xp} XP · +${gold}g · Dropped ${dropName}`
        : `★ ${name} defeated · +${xp} XP · +${gold}g`,
    verdictSafeWin: '✓ Safe victory · 0 damage',
    verdictWinPrefix: '✓ Victory',
    verdictWinCurseTag: 'Curse (-2 PWR)',
    verdictWinBlindTag: 'Blinded (-2 PER)',
    verdictWinShieldBlocks: (blocked) => `✓ Victory · 🛡 Uses 1 Shield (blocks ${blocked})`,
    verdictShieldCurseTag: 'Curse',
    verdictShieldBlindTag: 'Blinded',
    verdictShieldDrainTag: '-1 MP',
    verdictLosePrefix: '⚠ You lose',
    verdictWeaken: 'Weakens it (-1 PWR)',
    verdictBreakArmor: 'Breaks its Armor',
    verdictShieldAbsorb: 'Shield absorbs the hit',
    damageChip: (dmg) => `Damage: ${dmg} HP`,
    stealthChip: (stl) => `STL ${stl}`,
    names: {
      slime_indigo: 'Indigo Slime',
      shadow_bat: 'Shadow Bat',
      goblin_stalker: 'Goblin Stalker',
      runic_skeleton: 'Runic Skeleton',
      crystal_mimic: 'Crystal Mimic',
      abyss_golem: 'Abyssal Golem',
      void_wraith: 'Void Wraith',
      frost_stalker: 'Frost Stalker',
      astral_lich: 'Astral Lich',
      eclipse_acolyte: 'Eclipse Acolyte',
      eclipse_titan: 'Eclipse Titan',
      abyssal_archlich: 'Abyssal Archlich',
      magma_colossus: 'Magma Colossus',
      void_overlord: 'Void Overlord',
      crystal_hydra: 'Crystal Hydra',
      zombie: 'Zombie',
      bandit: 'Bandit',
      dark_fairy: 'Dark Fairy',
      orc: 'Orc',
      giant_toad: 'Giant Toad',
      giant_spider: 'Giant Spider',
      shadow_wolf: 'Shadow Wolf',
      mummy: 'Mummy',
      gargoyle: 'Gargoyle',
      earth_elemental: 'Earth Elemental',
      water_elemental: 'Water Elemental',
      winter_wolf: 'Winter Wolf',
      swamp_witch: 'Swamp Witch',
      lesser_demon: 'Lesser Demon',
      ice_elemental: 'Ice Elemental',
      fire_elemental: 'Fire Elemental',
      fallen_knight: 'Fallen Knight',
      vampire: 'Vampire',
      void_knight: 'Void Knight',
      giant_turtle: 'Giant Turtle',
      guardian_tree: 'Guardian Tree',
      giant: 'Giant',
      yeti: 'Yeti',
      fire_giant: 'Fire Giant',
      red_dragon: 'Red Dragon',
      crystal_dragon: 'Crystal Dragon',
      abyssal_dragon: 'Abyssal Dragon',
      boss_ritual_lord: 'Ritual Lord',
      boss_shadow_stalker: 'Shadow Stalker',
      boss_abyss_sovereign: 'Abyss Sovereign',
    },
    breakdown: {
      base: 'Base',
      elite: 'Elite',
      champion: 'Champion',
      commander: 'Commander',
      avatar: 'Avatar',
      ambusher: 'Ambusher',
      altar: 'Altar',
      weakened: 'Weakened',
    },
    traits: {
      BRUTAL: { name: 'Brutal', desc: 'Deals 2 HP damage if you lose the clash.' },
      ARMORED: { name: 'Armored', desc: 'Blocks the first -1 PWR weaken and breaks.' },
      MANA_DRAIN: {
        name: 'Mana Drain',
        desc: 'Drains 1 MP on every combat (win or bounce) unless dispelled.',
      },
      CURSED: { name: 'Cursed', desc: 'Defeating it inflicts Curse (-2 PWR for the rest of the floor).' },
      BLINDING: { name: 'Blinding', desc: 'Fighting it inflicts Blinded (-2 PER for the rest of the floor, min 0).' },
      ELITE: { name: 'Elite', desc: '+1 PWR and bonus XP & Gold reward.' },
      CHAMPION: { name: 'Champion', desc: '+2 PWR and major XP & Gold reward.' },
      COMMANDER: { name: 'Commander', desc: 'Room aura: +1 PWR to all other monsters in this room.' },
      AMBUSHER: { name: 'Ambusher', desc: 'Room aura: +1 STL to all other monsters in this room.' },
      TRAPMASTER: { name: 'Trapmaster', desc: 'Room aura: upgrades normal traps in this room.' },
      AVATAR: { name: 'Avatar', desc: '+1 PWR per other living monster in this room.' },
    },
  },
  trapCard: {
    categoryLabel: 'TRAP',
    disarmHint: 'Disarm with a Lockpick (0 damage + XP).',
    dispelHint: 'Mage Dispel converts it into a Normal Trap.',
    variants: {
      NORMAL: {
        name: 'Normal Trap',
        badge: '1 HP',
        desc: 'Deals 1 HP damage if stepped on (Shield absorbs first).',
      },
      DEADLY: {
        name: 'Deadly Trap',
        badge: '2 HP',
        desc: 'Deals 2 HP damage if stepped on (Shield absorbs first).',
      },
      DRAIN: {
        name: 'Drain Trap',
        badge: '1 HP · -1 MP',
        desc: 'Deals 1 HP damage and drains -1 MP if stepped on.',
      },
      CURSED: {
        name: 'Cursed Trap',
        badge: '1 HP · Curse',
        desc: 'Deals 1 HP damage and applies Curse (-2 PWR for the rest of the floor).',
      },
      BLINDING: {
        name: 'Blinding Trap',
        badge: '1 HP · Blinded',
        desc: 'Deals 1 HP damage and applies Blinded (-2 PER for the rest of the floor, min 0).',
      },
    },
  },
  biomes: {
    names: {
      CATACOMBS: 'Catacombs',
      ENCHANTED_FOREST: 'Enchanted Forest',
      SPORE_SWAMP: 'Spore Swamp',
      FROZEN_PEAK: 'Frozen Peak',
      VOLCANIC_ABYSS: 'Volcanic Abyss',
    },
    noActiveEffects: 'Visual theme only on this floor (no active room effects).',
    disableByAltarHint: 'Activate the Blue Altar/Switch in this room or a neighbor to disable it.',
    roomPills: {
      DARKNESS: '🌑 Darkness · 5×5 Vision',
      TRAPS_DENSE: '⚠ Dense Traps',
      OVERGROWTH: '🌿 Overgrowth · +1 Enemy STL',
      SILENCE_ZONE: '🔇 Silence Zone · +1 MP',
      SPORE_FOG: '🍄 Spore Fog · Colorless Radar',
      TOXIC_MIASMA: '☠ Toxic Miasma',
      FRAGILE_ICE: '❄ Fragile Ice',
      CRYSTAL_MIRROR: '🪞 Mirror Room',
      LAVA_TILES: '🔥 Lava Floor',
    },
    overgrowthLabel: 'Overgrowth',
    silenceActivePill: 'Silence Zone · +1 MP',
    lavaTooltipTitle: 'Lava Tile',
    lavaTooltipDesc: 'Deals 1 HP (Shield-absorbable) every time you step on it. Cannot be disarmed with a Lockpick.',
    mirrorTooltipTitle: 'Mirror Tile',
    mirrorTooltipDesc: 'Reflects the orthogonally adjacent tile (harmless illusion). Disable the Mirror Crystal to restore true readings.',
    mirrorDirLabels: { N: 'North (↑)', S: 'South (↓)', E: 'East (→)', W: 'West (←)' },
    mirrorTooltipDescDir: (dir) => {
      const labels = { N: 'North (↑)', S: 'South (↓)', E: 'East (→)', W: 'West (←)' };
      const label = dir ? labels[dir] : 'adjacent';
      return `Reflects the adjacent tile to the ${label} (harmless illusion, no combat). Disable the Mirror Crystal to restore true readings.`;
    },
    effects: {
      DARKNESS: { name: 'Darkness', desc: 'Vision limited to 5×5 inside the room until lighting the Brazier.' },
      TRAPS_DENSE: { name: 'Ancient Traps', desc: 'Higher special trap chance inside the affected room.' },
      OVERGROWTH: { name: 'Overgrowth', desc: '+1 STL to monsters in the room until deactivating the Totem.' },
      SILENCE_ZONE: { name: 'Silence Zone', desc: 'Rune and abilities cost +1 MP while inside the room.' },
      SPORE_FOG: { name: 'Spore Fog', desc: 'Neutral gray radar numbers until activating the Purge Altar.' },
      TOXIC_MIASMA: { name: 'Toxic Miasma', desc: 'Higher Curse and Drain odds on monsters and traps in the room.' },
      FRAGILE_ICE: { name: 'Fragile Ice', desc: 'Shatters after 3 steps, becoming impassable.' },
      CRYSTAL_MIRROR: { name: 'Crystal Mirror', desc: 'Some tiles reflect a neighboring tile’s radar clue.' },
      LAVA_TILES: { name: 'Lava Tiles', desc: 'Deal 1 HP per step and cannot be disarmed.' },
    },
    altarActivated: (name) => `${name} activated · Room effect disabled`,
    altarBanner: (name) => `🔥 ${name} activated`,
    iceCracked: (rem) => `Ice cracked (${rem} left)`,
    iceBroken: 'Ice shattered · Blocked',
    lavaDamaged: (dmg) => `Lava: -${dmg} HP`,
    lavaDetected: 'Lava detected (cannot disarm)',
    cannotDisarmLava: 'Cannot disarm Lava with a Lockpick',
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
      add_2_lockpicks: { name: 'Lockpick Kit', shortTag: '+3 Lockpicks', destination: 'instant' },
      give_shield_scroll: {
        name: 'Scroll of Shield',
        shortTag: '+1 Shield',
        destination: 'inventory',
      },
      give_health_potion: { name: 'Health Potion', shortTag: '+2 HP', destination: 'inventory' },
      give_mana_potion: { name: 'Mana Potion', shortTag: '+2 MP', destination: 'inventory' },
      give_radar_scroll: { name: 'Radar Scroll', shortTag: 'Nearby Radar', destination: 'inventory' },
      give_power_elixir: { name: 'Elixir of Power', shortTag: '+1 PWR · 1 floor', destination: 'inventory' },
      give_clarity_elixir: { name: 'Elixir of Clarity', shortTag: '+2 PER · 1 floor', destination: 'inventory' },
      give_cleanse_elixir: { name: 'Cleanse Elixir', shortTag: 'Self Cleanse', destination: 'inventory' },
      give_venom_vial: { name: 'Venom Vial', shortTag: '-2 PWR · range 2', destination: 'inventory' },
      give_phoenix_feather: { name: 'Phoenix Feather', shortTag: 'Revive', destination: 'inventory' },
    },
  },
  shop: {
    eyebrow: (floor) => `FLOOR ${String(floor).padStart(2, '0')} CLEARED · MERCHANT`,
    title: 'Expedition Shop',
    greetings: [
      "What'll it be today, adventurer?",
      'Fresh gold, fresh potions!',
      'Short on coin? Sell me your spares!',
      'Fair prices—no refunds!',
    ],
    nextFloorBonus: (xp, gold) => `+${xp} XP · +${gold} Gold`,
    goldBadge: (gold) => `${gold} Gold`,
    readyBtn: (nextFloor) => `Ready · Floor ${String(nextFloor).padStart(2, '0')} →`,
    waitingTitle: 'Waiting for party...',
    readyTag: 'Ready',
    shoppingTag: 'Shopping',
    soldBadge: 'Sold',
    ghostPhoenixBadge: 'LIFELINE',
    ghostBanner: 'You are in Ghost Mode: sell items or save up for the Phoenix Feather to revive on descent.',
    ghostReviveQueued: (nextFloor) =>
      `✓ Phoenix Feather bought: you will revive (3 HP / 3 MP) entering Floor ${String(nextFloor).padStart(2, '0')}.`,
    buyBtn: 'Buy',
    unaffordable: 'Low gold',
    invFull: 'Bag full',
    invTitle: (used, max) => `Your Inventory (${used}/${max})`,
    invEmpty: 'No items to sell',
    sellBtn: (gold) => `Sell (+${gold} Gold)`,
    sellHintPc: 'Right-click or select to sell (50%)',
    sellHintTouch: 'Tap an item to sell (50%)',
    services: {
      lockpicks: { name: 'Lockpick Kit', shortTag: '+3 Lockpicks', desc: 'Adds 3 lockpicks instantly.' },
      rest_heal: { name: "Merchant's Rest", shortTag: '+2 HP · +2 MP', desc: 'Restores +2 HP and +2 MP instantly.' },
      magic_pouch: { name: 'Magic Pouch', shortTag: '+1 Slot', desc: 'Expands inventory by +1 slot (max 8).' },
    },
  },
  kingsGem: {
    title: "King's Gem",
    subtitle: 'Choose which permanent stat to raise by +1',
    cappedLabel: 'Cap',
    cancelBtn: 'Cancel',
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
    sealedByBossTitle: 'Portal Sealed by Boss',
    sealedByBossEffect: (bossName, remainingAltars) =>
      remainingAltars > 0
        ? `Defeat ${bossName} to unlock the portal · Destroy ${remainingAltars} Blue ${remainingAltars === 1 ? 'Altar' : 'Altars'} to weaken it.`
        : `All Altars destroyed · Defeat ${bossName} to unlock the portal.`,
    wellTitle: 'Magic Well',
    wellFullWarning: 'Your Health and Mana are already full. You can save it for later.',
    wellFullButCursed: 'Your Health and Mana are full, but drinking will cleanse your active debuff.',
    wellFullButBlinded: 'Your Health and Mana are full, but drinking will cleanse your active Blindness.',
    wellCleanseBadge: '✦ Cleanses Curse',
    wellCleanseBlindBadge: '✦ Cleanses Blindness',
    wellLeave: 'Leave it',
    wellDrink: 'Drink',
    portalWaitSelf: (ready, alive) =>
      `Inside the portal · Waiting for party (${ready}/${alive} alive)`,
    portalWaitOthers: (ready, alive, names) =>
      `Waiting at the portal (${ready}/${alive} alive): ${names}`,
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
    capReachedLine: (nextLvl) => `Cap reached · raises at Lv ${nextLvl}`,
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
    ghostBarSp: 'Ghost Mode · Explore the dungeon freely',
    ghostBarMp: 'Ghost Mode · Waiting for a Phoenix revival',
    viewSummary: 'View Summary',
  },
  victory: {
    kicker: (lengthName, floor) => `${lengthName.toUpperCase()} EXPEDITION · FLOOR ${String(floor).padStart(2, '0')}`,
    title: 'EXPEDITION COMPLETE!',
    subtitleSp: (heroName, floor) =>
      `${heroName} defeated the final Boss and conquered all ${floor} floors of the dungeon.`,
    subtitleMp: (count, floor) =>
      `The party (${count}P) defeated the final Boss and conquered all ${floor} floors of the dungeon.`,
    finishNewBtn: 'Finish / New Expedition',
    returnLobbyBtn: 'Finish / Return to Lobby',
    continueEndlessBtn: 'Continue in Endless Mode',
    endlessNote: 'Recurring Bosses every 5 floors · Keep descending endlessly',
    waitingHostVictory: 'Waiting for host to continue Endless Mode or return to Lobby...',
  },
};

const TUTORIAL_ES: TutorialTranslations = {
  ariaLabel: 'Cómo Jugar a Dungeon Sweeper',
  closeAria: 'Cerrar tutorial',
  prevBtn: '← Anterior',
  nextBtn: 'Siguiente →',
  playBtn: '¡A Jugar!',
  slideDotAria: (num, title) => `Diapositiva ${num}: ${title}`,
  slide1: {
    eyebrow: 'OBJETIVO',
    title: 'Meta: Llega al Portal',
    subtitle:
      'No necesitas limpiar ni revelar todo el mapa. Encuentra una ruta segura rodeando peligros hasta el Portal Azul para descender al siguiente piso.',
    startTag: 'Inicio',
    trapTag: 'Trampa',
    portalTag: 'Portal',
    detourCaption: 'Rodea las trampas por baldosas seguras hasta el Portal',
  },
  slide2: {
    eyebrow: 'RADAR',
    title: 'El Radar: Lee las Casillas Alrededor',
    subtitle:
      'Cada número cuenta cuántos elementos ocultos hay en las 8 casillas que te rodean (incluyendo diagonales) y su color indica qué tipo son.',
    gridCaption: '2 Naranja = 1 Peligro + 1 Botín alrededor',
    primariesHeading: '3 Colores Base',
    redLabel: 'Peligro (trampas y monstruos)',
    yellowLabel: 'Botín (ítems y pozos mágicos)',
    blueLabel: 'Portal, altares y secretos',
    mixesHeading: 'Mezclas cuando coinciden',
    mixOrange: 'Naranja: Peligro + Botín',
    mixPurple: 'Morado: Peligro + Portal',
    mixGreen: 'Verde: Botín + Portal',
    mixWhite: 'Blanco: Los 3 a la vez',
  },
  slide3: {
    eyebrow: 'PELIGROS',
    title: 'Dos Tipos de Peligro Rojo',
    subtitle:
      'Un número rojo advierte de trampas o monstruos ocultos alrededor. Saber distinguirlos te mantiene con vida.',
    trapTitle: 'Trampas',
    trapTag: 'Daño al pisar',
    trapStep: 'Si caminas sobre una trampa oculta, detona y pierdes 1 HP (o 1 Escudo).',
    trapSolve: 'Desármala con Ganzúa para ganar XP y despejar el paso sin herirte.',
    monsterTitle: 'Monstruos',
    monsterTag: 'Combate directo',
    monsterStep: 'Caminar hacia un monstruo inicia combate directo comparando su Poder.',
    monsterSolve: 'Tu Percepción y la Runa los revelan antes de chocar; véncelos para subir de nivel.',
  },
  slide4: {
    eyebrow: 'CONTROLES',
    title: 'Tus 4 Acciones Básicas',
    subtitle: 'Combina movimiento táctico con Ganzúas, Runa de Exploración y tus ítems.',
    moveTitle: 'Mover / Atacar',
    movePcBadge: 'WASD / Flechas',
    moveTouchBadge: 'Cruceta Izquierda',
    moveDesc: 'Camina paso a paso por las baldosas y ataca monstruos adyacentes.',
    disarmTitle: 'Desarmar Trampas',
    disarmPcBadge: 'Clic Izq en casilla',
    disarmTouchBadge: 'Botón Ganzúa → Toca casilla',
    disarmDesc: 'Gasta 1 Ganzúa en casillas adyacentes para desarmar trampas y ganar XP.',
    runeTitle: 'Runa de Exploración',
    runePcBadge: 'Clic Der en casilla',
    runeTouchBadge: 'Botón Runa → Toca casilla',
    runeDesc: 'Gasta 1 MP para revelar baldosas seguras, marcar trampas o descubrir monstruos.',
    itemsTitle: 'Usar Ítems',
    itemsPcBadge: 'Clic o teclas 1–4',
    itemsTouchBadge: 'Toca un ítem abajo',
    itemsDesc: 'Bebe pociones, usa elixires del piso o suelta ítems para compartir.',
  },
  slide5: {
    eyebrow: 'COMBATE Y DETECCIÓN',
    title: 'Combate Sin Azar y Detección',
    subtitle:
      'El combate es 100% predecible y tu Percepción descubre enemigos ocultos al caminar cerca.',
    combatHeading: 'Combate Determinista',
    winVerdict: '✓ Vences sin daño (+XP)',
    loseVerdict: '⚠ Recibes daño, pero baja a POD 3 (-1)',
    detectionHeading: '3 Niveles de Detección',
    hiddenLabel: 'Oculto',
    hiddenNote: 'Bajo la niebla',
    shadowLabel: 'Sombrío',
    shadowNote: 'POD oculto',
    revealedLabel: 'Revelado',
    revealedNote: 'Ves poder y rasgos',
    detectionTip:
      'Tu Percepción revela enemigos automáticamente al pasar cerca. Usa la Runa (1 MP) sobre una sombra (?) para ver su poder real.',
  },
  slide6: {
    eyebrow: 'ATRIBUTOS',
    title: 'Los 4 Atributos del Héroe',
    subtitle: 'Al subir de nivel mejoras uno de tus 4 atributos y recuperas +2 HP y +2 MP.',
    hpName: 'Vida (HP)',
    hpDesc:
      'Tu aguante vital. Si llega a 0 pierdes la partida; el Escudo Azul absorbe daño y bloquea efectos negativos.',
    mpName: 'Maná (MP)',
    mpDesc: 'Energía para lanzar la Runa de Exploración y tus habilidades activas de clase.',
    powerName: 'Poder (POD)',
    powerDesc: 'Tu fuerza de combate. Igualar o superar al monstruo garantiza victoria con 0 daño.',
    perceptionName: 'Percepción (PER)',
    perceptionDesc: 'Detecta monstruos ocultos automáticamente al caminar cerca y revela su poder antes.',
  },
  slide7: {
    eyebrow: 'CLASES',
    title: '4 Clases y Poderes por Nivel',
    subtitle:
      'Cada clase inicia con un atributo extra y desbloquea 3 poderes exclusivos. El Pícaro Nv 5 envenena con pociones y Nv 7 cruza peligros con 4 cargas de Capa de Sombras.',
    lv2Tag: 'Nv 3 · Poder Básico',
    lv2Desc: '1 MP · Activo',
    lv4Tag: 'Nv 5 · Pasiva de Clase',
    lv4Desc: 'Siempre activa',
    lv7Tag: 'Nv 7 · Ultimate',
    lv7Desc: '2 MP · Gran impacto',
  },
};

const TUTORIAL_EN: TutorialTranslations = {
  ariaLabel: 'How to Play Dungeon Sweeper',
  closeAria: 'Close tutorial',
  prevBtn: '← Previous',
  nextBtn: 'Next →',
  playBtn: "Let's Play!",
  slideDotAria: (num, title) => `Slide ${num}: ${title}`,
  slide1: {
    eyebrow: 'GOAL',
    title: 'Goal: Reach the Portal',
    subtitle:
      'You do not need to clear the whole board. Find a safe path around dangers to reach the Blue Portal and descend to the next floor.',
    startTag: 'Start',
    trapTag: 'Trap',
    portalTag: 'Portal',
    detourCaption: 'Route around traps across safe tiles to reach the Portal',
  },
  slide2: {
    eyebrow: 'RADAR',
    title: 'The Radar: Read Surrounding Tiles',
    subtitle:
      'Each number counts how many hidden objects sit in the 8 surrounding tiles (including diagonals) and its color tells you what they are.',
    gridCaption: 'Orange 2 = 1 Danger + 1 Loot around',
    primariesHeading: '3 Base Colors',
    redLabel: 'Danger (traps & monsters)',
    yellowLabel: 'Loot (items & magic wells)',
    blueLabel: 'Portal, altars & secrets',
    mixesHeading: 'Mixes when combined',
    mixOrange: 'Orange: Danger + Loot',
    mixPurple: 'Purple: Danger + Portal',
    mixGreen: 'Green: Loot + Portal',
    mixWhite: 'White: All 3 at once',
  },
  slide3: {
    eyebrow: 'HAZARDS',
    title: 'Two Types of Red Danger',
    subtitle:
      'A red number warns of hidden traps or monsters nearby. Telling them apart keeps your run alive.',
    trapTitle: 'Traps',
    trapTag: 'Damage on step',
    trapStep: 'Stepping on a hidden trap triggers it for 1 HP (or breaks 1 Shield).',
    trapSolve: 'Disarm it with a Lockpick to earn XP and clear safe passage without damage.',
    monsterTitle: 'Monsters',
    monsterTag: 'Direct combat',
    monsterStep: 'Walking into a monster starts instant combat comparing your Power.',
    monsterSolve: 'Perception and your Rune expose them early; defeat them to level up.',
  },
  slide4: {
    eyebrow: 'CONTROLS',
    title: 'Your 4 Core Actions',
    subtitle: 'Combine tactical movement with Lockpicks, the Exploration Rune, and your items.',
    moveTitle: 'Move / Attack',
    movePcBadge: 'WASD / Arrows',
    moveTouchBadge: 'Left D-Pad',
    moveDesc: 'Move tile by tile across the dungeon and attack adjacent monsters.',
    disarmTitle: 'Disarm Traps',
    disarmPcBadge: 'Left-click tile',
    disarmTouchBadge: 'Lockpick btn → Tap tile',
    disarmDesc: 'Spend 1 Lockpick on adjacent tiles to disarm traps safely and earn XP.',
    runeTitle: 'Exploration Rune',
    runePcBadge: 'Right-click tile',
    runeTouchBadge: 'Rune btn → Tap tile',
    runeDesc: 'Spend 1 MP to reveal safe tiles, mark traps, or expose hidden monsters.',
    itemsTitle: 'Use Items',
    itemsPcBadge: 'Click or keys 1–4',
    itemsTouchBadge: 'Tap item below',
    itemsDesc: 'Drink potions, activate floor elixirs, or drop items to share with allies.',
  },
  slide5: {
    eyebrow: 'COMBAT & DETECTION',
    title: 'Zero-RNG Combat & Detection',
    subtitle:
      'Combat is 100% deterministic, and your Perception spots hidden foes as you walk near them.',
    combatHeading: 'Deterministic Combat',
    winVerdict: '✓ Win with 0 damage (+XP)',
    loseVerdict: '⚠ You take damage, but it drops to PWR 3 (-1)',
    detectionHeading: '3 Detection Tiers',
    hiddenLabel: 'Hidden',
    hiddenNote: 'Under fog',
    shadowLabel: 'Shadow',
    shadowNote: 'PWR hidden',
    revealedLabel: 'Revealed',
    revealedNote: 'Power & traits visible',
    detectionTip:
      'Perception automatically spots nearby foes as you walk. Cast the Rune (1 MP) on a Shadow (?) to reveal its true Power.',
  },
  slide6: {
    eyebrow: 'ATTRIBUTES',
    title: "The Hero's 4 Attributes",
    subtitle: 'Every level-up upgrades 1 of your 4 attributes and restores +2 HP and +2 MP.',
    hpName: 'Health (HP)',
    hpDesc:
      'Your lifeline. Reaching 0 ends the run; Blue Shield absorbs hits and blocks negative effects.',
    mpName: 'Mana (MP)',
    mpDesc: 'Fuel for casting the Exploration Rune and your active class skills.',
    powerName: 'Power (PWR)',
    powerDesc: 'Your combat strength. Meeting or exceeding a monster guarantees a 0-damage win.',
    perceptionName: 'Perception (PER)',
    perceptionDesc: 'Automatically spots hidden monsters nearby and reveals their Power sooner.',
  },
  slide7: {
    eyebrow: 'CLASSES',
    title: '4 Classes & Level Skills',
    subtitle:
      'Each class starts with a bonus attribute and unlocks 3 unique skills. At Lv 5, the Rogue can poison with potions; at Lv 7, cross dangers with 4 Cloak of Shadows charges.',
    lv2Tag: 'Lv 3 · Basic Skill',
    lv2Desc: '1 MP · Active',
    lv4Tag: 'Lv 5 · Class Passive',
    lv4Desc: 'Always active',
    lv7Tag: 'Lv 7 · Ultimate',
    lv7Desc: '2 MP · High impact',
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
      whatsNewAria: 'Ver novedades de la versión',
      activeMatchKicker: 'PARTIDA ACTIVA',
      reconnectTo: 'Reconectar a',
    },
    whatsNew: {
      title: 'Novedades',
      subtitle: 'Cambios recientes en Dungeon Sweeper',
      latestBadge: 'ACTUAL',
      close: 'Cerrar',
      closeAria: 'Cerrar novedades',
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
      expeditionLengthLabel: 'Duración de Expedición',
      expeditionLengths: {
        SHORT: { name: 'Corta', sub: '5 Pisos · 1 Boss', badge: '5P' },
        MEDIUM: { name: 'Media', sub: '10 Pisos · 2 Bosses', badge: '10P' },
        LONG: { name: 'Larga', sub: '15 Pisos · 3 Bosses', badge: '15P' },
      },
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
      hostControlsLength: 'Solo el anfitrión elige la duración',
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
        bonusShort: '+1 POD',
        roleSummary:
          'Combatiente resistente que debilita monstruos duros, se cura entre pisos y despeja bloqueos con Aturdir.',
        abilities: ABILITIES_ES,
      },
      ROGUE: {
        name: 'Pícaro',
        bonusShort: '+1 PER',
        roleSummary:
          'Explorador táctico que detecta emboscadas, desarma trampas sin ganzúas, envenena con pociones y atraviesa peligros con su Capa de Sombras.',
        abilities: ABILITIES_ES,
      },
      MAGE: {
        name: 'Mago',
        bonusShort: '+1 MP',
        roleSummary:
          'Especialista arcano con +1 MP inicial que elimina rasgos con Disipar a distancia, explora con Runa Arcana y protege al equipo con Escudo Antimágico.',
        abilities: ABILITIES_ES,
      },
      CLERIC: {
        name: 'Clérigo',
        bonusShort: '+1 HP',
        roleSummary:
          'Soporte versátil con más vida, curación directa, probabilidad de botín extra y mejoras de poder.',
        abilities: ABILITIES_ES,
      },
    },
    inGame: IN_GAME_ES,
    tutorial: TUTORIAL_ES,
    tutorialFloor: {
      promptTitle: '¿Es tu primera expedición?',
      promptDesc:
        'Aprende los colores del radar, las ganzúas, la Runa y el combate en un breve Piso 0 guiado.',
      playFloor0Btn: 'Jugar Piso 0 (1 min)',
      skipToFloor1Btn: 'Ya sé jugar, ir al Piso 1',
      dontShowAgain: 'No volver a mostrar este aviso',
      chooserTitle: '¿Cómo quieres aprender?',
      chooserInteractiveTitle: 'Piso 0 Interactivo',
      chooserInteractiveBadge: 'Recomendado · 1 min',
      chooserInteractiveDesc:
        'Aprende jugando paso a paso en una mazmorra de práctica segura.',
      chooserSlidesTitle: 'Guía Visual (7 slides)',
      chooserSlidesDesc:
        'Repasa reglas, mezcla de colores, clases y habilidades ilustradas.',
      floorBadge: 'PISO 00 · TUTORIAL',
      skipBtn: 'Saltar',
      stepProgress: (step, total) => `Paso ${step} de ${total}`,
      guardTrapWarn: '¡Trampa! Desármala con la Ganzúa en lugar de pisarla.',
      guardGolemWarn: 'Es demasiado fuerte para ti ahora mismo. ¡Rodéalo por el pasillo seguro!',
      replenishLockpicks: '+2 Ganzúas de práctica',
      replenishMana: '+2 MP de práctica',
      completeKicker: 'PISO 0 COMPLETADO',
      completeTitle: '¡Entrenamiento Completado!',
      completeDesc:
        'Ya sabes leer los colores del radar, usar ganzúas, lanzar la Runa y elegir tus batallas. ¡Es hora de bajar al Piso 1!',
      startRealRunBtn: 'Iniciar Expedición (Piso 1)',
      backToMenuBtn: 'Volver al Menú',
      steps: {
        zone1_disarm: {
          title: 'Peligro cercano',
          pc: 'Ese 1 rojo avisa que hay una trampa al lado. Usa la Ganzúa en la casilla marcada para desarmarla.',
          touch: 'Ese 1 rojo avisa que hay una trampa al lado. Usa la Ganzúa en la casilla marcada para desarmarla.',
        },
        zone2_reach_orange: {
          title: 'Camino despejado',
          pc: '¡Listo! Las pistas rojas desaparecieron. Avanza a la derecha por el pasillo.',
          touch: '¡Listo! Las pistas rojas desaparecieron. Avanza a la derecha con la cruceta.',
        },
        zone2_cast_rune: {
          title: 'Mezcla naranja',
          pc: 'El 2 naranja combina peligro y botín. Usa la Runa en una casilla marcada para ver qué esconde sin arriesgarte.',
          touch: 'El 2 naranja combina peligro y botín. Usa la Runa en una casilla marcada para ver qué esconde sin arriesgarte.',
        },
        zone2_disarm_trap2: {
          title: '¡Trampa descubierta!',
          pc: 'Desármala con la Ganzúa y observa cómo el 2 naranja se vuelve 1 amarillo.',
          touch: 'Desármala con la Ganzúa y observa cómo el 2 naranja se vuelve 1 amarillo.',
        },
        zone2_collect_loot: {
          title: 'Solo queda el botín',
          pc: 'El 1 amarillo solo señala un objeto. Camina sobre la casilla para recogerlo.',
          touch: 'El 1 amarillo solo señala un objeto. Camina sobre la casilla para recogerlo.',
        },
        golem_approach_shadow: {
          title: 'Explora el desvío',
          pc: 'Acércate a la sala lateral. Al pasar cerca de enemigos ocultos, tu Percepción intenta detectarlos sola.',
          touch: 'Acércate a la sala lateral. Al pasar cerca de enemigos ocultos, tu Percepción intenta detectarlos sola.',
        },
        golem_cast_rune: {
          title: 'Una sombra acecha',
          pc: 'Detectaste algo oculto (?), pero no sabes qué tan fuerte es. Lánzale la Runa para revelarlo por completo.',
          touch: 'Detectaste algo oculto (?), pero no sabes qué tan fuerte es. Lánzale la Runa para revelarlo por completo.',
        },
        golem_inspect_tooltip: {
          title: 'Evalúa antes de pelear',
          pc: 'Haz clic en el monstruo para ver su poder, sus habilidades y qué pasaría si lo atacas.',
          touch: 'Toca al monstruo para ver su poder, sus habilidades y qué pasaría si lo atacas.',
        },
        golem_bypass: {
          title: 'Elige tus batallas',
          pc: 'Es demasiado fuerte y sus golpes te maldicen. No hace falta matar a todos ni desarmar cada trampa: rodéalo y sigue adelante (solo pierdes su XP).',
          touch: 'Es demasiado fuerte y sus golpes te maldicen. No hace falta matar a todos ni desarmar cada trampa: rodéalo y sigue adelante (solo pierdes su XP).',
        },
        zone3_defeat_slime: {
          title: 'Mezcla morada',
          pc: 'El 2 morado combina peligro y salida. Este Slime es más débil que tú: camina hacia él para vencerlo sin daño.',
          touch: 'El 2 morado combina peligro y salida. Este Slime es más débil que tú: camina hacia él para vencerlo sin daño.',
        },
        zone3_enter_portal: {
          title: '¡Portal despejado!',
          pc: 'Sin el monstruo, el número pasó a 1 azul. Entra al Portal para terminar el entrenamiento.',
          touch: 'Sin el monstruo, el número pasó a 1 azul. Entra al Portal para terminar el entrenamiento.',
        },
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
      whatsNewAria: 'View version changelog',
      activeMatchKicker: 'ACTIVE MATCH',
      reconnectTo: 'Reconnect to',
    },
    whatsNew: {
      title: "What's New",
      subtitle: 'Recent changes in Dungeon Sweeper',
      latestBadge: 'LATEST',
      close: 'Close',
      closeAria: 'Close changelog',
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
      expeditionLengthLabel: 'Expedition Length',
      expeditionLengths: {
        SHORT: { name: 'Short', sub: '5 Floors · 1 Boss', badge: '5F' },
        MEDIUM: { name: 'Medium', sub: '10 Floors · 2 Bosses', badge: '10F' },
        LONG: { name: 'Long', sub: '15 Floors · 3 Bosses', badge: '15F' },
      },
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
      hostControlsLength: 'Host chooses expedition length',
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
          'Tactical scout who spots ambushes, disarms traps without lockpicks, poisons with potions, and passes through danger with Cloak of Shadows.',
        abilities: ABILITIES_EN,
      },
      MAGE: {
        name: 'Mage',
        bonusShort: '+1 MP',
        roleSummary:
          'Arcane specialist with +1 starting MP who strips traits & curses with Dispel at range, scouts with Arcane Rune, and protects the party with Antimagic Shield.',
        abilities: ABILITIES_EN,
      },
      CLERIC: {
        name: 'Cleric',
        bonusShort: '+1 HP',
        roleSummary:
          'Versatile support with extra Health, direct healing, bonus loot chances, and party-wide power buffs.',
        abilities: ABILITIES_EN,
      },
    },
    inGame: IN_GAME_EN,
    tutorial: TUTORIAL_EN,
    tutorialFloor: {
      promptTitle: 'First expedition?',
      promptDesc:
        'Learn radar colors, lockpicks, the Rune, and combat in a quick guided Floor 0.',
      playFloor0Btn: 'Play Floor 0 (1 min)',
      skipToFloor1Btn: 'Skip to Floor 1',
      dontShowAgain: "Don't show this again",
      chooserTitle: 'How would you like to learn?',
      chooserInteractiveTitle: 'Interactive Floor 0',
      chooserInteractiveBadge: 'Recommended · 1 min',
      chooserInteractiveDesc:
        'Learn step-by-step inside a safe guided practice dungeon.',
      chooserSlidesTitle: 'Visual Guide (7 slides)',
      chooserSlidesDesc:
        'Browse illustrated rules, color mixes, classes, and skills.',
      floorBadge: 'FLOOR 00 · TUTORIAL',
      skipBtn: 'Skip',
      stepProgress: (step, total) => `Step ${step} of ${total}`,
      guardTrapWarn: 'Trap! Disarm it with your Lockpick instead of stepping on it.',
      guardGolemWarn: 'It is too strong right now. Walk around it along the safe path!',
      replenishLockpicks: '+2 Practice Lockpicks',
      replenishMana: '+2 Practice MP',
      completeKicker: 'FLOOR 0 COMPLETED',
      completeTitle: 'Training Complete!',
      completeDesc:
        'You now know how to read radar colors, use lockpicks, cast the Rune, and pick your battles. Time to enter Floor 1!',
      startRealRunBtn: 'Start Expedition (Floor 1)',
      backToMenuBtn: 'Back to Menu',
      steps: {
        zone1_disarm: {
          title: 'Danger nearby',
          pc: 'That red 1 warns of a trap next to it. Use your Lockpick on the highlighted tile to disarm it.',
          touch: 'That red 1 warns of a trap next to it. Use your Lockpick on the highlighted tile to disarm it.',
        },
        zone2_reach_orange: {
          title: 'Path clear',
          pc: 'Nice! The red clues are gone. Move right along the corridor.',
          touch: 'Nice! The red clues are gone. Move right with the D-Pad.',
        },
        zone2_cast_rune: {
          title: 'Orange mix',
          pc: 'An orange 2 means danger and loot nearby. Cast the Rune on a marked tile to peek safely.',
          touch: 'An orange 2 means danger and loot nearby. Cast the Rune on a marked tile to peek safely.',
        },
        zone2_disarm_trap2: {
          title: 'Trap spotted!',
          pc: 'Disarm it with your Lockpick and watch the orange 2 turn into a yellow 1.',
          touch: 'Disarm it with your Lockpick and watch the orange 2 turn into a yellow 1.',
        },
        zone2_collect_loot: {
          title: 'Loot ahead',
          pc: 'A yellow 1 only marks loot. Step onto the tile to pick it up.',
          touch: 'A yellow 1 only marks loot. Step onto the tile to pick it up.',
        },
        golem_approach_shadow: {
          title: 'Check the side room',
          pc: 'Walk near the side path. Your Perception automatically tries to spot hidden enemies nearby.',
          touch: 'Walk near the side path. Your Perception automatically tries to spot hidden enemies nearby.',
        },
        golem_cast_rune: {
          title: 'A shadow lurks',
          pc: "You sensed something hidden (?), but can't tell how strong it is. Cast the Rune to reveal it fully.",
          touch: "You sensed something hidden (?), but can't tell how strong it is. Cast the Rune to reveal it fully.",
        },
        golem_inspect_tooltip: {
          title: 'Scout before fighting',
          pc: 'Click the monster to inspect its power, traits, and combat outcome.',
          touch: 'Tap the monster to inspect its power, traits, and combat outcome.',
        },
        golem_bypass: {
          title: 'Pick your battles',
          pc: "It's too strong and its hits will curse you. You don't have to clear every monster or trap—walk around it and keep going (you only skip its XP).",
          touch: "It's too strong and its hits will curse you. You don't have to clear every monster or trap—walk around it and keep going (you only skip its XP).",
        },
        zone3_defeat_slime: {
          title: 'Purple mix',
          pc: 'A purple 2 means danger and the exit nearby. This Slime is weaker than you—walk into it for a clean win.',
          touch: 'A purple 2 means danger and the exit nearby. This Slime is weaker than you—walk into it for a clean win.',
        },
        zone3_enter_portal: {
          title: 'Exit clear!',
          pc: 'With the monster gone, the clue turned into a blue 1. Enter the Portal to finish training.',
          touch: 'With the monster gone, the clue turned into a blue 1. Enter the Portal to finish training.',
        },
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
