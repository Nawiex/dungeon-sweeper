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
