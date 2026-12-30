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
    version: '0.14.0',
    date: '2026-12-30',
    title: {
      es: 'Motor Multi-Casilla: Mini-Bosses 2×2, Bosses 3×3 y Fase 2',
      en: 'Multi-Tile Engine: 2×2 Mini-Bosses, 3×3 Bosses & Phase 2',
    },
    items: {
      es: [
        '5 Mini-Bosses 2×2 nuevos (Tortuga Gigante, Árbol Guardián, Gigante, Yeti, Gigante de Fuego) + Coloso de Magma e Hidra Cristalina.',
        '2 Dragones Colosales 3×3 nuevos (Dragón Rojo y Dragón Abisal) junto al Dragón de Cristal y los Bosses de Hito.',
        'Combate táctico por Flancos/Extremidades independientes, Núcleo invulnerable, inmunidad a Stun/Destierro y recompensas garantizadas.',
        'Fase 2 dramática de Boss 3×3: empuje sin colisiones a entradas, reinicio con niebla y peligros del bioma + TRAPMASTER.',
      ],
      en: [
        '5 new 2×2 Mini-Bosses (Giant Turtle, Guardian Tree, Giant, Yeti, Fire Giant) + Magma Colossus & Crystal Hydra.',
        '2 new 3×3 Colossal Dragons (Red Dragon & Abyssal Dragon) alongside Crystal Dragon & Milestone Bosses.',
        'Independent Flank/Limb combat, invulnerable Core, Stun/Banish immunity & guaranteed rare Mini-Boss drops.',
        'Dramatic 3×3 Boss Phase 2: collision-free push-back, re-fogged Arena with biome hazards & TRAPMASTER.',
      ],
    },
  },
  {
    version: '0.13.0',
    date: '2026-12-30',
    title: {
      es: 'Bestiario 1×1 por Bioma (19 Monstruos Nuevos)',
      en: 'Biome 1×1 Bestiary (19 New Monsters)',
    },
    items: {
      es: [
        '19 monstruos nuevos 1×1 (Tiers 1–6) con sprites SVG geométricos propios y nombres ES | EN.',
        'Las 14 criaturas clásicas ahora pertenecen a biomas temáticos coherentes.',
        'Generación temática con promoción ELITE / CHAMPION documentada en docs/BIOMES_BALANCE.md.',
        'Galería DEV ?test=sprites reorganizada por Tier 1–7 con fondo de baldosa y etiquetas de bioma.',
      ],
      en: [
        '19 new 1×1 monsters (Tiers 1–6) with crisp Kurzgesagt SVG sprites and ES | EN names.',
        'All 14 classic creatures are now assigned to matching biome pools.',
        'Thematic biome spawning with ELITE / CHAMPION promotion rules in docs/BIOMES_BALANCE.md.',
        'DEV ?test=sprites gallery organized by Tier 1–7 over tile backgrounds with biome tags.',
      ],
    },
  },
  {
    version: '0.12.0',
    date: '2026-12-30',
    title: {
      es: '5 Biomas en Tiers 1–6 y Efectos de Sala',
      en: '5 Biomes in Tiers 1–6 & Room Effects',
    },
    items: {
      es: [
        'Catacumbas, Bosque Encantado, Pantano de Esporas, Cumbre Helada y Abismo Volcánico (Tiers 1–6).',
        'Mecánicas por sala: Oscuridad, Maleza (+1 SIG), Silencio (+1 MP), Niebla gris, Hielo (3 usos), Espejos y Lava.',
        'Altares azules de sala para desactivar efectos ambientales en vivo (SP y MP vía state_delta).',
        'Balance centralizado en biomeBalance.ts, guía en docs/BIOMES_BALANCE.md y selector DEV ?test=biome.',
      ],
      en: [
        'Catacombs, Enchanted Forest, Spore Swamp, Frozen Peak, and Volcanic Abyss (Tiers 1–6).',
        'Room effects: Darkness, Overgrowth (+1 STL), Silence (+1 MP), Spore Fog, Ice (3 uses), Mirrors & Lava.',
        'Blue-channel room altars disable environmental effects live (SP & MP via state_delta).',
        'Central balance in biomeBalance.ts, docs/BIOMES_BALANCE.md, and DEV ?test=biome selector.',
      ],
    },
  },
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
];
