export interface ChangelogEntry {
  version: string;
  date: string;
  title: {
    es: string;
    en: string;
  };
  items: {
    es: string[];
    en: string[];
  };
}

/**
 * Summarized bilingual notes for the latest 4 releases, rendered directly
 * in the in-game "Novedades / What's New" modal without runtime Markdown parsing.
 * Keep in sync with `package.json` and root `CHANGELOG.md`.
 */
export const CHANGELOG_ENTRIES: readonly ChangelogEntry[] = [
  {
    version: '0.9.0',
    date: '2026-12-29',
    title: {
      es: 'Piso 0, HUD Configurable y Zoom',
      en: 'Floor 0, Configurable HUD & Zoom',
    },
    items: {
      es: [
        'Piso 0 interactivo: tutorial guiado con mapa fijo y resaltado de Ganzúa/Runa.',
        'HUD configurable (S / M / L) y tarjeta de héroe colapsable (Mini).',
        'Zoom del mapa (0.55x–1.40x) con pellizco en móvil y rueda en PC.',
        'Menú consolidado de Ajustes (⚙), botón rápido Mute/Unmute e íconos uniformes en inventario.',
      ],
      en: [
        'Interactive Floor 0: guided tutorial on a fixed map with Lockpick/Rune highlights.',
        'Configurable HUD size (S / M / L) and collapsible Mini hero card.',
        'Map zoom (0.55x–1.40x) with pinch-to-zoom on mobile and wheel on desktop.',
        'Consolidated Settings menu (⚙), 1-tap Mute/Unmute, and uniform inventory icons.',
      ],
    },
  },
  {
    version: '0.8.0',
    date: '2026-12-20',
    title: {
      es: 'Bosses, Expediciones y Pozos Mágicos',
      en: 'Bosses, Expeditions & Magic Wells',
    },
    items: {
      es: [
        'Bosses en Pisos 5, 10 y 15 con Altares de Ritual y Modo Infinito.',
        'Selector de duración de expedición (Corta / Media / Larga).',
        'Pozos Mágicos, Portales Sellados/Ocultos, Salas Secretas y Guardianes.',
        'Progresión 3/5/7, variantes de trampas y nuevos ítems (Veneno, Fénix, Bendición Arcana).',
      ],
      en: [
        'Milestone Bosses on Floors 5, 10, and 15 with Ritual Altars and Endless Mode.',
        'Expedition length selector (Short / Medium / Long).',
        'Magic Wells, Sealed/Hidden Portals, Secret Rooms, and Guardian monsters.',
        '3/5/7 progression, trap variants, and new items (Venom, Phoenix, Arcane Blessing).',
      ],
    },
  },
  {
    version: '0.7.0',
    date: '2026-12-18',
    title: {
      es: 'Móvil, PWA e Idioma ES | EN',
      en: 'Mobile, PWA & ES | EN Language',
    },
    items: {
      es: [
        'Controles táctiles con cruceta, clúster Patita de Gato y modo neutro.',
        'Runa de Exploración determinista por capas y toasts efímeros.',
        'Confirmaciones anti-accidente en Portal, Pozos y suministros.',
        'Soporte bilingüe completo (ES | EN) y PWA instalable.',
      ],
      en: [
        'Touch controls with D-Pad, radial action cluster, and neutral mode.',
        'Layered deterministic Exploration Rune and ephemeral toasts.',
        'Anti-accident confirmations for Portals, Magic Wells, and supplies.',
        'Full bilingual support (ES | EN) and installable PWA.',
      ],
    },
  },
  {
    version: '0.6.0',
    date: '2026-12-12',
    title: {
      es: 'Web, Delta Sync y Seguridad',
      en: 'Web Deploy, Delta Sync & Security',
    },
    items: {
      es: [
        'Actualizaciones parciales (state_delta) y structural sharing.',
        'Sanitización anti-maphack, salas privadas y rate limiting en servidor.',
        'Reconexión de 60 s, indicador de ping (ms) y telemetría opcional.',
      ],
      en: [
        'Lightweight state_delta updates with structural sharing.',
        'Anti-maphack sanitization, private rooms, and server rate limiting.',
        '60s reconnect window, ping indicator (ms), and optional telemetry.',
      ],
    },
  },
];
