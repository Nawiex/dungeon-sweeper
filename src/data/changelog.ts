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
    version: '0.14.16',
    date: '2026-12-30',
    title: {
      es: 'Fondos por Bioma, Losetas y Lava',
      en: 'Biome Scenery, Tile Textures & Lava',
    },
    items: {
      es: [
        'Nueva baldosa de Lava de magma fluido estilo Kurzgesagt (sin texto "LAVA") con pulso lento solo en Desktop.',
        'Texturas SVG sutiles y paletas por bioma en las losetas reveladas conservando contraste total del radar.',
        'Siluetas laterales temáticas en HUD Safe Zones con partículas ligeras (desactivadas automáticamente en móvil).',
      ],
      en: [
        'New Kurzgesagt fluid magma Lava tile (no "LAVA" text) with a subtle Desktop-only GPU pulse.',
        'Subtle per-biome SVG tile textures and palettes preserving full radar number contrast.',
        'HUD-safe lateral biome scenery with light particles (automatically hidden on mobile viewports).',
      ],
    },
  },
  {
    version: '0.14.15',
    date: '2026-12-30',
    title: {
      es: 'Destaque de Héroes y Sonido de Monedas',
      en: 'Hero Board Standout & Coin Gain SFX',
    },
    items: {
      es: [
        'Sticker Rim por clase, pedestal táctico doble con 4 marcas cardinales y mini-chevrón flotante sobre tu héroe.',
        'Compatible con Escudo Azul y oculto en Modo Fantasma (sin blur ni filtros SVG).',
        'Nuevo sonido metálico coin_gain.wav al lootear oro y vender ítems en la Tienda (personal en MP).',
      ],
      en: [
        'Class-tinted Sticker Rim, double-ring tactical pedestal with cardinal ticks & bobbing local hero chevron.',
        'Compatible with Blue Shield and cleanly hidden in Ghost Mode (zero blur or SVG filters).',
        'New metallic coin_gain.wav SFX when looting gold or selling items in the Shop (personal in MP).',
      ],
    },
  },
  {
    version: '0.14.14',
    date: '2026-12-30',
    title: {
      es: 'Cierre del Rework de Bestiario (Tiers 4–6)',
      en: 'Bestiary Visual Rework Complete (Tiers 4–6)',
    },
    items: {
      es: [
        'Bruja del Pantano (orbe GPU) y Demonio Menor alado de cuerpo completo en Tier 4.',
        'Caballero Caído (espada mellada y escudo roto) y Vampiro de capa alta carmesí en Tier 5.',
        'Caballero del Vacío de obsidiana con espada energética en Tier 6. 100% del bestiario unificado.',
      ],
      en: [
        'Swamp Witch (GPU orb) & full-body winged Lesser Demon in Tier 4.',
        'Fallen Knight (notched blade & broken shield) & tall-collared Vampire in Tier 5.',
        'Obsidian Void Knight with energy greatsword in Tier 6. 100% of the bestiary is now unified.',
      ],
    },
  },
  {
    version: '0.14.13',
    date: '2026-12-30',
    title: {
      es: 'Rework de 5 Monstruos de Tiers 2 y 3',
      en: '5 Tier 2 & 3 Monsters Rework',
    },
    items: {
      es: [
        'Sapo Gigante gruñón y Araña Gigante con patas segmentadas, racimo de ojos rojos y veneno en Tier 2.',
        'Mímico de Cristal con tapa mordedora GPU, Momia con collar egipcio y vendajes sueltos, y Gárgola de piedra flotante.',
        'Cuerpo completo con contorno #1E1B2E uniforme y cero filtros/blur.',
      ],
      en: [
        'Grumpy Giant Toad & segmented Giant Spider with crimson eye cluster and venom drop in Tier 2.',
        'Crystal Mimic with GPU chomping lid, Mummy with Egyptian collar & swaying wraps, and floating stone Gargoyle.',
        'Full-body silhouettes with uniform #1E1B2E outlines and zero filters/blur.',
      ],
    },
  },
  {
    version: '0.14.12',
    date: '2026-12-30',
    title: {
      es: 'Limpieza de Ítems, Gemas y Retoque Final',
      en: 'Item IDs, Stat Gems & Final Sprite Polish',
    },
    items: {
      es: [
        'IDs limpios: gem_power/perception/vitality/mana, phoenix_feather y shield_scroll (Pergamino de Escudo).',
        '4 cortes geométricos distintos para las Gemas de Stat y nueva mini espada dorada en el Elixir de Fuerza.',
        'Retoque de Slime Índigo, Murciélago Sombrío (aleteo GPU) y Mercader Gnomo armonizado con los 4 Héroes.',
      ],
      en: [
        'Clean item IDs: gem_power/perception/vitality/mana, phoenix_feather & shield_scroll (Scroll of Shield).',
        '4 distinct geometric cuts for Stat Gems and a crisp golden mini-sword inside Power Elixir.',
        'Polished Indigo Slime, Shadow Bat (GPU wing flap) & Gnome Merchant harmonized with the 4 Hero portraits.',
      ],
    },
  },
  {
    version: '0.14.11',
    date: '2026-12-30',
    title: {
      es: 'Rework de los 4 Mini-Bosses 2×2 restantes',
      en: '4 Remaining Mini-Bosses 2×2 Rework',
    },
    items: {
      es: [
        'Árbol Guardián rediseñado como Ent oscuro retorcido con ramas como cuernos, ojos ámbar y barba de raíces.',
        'Yeti peludo encorvado con cuernos negros y fauces rugiendo; Gigante de Fuego con espadón y corona llameante.',
        'Coloso de Magma en V de basalto oscuro y núcleo de lava pulsante. Los 8 Mini-Bosses 2×2 ya usan animación GPU sin blur.',
      ],
      en: [
        'Guardian Tree reworked into a dark twisted Ent with splintered antler branches, amber eyes & root beard.',
        'Hunched shaggy Yeti with curved black horns & roaring jaws; Fire Giant with iron crown & flaming greatsword.',
        'V-shaped basalt Magma Colossus with pulsing lava core. All 8 Mini-Bosses 2×2 now share GPU animation with zero blur.',
      ],
    },
  },
  {
    version: '0.14.10',
    date: '2026-12-30',
    title: {
      es: 'Rework de 6 Monstruos de Tiers 1 y 2',
      en: '6 Tier 1 & 2 Monsters Rework',
    },
    items: {
      es: [
        'Cuerpo completo expresivo para Zombie, Bandido y Hada Oscura (alas animadas GPU) en Tier 1.',
        'Cuerpo completo y armas claras para Goblin Acechador, Esqueleto Rúnico y Orco en Tier 2.',
        'Contorno uniforme #1E1B2E coherente con Héroes, Elementales y Bosses (cero filtros ni blur).',
      ],
      en: [
        'Expressive full-body sprites for Zombie, Bandit & Dark Fairy (GPU-animated wings) in Tier 1.',
        'Full-body armed silhouettes for Goblin Stalker, Runic Skeleton & Orc in Tier 2.',
        'Uniform #1E1B2E outlines matching Heroes, Elementals & Bosses (zero filters or blur).',
      ],
    },
  },
  {
    version: '0.14.9',
    date: '2026-12-30',
    title: {
      es: 'Rework de 5 Mini-Bosses 2×2',
      en: '5 Mini-Bosses 2×2 Visual Rework',
    },
    items: {
      es: [
        'Tortuga Gigante (frontal con caparazón con púas), Árbol Guardián asimétrico y Gigante con garrote.',
        'Hidra Cristalina de 3 cabezas sinuosas y Titán del Eclipse con disco solar dorado y núcleo pectoral.',
        'Animaciones CSS GPU y base apoyada exacto sobre la sombra elíptica del suelo (cero filtros ni blur).',
      ],
      en: [
        'Giant Turtle (frontal spiked shell), asymmetric Guardian Tree & club-wielding Mountain Giant.',
        '3-headed Crystal Hydra & Eclipse Titan with blazing solar disc head and chest core.',
        'GPU-only CSS animations grounded cleanly over the floor shadow ellipse (zero filters or blur).',
      ],
    },
  },
  {
    version: '0.14.8',
    date: '2026-12-30',
    title: {
      es: 'Rework de Lobos, Liches y Señor del Vacío',
      en: 'Wolves, Liches & Void Overlord Rework',
    },
    items: {
      es: [
        'Cuerpo completo y posturas distintas para Lobo Sombrío (T2) y Lobo Albino (T3).',
        'Hechiceros no-muertos rediseñados: Liche Astral (T5) y Archiliche Abisal (T6) con magia animada GPU.',
        'Señor del Vacío (T7) con ojo ciclópeo carmesí-dorado, corona afilada y runas orbitales (cero blur).',
      ],
      en: [
        'Full-body distinct stances for Shadow Wolf (T2) and Winter Wolf (T3).',
        'Reworked undead casters: Astral Lich (T5) & Abyssal Archlich (T6) with GPU-animated magic.',
        'Void Overlord (T7) with crimson-gold cyclopean eye, razor crown & orbiting rune shards (zero blur).',
      ],
    },
  },
  {
    version: '0.14.7',
    date: '2026-12-30',
    title: {
      es: 'Rework Visual de los 4 Héroes y Retratos',
      en: '4 Heroes & Portraits Visual Rework',
    },
    items: {
      es: [
        'Sprites de cuerpo completo y retratos 1:1 con rostros expresivos para Guerrero, Pícara, Mago y Clériga.',
        'Contorno uniforme #1E1B2E coherente con el Mercader Gnomo y los Bosses 3×3 (cero filtros ni blur).',
        'Animaciones de caminar/combate, Escudo Azul y Modo Fantasma 100% intactos.',
      ],
      en: [
        'Full-body sprites and 1:1 bust portraits with expressive faces for Warrior, Rogue, Mage & Cleric.',
        'Uniform #1E1B2E outlines matching the Gnome Merchant and 3×3 Bosses (zero filters or blur).',
        'Walk/combat animations, Blue Shield aura & Ghost Mode preserved 100%.',
      ],
    },
  },
  {
    version: '0.14.6',
    date: '2026-12-30',
    title: {
      es: 'Rework de Gólem, 4 Elementales y Espectro',
      en: 'Golem, 4 Elementals & Wraith Rework',
    },
    items: {
      es: [
        'Cuerpo completo y siluetas expresivas para Gólem Abisal, Tierra, Agua, Hielo, Fuego y Espectro del Vacío.',
        'Contorno uniforme #1E1B2E y lectura clara incluso en pantallas móviles (cero filtros ni blur).',
      ],
      en: [
        'Full-body expressive silhouettes for Abyssal Golem, Earth, Water, Ice, Fire & Void Wraith.',
        'Uniform #1E1B2E outlines for crisp readability even on mobile screens (zero filters or blur).',
      ],
    },
  },
  {
    version: '0.14.5',
    date: '2026-12-30',
    title: {
      es: 'Rework de los 3 Bosses Colosales de Hito',
      en: '3 Milestone Colossal Bosses Rework',
    },
    items: {
      es: [
        'Señor del Ritual: caballero demoníaco con capa rasgada, cuernos rojos y espadón de energía animado.',
        'Acechador de las Sombras: asesino encapuchado con dos cimitarras curvas y volutas de sombra.',
        'Soberano del Abismo: entidad de obsidiana con corona de fuego violeta, núcleo pectoral y cadenas oscilantes.',
      ],
      en: [
        'Ritual Lord: demon knight with torn crimson-lined cape, tall horns & animated energy greatsword.',
        'Shadow Stalker: hooded assassin with dual curved scimitars & geometric shadow wisps.',
        'Abyss Sovereign: obsidian void lord with neon-violet flame crown, chest rift & swaying chains.',
      ],
    },
  },
  {
    version: '0.14.4',
    date: '2026-12-30',
    title: {
      es: 'Bestiario Limpio y Rework de los 3 Dragones Colosales',
      en: 'Bestiary Cleanup & Colossal Dragons Rework',
    },
    items: {
      es: [
        'Eliminados duplicados 1×1: Coloso de Magma, Hidra Cristalina y Titán del Eclipse ahora son exclusivos de Mini-Bosses 2×2.',
        'Nuevos monstruos 1×1 con arte frontal expresivo: Acechador de Escarcha (T4) y Acólito del Eclipse (T5).',
        'Rework completo de los 3 Dragones Colosales 3×3 (Rojo, Cristal y Abisal) con alas, núcleo y aliento animados por GPU.',
      ],
      en: [
        'Removed 1×1 duplicates: Magma Colossus, Crystal Hydra & Eclipse Titan now live exclusively as 2×2 Mini-Bosses.',
        'New expressive frontal 1×1 monsters: Frost Stalker (T4) and Eclipse Acolyte (T5).',
        'Full rework of all 3 Colossal 3×3 Dragons (Red, Crystal & Abyssal) with GPU-animated wings, core & breath.',
      ],
    },
  },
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
