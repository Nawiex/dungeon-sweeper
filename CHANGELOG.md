# Changelog

Todos los cambios notables de **Dungeon Sweeper** se documentan en este archivo.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto usa [Versionamiento Semántico (`SemVer`)](https://semver.org/lang/es/).

> **Regla de mantenimiento:** Cada vez que se cierre un hito o parche, actualizar en el mismo commit:
> 1. `package.json` (`"version"`, fuente única de verdad para Vite, servidor `/health` y telemetría)
> 2. `CHANGELOG.md` (registro histórico completo)
> 3. `src/data/changelog.ts` (resumen bilingüe `ES | EN` de las últimas 3–4 versiones mostradas en el modal de Novedades)

## [0.14.16] - 2026-12-30

### Changed
- **Parche Final de Rework Visual — Fondos por Bioma, Texturas de Losetas y Baldosa de Lava:**
  - **Baldosa de Lava (`LavaTile2D`):** eliminado por completo el texto `"LAVA"`; ahora es un pozo de magma fluido estilo Kurzgesagt a casilla completa con borde irregular de basalto oscuro (`#241B29`), capas concéntricas `#DC2626` → `#F97316` → `#FACC15`, burbujas geométricas y pulso GPU lento solo en Desktop (`.lava-core-pulse`).
  - **Textura y paleta por bioma en losetas:** 5 `<pattern>` SVG ligeros (`~7%–10%` opacidad) aplicados con un único `<rect>` en losetas reveladas (`CATACOMBS`, `ENCHANTED_FOREST`, `SPORE_SWAMP`, `FROZEN_PEAK`, `VOLCANIC_ABYSS`) manteniendo alto contraste para los 7 colores del radar y `React.memo` intacto.
  - **Fondos escenográficos por bioma (`BiomeSceneryLayer`):** siluetas geométricas laterales (*HUD Safe Zones*, ocultas automáticamente en móvil `pointer: coarse`, `<= 900px`, `<= 520px` alto y sin animaciones en `prefers-reduced-motion: reduce`) con arcos/cadenas (`CATACOMBS`), árboles/luciérnagas (`ENCHANTED_FOREST`), hongos/juncos/esporas (`SPORE_SWAMP`), picos/cristales/nieve (`FROZEN_PEAK`) y acantilados/vetas/brasas (`VOLCANIC_ABYSS`).

## [0.14.15] - 2026-12-30

### Added
- **Destaque Visual de Héroes en Tablero (sin blur, Hito 8D):**
  - **Sticker Rim por clase** (`#FF8A8A` Guerrero, `#6EE7B7` Pícara, `#C4B5FD` Mago, `#FDE68A` Clériga) dibujado como contorno geométrico limpio detrás del sprite y sincronizado con el giro horizontal (`scaleX`).
  - **Pedestal Táctico de doble anillo** bajo los pies (aro exterior en color de clase, aro interior blanco y 4 marcas cardinales) + borde interior sutil de `1.5px` en la casilla actual.
  - **Mini-Chevrón flotante (`▼`)** con rebote GPU vertical sobre el héroe local (se oculta junto con el rim y el pedestal en **Modo Fantasma**; compatible con la barrera de Escudo Azul encima del pedestal).
- **Sonido dedicado de monedas (`coin_gain.wav`):**
  - Sintetizado tintineo metálico de 3 golpes (`~240ms`, `22.05kHz` mono) en `/public/assets/audio/sfx/coin_gain.wav` y registrado en `assetManifest.ts`.
  - Suena de forma **personal** (`localPlayerId`) al **vender en Tienda** (sin `power_cast`/`item_drop`/`item_drink`/`item_scroll`) y al **lootear oro**, aplicando micro-retardo de `90ms` cuando coincide con `combat_win`, `disarm_success` o `loot_*`.

## [0.14.14] - 2026-12-30

### Changed
- **Fase B7 — Cierre del Rework Visual de Bestiario (5 Monstruos `1×1` de Tiers 4, 5 y 6):**
  - Rediseñados **`swamp_witch`**, **`lesser_demon`** (T4), **`fallen_knight`**, **`vampire`** (T5) y **`void_knight`** (T6) en `60×60` estilo Kurzgesagt de cuerpo completo, contorno `#1E1B2E` uniforme y cero filtros/blur.
  - **`swamp_witch`:** bruja flotante con túnica rasgada púrpura/verde pantano, sombrero torcido con seta, báculo retorcido y orbe de veneno verde neón (pulso GPU).
  - **`lesser_demon`:** diablillo carmesí de cuerpo completo con alas oscuras (aleteo rápido GPU), cuernos curvados, cola de flecha, pezuñas y garras brillantes.
  - **`fallen_knight`:** armadura pesada agrietada gris acero, capa rasgada carmesí, yelmo con visera roja encendida, espada mellada y escudo roto.
  - **`vampire`:** capa negra de cuello alto con forro rojo sangre (sway GPU), gema carmesí en el pecho, pico de viuda, colmillos y manos con garras alzadas.
  - **`void_knight`:** caballero de obsidiana élite con grietas de energía violeta/cian, corona de púas, visera en V eléctrica y gran espada del vacío (pulso GPU).
  - Con esta fase, **100% del bestiario**, los 4 héroes, el mercader y los íconos de ítems comparten el mismo estándar visual geométrico.

## [0.14.13] - 2026-12-30

### Changed
- **Fase B6 — Rework Visual de 5 Monstruos `1×1` (Tiers 2 y 3):**
  - Rediseñados **`giant_toad`**, **`giant_spider`** (T2), **`crystal_mimic`** (`mimic.svg`), **`mummy`** y **`gargoyle`** (T3) en `60×60` estilo Kurzgesagt de cuerpo completo, contorno `#1E1B2E` uniforme y cero filtros/blur.
  - **`giant_toad`:** sapo corpulento gruñón con párpados pesados, ojos ámbar y boca curvada hacia abajo.
  - **`giant_spider`:** abdomen elevado con marcas carmesí, 8 patas segmentadas angulares, racimo de ojos rojos y colmillos con gota de veneno verde.
  - **`crystal_mimic`:** cofre de madera y hierro con cristales magenta/cian, tapa animada GPU de mordida, dientes afilados, lengua cristalina y ojos maliciosos.
  - **`mummy`:** postura asimétrica encorvada con brazos extendidos, collar/cinturón egipcio dorado-turquesa, ojos cian y tiras de vendaje sueltas animadas por GPU.
  - **`gargoyle`:** gárgola gótica de piedra pizarra con cuerpo completo flotante, grietas geométricas, cuernos, cola puntiaguda y alas de piedra con aleteo lento GPU.

## [0.14.12] - 2026-12-30

### Changed
- **Fase B8 — Limpieza de IDs/Nombres de Ítems, Rediseño de Gemas + Elixir de Poder y Retoque Final:**
  - **Renombrado completo de IDs** en `/src/engine`, `/server`, hooks, UI, `translations.ts` y tests: `scroll_power/perception/vitality/mana` → **`gem_power`/`gem_perception`/`gem_vitality`/`gem_mana`**, `phoenix_scroll` → **`phoenix_feather`**, `arcane_blessing_scroll` → **`shield_scroll`** (y suministros `give_shield_scroll`, `give_phoenix_feather`).
  - **Nombre unificado de `shield_scroll`:** `Pergamino de Escudo` (`Escudo`) en `ES` / `Scroll of Shield` (`Shield`) en `EN`.
  - **4 formas geométricas distintas para Gemas de Stat:** Rubí triangular/punta de flecha (`gem_power`), Zafiro marquesa/ojo facetado (`gem_perception`), Esmeralda octogonal (`gem_vitality`) y Amatista hexagonal/gota (`gem_mana`).
  - **Nuevo icono de `power_elixir`:** mini espada vertical dorada-blanca centrada dentro del frasco rojo (reemplaza la flecha diagonal).
  - **Retoque final de coherencia visual (contorno `#1E1B2E` uniforme, cero filtros/blur):** actualizados `slime.svg` (sombreado en capas, burbujas internas, reflejo curvo y ceño travieso), `bat.svg` (alas geométricas con nervaduras y aleteo GPU, orejas estilizadas, ceño marcado y colmillos) y `GnomeMerchantSvg.tsx` (ojos expresivos, sombreado de barba/gorro/delantal armonizado con los retratos de los 4 Héroes y prefijos `useId()`).

## [0.14.11] - 2026-12-30

### Changed
- **Rework Visual de los 4 Mini-Bosses `2×2` restantes (`guardian_tree`, `yeti`, `fire_giant`, `magma_colossus`):**
  - **`guardian_tree` (Árbol Guardián):** eliminada la copa verde redonda; ahora es un Ent oscuro de corteza carbón con ramas astilladas como cuernos, ojos ámbar brillantes, barba larga de raíces y garras afiladas de madera.
  - **`yeti` (Yeti):** bestia encorvada de pelaje blanco hueso con sombras gris-azulado, rostro carbón, cuernos negros curvos, fauces rugiendo con colmillos y brazo izquierdo con garras alzado (animado por GPU).
  - **`fire_giant` (Gigante de Fuego):** señor de la guerra volcánico con corona de hierro negro, cabello y barba llameantes, pecho con grietas de magma, hebilla de calavera en llamas y espadón llameante cruzando la parte superior (animado por GPU).
  - **`magma_colossus` (Coloso de Magma):** titán en V de placas de basalto oscuro envolviendo un núcleo incandescente de lava naranja-amarillo (pulso GPU), cabeza con sonrisa dentada en zigzag y puños volcánicos gigantes.
  - **Integración completa:** los **8 Mini-Bosses `2×2`** se renderizan ahora vía `MiniBossSvg` inline con animaciones CSS GPU y cero filtros/blur (`viewBox="0 0 120 120"`, contorno `#1E1B2E` uniforme y `.svg` sincronizados en `/public/assets/sprites/monsters/`).

## [0.14.10] - 2026-12-30

### Changed
- **Fase B5 — Rework Visual de 6 Monstruos `1×1` (Tiers 1 y 2):** Rediseñados `zombie`, `bandit`, `dark_fairy` (T1), `goblin_stalker` (`goblin.svg`), `runic_skeleton` (`skeleton.svg`) y `orc` (T2) en `60×60` estilo Kurzgesagt de cuerpo completo (contorno `#1E1B2E` uniforme, pies apoyados salvo `dark_fairy`, cero filtros/blur) con aleteo rápido GPU para `dark_fairy` y `animationType: 'breathe'` en `goblin_stalker` y `runic_skeleton`.

## [0.14.9] - 2026-12-30

### Changed
- **Fase B4 — Rework Visual de 5 Mini-Bosses `2×2`:** Rediseñados `giant_turtle`, `guardian_tree`, `giant`, `crystal_hydra` y `eclipse_titan` (`titan.svg`) en `120×120` estilo Kurzgesagt de cuerpo completo **frontal/3/4** (eliminando el *top-down* de la tortuga, contorno `#1E1B2E` uniforme, pies apoyados en la base para calzar exacto sobre la sombra elíptica, cero filtros/blur) con animaciones CSS GPU integradas en `MonsterSprite.tsx` (`MiniBossSvg`), `MultiTileBossLayer.tsx` y `DevSandbox.tsx`.

## [0.14.8] - 2026-12-30

### Changed
- **Fase B3-B — Rework Visual de 5 Monstruos `1×1`:** Rediseñados `shadow_wolf` (T2), `winter_wolf` (T3), `astral_lich` (`lich.svg`, T5), `abyssal_archlich` (`archlich.svg`, T6) y `void_overlord` (T7) en `60×60` estilo Kurzgesagt de cuerpo completo (contorno `#1E1B2E` uniforme, perspectiva frontal/3/4, cero filtros/blur) con animaciones ligeras GPU para estrellas astrales, núcleo abisal y runas orbitales.

## [0.14.7] - 2026-12-30

### Changed
- **Rework Visual de los 4 Héroes (Tablero + Retratos):** Rediseñados los 8 SVGs (`warrior`, `rogue`, `mage` y `cleric`, cuerpo completo + bustos `*_portrait.svg`) en `64×64` estilo Kurzgesagt táctico con contorno `#1E1B2E` uniforme, rostros expresivos y coherencia 1:1 entre tablero y retrato (cero filtros/blur):
  - **Guerrero:** sin casco cerrado, cabello castaño despeinado, ojos azul intenso, barba corta, capa/bufanda roja, armadura plateada con tabardo crema-carmesí y espada ancha diagonal.
  - **Pícara:** capucha verde bosque, rostro en media sombra con mechón lateral oscuro, armadura esmeralda con correas de cuero marrón, daga al frente y empuñadura a la espalda.
  - **Mago:** sombrero ancho puntiagudo con pluma azul, hebilla dorada y runas celestes, cabello plateado, sonrisa confiada, bufanda púrpura rasgada y orbe cian con pulso GPU.
  - **Clériga:** toca negra con ribete dorado, ojos dorados luminosos sin pupilas, armadura oscura con manto amarillo-dorado, tomo sagrado brillante y báculo de cruz oscura.

## [0.14.6] - 2026-12-30

### Changed
- **Fase B3-A — Rework Visual de 6 Monstruos `1×1`:** Rediseñados `abyss_golem` (`golem.svg`), `earth_elemental`, `water_elemental`, `ice_elemental`, `fire_elemental` y `void_wraith` (`wraith.svg`) en `60×60` estilo Kurzgesagt de cuerpo completo (contorno `#1E1B2E` uniforme, perspectiva frontal/3/4, expresiones intensas, cero filtros/blur) para lectura nítida incluso a `40px` en móvil.

## [0.14.5] - 2026-12-30

### Changed
- **Fase B2 — Rework Completo de los 3 Bosses Colosales `3×3` de Hito:** Rediseñados `boss_ritual_lord` (Señor del Ritual), `boss_shadow_stalker` (Acechador de las Sombras) y `boss_abyss_sovereign` (Soberano del Abismo) en `180×180` estilo Kurzgesagt de cuerpo completo (contorno `#1E1B2E` uniforme, cero filtros/blur) con animaciones CSS GPU de capa, espada de energía, cimitarras duales, volutas de sombra, cadenas y núcleos pulsantes (`MonsterSprite.tsx`, `MultiTileBossLayer.tsx`, `DevSandbox.tsx` y `.svg` sincronizados en `/public/assets/sprites/monsters/`).

## [0.14.4] - 2026-12-30

### Changed
- **Fase B1 — Limpieza de Escala del Bestiario:**
  - Eliminados duplicados `1×1` de `magma_colossus` (T6) y `crystal_hydra` (T7); ahora existen exclusivamente como Mini-Bosses `2×2`.
  - Promovido `eclipse_titan` (T5) al catálogo `MINIBOSS_CATALOG` (`2×2`, `FROZEN_PEAK` / `VOLCANIC_ABYSS`) y reemplazado en `1×1` Tier 5 por **`eclipse_acolyte` (`Acólito del Eclipse` / `Eclipse Acolyte`)**.
  - Reemplazado `crystal_wyrm` (`1×1` Tier 4) por **`frost_stalker` (`Acechador de Escarcha` / `Frost Stalker`)** para reservar las siluetas de dragón únicamente a los Bosses Colosales `3×3`.
- **Rework Completo de los 3 Dragones Colosales `3×3`:** Rediseñados `red_dragon`, `crystal_dragon` y `abyssal_dragon` (cuerpo completo frontal/3/4 estilo Kurzgesagt, contorno `#1E1B2E` uniforme, cero filtros/blur) con animaciones CSS GPU de aleteo, núcleo, aliento y levitación (`MonsterSprite.tsx` / `MultiTileBossLayer.tsx` / `DevSandbox.tsx` y `.svg` sincronizados en `/public/assets/sprites/monsters/`).

## [0.14.3] - 2026-12-30

### Fixed
- **Baldosas Espejo (`CRYSTAL_MIRROR`) estrictamente adyacentes (`distance = 1`) y Anti-MapHack:** Toda baldosa espejo ahora guarda `mirrorDir: 'N' | 'S' | 'E' | 'W'` apuntando únicamente a una casilla ortogonal adyacente (prefiriendo la misma sala). En `radarSystem.ts`, si la casilla vecina está `hidden` o contiene un monstruo vivo, el espejo limpia su señal (`0`) para no filtrar niebla ni superponer números; `server/security.ts` oculta `isMirrorTile`/`mirrorDir`/`mirrorSource` en baldosas ocultas y expone solo `mirrorDir` (nunca `mirrorSource`) en reveladas.
- **Reflejo en vivo tras cada acción:** Todos los llamados `computeRadarSignals(nextGrid)` en `gameEngine.ts` y `coopEngine.ts` ahora pasan `state.rooms` y refrescan espejos al revelar casillas o detectar monstruos.

### Changed
- **Reflejo visual de Monstruos + Flecha Direccional + Tooltip:** En [DungeonTile2D.tsx](src/components/DungeonTile2D.tsx), el borde de la baldosa espejo muestra trazo cian-blanco y micro-chevron (`▴`/`▾`/`◂`/`▸`) hacia `mirrorDir`. Los monstruos revelados o Sombríos (`?`) adyacentes se reflejan invertidos horizontalmente (`scale(-1, 1)`), translúcidos (`0.58`), sin badge rojo `POD`, con rombo de cristal cian y son 100% inofensivos al caminar encima. Los números reflejados muestran contorno cian cristalino y el tooltip (`ES | EN`) indica la dirección exacta reflejada.

## [0.14.2] - 2026-12-30

### Changed
- **Despeje Visual en Mini-Bosses `2×2` y Bosses `3×3`:** [MultiTileBossLayer.tsx](src/components/MultiTileBossLayer.tsx) elimina la píldora central y los recuadros internos permanentes sobre los flancos. Ahora el sprite escala al `102%–103%` con sombra elíptica plana de suelo, esquineros tácticos sutiles, badges compactos en las esquinas exteriores (`POD`/`?`/`✕`), resaltado de flanco solo en hover/apuntado y placa de estado del Núcleo anclada al borde inferior-centro.
- **Claridad Visual en Salas de Bioma y HUD:** Añadidas capas SVG planas ligeras sobre las baldosas de `SPORE_FOG`, `OVERGROWTH`, `SILENCE_ZONE`, `TOXIC_MIASMA` y `CRYSTAL_MIRROR` reforzado, perímetros de sala mientras `effectActive === true`, **Píldora de Sala Activa** en el HUD (con hint de Altar Azul) y resaltado ámbar/rojo de costos aumentados (`+1 MP`) en la Patita de Gato dentro de `SILENCE_ZONE`.
- **Rareza Estricta y Precios de Ítems Épicos/Legendarios:** Gemas de Stat, `Gema del Rey` y Equipo Rúnico quedan excluidos del botín amarillo común (solo Salas Secretas, Mini-Bosses `2×2` o Tienda); `Pluma de Fénix` y `Destierro` bajan a peso `1` desde Piso `2+`. La Tienda limita a **máximo `1` oferta Épica/Legendaria por piso** (`0%` en Piso 1→2, `25%` en Pisos 2–4, `40%` en Pisos 5+, manteniendo la excepción de `Pluma de Fénix` garantizada para Fantasmas en MP) con precios calibrados: Comunes `15–20g`, Poco Comunes `25–32g`, Raros `40–50g`, Épicos `85–105g`, Legendario `140g`.

## [0.14.1] - 2026-12-30

### Fixed
- **Alineación exacta de Monstruos Multi-Casilla (`2×2` / `3×3`):** [MultiTileBossLayer.tsx](src/components/MultiTileBossLayer.tsx) ahora importa `TILE_SIZE`, `TILE_GAP` (`5`) y `TILE_PITCH` (`65`) directamente desde `DungeonTile2D.tsx` (eliminando el desfase acumulado de `1 px/casilla`).
- **Badges de Radar sobre huellas Multi-Casilla:** Los números de radar bajo un `2×2` o `3×3` ahora se renderizan como pastillas de alto contraste **encima** del sprite en esquinas libres (respetando `SPORE_FOG` y el color tricolor).
- **Oscuridad persistente en Catacumbas (`DARKNESS`):** Las salas oscuras ahora permanecen en penumbra incluso cuando el jugador está **fuera** de la sala, iluminando únicamente el radio `5×5` alrededor de cada héroe vivo.
- **Brasero de Luz encendido visible:** Al activar el `biome_altar` de una sala oscura, el brasero permanece iluminado en el mapa con una llama geométrica plana (y los demás altares de sala muestran un sello verde/cian activado en vez de atenuarse).

### Changed
- **Rebalanceo de Economía de Oro (`GOLD_BALANCE` / `SHOP_BALANCE`):** Recorte ~50% de ingresos (`STARTING_GOLD: 10`, monstruos `3..30g`, trampas `1–2g`, bolsas `7+2/piso`, fin de piso `6+2×piso`, bonos multi-casilla ajustados) y recalibración de precios de Tienda (`12–14g` básicos, `34g` `Pluma de Fénix`/`Destierro`, `38g` Gemas, `40g` Equipo Rúnico, `56g` `Gema del Rey`) para restaurar el valor táctico de elegir y vender ítems sin bloquear el rescate de Fantasmas en Multiplayer.

## [0.14.0] - 2026-12-30

### Added
- **Motor Multi-Casilla (`multiTileBossSystem.ts`):** Arquitectura `2×2` (`MINIBOSS`) y `3×3` (`BOSS`) con `core` invulnerable mientras queden flancos/altares activos, silueta revelada al entrar a la sala sin saturar el radar tricolor, flancos en Sombra (`?`) inspeccionables con Percepción y Runa (`1 MP`), inmunidad a `Stun`/`Banish`, bloqueo de parada para `Cloak of Shadows` y sincronización completa en `/server` (`state_delta` + Anti-MapHack).
- **Mini-Bosses `2×2` (Pisos 3, 7, 12+):** 5 monstruos nuevos (`giant_turtle`, `guardian_tree`, `giant`, `yeti`, `fire_giant`) + `magma_colossus` y `crystal_hydra` con 2 flancos opuestos, perímetro caminable garantizado y drop raro garantizado al caer el Núcleo.
- **Bosses Colosales `3×3` + Fase 2 (Pisos 5, 10, 15, Infinito):** Agregados `red_dragon`, `abyssal_dragon` y `crystal_dragon` junto a los 3 Bosses de Hito en Arena `>= 7×7`. Al caer la 4.ª extremidad, **Fase 2** empuja a todos los jugadores fuera de la Arena sin superponerse, cubre la Arena de niebla, genera peligros temáticos (`LAVA`, `FRAGILE_ICE`, trampas especiales), activa `TRAPMASTER` y expone el Núcleo.
- **Renderizado SVG Plano y Sandbox DEV:** `MultiTileBossLayer.tsx` (Hito 8D, sin blur/filtros), 7 nuevos SVGs Kurzgesagt (`120×120` y `180×180`), tooltips de Flanco/Núcleo (`ES | EN`), galería `?test=sprites` ampliada y atajos DEV `?test=miniboss` y `?test=boss`.

## [0.13.0] - 2026-12-30

### Added
- **Bestiario `1×1` por Bioma (19 Monstruos Nuevos + Sprites SVG):** Agregados `zombie`, `bandit`, `dark_fairy` (T1), `orc`, `giant_toad`, `giant_spider`, `shadow_wolf` (T2), `mummy`, `gargoyle`, `earth_elemental`, `water_elemental`, `winter_wolf` (T3), `swamp_witch`, `lesser_demon`, `ice_elemental`, `fire_elemental` (T4), `fallen_knight`, `vampire` (T5) y `void_knight` (T6), todos con sprites vectoriales planos estilo Kurzgesagt (sin blur/filtros pesados), animaciones *idle* GPU y nombres `ES | EN`. Las 14 especies previas también quedaron asignadas a biomas coherentes.
- **Generación Temática y Promoción `ELITE` / `CHAMPION` (`BIOME_SPAWN_BALANCE`):** `pickBiomeMonsterForTier` prioriza el pool nativo del bioma y promueve especies `T-1` a `ELITE` (Piso `2+`) o `CHAMPION` (Piso `3+`, `0%` en Pisos 1–2) cuando el pool del Tier es escaso o como compensación en Biomas Tier 1. Documentado en `/docs/BIOMES_BALANCE.md`.
- **Galería `?test=sprites` Mejorada:** Agrupada por Héroes, Monstruos por **Tier 1–7** (nombre, ID, `POD`/`SIG` y tags de bioma sobre fondo de baldosa revelada), Bosses e Ítems.

## [0.12.0] - 2026-12-30

### Added
- **5 Biomas en Tiers 1–6 (`/src/engine/config/biomeBalance.ts` + `/docs/BIOMES_BALANCE.md`):** *Catacumbas*, *Bosque Encantado*, *Pantano de Esporas*, *Cumbre Helada* y *Abismo Volcánico* con Variantes A y B combinadas según Tier (`1–2` Pisos 1–5, `3–4` Pisos 6–10, `5–6` Pisos 11–15), `0` salas afectadas en Piso 1 y compensación `+10%` en Tier 1 desde Piso 2.
- **Mecánicas Ambientales por Sala y Altares Azules (`biome_altar`):** `DARKNESS` (visión `5×5`), `TRAPS_DENSE`, `OVERGROWTH` (`+1 SIG`), `SILENCE_ZONE` (`+1 MP`), `SPORE_FOG` (radar gris neutro), `TOXIC_MIASMA`, `FRAGILE_ICE` (`3` pasos + `BROKEN_ICE` con `+2` bucles extra anti-softlock), `CRYSTAL_MIRROR` (pista vecina reflejada) y `LAVA_TILES` (`1 HP` en cada paso, revelable por Percepción/Runa, no desarmable).
- **Seguridad y `state_delta` Multiplayer:** Sanitización anti-maphack ocultando Lava sin revelar, `mirrorSource`, `iceDurability` y `roomId` ocultos; sincronización de `room.effectActive = false` vía `metaDelta.rooms`.
- **Paletas Planas (Hito 8D), Badge HUD y DEV Selector:** Paletas CSS y de baldosas por bioma con alto contraste del radar, badge `Bioma · T#` con popover bilingüe (`ES | EN`), tooltips de Lava/Espejo y atajo `?test=biome&biome=<ID>&tier=<1-6>` en `DevToolbar`.

## [0.11.0] - 2026-12-30

### Added
- **Arquitectura Formal de Salas Amplias (`Room`):** Cada casilla de sala almacena `roomId` (`null` en pasillos) y `state.rooms` formaliza `bounds`, `role` (`START`, `NORMAL`, `TREASURE`, `SECRET`, `MINIBOSS`, `BOSS`), `connectedRoomIds`, `entrances` y campos extensibles para Biomas (Hito 10C). Salas regulares ampliadas (`4×4`–`6×6`), salas `MINIBOSS` (`5×5`–`6×6`) y arenas de `BOSS` (`7×7`–`9×9`) con al menos `2–3` entradas en lados distintos.
- **6 Nuevos Affixes de Monstruos (`roomAffixSystem.ts`):** Bufos individuales mutuamente excluyentes (`ELITE` `+1 POD`, `CHAMPION` `+2 POD` con XP y Oro extra) y 4 auras de sala dinámicas (`COMMANDER` `+1 POD` a aliados, `AMBUSHER` `+1 SIG` a aliados, `TRAPMASTER` mejora trampas `NORMAL` a variantes especiales y `AVATAR` `+1 POD` por otro monstruo vivo en la sala).
- **Recálculo en Vivo e Integración con `DISPEL`:** Al matar, desterrar, aturdir o disipar un líder de sala o aliado, las estadísticas y trampas de la sala se actualizan al instante (re-ejecutando Percepción si bajó el sigilo por `AMBUSHER` y revirtiendo trampas de `TRAPMASTER`), sincronizado vía `state_delta` y con Anti-MapHack sobre `roomId` ocultos y salas `SECRET`.
- **Visuales Planos y Sandbox DEV:** Coronas/anillos planos (`ELITE` cian-plata, `CHAMPION` dorado), badges SVG para los 4 affixes de aura, pill de `POD` dorada cuando el monstruo recibe bufos, desglose en vivo de `POD`/`SIG` en el tooltip (`ES | EN`) y preset `?test=affixes` (`Sala de Affixes`).

## [0.10.0] - 2026-12-29

### Added
- **Economía de Oro (`GOLD`):** Cada héroe inicia con `20` de oro y gana oro derrotando monstruos (escala por Tier y Boss), desarmando trampas, recogiendo bolsas/tesoros amarillos y recibiendo el bono de fin de piso (incluidos Fantasmas caídos en Multiplayer).
- **Tienda entre Pisos (`ShopOverlay`):** Reemplaza el modal 1-de-3 al completar un piso por un mercader personal con 6 ofertas (atenuando los ítems que no alcanzan con el oro actual y habilitándolos en vivo al vender). Permite vender ítems del inventario (Clic Der en PC o botón `Vender` en PC/Móvil al `50%`). Los Fantasmas tienen una `Pluma de Fénix` garantizada para revivir automáticamente al descender.
- **Gemas de Stat y `Gema del Rey`:** Los antiguos pergaminos de stat se convierten en Gemas (misma rareza que la Pluma de Fénix) y se añade la legendaria `Gema del Rey` para elegir qué stat permanente subir (`POD`, `PER`, `HP Máx`, `MP Máx`).
- **Equipo Rúnico de Tope (`Tier I → II → III`):** `Espada Rúnica` (`POD`), `Lentes Arcanos` (`PER`), `Armadura Rúnica` (`HP`) y `Corona Mágica` (`MP`) elevan el tope máximo de su atributo en `+1 / +2 / +3` y se filtran de la Tienda/botín al alcanzar Tier III.
- **3 Nuevos Consumibles:** `Pergamino de Dispel` (`5×5`), `Pergamino de Destierro` (`3×3`, `0 XP`, inmune en Bosses) y `Poción de Recuperación` (`+2 HP / +2 MP`).

### Changed
- **Buff de Ganzúas:** `5` ganzúas iniciales (antes `3`), drops de `2–3` (antes `1–2`), recarga de `Estuche de Ganzúas` a `+3` y conversión de `Bolsa Mágica` al tope `8/8` a `+2` ganzúas.
- **Rework de `DISPEL` (1 Rasgo al Azar):** Tanto la habilidad del Mago como el `Pergamino de Dispel` eliminan exactamente `1` rasgo/affix al azar de un monstruo (en lugar de todos), dejando la base lista para futuros affixes.

## [0.9.0] - 2026-12-29

### Added
- **Piso 0 Interactivo (Tutorial Guiado):** Mapa fijo determinista (`6×15`) con héroe predefinido que enseña paso a paso trampas rojas, mezcla naranja, Runa, Poción de Maná, inspección del Gólem sombrío y portal final, accesible la primera vez desde Un Jugador o permanentemente desde Cómo Jugar.
- **HUD Configurable (`S / M / L`) y Tarjeta de Héroe Colapsable (`Mini`):** Ajuste de escala global del HUD sin deformar el tablero y botón `▾/▴` para alternar la tarjeta de héroe entre vista completa y compacta, persistidos en `localStorage`.
- **Zoom del Mapa (`0.55x` – `1.40x`):** *Pinch-to-Zoom* con 2 dedos en móvil, rueda del mouse en escritorio y píldora rápida de reinicio al `100%`, aplicado mediante GPU (`transform: scale`) sin re-renderizar casillas.
- **Menú Consolidado de Ajustes (`⚙`):** Barra superior derecha limpia de 4 botones (`Bitácora`, `Mute`, `Ajustes`, `Salir`) con popover de 2 columnas en móvil horizontal (`Vista y HUD`, `Controles e Idioma`, `Audio`) y pie informativo de versión.
- **Sistema Formal de Versionamiento (`SemVer`) y `CHANGELOG.md`:** Fuente única de verdad en `package.json` inyectada en el frontend (`__APP_VERSION__`), endpoint `GET /health` del servidor y telemetría (`appVersion`), más modal **Novedades / What's New** desde el badge `v0.9.0` del Menú Principal.

### Changed
- **Botón Global Mute / Unmute:** Toggle inmediato de 1 toque persistido en `localStorage` disponible tanto en partida como en Menú Principal y Lobby.
- **Estandarización de Inventario:** Íconos SVG uniformes y nombres cortos de 1 línea por slot en la barra de inventario.
- **Redacción del Piso 0:** Textos reescritos en lenguaje natural (`ES | EN`), banner compacto de 2 filas y resaltado visual brillante en `GANZÚA` y `RUNA`.

## [0.8.0] - 2026-12-20

### Added
- **Bosses de Hito y Altares de Ritual:** Jefes en los Pisos 5 (*Señor del Ritual*), 10 (*Acechador de las Sombras*) y 15 (*Soberano del Abismo*) vinculados a Altares de Ritual en el canal Azul, más Altar de Ritual Menor en pisos avanzados y validación BFS anti-softlock.
- **Duración de Expedición y Modo Infinito:** Selector `Corta` (5 pisos), `Media` (10 pisos) y `Larga` (15 pisos) sincronizado en Nueva Expedición y Lobby Multijugador, con pantalla de victoria y opción de continuar en Modo Infinito.
- **Pozos Mágicos y Mecánicas de Piso Complejo:** Pozos raros de recuperación (HP/MP + limpieza de estados), Portales Sellados (Altares de Sello) y Ocultos (Obelisco de Visión), Salas Secretas completas, Interruptores y Monstruos Guardianes.
- **Variantes de Trampas y Rasgos Procedurales:** Trampas `NORMAL`, `DEADLY`, `DRAIN`, `CURSED` y `BLINDING`; rasgos procedurales por instancia (`DRAIN` siempre activo, `CURSED`, `BLINDING`) y bestiario ampliado hasta **Tier 6 y Tier 7**.
- **Nuevos Consumibles:** `Vial de Veneno`, `Pluma de Fénix`, `Pergamino de Bendición Arcana` y `Elixir de Purificación`, junto con `Bolsa Mágica` con conversión automática al tope `8/8`.

### Changed
- **Progresión `3 / 5 / 7` y Curva de XP Suave:** Habilidad 1 en Nv 3, Pasiva personal en Nv 5 y Ultimate en Nv 7; crecimiento lineal moderado a partir de Nv 6; tope determinista de atributos permanentes por nivel (`base + ceil(nv / 2)`).
- **Rework de Pasivas y Ultimates:** Nuevas pasivas personales de Nv 5 por clase, `Escudo Antimágico` para el Mago, `Capa de Sombras` para el Pícaro y tope global `MAX_SHIELD = 1`.
- **Scrolls Permanentes en Inventario:** Los pergaminos de stat permanente pasan a guardarse y compartirse como consumibles.

## [0.7.0] - 2026-12-18

### Added
- **Soporte Bilingüe Completo (`ES | EN`):** Detección automática de idioma, persistencia en `localStorage` y diccionario centralizado para menús, HUD, Tutorial, tooltips, toasts y modales.
- **Controles Táctiles y PWA Instalable:** Cruceta virtual (D-Pad) con DAS táctico, clúster radial unificado "Patita de Gato" (en PC y móvil), **Modo Táctil Neutro** por defecto, `manifest.webmanifest`, `sw.js` e íconos PWA.
- **Toasts Efímeros y Confirmaciones Anti-Accidente:** Feed ligero de notificaciones no intrusivas, confirmación explícita al pisar el Portal (`Descender` / `Seguir explorando`), Pozos Mágicos y selección de suministros.

### Changed
- **Optimización de Rendimiento Móvil:** Eliminación de `backdrop-filter: blur`, sombras difusas pesadas y animaciones ambientales; uso de `transform: translate3d`, `contain: layout style paint` y `React.memo`.
- **Runa de Exploración Determinista por Capas:** Revela permanentemente casillas seguras/trampas y transforma monstruos ocultos en Sombríos (`?`), revelándolos por completo en el segundo lanzamiento.
- **Rediseño Visual de Menús, HUD y Tutorial de 7 Slides:** Interfaz plana de alto contraste estilo Kurzgesagt, badge de número sobre el héroe y cola estricta de prioridad entre Recompensa de Piso y `LEVEL UP!`.

## [0.6.0] - 2026-12-12

### Added
- **Despliegue Web Dual (LAN / Producción):** Variables de entorno (`.env.example`), endpoint `GET /health`, salas privadas por código de 5 caracteres, `vercel.json` y build aislado del servidor (`tsconfig.server.json` + `scripts/buildServer.mjs`).
- **Actualizaciones Delta (`state_delta`) y *Structural Sharing*:** Sincronización parcial ligera por versión en cada acción dentro del piso, reduciendo tráfico WebSocket y evitando re-renders completos del tablero.
- **Seguridad Anti-MapHack y Telemetría:** Sanitización estricta por jugador en el servidor, validación de payloads, *rate limiting* por socket, compresión `perMessageDeflate`, cooldown de resincronización y telemetría opcional SP/MP.

### Changed
- **Reconexión y Respuesta en Nube:** Temporizador de gracia de `60 s` al desconectarse, predicción local de movimiento, *input buffering* con DAS (`260 ms`), indicador de ping (`ms`) y reconciliación `moveSeq`.

## [0.5.0] - 2026-12-06

### Added
- **Modo Multijugador Cooperativo (1–4 Jugadores):** Servidor autoritativo en Node.js + TypeScript + Socket.io, menús de Crear/Unirse a partida, Lobby con selector de clase y estado *Listo*, y gestión automática de memoria/TTL en salas vacías.
- **Cooperación y Supervivencia:** XP compartida, drop de ítems al suelo con Clic Derecho, Modo Fantasma al caer, resurrección con `Pergamino de Fénix`, portal `EXIT` coordinado y escalado horizontal para 1–4 jugadores.

### Changed
- **Botón No Bloqueante `LEVEL UP!`:** Permite reclamar subidas de nivel sin congelar el tablero (incluso en Modo Fantasma) y evita choques con la recompensa de fin de piso.

## [0.4.0] - 2026-11-28

### Added
- **Menú Inicial y Tutorial Gráfico:** Pantalla de bienvenida estilo Kurzgesagt y guía visual ilustrada accesible desde el Menú y durante la partida.
- **HUD Overlay a Pantalla Completa:** Ficha de héroe, barra de piso, bitácora deslizable, barra de inventario y sistema de tooltips propios (`GameTooltip`).
- **Assets Reemplazables, Animaciones y Audio:** Carpeta `/public/assets/` centralizada mediante `assetManifest.ts`, sprites vectoriales por clase y monstruo, animaciones *idle* / caminata / combate y motor de audio con `BGM` y `SFX` `.wav`.

## [0.3.0] - 2026-11-20

### Added
- **Clases (Jobs) y Poderes por Nivel:** Guerrero, Pícaro, Mago y Clérigo con habilidades activas y pasivas desbloqueadas por nivel, además de progresión 1:1 en los 4 stats base (`POD`, `PER`, `HP`, `MP`).
- **Rasgos de Monstruos y Loop Roguelike:** Rasgos tácticos (`BRUTAL`, `ARMORED`, `MANA_DRAIN`), bestiario expandido por Tiers, descansos/suministros entre pisos y Permadeath.

## [0.2.0] - 2026-11-12

### Added
- **Dungeons Procedurales 2D Cenitales:** Generación orgánica de salas, pasillos y bucles alternativos con validación BFS anti-softlock y arquitectura desacoplada en `/src/engine`.
- **Percepción en 3 Niveles, Maná y Combate:** Detección total, sombría (`?`) e indetectable según `PER` vs `SIG`; Sello Rúnico ligado a Maná; desgaste en combate y bitácora de partida (`logSystem`).

## [0.1.0] - 2026-11-05

### Added
- **Núcleo Base de Exploración:** Proyecto inicial React + TypeScript + Vite con grilla 2D estilo Buscaminas, movimiento con teclado, radar tricolor de proximidad y mecánica `Disable Device` con Ganzúas.
