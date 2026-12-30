# Balance y Documentación de Biomas (Hito 10C — `v0.12.0`)

Todos los parámetros numéricos de los 5 biomas viven centralizados en [biomeBalance.ts](../src/engine/config/biomeBalance.ts). Esta guía resume cómo escalan las variantes, qué constantes ajustar en sesiones de *playtesting* y cuáles son los criterios anti-softlock obligatorios.

---

## 1. Escalado por Piso y Tiers (`1–6`)

| Bloque de Pisos | Rango de Tiers | Salas Afectadas (`MAX_AFFECTED_ROOMS_BY_FLOOR`) | Compensación Tier 1 |
| :--- | :---: | :---: | :---: |
| **Piso 1** | `Tier 1–2` (forzado visual) | `0` salas (solo tema visual) | `0%` (curva suave inicial) |
| **Pisos 2–3** | `Tier 1–2` | `1` sala | `+10%` densidad de peligros en Tier 1 |
| **Pisos 4–5** | `Tier 1–2` | `1–2` salas | `+10%` densidad de peligros en Tier 1 |
| **Pisos 6–7** | `Tier 3–4` | `1–2` salas | N/A |
| **Pisos 8–10** | `Tier 3–4` | `2–3` salas | N/A |
| **Pisos 11–15** | `Tier 5–6` | `2–3` salas | N/A |
| **Modo Infinito (16+)** | `Tier 5–6` (`75%` T6) | `2–3` salas | N/A |

### Combinación de Variantes por Tier

| Tier | Efectos Activos en Salas Afectadas |
| :---: | :--- |
| **Tier 1** | Ninguno (solo paleta visual + `+10%` densidad en Pisos `2+`) |
| **Tier 2** | **Variante A** |
| **Tier 3** | **Variante B** |
| **Tier 4** | **Variante A + Variante B** (intensidad base) |
| **Tier 5** | **Variante A + Variante B** (intensidad elevada) |
| **Tier 6** | **Variante A + Variante B** (intensidad máxima) |

---

## 2. Los 5 Biomas y Sus Variantes

| Bioma (`BiomeId`) | Variante A | Variante B | Combinado (T4–T6) | Contrajuego (Altar / Switch Azul) |
| :--- | :--- | :--- | :--- | :--- |
| **Catacumbas** (`CATACOMBS`) | `DARKNESS` — Visión limitada a `5×5` dentro de la sala | `TRAPS_DENSE` — Mayor % de trampas especiales en la sala | Oscuridad + Mecanismos Antiguos | **Brasero de Luz** enciende la sala permanentemente |
| **Bosque Encantado** (`ENCHANTED_FOREST`) | `OVERGROWTH` — `+1 SIGILO` efectivo a monstruos de la sala | `SILENCE_ZONE` — `+1 MP` al lanzar Runa o habilidades dentro de la sala | Maleza + Zona de Silencio | **Tótem de Maleza** / **Sello de Silencio** |
| **Pantano de Esporas** (`SPORE_SWAMP`) | `SPORE_FOG` — Números del radar en **gris neutro** (oculta el color) | `TOXIC_MIASMA` — Mayor % de rasgos/trampas `CURSED` y `DRAIN` | Niebla + Ecosistema Tóxico | **Altar de Purga** restaura el color tricolor del radar |
| **Cumbre Helada** (`FROZEN_PEAK`) | `FRAGILE_ICE` — Baldosas de hielo con `3` usos antes de romperse | `CRYSTAL_MIRROR` — Baldosas espejo reflejan la pista de una casilla vecina | Hielo Quebradizo + Espejos | **Cristal Espejo** restaura las lecturas reales |
| **Abismo Volcánico** (`VOLCANIC_ABYSS`) | `LAVA_TILES` — Lava (`1 HP`, no desarmable) daña en cada paso | `SILENCE_ZONE` — `+1 MP` al lanzar Runa o habilidades dentro de la sala | Lava + Zona de Silencio | **Sello de Silencio** (la Lava se evita o se cruza con Escudo/Capa) |

---

## 3. Constantes Editables (`biomeBalance.ts`)

| Constante | Valor Inicial | Qué Controla |
| :--- | :---: | :--- |
| `TIER_1_DENSITY_COMPENSATION.floor1Bonus` | `0` | Compensación de densidad en Piso 1 (`0%`). |
| `TIER_1_DENSITY_COMPENSATION.floor2PlusBonus` | `0.10` | Compensación de densidad en Tier 1 desde Piso 2 (`+10%`). |
| `BIOME_BALANCE.darkness.visionRadius` | `2` | Radio Chebyshev dentro de `DARKNESS` (`2` → `5×5`). |
| `BIOME_BALANCE.trapsDense.extraSpecialTrapBonusByTier` | `0.18 → 0.35` | Bono de probabilidad de trampa especial en T3–T6. |
| `BIOME_BALANCE.overgrowth.stealthBonus` | `1` | Bono efectivo de Sigilo (`+1 SIG`) en salas con `OVERGROWTH`. |
| `BIOME_BALANCE.silenceZone.extraManaCost` | `1` | Sobrecosto de Maná (`+1 MP`) en salas con `SILENCE_ZONE`. |
| `BIOME_BALANCE.toxicMiasma.cursedDrainBonusByTier` | `0.25 → 0.45` | Bono de probabilidad de `CURSED`/`MANA_DRAIN` en T3–T6. |
| `BIOME_BALANCE.fragileIce.maxUses` | `3` | Pasos permitidos antes de convertirse en `BROKEN_ICE`. |
| `BIOME_BALANCE.fragileIce.extraLoopCorridors` | `2` | Bucles extra generados para evitar bloqueos en Party MP. |
| `BIOME_BALANCE.fragileIce.tilesPerRoomByTier` | `3 → 6` | Cantidad de baldosas de hielo por sala afectada (T2, T4–T6). |
| `BIOME_BALANCE.crystalMirror.tilesPerRoomByTier` | `2 → 5` | Cantidad de baldosas espejo por sala afectada (T3–T6). |
| `BIOME_BALANCE.lava.damage` | `1` | Daño por paso sobre Lava (absorbible por Escudo). |
| `BIOME_BALANCE.lava.stealth` | `2` | Sigilo base de la Lava para revelación por Percepción pasiva. |
| `BIOME_BALANCE.lava.tilesPerRoomByTier` | `2 → 4` | Cantidad de baldosas de Lava por sala afectada (T2, T4–T6). |

---

## 4. Garantías Anti-Softlock

1. **Hielo Quebradizo (`FRAGILE_ICE`):**
   - Prohibido en pasillos de ancho `1`, entradas de sala, casillas protegidas y *articulation points*.
   - Al activarse, el generador añade `+2` bucles extra de pasillos.
   - Validación BFS tratando todo el hielo quebradizo como intransitable: la ruta `START → EXIT` y todos los objetivos críticos deben seguir alcanzables.
2. **Baldosas de Lava (`LAVA_TILES`):**
   - Prohibidas en pasillos de ancho `1`, entradas de sala, casillas protegidas y *articulation points*.
   - Validación BFS tratando la Lava como obstáculo: siempre existe un desvío seguro hacia `EXIT` y objetivos críticos.
   - No se desarman con Ganzúa (`cannot_disarm_lava`), pero se detectan con Percepción pasiva o Runa de Exploración y se pueden cruzar con Escudo o `Capa de Sombras`.
3. **Altares de Sala (`biome_altar`):**
   - Siempre ubicados dentro de la propia sala afectada o una sala conectada adyacente, validados por BFS en Zona 0 (sin cruzar Boss, Lava ni hielo roto).

---

## 5. Criterios de Playtesting Numérico

- **Piso 1:** Confirmar que no existen salas disruptivas y que la paleta visual mantiene contraste alto para los 7 colores del radar.
- **Pisos 2–5 (`Tier 1–2`):** Medir si `+10%` de densidad en `Tier 1` se siente equilibrado frente a una sola sala con `DARKNESS`, `OVERGROWTH`, `SPORE_FOG`, `FRAGILE_ICE` o `LAVA_TILES`.
- **Pisos 6–10 (`Tier 3–4`):** Verificar que `SILENCE_ZONE` (`+1 MP`) incentive desactivar el Altar antes de gastar habilidades y que `CRYSTAL_MIRROR` no genere ambigüedades injustas.
- **Pisos 11–15 (`Tier 5–6`):** Confirmar en Multiplayer (3–4 jugadores) que `FRAGILE_ICE` con `+2` bucles nunca encierre a un miembro del equipo.

---

## 6. Bestiario `1×1` por Bioma y Promoción `ELITE` / `CHAMPION` (Hito 11A / Fase B1 — `v0.14.4`)

Todos los monstruos `1×1` (`31` especies, sin duplicados de Mini-Bosses `2×2` ni dragones pequeños) viven en `src/engine/data/monsters.ts` con `abilities: []` por defecto (rasgos procedurales y auras se asignan al generar cada piso).

| Tier | Especies Clásicas / Base | Nuevas Especies (`POD / SIG / anim`) | Biomas Asignados |
| :---: | :--- | :--- | :--- |
| **T1** | `slime_indigo`, `shadow_bat` | `zombie` (1/1 `sway`), `bandit` (2/2 `breathe`), `dark_fairy` (2/3 `float`) | CAT, FOR, SWP, ICE, VOL |
| **T2** | `goblin_stalker`, `runic_skeleton` | `orc` (3/3 `breathe`), `giant_toad` (3/4 `bounce`), `giant_spider` (3/5 `sway`), `shadow_wolf` (3/5 `breathe`) | CAT, FOR, SWP, ICE, VOL |
| **T3** | `crystal_mimic`, `abyss_golem` | `mummy` (4/4 `sway`), `gargoyle` (4/5 `float`), `earth_elemental` (5/4 `breathe`), `water_elemental` (5/5 `float`), `winter_wolf` (5/6 `breathe`) | CAT, FOR, SWP, ICE, VOL |
| **T4** | `void_wraith` | `frost_stalker` (7/7 `breathe`), `swamp_witch` (6/7 `float`), `lesser_demon` (6/7 `float`), `ice_elemental` (7/7 `float`), `fire_elemental` (7/7 `float`) | CAT, FOR, SWP, ICE, VOL |
| **T5** | `astral_lich` | `eclipse_acolyte` (9/9 `float`), `fallen_knight` (8/8 `breathe`), `vampire` (8/10 `float`) | CAT, FOR, SWP, ICE, VOL |
| **T6** | `abyssal_archlich` | `void_knight` (13/11 `breathe`) | CAT, SWP, VOL |
| **T7** | `void_overlord` | — | CAT, SWP, VOL |

### Reglas de Promoción (`BIOME_SPAWN_BALANCE` en `biomeBalance.ts`)

| Constante | Valor | Propósito |
| :--- | :---: | :--- |
| `promotionEliteMinFloor` | `2` | Piso mínimo para promover especies nativas `T-1 → ELITE` (`0%` en Piso 1). |
| `promotionChampionMinFloor` | `3` | Piso mínimo para promover a `CHAMPION` (`0%` en Pisos 1–2). |
| `sparseNativeThreshold` | `1` | Si el bioma tiene `0` especies en Tier `T` (o `<= 1` según chance), promueve de `T-1`. |
| `sparsePromotionChanceByBiomeTier` | `0.25 → 0.55` | Probabilidad de promoción temática según Tier de Bioma (`T1–T6`). |
| `tier1CompensationEliteChance` | `0.22` | En Bioma Tier 1 (Pisos `2+`), probabilidad de promover nativos a `ELITE`. |
| `getPromotionChampionShare(floor)` | `0 → 0.45` | Porcentaje de promociones que suben a `CHAMPION` desde Piso 3+. |

---

## 7. Multi-Casilla: Mini-Bosses `2×2`, Bosses Colosales `3×3` y Fase 2 (Hito 11B)

Centralizado en `MULTITILE_BALANCE` (`src/engine/config/balance.ts`) y `MINIBOSS_BIOME_POOLS` / `COLOSSAL_BOSS_BIOME_MAP` (`src/engine/config/biomeBalance.ts`):

### Pools de Mini-Bosses `2×2` (Pisos 3, 7, 12 y cada 5 en Infinito: 17, 22…)
| Bioma | Pool `2×2` |
|---|---|
| `CATACOMBS` | `giant`, `crystal_hydra` |
| `ENCHANTED_FOREST` | `guardian_tree`, `giant` |
| `SPORE_SWAMP` | `giant_turtle`, `guardian_tree` |
| `FROZEN_PEAK` | `giant_turtle`, `yeti`, `giant`, `eclipse_titan`, `crystal_hydra` |
| `VOLCANIC_ABYSS` | `fire_giant`, `eclipse_titan`, `magma_colossus` |

- **Estructura `2×2`:** 2 flancos opuestos (`flank-nw`, `flank-se`) + perímetro libre garantizado en sala `MINIBOSS` (`>= 5×5`).
- **Recompensas:** Bono de XP (`6 + tier × 5`), Oro (`15 + tier × 10`) y **1 drop raro garantizado** (Gema de Stat, Gema del Rey o Equipo Rúnico no maximizado).

### Bosses Colosales `3×3` (Pisos 5, 10, 15 y rotación en Infinito)
- **Fase 1:** Arena `>= 7×7` con `>= 2` entradas en lados distintos; 4 extremidades en esquinas (`Garra Izq.`, `Garra Der.`, `Ala`, `Cola`) potenciadas por Altares de Ritual activos.
- **Fase 2 (al caer la 4.ª extremidad):**
  1. Empuje sin daño ni colisiones a entradas/pasillos exteriores.
  2. Reinicio de niebla en la Arena con peligros temáticos (`LAVA` en `red_dragon` / `VOLCANIC_ABYSS`, `FRAGILE_ICE` en `crystal_dragon` / `FROZEN_PEAK`, trampas especiales potenciadas por `TRAPMASTER`), verificados por BFS.
  3. El Boss gana `TRAPMASTER` y expone su Núcleo con `POD` reducido (`-2`, mínimo `2`).
- **Inmunidades:** Todos los `2×2`, `3×3` y sus flancos son inmunes a `Stun` y `Pergamino de Destierro`; `Cloak of Shadows` no puede detenerse dentro de sus casillas.

---

## 8. Economía de Oro y Tienda Recalibrada (`v0.14.1`)

Centralizado en `GOLD_BALANCE` y `SHOP_BALANCE` (`src/engine/config/balance.ts`):

| Fuente de Oro | Valor (`v0.14.1`) |
|---|---|
| `STARTING_GOLD` | `10` |
| Monstruo `T1–T7` | `3 / 6 / 9 / 13 / 18 / 24 / 30` (`×2.0` Boss) |
| Trampa desarmada | `1` base (`+1` especial) |
| Tesoro amarillo | `2 + floor(piso × 0.75)` |
| Bolsa de oro | `7 + 2 × piso` |
| Bono fin de piso (`getFloorClearGold`) | `6 + 2 × piso` (incluye Fantasmas en MP) |
| Mini-Boss `2×2` bono | `8 + 5 × tier` |
| Boss `3×3` bono | `15 + 6 × tier` |

- **Precios de Tienda (`v0.14.2`):**
  - **Comunes (`15–20g`):** `Poción HP` (`15`), `Poción MP` (`15`), `Ganzúas ×3` (`16`), `Descanso` (`20`).
  - **Poco Comunes (`25–35g`):** `Radar` (`25`), `Claridad` (`28`), `Escudo Arcano` (`30`), `Dispel` (`32`).
  - **Raros (`40–50g`):** `Veneno` (`40`), `Purificar` (`42`), `Recuperación` (`45`), `Elixir de Poder` (`48`), `Bolsa Mágica` (`50`).
  - **Épicos (`85–110g`):** `Destierro` (`85`), `Pluma de Fénix` (`90`), `Gemas de Stat` (`95`), `Equipo Rúnico` (`105`).
  - **Legendario (`130–150g`):** `Gema del Rey` (`140`, Piso `4+`).
- **Drops y Rareza Estricta (`v0.14.2`):**
  - **Excluidos del botín amarillo común:** Gemas de Stat (`scroll_*`), `Gema del Rey` (`kings_gem`) y Equipo Rúnico (`runic_*`, `arcane_lenses`, `magic_crown`) **solo** salen en **Salas Secretas**, **recompensas de Mini-Boss `2×2`** o **slots raros de Tienda**.
  - `Pluma de Fénix` y `Destierro` en botín amarillo: peso **`1`**, solo **Piso `2+`**.
- **Surtido de Tienda (máx. `1` Épico/Legendario por piso):**
  - Piso `1→2` (`nextFloor = 2`): **`0%`** Épico/Legendario.
  - Pisos `2–4` (`nextFloor = 3..5`): **`25%`** de `1` slot Épico/Legendario.
  - Pisos `5+` (`nextFloor >= 6`): **`40%`** de `1` slot Épico/Legendario (`Gema del Rey` desde Piso `4+`).
  - *Excepción MP:* Un **Fantasma** siempre recibe `1` `Pluma de Fénix` garantizada en la Tienda (incluyendo Piso `1→2`).
