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
    version: '0.11.0',
    date: '2026-12-30',
    title: {
      es: 'Salas Amplias y 6 Nuevos Affixes',
      en: 'Spacious Rooms & 6 New Affixes',
    },
    items: {
      es: [
        'Salas formales ampliadas (4×4–6×6, Miniboss 5×5–6×6, Boss 7×7–9×9 con múltiples entradas).',
        '6 nuevos affixes: Élite, Campeón, Comandante, Emboscador, Maestro Trampero y Avatar.',
        'Auras de sala dinámicas que se recalculan al instante al derrotar, desterrar o usar Dispel.',
        'Coronas/anillos planos, badges SVG, desglose de POD/SIG en tooltip y sandbox ?test=affixes.',
      ],
      en: [
        'Formal enlarged rooms (4×4–6×6, Miniboss 5×5–6×6, Boss 7×7–9×9 with multi-side entrances).',
        '6 new affixes: Elite, Champion, Commander, Ambusher, Trapmaster, and Avatar.',
        'Dynamic room auras recalculated live on kill, banish, stun, or Dispel.',
        'Flat crowns/rings, SVG badges, live PWR/STL breakdown tooltips, and ?test=affixes sandbox.',
      ],
    },
  },
  {
    version: '0.10.0',
    date: '2026-12-29',
    title: {
      es: 'Oro, Tienda, Gemas y Equipo Rúnico',
      en: 'Gold, Shop, Gems & Runic Gear',
    },
    items: {
      es: [
        'Economía de Oro (20 inicial) por monstruos, trampas, tesoros y fin de piso (incluidos Fantasmas).',
        'Tienda entre pisos con 6 ofertas, venta de ítems al 50% y Pluma de Fénix garantizada si moriste.',
        'Gemas de Stat, Gema del Rey (elige stat), Equipo Rúnico Tier I–III (eleva topes) y 3 nuevos consumibles.',
        'Buff de ganzúas (5 iniciales, drops 2–3) y rework de Disipar (elimina 1 rasgo al azar).',
      ],
      en: [
        'Gold economy (20 starting) from monsters, traps, treasures, and floor clears (including Ghosts).',
        'Between-floor Shop with 6 offers, 50% item selling, and guaranteed Phoenix Feather for Ghosts.',
        "Stat Gems, King's Gem (choose stat), Tier I–III Runic Gear (raises caps), and 3 new consumables.",
        'Lockpick buff (5 starting, 2–3 drops) and Dispel rework (removes 1 random trait).',
      ],
    },
  },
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
];
