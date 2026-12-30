# Changelog

Todos los cambios notables de **Dungeon Sweeper** se documentan en este archivo.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y este proyecto usa [Versionamiento Semántico (`SemVer`)](https://semver.org/lang/es/).

> **Regla de mantenimiento:** Cada vez que se cierre un hito o parche, actualizar en el mismo commit:
> 1. `package.json` (`"version"`, fuente única de verdad para Vite, servidor `/health` y telemetría)
> 2. `CHANGELOG.md` (registro histórico completo)
> 3. `src/data/changelog.ts` (resumen bilingüe `ES | EN` de las últimas 3–4 versiones mostradas en el modal de Novedades)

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
