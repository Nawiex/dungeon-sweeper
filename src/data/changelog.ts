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
    version: '0.14.3',
    date: '2026-12-30',
    title: {
      es: 'Baldosas Espejo Ortogonales e Ilusiones de Monstruo',
      en: 'Orthogonal Mirror Tiles & Monster Illusions',
    },
    items: {
      es: [
        'Las baldosas espejo de Cumbre Helada reflejan únicamente 1 casilla ortogonal adyacente (con borde y chevron direccional).',
        'Anti-MapHack intacto: si la vecina está oculta, el espejo no filtra pista ni criatura hasta que la revelas.',
        'Monstruos adyacentes revelados o Sombríos (?) se reflejan invertidos, translúcidos, sin POD y son inofensivos al pisarlos.',
        'Tooltip bilingüe con la dirección reflejada (N/S/E/O) y restauración instantánea al desactivar el Cristal Espejo.',
      ],
      en: [
        'Frozen Peak mirror tiles reflect strictly 1 orthogonally adjacent tile (with bright edge & directional chevron).',
        'Anti-MapHack intact: hidden neighbors leak nothing until revealed or detected by Perception.',
        'Adjacent revealed or Shadow (?) monsters reflect flipped, translucent, with no POD badge, and are harmless to step on.',
        'Bilingual tooltip shows the reflected direction (N/S/E/W) and mirrors revert immediately when the Crystal is disabled.',
      ],
    },
  },
  {
    version: '0.14.2',
    date: '2026-12-30',
    title: {
      es: 'Despeje Multi-Casilla, Claridad de Biomas y Rareza Épica',
      en: 'Multi-Tile Unclutter, Biome Clarity & Epic Rarity',
    },
    items: {
      es: [
        'Sprites 2×2 y 3×3 más grandes con centro 100% libre, sombra de suelo, esquineros y placa inferior del Núcleo.',
        'Capas visuales claras y perímetro por sala en biomas + Píldora de Sala en el HUD y +1 MP visible en Silencio.',
        'Gemas, Gema del Rey y Equipo Rúnico salen del botín amarillo común (solo Secretas, Mini-Bosses o Tienda).',
        'Tienda limitada a máx. 1 Épico/Legendario (0% P1→2, 25% P2–4, 40% P5+) con precios escalados (15–140g).',
      ],
      en: [
        'Larger 2×2 & 3×3 sprites with unobstructed centers, ground shadow, corner brackets & bottom Core plate.',
        'Distinct tile/perimeter biome visuals + active room HUD pill and highlighted +1 MP costs in Silence Zones.',
        'Stat Gems, King’s Gem & Runic Gear removed from common yellow loot (Secret Rooms, Mini-Bosses or Shop only).',
        'Shop capped at 1 Epic/Legendary slot (0% F1→2, 25% F2–4, 40% F5+) with calibrated prices (15–140g).',
      ],
    },
  },
  {
    version: '0.14.1',
    date: '2026-12-30',
    title: {
      es: 'Alineación Multi-Casilla, Oscuridad en Catacumbas y Oro',
      en: 'Multi-Tile Alignment, Catacombs Darkness & Gold Balance',
    },
    items: {
      es: [
        'Alineación al píxel de sprites y marcos 2×2 / 3×3 con el grid (TILE_PITCH unificado).',
        'Números de radar visibles como badges de alto contraste encima de la huella de Bosses/Mini-Bosses.',
        'Oscuridad persistente en Catacumbas fuera de la sala y Brasero de Luz encendido visible al activarlo.',
        'Economía de oro recortada ~50% con precios de Tienda recalibrados para decisiones tácticas.',
      ],
      en: [
        'Pixel-accurate alignment for 2×2 / 3×3 sprites and frames (unified TILE_PITCH).',
        'Radar numbers rendered as high-contrast corner badges above Boss/Mini-Boss footprints.',
        'Persistent Catacombs darkness from outside the room with lit flaming Brazier landmarks.',
        'Gold income cut ~50% with recalibrated Shop prices for meaningful tactical choices.',
      ],
    },
  },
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
