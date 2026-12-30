# 🗺️ ROADMAP — Dungeon Sweeper

> **Filosofía Core:** El Buscaminas es el **método de exploración**, NO la meta. El jugador elige su **Job**, explora un dungeon orgánico en vista **2D cenital** a pantalla completa, gestiona sus recursos (`HP`, `Escudo`, `MP`, `Ganzúas`, `Inventario`), domina **Percepción en 3 niveles**, desbloquea **poderes por nivel**, combate monstruos de **Tiers 1 a 5** con **rasgos tácticos** de forma **100% determinista**, descansa entre pisos y busca llegar lo más profundo posible bajo reglas de **Permadeath**.

---

## Principios de Arquitectura

- **Desacoplamiento estricto Engine / UI:** Toda la lógica, fórmulas, balanceo, catálogos, habilidades y bitácora viven en `src/engine/` en TypeScript puro (sin React ni DOM):
  - `src/engine/config/balance.ts`: Todas las constantes y fórmulas ajustables centralizadas.
  - `src/engine/data/`: Catálogos declarativos de Jobs (`jobs.ts`), monstruos Tiers 1–5 (`monsters.ts`) e ítems (`items.ts`).
  - `src/engine/systems/`: Sistemas puros e independientes (`dungeonGenerator`, `radarSystem`, `perceptionSystem`, `combatSystem`, `progressionSystem`, `inventorySystem`, `abilitySystem`, `logSystem`).
- **Preparado para futuro Hito 6 (Multiplayer):** Las habilidades de soporte del **Clérigo** (*Heal* con `targetEntityId` y *Power Infusion* iterando `party[]`) tienen firmas limpias listas para partidas cooperativas.
- **Regla de Versionamiento (`SemVer`):** Cada vez que se cierre un hito o parche, actualizar `package.json` (`"version"`), `CHANGELOG.md` y `src/data/changelog.ts` (resumen bilingüe `ES | EN` mostrado en el modal de Novedades).

---

## Plan de Desarrollo por Hitos

### Hitos 1–3.1: Base Buscaminas, Dungeon Orgánico 2D Cenital, Percepción 3 Niveles y Maná *(Completado)*
- [x] Arquitectura desacoplada, vista 2D cenital estilo Kurzgesagt, radar de 7 colores, Percepción en 3 niveles, balance anti-softlock y bitácora desacoplada (`logSystem.ts`).

---

### Hitos 4 & 4.1: 4 Jobs por Niveles, Balance 3×3, Tiers 1–5 y Loop Roguelike Completo *(Completado)*
- [x] Subida de nivel 1:1 en los 4 stats con anuncio de nuevo poder desbloqueado, 4 Jobs (**Guerrero**, **Pícaro**, **Mago**, **Clérigo**) con poderes en Nv 3, 7 y 10, alcance visual y táctico `3×3`, rasgos `BRUTAL` / `ARMORED` / `MANA_DRAIN`, monstruos Tiers 1–5, economía estricta de Maná, Hoguera entre pisos y Permadeath.

---

### Hito 5A: Menú Inicial, Tutorial Gráfico y Rediseño de UI Overlay *(Actual)*
**Objetivo:** Transformar la presentación en una experiencia inmersiva a pantalla completa con onboarding visual claro y HUD flotante limpio.

- [x] **Menú Inicial (`MainMenu.tsx`):** Pantalla de bienvenida estilo Kurzgesagt con botones **Nueva Expedición** y **Cómo Jugar (Tutorial)**.
- [x] **Tutorial Gráfico (`TutorialModal.tsx`):** 5 diapositivas ilustradas con mini-grillas y diagramas (Meta, Radar `3×3` y mezcla de colores, Controles, Combate/Percepción en 3 niveles y Jobs/Poderes), accesible desde el Menú y desde el botón `?` del HUD.
- [x] **Rediseño HUD Overlay a pantalla completa:**
  - El dungeon ocupa `100%` de la pantalla con cámara suave centrada.
  - **Superior Izquierda:** Retrato vectorial distinto por Job + Nombre/Nivel/XP + barras de **HP** (con segmento azul de Escudo) y **MP** con cifras exactas + indicadores de `POWER` y `PERCEPCIÓN`.
  - **Superior Central:** Piso actual compacto + leyenda de colores.
  - **Superior Derecha:** Toggle de **Bitácora deslizable** (oculta por defecto para no tapar el tablero), botón `?` de Tutorial, Reiniciar y hueco reservado para Audio/Mute (Hito 5B).
  - **Inferior Central:** Barra de Inventario (`4+` slots, teclas `1`–`4`).
  - **Inferior Derecha:** Panel de Acciones y Poderes (Runa de Exploración, Disable Device con badge de Ganzúas y los 3 poderes del Job con estado visual claro).
- [x] **Sistema de Tooltips propios (`GameTooltip.tsx`):** Diseño Kurzgesagt con tipografía destacada (`Outfit` + `JetBrains Mono`) y etiquetas por categoría aplicado a stats, poderes, acciones, inventario y monstruos del tablero.

---

### Hito 5B: Assets Reemplazables, Animaciones de Combate y Audio Completo *(Completado)*
**Objetivo:** Elevar el *game feel* con biblioteca de assets reemplazables en `/public/assets/`, animaciones idle y de combate con bloqueo de input, y audio `.wav` real con mezclador en el HUD.

- [x] **Carpeta de Assets Reemplazables (`/public/assets/` y `assetManifest.ts`):** Sprites SVG por Job + retratos del HUD en `/public/assets/sprites/heroes/`, 10 monstruos de Tiers 1–5 en `/public/assets/sprites/monsters/` y archivos `.wav` en `/public/assets/audio/` con fallback limpio.
- [x] **Sprites, Escudo de Energía y Animaciones Idle:** Sprite por Job en tablero, barrera circular azul pulsante con ruptura al absorber daño, e idle por naturaleza de monstruo (`slime` squash & stretch, `spirit` levitación sinusoidal con halo, `beast` respiración pesada).
- [x] **Secuencia de Combate y Acciones (`COMBAT_ANIMATION_MS = 1400`):** Bloqueo de input durante el choque de combate, destrucción en partículas al ganar, repulsión/rebote al perder, paso elástico, interacción de `Disable Device` (chispas verdes/doradas o ganzúa rota roja) y ondas de poder por color de Job.
- [x] **Motor de Audio (`audioSystem.ts`) + Generador `.wav` (`/scripts/generateAudioAssets.mjs`):** Loop atmosférico de exploración (`bgm_exploration.wav`) y 6 SFX reales, respetando políticas de autoplay, conectados al control de volumen/mute (Música y SFX) en la esquina superior derecha.

---

### Hito 6A: Multiplayer LAN — Servidor, Menú, Lobby y Reconexión *(Completado)*
**Objetivo:** Construir la infraestructura de red local (LAN) con Node.js + TypeScript + Socket.io, navegación Multiplayer completa, gestión de salas en memoria, reconexión persistente y transición sincronizada a selección de Ítem Inicial, sin afectar Single Player.

- [x] **Servidor LAN (`/server`):** Node.js + TypeScript + Socket.io escuchando en `0.0.0.0:3001` con CORS para LAN, scripts de arranque rápido (`npm run dev:lan`) y cliente en `/src/net/socketClient.ts` listo para `VITE_SERVER_URL` (Hito 7).
- [x] **Menú Principal (3 opciones):** `Single Player`, `Multiplayer (LAN)` (submenú Crear Partida / Unirse a Partida / Volver) y `Tutorial`.
- [x] **Salas, Lobby y Gestión de Memoria (`/server/roomManager.ts`):** Salas de `1` a `4` jugadores, lista en tiempo real, selector de Job + estado `Ready`, control de **Host** (`Iniciar Partida` solo cuando todos los conectados están `Ready`, y `Cerrar Sala` expulsando al resto con aviso claro), reconexión automática vía `playerSessionId` persistido y TTL automático de `45s` (`EMPTY_ROOM_TTL_MS = 45000`) cuando una sala queda sin conexiones activas.
- [x] **Transición a `STARTING_ITEMS`:** Sincronización de selección de Suministro Inicial por jugador.

---

### Hito 6B: Motor Cooperativo Completo, Modo Fantasma, Pergamino de Fénix, Drop de Ítems y Escalado 1–4 Jugadores *(Completado)*
**Objetivo:** Motor autoritativo en tiempo real compartiendo `/src/engine` entre Single Player y servidor LAN, mecánicas cooperativas de equipo y mejoras globales de calidad de vida.

- [x] **Mejoras Compartidas (SP y MP):** Botón no bloqueante **`LEVEL UP!`** en el HUD (incluidos Fantasmas en MP), **drop de ítems al suelo** con Clic Derecho en el inventario (`DROPPED_ITEM` que no afecta el radar amarillo ni se re-recoge al instante), **Modo Fantasma** al morir y nuevo ítem raro **Pergamino de Fénix (`phoenix_scroll`)** con auto-revive (`3 HP / 3 MP`) y resurrección de aliados en MP.
- [x] **Motor Multiplayer Autoritativo (`/src/engine/systems/coopEngine.ts` + `/server`):** Ritmo simultáneo con anti-colisiones, spawn cercano en sala inicial, mapa ampliado, portal `EXIT` coordinado, XP compartida, Clérigo cooperativo (`Heal` a aliados en `3×3`, `Blessing of Luck` aura global, `Power Infusion` a todo el party vivo), mini-panel de Party y reconexión en partida activa (`F5`).
- [x] **Escalado 1–4 Jugadores (`balance.ts`):** Tablas configurables de tamaño de mapa, salas, peligros, botín y multiplicador de XP.

---

### Hito 6.1: Parche de Estabilidad LAN, Portal Sin Retorno, Drops por Inventario Lleno y Rebalanceo MP *(Completado)*
**Objetivo:** Corregir los hallazgos del playtesting en red local y endurecer la progresión cooperativa para equipos de 2–4 jugadores.

- [x] **Reconexión Real, Temporizador de 60s y Botón "Abandonar Partida":** Cuenta regresiva de `60s` (`PLAYER_RECONNECT_TIMEOUT_MS = 60000`) visible en el mini-panel de Party al desconectarse; reconexión automática o manual desde Menú / "Unirse a Partida" en salas `En Curso`; expulsión automática al vencer el minuto (liberando casilla/fantasma, transfiriendo Host y re-evaluando portal `EXIT` y fin de partida); botón **"Abandonar Partida"** con confirmación rápida en Multiplayer.
- [x] **Excepción de Colisión en Portal `EXIT` (Sin retorno):** Múltiples jugadores pueden entrar simultáneamente a la casilla `EXIT` y quedan bloqueados dentro (`En Portal`) hasta que todos los jugadores vivos entren, con visualización clara de ocupantes del portal.
- [x] **Recompensa con Inventario Lleno (SP y MP):** Si se elige un consumible con la barra llena, se guarda en `pendingFloorDrops` y aparece automáticamente en el suelo (`DROPPED_ITEM`) al generarse el siguiente piso sin recogerse al instante ni perderse.
- [x] **Rebalanceo Cooperativo (`balance.ts` y `dungeonGenerator.ts`):** `MP_XP_MULTIPLIER` exigente (`1P: 1.0`, `2P: 1.8`, `3P: 2.6`, `4P: 3.4`), mapas más grandes, aparición adelantada de Tier 2 (Piso 1) y Tier 3 (Piso 2) en 2+ jugadores, y bonos de amenaza (`MP_MONSTER_POWER_BONUS = 1`, `MP_MONSTER_STEALTH_BONUS = 1`) en partidas de 3–4 jugadores.

---

### Hito 6.2: Fix de Cambio de Piso con Level-Up y Recuperación Fija (+2 HP / +2 MP) *(Completado)*
**Objetivo:** Eliminar por completo el bloqueo cuando la XP de fin de piso dispara un `LEVEL UP!` y reemplazar la recarga total de Maná por una recuperación fija equilibrada.

- [x] **Desacoplamiento total `FLOOR_REWARD` vs `pendingLevelUps` (SP y MP):** `chooseCampfireSupply` y `coopChooseCampfireSupply` siempre permiten elegir recompensa aunque existan niveles pendientes; al entrar a `floor_cleared` se cierra/pospone `LevelUpModal` y se limpia cualquier animación residual para que las 3 cartas siempre respondan y el botón `LEVEL UP!` quede listo en el siguiente piso.
- [x] **Recuperación Fija al Subir de Nivel (`balance.ts` y `progressionSystem.ts`):** Se elimina `REFILL_MANA_ON_LEVEL_UP` y se añaden `LEVEL_UP_HP_RECOVER = 2` y `LEVEL_UP_MANA_RECOVER = 2` aplicados una única vez al reclamar cada nivel (tras subir `maxHp`/`maxMana` si corresponde, sin duplicar curación y omitiendo curación de HP en Modo Fantasma).

---

### Hito 7A: Preparación para Producción — Modo Dual LAN/Web, Seguridad Backend y Optimización *(Completado)*
**Objetivo:** Blindar el servidor autoritativo, habilitar despliegue en Vercel + Render sin romper Single Player ni el flujo LAN, y optimizar assets.

- [x] **Configuración Dual LAN/Web (`.env.example`, `/server`, `socketClient.ts`):** `PORT` dinámico, `CORS_ORIGIN` configurable (soporta lista separada por comas), `GET /health` para Render/Koyeb, fallback LAN automático cuando `VITE_SERVER_URL` está vacío y UX informativa para *cold start* (~30s).
- [x] **Seguridad Backend (`/server/security.ts`):** Sanitización anti-maphack (`sanitizeStateForPlayer`) ocultando trampas/monstruos/botín no revelados y stats de monstruos sombríos, validación estricta de payloads y nombres (máx. 20 chars sin HTML), *rate limiter* por socket (`20` eventos/seg), `maxHttpBufferSize: 1e5`, límite `MAX_ROOMS = 50` y `playerSessionId` con `crypto.randomUUID()`.
- [x] **Salas Privadas con Código (5 caracteres):** Checkbox "Sala Privada" al crear, oculta en la lista pública, unión mediante código y botón de copiar código en el Lobby.
- [x] **Optimización y Scripts de Despliegue:** Audio `.wav` optimizado a `22050 Hz` mono (~735 KB totales), `vercel.json` con `Cache-Control` inmutable para `/assets/*` + rewrite SPA, y scripts `build`, `build:server` y `start:server`.

---

### Parche 7.1: Optimización de Respuesta en Nube (Predicción Cliente, Input Buffer y React.memo) *(Completado)*
- [x] **Predicción del lado del cliente (`useCoopGameBridge.ts`):** Movimiento visual inmediato (`0 ms`) al caminar sobre casillas reveladas seguras y libres con cola de reconciliación suave frente a Render (sin reiniciar animación si coincide y corrigiendo suavemente en colisiones).
- [x] **Input Buffering (`120 ms`) y movimiento continuo (`pressedKeys`):** Cola de 1 acción direccional en SP y MP + bucle de teclas mantenidas eliminando la pausa del *key-repeat* del SO, con `stepCooldownMs = 125 ms`.
- [x] **Red y servidor rápido:** WebSocket directo priorizado (`upgrade: true`, `rememberUpgrade: true`), `perMessageDeflate: false` / `httpCompression: false` en Socket.io y *fast-path* en `coopMovePlayer` sin clonado innecesario del tablero al pisar baldosas vacías ya reveladas.
- [x] **Renderizado optimizado (`DungeonTile2D.tsx` + `DungeonBoard2D.tsx`):** `React.memo` con comparador estricto por casilla y callbacks estables (`useCallback`).

---

### Parche 7.2: Precisión Táctica de Input (DAS 260ms, Freno Anti-Suicidio y Buffer 70ms) *(Completado)*
- [x] **DAS (*Delayed Auto Shift*) y `!e.repeat` estricto (SP y MP):** Un toque rápido (`< 260 ms`) siempre ejecuta exactamente 1 paso; mantener presionado (`>= 260 ms`) avanza a `155 ms`/casilla y soltar limpia inmediatamente tecla activa + `inputBuffer`.
- [x] **Freno de seguridad táctico:** El avance continuo solo camina sobre casillas ya reveladas y seguras (frena en seco antes de casillas ocultas, monstruos, trampas o `EXIT`) y cancela buffer/auto-avance al revelar casillas, recibir daño, entrar en combate, subir de nivel o cambiar de piso.
- [x] **Ventana de buffer `70 ms` + deduplicación de red `120 ms`:** Evita dobles envíos `game:move` en `useCoopGameBridge.ts`.

---

### Hito 8A: Controles PC (`Q`/`E` + HUD Mejorado) y Controles Táctiles Móvil *(Completado)*
**Objetivo:** Mejorar la ergonomía en escritorio y ofrecer una experiencia jugable completa en móvil horizontal mediante overlays táctiles dedicados, sin modificar `/src/engine` ni `/server`.

- [x] **Controles PC y Protagonismo de Habilidades (`ActionDock.tsx`):** Atajos `Q` (Habilidad 1) y `E` (Ultimate) en SP y MP, botones de habilidades más grandes y llamativos con badges `[Q]`/`[E]` y pulso brillante al estar disponibles, e inversión visual de iconos (`Disable Device` a la izquierda = Clic IZQ, `Runa de Exploración` a la derecha = Clic DER).
- [x] **Modo Táctil Automático + Toggle `📱`:** Detección `pointer: coarse` / `ontouchstart` + botón manual `📱` en la barra superior para tablets o pruebas en PC.
- [x] **Cruceta Virtual (D-Pad) y Clúster "Patita de Gato" (`MobileTouchControls.tsx`):** D-Pad conectado al DAS táctico del Parche 7.2 (`onPointerDown`/`Up`/`Cancel`, `touch-action: none`) + clúster radial derecho con botón central de Runa (modo por defecto al tocar tablero) y 3 satélites (Disable Device, Habilidad 1 y Ultimate) con retorno automático a Runa tras usar.
- [x] **Inventario Táctil y Pulido CSS Móvil:** Popover compacto (`Usar` / `Soltar` + info) sobre el slot tocado, `user-select: none`, `-webkit-touch-callout: none`, `touch-action: manipulation` y ajustes responsive para pantallas horizontales (`max-height: 500px`).

---

### Hito 8B: Escalado Global Web/Móvil, Clúster "Patita de Gato" Unificado, PWA Instalable y Fullscreen/Landscape Móvil *(Completado)*
**Objetivo:** Estandarizar el clúster radial de acciones en PC y móvil, garantizar escalado fluido sin colisiones entre `640×360` y `1920×1080+`, hacer instalable la web como PWA y forzar Fullscreen + orientación horizontal exclusivamente en dispositivos móviles.

- [x] **Clúster "Patita de Gato" Unificado (`ActionDock.tsx`):** Mismo clúster radial inferior derecho en PC y móvil (Runa central + satélites Disable Device, Habilidad 1 y Ultimate + emblema discreto de Pasiva Nv 7 con tooltip intacto). En PC muestra badges `[DER]`, `[IZQ]`, `[Q]`, `[E]` y mantiene `Clic IZQ`/`Clic DER` en tablero; en móvil oculta los badges de teclado y activa la cruceta izquierda.
- [x] **Escalado Responsivo Global (`clamp`, `dvh`, `dvw`):** Contenedor raíz en `100dvh`/`100dvw`, barra superior flexible sin superposición entre Ficha de Héroe, `PISO` y `Bitácora`, y escalado proporcional de Inventario y Patita de Gato.
- [x] **PWA Instalable (`manifest.webmanifest`, `sw.js`, iconos `192x192` / `512x512`):** Meta tags móviles en `index.html`, Service Worker ligero que no interfiere con Socket.io, exclusión de rewrite SPA en `vercel.json` y registro automático en `main.tsx`.
- [x] **Fullscreen + Bloqueo Vertical exclusivo de Móvil (`useMobileDisplay.ts`):** Detección estricta de dispositivo móvil real (nunca en PC), solicitud automática de Fullscreen + `landscape` al pulsar Single Player / Multiplayer o botón `⛶`, y overlay limpio **"Gira tu dispositivo a horizontal para jugar"** en orientación `portrait`.
- [x] **Fix Crítico de Scroll y Compactación en Modales:** `max-height: 92dvh`, `overflow-y: auto` y `overscroll-behavior: contain` en todos los modales y menús, con layouts horizontales en 2 columnas para `@media (max-height: 520px)`.

---

### Hito 8C: Pulido de UI — Autoescalado Global `--hud-scale`, Suministros 3 Columnas, Alerta de Nueva Habilidad y Tooltips Táctiles *(Completado)*
**Objetivo:** Perfeccionar la ergonomía visual en pantallas de escritorio grandes y móviles horizontales sin deformar el tablero del dungeon.

- [x] **Recompensa de Piso (Suministros) en 3 Columnas Horizontales en Móvil:** `.campfire-grid` se mantiene en 3 columnas lado a lado en móvil horizontal (`800×360`, `667×375`) con paddings y tipografía compactos para verse completas de un vistazo sin scroll.
- [x] **Celebración al Desbloquear Nueva Habilidad (Nv 3, 7 y 10):** Bloque dorado/brillante **`¡NUEVA HABILIDAD DESBLOQUEADA!`** con ícono grande y atajo `[Q]`/`[E]` en `LevelUpModal.tsx`, seguido de destello llamativo y badge **`¡NUEVO!`** sobre el botón recién desbloqueado en la Patita de Gato hasta que el jugador la usa o interactúa con ella.
- [x] **Autoescalado Global `--hud-scale` (`useHudScale.ts`):** Variable CSS calculada dinámicamente según el viewport que escala proporcionalmente la Patita de Gato (+35%–45% mayor presencia en Desktop), Tarjeta de Héroe, Barra Superior e Inventario en `1366×768`, `1920×1080` y `2560×1440+` sin escalar ni deformar el mapa.
- [x] **Tooltips Táctiles en la Patita de Gato (`ActionDock.tsx`):** Banner contextual flotante con nombre, costo, efecto, *"Toca una casilla resaltada"* y botón **`Cancelar`** al apuntar en modo táctil; popover informativo al tocar habilidades bloqueadas/sin Maná o la Pasiva Nv 7; y **long-press (~350 ms)** en cualquier botón para inspeccionar su tooltip completo sin disparar la habilidad.

---

### Hito 8D: Rendimiento Gráfico Móvil, Indicador de Ping (`ms`) y Reconciliación Dinámica Anti-Desync *(Completado)*
**Objetivo:** Eliminar caídas de FPS en celulares (SP y MP), visibilizar la latencia de red en Multiplayer y erradicar tirones (*rubber-banding*) y errores tras colisiones entre jugadores.

- [x] **Perfil de Rendimiento Gráfico Ligero en Móvil (`index.css`, `DungeonTile2D.tsx`, `DungeonBoard2D.tsx`):** Desactivación automática de `backdrop-filter: blur(...)` en móvil/táctil (sustituido por fondos oscuros semitransparentes de bajo costo), simplificación de filtros SVG `feGaussianBlur` y sombras en casillas, `contain: layout style paint` por casilla, `React.memo` estricto y desplazamiento GPU exclusivo con `translate3d(...)`.
- [x] **Indicador de Latencia (`ms`) en Multiplayer (`socketClient.ts`, `server/index.ts`, `useMultiplayerLobby.ts`, `Hud.tsx`):** Ping ligero cada `3s` (`client:ping` → `server:pong`) con suavizado EMA y badge discreto `● XX ms` en barra superior (solo MP) con semáforo verde (`< 100 ms`), amarillo (`100–190 ms`) y rojo (`>= 190 ms`).
- [x] **Reconciliación `moveSeq`, Ritmo Dinámico y Freno Anti-Desync (`server/roomManager.ts`, `useCoopGameBridge.ts`, `HeroAvatar.tsx`):** Secuencia `moveSeq` / `lastProcessedMoveSeq` ignorando estados antiguos del servidor, ritmo continuo dinámico (`Math.min(260, Math.max(155, pingMs + 45))` ms y `maxInFlightMoves = 1` cuando `pingMs >= 110`), y freno de seguridad ante rollback/colisión (limpieza de `inputBuffer` y `pressedKeys`, micro-bloqueo de `160 ms` y sacudida/destello breve en el héroe).

---

### Hito 8E: Fix de Modales al Cambiar de Piso, Runa Determinista por Capas y Badge de Número Sobre el Héroe *(Completado)*
**Objetivo:** Erradicar el choque de modales entre `LEVEL UP!` y Recompensa de Piso en PC/móvil, hacer la Runa de Exploración 100% determinista sin desperdiciar Maná y garantizar visibilidad permanente del número bajo el héroe.

- [x] **Cola Estricta de Prioridad de Modales (`DungeonBoard2D.tsx`, `HeroHudOverlay.tsx`):** `FloorOverlay` y `LevelUpModal` montados mediante `createPortal` sobre `document.body` (`z-index: 55`) fuera del *stacking context* de `stage-frame`, garantizando que la **Recompensa de Piso** siempre tenga prioridad máxima (sin ser bloqueada ni tapada por `LEVEL UP!` ni controles táctiles) mientras el nivel pendiente queda disponible en el botón `LEVEL UP!` al entrar al siguiente piso.
- [x] **Runa de Exploración Determinista por Capas (`perceptionSystem.ts`, `gameEngine.ts`, `coopEngine.ts`):** Elimina el antiguo bono `+2 / +4 PER` en la Runa (la `PER` sigue rigiendo la detección pasiva `3×3` al caminar). Ahora 1 MP revela permanentemente casillas seguras (vacía, ítem o `EXIT`), revela y sella trampas ocultas, revela garantizadamente monstruos ocultos como **Monstruo Sombrío (`?`)**, y una segunda Runa sobre un Sombrío (`?`) lo revela por completo.
- [x] **Badge de Número Bajo el Héroe (`DungeonBoard2D.tsx`, `DungeonTile2D.tsx`):** Cuando cualquier héroe vivo (local o aliado) está parado sobre una casilla revelada con número de radar (`> 0`), el número se renderiza en un badge de alto contraste en la esquina superior derecha **por encima del sprite del héroe**, preservando el color tricolor y el `React.memo` de las casillas.

---

### Hito 8F: Fix de Bugs UI/MP, Modo Táctil Neutro, Feedback Efímero, Confirmaciones y Balance de Maná *(Completado)*
**Objetivo:** Pulir la usabilidad táctil sin toques accidentales, aislar el feedback de daño en Multiplayer, añadir toasts efímeros de eventos, exigir confirmación en Suministros y Portal `EXIT`, y mejorar la economía de Maná/HP.

- [x] **Bugfixes UI y MP:** Cierre limpio e inmediato del modal de Resumen y estado Fantasma al pulsar *Volver a iniciar*; cierre automático de tooltips/popovers y ocultamiento de la Patita de Gato en móvil al abrir la Bitácora; y aislamiento estricto de la animación de daño (shake/flash rojo) al `heroId` que recibió el impacto en Multiplayer (manteniendo XP y sonidos compartidos).
- [x] **Modo Táctil Neutro por Defecto (`ActionDock.tsx`, `DungeonBoard2D.tsx`, hooks SP/MP):** Ningún poder empieza pre-activado en móvil; tocar un monstruo revelado solo abre su ficha de inspección y tocar casillas ocultas en Neutro no gasta Maná ni lanza avisos. Los poderes/Runa/Ganzúa se activan explícitamente desde la Patita de Gato y vuelven a Neutro al lanzarse o cancelarse.
- [x] **Feedback Efímero en 2 Capas (`EphemeralToastFeed.tsx` + números flotantes):** Números flotantes (`-X HP`, `+X XP`, `~1.2 s`) sobre el sprite + mini-feed de píldoras efímeras (`3 s`, máx. 3 visibles) para botín recogido, ítems consumidos y poderes activados.
- [x] **Confirmaciones Anti-Accidente (`FloorOverlay.tsx`, `DungeonBoard2D.tsx`, `gameEngine.ts`, `coopEngine.ts`, `/server`):** Las tarjetas de Suministro se seleccionan y confirman con botón **`Elegir`**; pisar el portal **`EXIT`** abre un modal compacto (**`Descender`** / **`Seguir explorando`**) tanto en Single Player como en Multiplayer (`game:confirm_exit`).
- [x] **Balance de Economía de Maná y Salud (`balance.ts`, `abilitySystem.ts`, `progressionSystem.ts`):** La recuperación de fin de piso restaura **`+2 HP y +2 MP`**; al subir de nivel se recupera **`+2 MP`** (y `+2 HP`) como bono base, y elegir **`+1 MP máx`** o **`+1 HP máx`** suma inmediatamente **`+1`** actual adicional sobre el nuevo máximo.
- [x] **Parche 8F.1 — Progresión Acelerada de Jobs (`2 / 4 / 7`):** Requisitos de desbloqueo de todas las clases centralizados en `JOB_BALANCE.abilityUnlockLevels` (`tier1: 2`, `tier2: 4`, `tier3: 7`), actualizando automáticamente Habilidad 1 (`Q` en Nv 2), Pasiva (Nv 4) y Ultimate (`E` en Nv 7) en `/src/engine`, `/server`, Patita de Gato (`🔒2`, `🔒4`, `🔒7`, `PASIVA NV 4`), celebraciones `LEVEL UP!` / `¡NUEVO!`, Selección de Clase, tooltips, Tutorial y tests unitarios.

---

### Hito 9A: Pozos Mágicos, Mecánicas de Piso Complejo y Base para Expediciones/Biomas *(Completado)*
**Objetivo:** Introducir recursos raros de recuperación con decisión táctica, enriquecer el canal Azul del radar con 3 mecánicas de piso sincronizadas en red, y dejar preparada la arquitectura `FloorConfig` / `FloorModifiers` para las Expediciones y Biomas del Hito 9B.

- [x] **Semántica del Radar Tricolor (`radarSystem.ts`, `signalPalette.ts`, `Hud.tsx`, `TutorialModal.tsx`):**
  - **Rojo:** Peligro (monstruos y trampas).
  - **Amarillo:** Recursos (ítems, power-ups y **Pozos Mágicos**).
  - **Azul:** Progreso y Secretos (**Portal EXIT**, **Llaves / Componentes Rituales**, **Brújula Arcana** e **Interruptores secretos**).
- [x] **Pozos Mágicos (`MAGIC_WELL`, `floorMechanicsSystem.ts`, `game:drink_magic_well`):** Recurso raro con combinaciones `1–3` HP/MP (siendo `+3/+3` la más rara), señal Amarilla mientras está activo, sprite vectorial estilo Kurzgesagt (activo/seco) y modal de confirmación **`Beber`** / **`Dejarlo`** sincronizado en SP y MP.
- [x] **Mecánicas de Piso Complejo (`FloorConfig` / `FloorModifiers` en `dungeonGenerator.ts`):**
  - **Portal Sellado (`sealedPortal`):** El portal aparece con cadenas/candado y su modal bloquea el descenso hasta recoger la **Llave Ritual** (Azul) compartida por el equipo.
  - **Portal Oculto (`hiddenPortal`):** El portal permanece oculto e inactivo (sanitizado anti-maphack) hasta encontrar la **Brújula Arcana** (Azul), revelando su posición y señal Azul en todo el tablero.
  - **Interruptor Secreto (`secretSwitch`):** Al pisarlo abre un anexo oculto en el muro (`VOID → caminable`), recalcula el radar tricolor y revela un **Pergamino de stat permanente** (`+1 Power`, `+1 Percepción`, `+1 HP máx` o `+1 MP máx`).
- [x] **Integración progresiva y Anti-MapHack (`/server/security.ts`):** Probabilidades moderadas desde Piso 2+ en modo estándar y sanitización estricta ocultando llaves, pozos, portal oculto y anexos secretos (`secretAnnex`) antes de revelarse.
- [x] **Parche 9A.1 — Scrolls en Inventario, Mecanismos de Piso, Salas Secretas Completas, Portales de 2 Sellos y Monstruos Guardianes:**
  - **Scrolls Permanentes en Inventario (`items.ts`, `inventorySystem.ts`):** `scroll_power`, `scroll_perception`, `scroll_vitality` y `scroll_mana` pasan a ser consumibles de inventario (se guardan al recoger, quedan en el suelo si el inventario está lleno, se activan cuando el jugador quiera o se sueltan para compartir con aliados en MP).
  - **Mecanismos de Piso Compartidos + Badge HUD (`Hud.tsx`):** Altares de Sello (`portal_seal_altar`) y Obelisco de Visión (`portal_obelisk`) compartidos por todo el equipo + badge de estado junto a `PISO 0X` (`🔒 Sellos: 0/2` → `1/2` → `🔓 Portal abierto` / `❓ Portal oculto` → `🌀 Portal revelado`).
  - **Salas Secretas Completas, Múltiples Barreras y Feedback sin Mover Cámara (`dungeonGenerator.ts`, `FloorEventBanner.tsx`, `DungeonTile2D.tsx`):** Anexos pequeños (`2–4` casillas) y salas secretas completas con `1–2+` barreras rúnicas vinculadas al mismo interruptor, banner de evento de piso (~3.2 s), brillo persistente (`justUnlocked`) en casillas recién abiertas y flecha direccional en el borde de la pantalla (5.5 s) si quedó fuera del viewport.
  - **Monstruos Guardianes (Aura Azul), Portales de 2 Sellos y Cadenas BFS (`floorMechanicsSystem.ts`, `MonsterSprite.tsx`):** Guardianes con sigilo reducido (`-2` vs promedio del piso, mín. 0), señal **Morada** natural en el radar (sin duplicar el conteo), aura azul visible tanto en estado Sombrío (`?`) como revelado + tooltip dedicado, portales de 2 sellos y cadenas *Switch → Sala Completa → Sello/Guardián/Switch B* validados matemáticamente con BFS por etapas (`validateFloorSolvability`).
- [x] **Parche 9A.2 — Rebalanceo de Tiers, Variedad de Monstruos, Curva de XP Suave y Escalado Horizontal en Multiplayer:**
  - **Ecosistema Mixto de Monstruos y Ritmo de Tiers (`balance.ts`, `monsters.ts`, `dungeonGenerator.ts`):** Techo ajustado en Tiers altos (Tier 4 `Power 6–7`, Tier 5 `Power 8–10`), emboscadores de Power bajo/medio y Stealth alto en Tiers 2–5, y distribución progresiva mixta por piso (`P1`: 100% T1; `P2`: 65/35 T1–T2; `P3`: 35/50/15 T1–T3; `P4–5`: 20/40/30/10 T1–T4; `P6–7`: 10/25/40/20/5 T1–T5; `P8+`: 15/35/35/15 T2–T5).
  - **Curva de XP Suavizada (`balance.ts`, `progressionSystem.ts`):** Nueva fórmula base `8 * nivel + Math.round(0.8 * (nivel - 1)^2)` (`8, 17, 27, 39, 53, 68, 85, 103...`) eliminando el muro a partir del Piso 5, manteniendo intactas las fuentes de XP.
  - **Multiplayer con Escalado Horizontal (`balance.ts`, `coopEngine.ts`, `dungeonGenerator.ts`, `floorMechanicsSystem.ts`):** Eliminada toda inflación de `Power`/`Stealth` y adelanto de Tiers en cooperativo (misma fuerza y distribución de monstruos que SP); escalado horizontal de mapa (`1.0× / 1.3× / 1.6× / 1.9×`), entidades — monstruos, trampas, botín y pozos — (`1.0× / 1.35× / 1.70× / 2.00×`) y XP requerida (`1.0× / 1.35× / 1.70× / 2.00×`) preservando garantías BFS anti-softlock.
- [x] **Parche 9A.3 — Hotfix UI/Toasts/i18n, Tope de Atributos por Nivel, Rasgo `CURSED`, Limpieza en Pozo Mágico y Rework del Mago:**
  - **UI, Toasts e i18n (`PartyPanelOverlay.tsx`, `EphemeralToastFeed.tsx`, `TutorialModal.tsx`, `translations.ts`):** Panel de Party 100% localizado (`X alive` / `Alive` / `Ghost`), toasts efímeros reubicados arriba a la derecha debajo de `Bitácora` (traducidos `ES | EN` y filtrados para que eventos personales solo aparezcan al jugador afectado en MP), y limpieza de la Slide 1 del Tutorial.
  - **Tope de Atributos Permanentes por Nivel (`progressionSystem.ts`, `inventorySystem.ts`, `LevelUpModal.tsx`):** Fórmula determinista `cap(stat) = baseInicialClase + ceil(nivel / 2)` aplicada a `LEVEL UP!` y Pergaminos permanentes (sin consumir el pergamino si ya alcanzó el tope); los buffs temporales (Elixires, Infusión de Poder) ignoran el tope.
  - **Rasgo `CURSED` y Limpieza en Pozo Mágico (`monsters.ts`, `combatSystem.ts`, `dungeonGenerator.ts`, `floorMechanicsSystem.ts`):** Monstruos Tier 2+ y trampas en pisos 3+ pueden ser `CURSED`, aplicando `Maldición` (`-2 POD` efectivo el resto del piso, mín. 1). Se limpia al cambiar de piso, al beber de un Pozo Mágico (permitido incluso con HP/MP llenos con badge `✦ Limpia Maldición`) o mediante `Disipar` del Mago.
  - **Rework del Mago (`jobs.ts`, `abilitySystem.ts`, `gameEngine.ts`, `coopEngine.ts`):** Bono inicial **`+2 MP`** (`5/5 MP`); **Nv 2 Activo (`1 MP`) — `Disipar` (`5×5`)** quita permanentemente todos los rasgos de un monstruo, purifica una trampa maldita revelada o limpia la Maldición de sí mismo/aliado; **Nv 4 Pasiva — `Runa a Distancia`** extiende la Runa de Exploración normal (`1 MP`) a **`7×7`**; **Nv 7 Ultimate (`2 MP`) — `Teletransporte` (`5×5`)**.
- [x] **Incremento de Balance 9A.3+ — `DRAIN` Siempre Activo, Variantes de Trampas, `Disipar` Expandido y Rework del Pícaro:**
  - **`DRAIN` siempre activo (`combatSystem.ts`, `DungeonBoard2D.tsx`):** Los monstruos con rasgo `DRAIN` drenan `-1 MP` tanto al ganar como al perder/rebotar (salvo si fueron disipados con `Disipar` o expulsados con `Aturdir`); `ARMORED` y `BRUTAL` sin cambios; tooltip de monstruo advierte `-1 MP` en el veredicto de victoria.
  - **4 Variantes Progresivas de Trampas (`NORMAL`, `DEADLY`, `DRAIN`, `CURSED`):** Piso 1 solo `NORMAL` (`1 HP`); Piso 2+ aparición progresiva de `DEADLY` (`2 HP`, absorbido por Escudo primero), `DRAIN` (`1 HP` y `-1 MP`) y `CURSED` (`1 HP` + `Maldición`). Desarmar cualquiera con Ganzúa o Pícaro la neutraliza limpia; al revelarse muestran mini ícono SVG en esquina inferior izquierda + tooltip táctico localizado (`ES | EN`), y `server/security.ts` oculta `trapVariant` en casillas sin escanear.
  - **`Disipar` Expandido (`abilitySystem.ts`, `jobs.ts`):** Ahora purifica **cualquier trampa especial revelada** (`DEADLY`, `DRAIN` o `CURSED`), convirtiéndola en `NORMAL` (`1 HP`).
  - **Rework del Pícaro:** La pasiva de Ganzúas de Nv 5 fue reemplazada por *Maestro Alquimista*, y el ultimate de revelación de Nv 7 por *Capa de Sombras*; ver el ajuste vigente en Hito 9B.
  - **Parche de Balance e Ítems (Mago `+1 MP`, `Elixir de Purificación` e Inmunidad de Escudo Arcano):** Bono inicial del Mago ajustado a **`+1 MP` (`4/4 MP`)**; nuevo consumible **`Elixir de Purificación`** (`cleanse_elixir`, `5×5`, validación anti-desperdicio sobre héroes malditos, monstruos con rasgos o trampas especiales reveladas, sincronizado en `game:use_item` y suministros); y **Escudo Arcano** otorga inmunidad a efectos secundarios (`CURSED` y `DRAIN`): en victoria consume `1` carga solo si el efecto aplicaría (`!isCursed` / `mana > 0`), y en rebote o trampas bloquea el efecto secundario con la misma carga que absorbe el golpe, reflejado en tooltips (`ES | EN`) y Bitácora.
  - **Parche de Variantes Procedurales, Rebalanceo de Dificultad y Tiers 6–7 (`balance.ts`, `monsters.ts`, `dungeonGenerator.ts`, `translations.ts`):**
    - **Fix Pícaro Nv 2 (*Manos de Sombra*):** Sin consumo de ganzúa y mensajes propios localizados (`ES | EN`) al revelar casillas vacías (*"Sin trampa en esta casilla (sin gastar ganzúa)"*) o monstruos ocultos (*"¡Era un monstruo! Revelado sin gastar ganzúa"*).
    - **Rasgos Procedurales por Instancia (`rollProceduralMonsterTraits`):** Todas las especies base parten sin rasgos fijos (`abilities: []`) y sortean `0`, `1` o `2` rasgos según Tier/Piso (T1 siempre común, Pisos ≤ 3 máx. `1` rasgo, Pisos ≤ 5 sin combo `CURSED + DRAIN`).
    - **Ritmo de Progresión y Tiers Tempranos:** `FLOOR_CLEAR_XP_MULTIPLIER = 2`, nueva curva configurable `12 * nv + 3 * (nv - 1)²`, multiplicadores MP (`1.0 / 1.55 / 2.0 / 2.45×`) y escalado progresivo desde Piso 1 hasta Piso 8+ con validación BFS anti-softlock.
    - **Bestiario Tier 6 y Tier 7:** 4 nuevos monstruos con SVGs Kurzgesagt dedicados y traducciones `ES | EN` (*Archiliche Abisal*, *Coloso de Magma*, *Señor del Vacío* e *Hidra Cristalina*, `POD 13–22`, `18–21 XP`).
  - **Parche Consolidado — Hotfix de Inventario, Bolsa Mágica al Tope (8/8), Distribución Mixta de Tiers, Rarezas Ponderadas de Ítems y Rasgo `BLINDING` (Ceguera):**
    - **Hotfix de Inventario (`inventorySystem.ts`, `server/security.ts`):** Compactación estricta (`sanitizeInventory`) al recoger/usar/soltar/sincronizar y chequeo seguro `getUsedInventorySlots(player)` para eliminar definitivamente el bug de "Inventario lleno" con huecos vacíos.
    - **Bolsa Mágica al Tope (`MAX_INVENTORY_SLOTS = 8`):** Filtrada de Recompensas de Piso (cuando el jugador tiene `8/8`) y de la generación de piso (cuando todo el equipo vivo tiene `8/8`). Al pisarla teniendo `8/8`: en MP se deja intacta en el suelo si queda al menos 1 aliado con `< 8` slots; en SP (o si todo el equipo tiene `8/8`) se convierte automáticamente en **`+1 Ganzúa` y `+1 MP`**.
    - **Distribución Mixta de Tiers (`balance.ts`, `dungeonGenerator.ts`):** Tabla de 8 tramos (`P1`: 100% T1; `P2`: 65/35 T1–T2; `P3`: 40/45/15 T1–T3; `P4`: 25/40/30/5 T1–T4; `P5`: 15/30/35/20 T1–T4; `P6–7`: 10/20/35/25/10 T1–T5; `P8–9`: 15/25/30/20/10 T2–T6; `P10+`: 10/20/25/20/15/10 T2–T7) preservando la validación BFS anti-softlock.
    - **Rarezas Ponderadas de Ítems (`ITEM_LOOT_WEIGHTS`, `SUPPLY_RARITY_WEIGHTS`, `items.ts`):** Comunes (`20`), Poco Comunes (`10–11`), Raros (`6`, con `Elixir de Purificación` restringido a `minFloor: 2`) y Épicos (`3` para *Pergamino de Fénix*); los Pergaminos Permanentes siguen exclusivos de salas secretas.
    - **Rasgo `BLINDING` y Estado `Ceguera` (`isBlinded`, `-2 PER`, mín. `0`):** Monstruos procedurales (Tier 2+, aplica al ganar y al rebotar) y variante de trampa `BLINDING` (Piso 2+, `1 HP + Ceguera`, desarmable limpia con Ganzúa/Pícaro). Comparte defensas y limpiezas con `CURSED` (Escudo Arcano, descenso de piso, Pozo Mágico incluso con HP/MP llenos, `Disipar` del Mago, `Elixir de Purificación` y revivir con Fénix), con badge ámbar en HUD/Party, mini-ícono SVG en sprites/trampas y tooltips `ES | EN`.
  - **Arquitectura de Actualizaciones Parciales (*Delta Updates*) + *Structural Sharing* (Rendimiento Multiplayer Móvil):**
    - **Protocolo Dual en `/server` (`security.ts`, `roomManager.ts`, `index.ts`):** `game:state` (snapshot completo con `stateVersion`) reservado exclusivamente para inicio de partida, unión/reconexión, cambio de piso, post-mortem y resincronización (`game:request_sync`); todas las acciones ordinarias dentro del piso emiten `state_delta` ligero (`version`, `tilesDelta` con sanitización anti-maphack solo en casillas modificadas, `playersDelta`, `logsDelta`, `metaDelta`).
    - ***Structural Sharing* en Cliente (`stateDelta.ts`, `useMultiplayerLobby.ts`):** `applyStateDelta` preserva referencias exactas en memoria para `grid`, filas/casillas no modificadas, aliados sin cambios y bitácora (tope 150 entradas), solicitando resincronización automática ante cualquier brecha de versión.
    - **0 Re-renders del Tablero al Caminar (`DungeonBoard2D.tsx`, `DungeonTile2D.tsx`, `HeroAvatar.tsx`, hooks SP/MP):** `DungeonTilesLayer` memoizado y desacoplado de las coordenadas de jugadores (resaltado `3×3`, velo de número centrado y sprites `HeroAvatar` en capa overlay GPU `translate3d` ~90ms) + callbacks estables por ref.
  - **Parche de Balance de Progresión, Rework de Ítems y UX Móvil:**
    - **Progresión `3 / 5 / 7` y Curva de XP Lineal Nv 6+ (`balance.ts`, `progressionSystem.ts`, `combatSystem.ts`, `abilitySystem.ts`):** Habilidades de todas las clases movidas a **Nv 3 (`Q`), Nv 5 (Pasiva) y Nv 7 (`E`)**; curva cuadrática hasta Nv 6 (`12, 27, 48, 75, 108, 147`) con cola lineal suave **`+25 XP/nv`** desde Nv 7+ (`172, 197, 222...`); bonos de XP en monstruos (`+floor` por piso y **`+3 XP`** por rasgo especial activo) y trampas especiales (**`+2 XP`** extra al desarmar `DEADLY`/`DRAIN`/`CURSED`/`BLINDING`).
    - **Rework de Ítems y 2 Nuevos Consumibles (`items.ts`, `inventorySystem.ts`, `abilitySystem.ts`, `InventoryBar.tsx`, `DungeonTile2D.tsx`):** `Elixir de Purificación` ajustado a **uso personal** (autolimpieza de Maldición y Ceguera, devolviendo exclusividad táctica al `Disipar` del Mago); `Pergamino de Fénix` renombrado a **`Pluma de Fénix`** / **`Phoenix Feather`** con nuevo SVG de pluma dorada-naranja; nuevo **`Vial de Veneno`** (`venom_vial`, `5×5`, `-2 POD` permanente mín. `1` a monstruo revelado o sombrío); y **`Pergamino de Bendición Arcana`** (`arcane_blessing_scroll`, reemplaza el pickup pasivo inmediato por un pergamino guardable/compartible en inventario que otorga `+1 Escudo` hasta `MAX_SHIELD = 3`).
    - **UX Móvil (`manifest.webmanifest`, `App.tsx`, `DungeonBoard2D.tsx`):** PWA cambiada a `"display": "standalone"` y eliminado el fullscreen automático al navegar menús (estrictamente manual desde el botón `⛶`); nuevo popover flotante contextual sobre casillas ocultas selladas en Modo Táctil Neutro con **`Quitar Sello`** (gratis, 0 MP) y **`Desarmar`** (si está en `3×3` con ganzúas).

---

- [x] **Hito 9B — Bosses de Hito (Cada 5 Pisos), Altares de Ritual (Canal Azul), Selector de Duración de Expedición y Rework de Pasivas Personales (Nv 5):**
  - **Selector de Duración de Expedición (`SHORT` / `MEDIUM` / `LONG`):** 3 duraciones configurables (`Corta` = 5 pisos / 1 Boss, `Media` = 10 pisos / 2 Bosses por defecto, `Larga` = 15 pisos / 3 Bosses) en **Nueva Expedición** (SP) y sincronizadas en vivo por el **Anfitrión** en el **Lobby** (MP). HUD superior muestra progreso (`PISO 03/05`, `PISO 07/10`, `PISO 12/15`, o `PISO 16 ∞` en Modo Infinito). Al vencer al Boss final y cruzar el portal se muestra la pantalla **`¡EXPEDICIÓN COMPLETADA!`** con opciones **`Finalizar / Nueva Expedición`** y **`Continuar en Modo Infinito`** (Bosses recurrentes cada 5 pisos).
  - **Bosses de Hito y Altares de Ritual (`monsters.ts`, `dungeonGenerator.ts`, `floorMechanicsSystem.ts`, `MonsterSprite.tsx`, `DungeonTile2D.tsx`):**
    - **Piso 5 (*Señor del Ritual*):** 2 Altares de Fuerza (`+3 POD` cada uno; Single Player: `13 → 10 → 7`, Multiplayer: `14 → 11 → 8`).
    - **Piso 10 (*Acechador de las Sombras*):** 3 Altares del Velo (`+3 Sigilo` cada uno: `13 → 10 → 7 → 4`).
    - **Piso 15 (*Soberano del Abismo*):** 1 Altar de Fuerza (`+3 POD`) + 2 Altares de Rasgo (`ARMORED`, `CURSED`).
    - **Modo Infinito (Pisos 20+):** Cicla arquetipos con escalado `+4 POD` base por ciclo de 15 pisos; además en pisos normales `6+` puede aparecer un **Altar de Ritual Menor** (`+1 POD` a monstruos del piso hasta ser destruido).
    - **Anti-Softlock y Seguridad:** BFS garantiza que todos los Altares y al menos un Pozo Mágico son alcanzables sin pasar por la casilla del Boss; los Bosses son inmunes a `Aturdir`; el portal permanece sellado hasta derrotar al Boss; el Boss emite señal Azul+Roja (Morado en radar) y sus Altares emiten señal Azul hasta ser destruidos; `server/security.ts` protege stats de Bosses en sombra y sincroniza debilitamientos vía `state_delta`.
  - **Rework de Pasivas Personales de Nivel 5 (`jobs.ts`, `abilitySystem.ts`, `gameEngine.ts`, `coopEngine.ts`, `translations.ts`):**
    - **Guerrero (*Regeneración de Combate*):** `+1 HP` al bajar de piso y cuando el equipo destruye un Altar de Ritual o vence a un Guardián/Boss.
    - **Pícaro (*Maestro Alquimista*):** Desde Nv 5, puede lanzar Pociones de Vida o Maná como Vial de Veneno improvisado (`-2 POD` permanente, mínimo `1`); el uso normal de las pociones no cambia.
    - **Mago (*Runa Arcana 7×7*):** Extiende la Runa de Exploración (`1 MP`) a `7×7` y revela monstruos ocultos **por completo en 1 solo lanzamiento** (saltando la fase de Sombra `?`).
    - **Clérigo (*Fortuna*):** Cuando cualquier aliado recoge botín amarillo, cada Clérigo Nv 5+ vivo realiza su tirada personal independiente del `25%` recibiendo el ítem extra en su propio inventario (o en su casilla si está lleno).
  - **Parche de Ultimates y Tope Global de Escudo (`MAX_SHIELD = 1`, `Escudo Antimágico` y `Capa de Sombras`):**
    - **`MAX_SHIELD = 1`:** Escudo Arcano unificado como estado binario (`0` o `1`), impidiendo consumir *Pergamino de Bendición Arcana* si `shield >= 1` y entregando siempre el pergamino al inventario en suministros.
    - **Mago Nv 7 (`2 MP`) — `Escudo Antimágico` (`Antimagic Shield`):** Reemplaza a `Teleport`; otorga `shield = 1` a todo el equipo vivo con bloqueo anti-desperdicio si todos ya tienen escudo, ícono SVG geométrico en Patita de Gato y destello azul sincronizado vía `state_delta`.
    - **Pícaro Nv 7 (`2 MP`) — `Capa de Sombras` (`Shadow Cloak`):** Otorga `4` cargas para cruzar monstruos y trampas sin combate ni daño, revelándolos al pasar; las casillas seguras y Altares no consumen cargas, y pulsar `E` de nuevo cancela sin reembolso.

---

### Hito 9C: HUD Configurable, Zoom Táctil/Rueda del Mapa y Menú de Ajustes (`⚙`) *(Completado)*
- [x] **Zoom del Mapa (`0.55x` – `1.40x`, `DungeonBoard2D.tsx`, `Hud.tsx`, `useUiPreferences.ts`):** Pinch-to-Zoom con 2 dedos (Pointer Events, bloqueando clics/inspección mientras pellizcas) en móvil + rueda del mouse en PC (respetando scroll de Bitácora/modales), aplicado vía `transform: scale(...)` GPU sin re-renderizar casillas ni escalar el HUD, más píldora rápida `XX% · ↺` para resetear al `100%` y persistencia en `localStorage`.
- [x] **Tamaño de HUD (`S / M / L`) + Tarjeta de Héroe Colapsable (`Completa / Mini`):** Multiplicador global (`0.82x / 1.0x / 1.15x`) sobre `--hud-scale` sin deformar el tablero, y botón `▾/▴` para alternar la tarjeta superior izquierda entre **Completa** y **Mini** (HP+Escudo, MP, Nivel, `POD`, `PER` y estados activos), persistidos en `localStorage`.
- [x] **Barra Superior Derecha Limpia (4 botones) + Popover de Ajustes (`⚙`) (`RunLogPanel.tsx`, `translations.ts`):** `Bitácora`, `Mute/Unmute`, `Ajustes (⚙)` y `Salir (🚪)`. Popover de Ajustes en 2 columnas en móvil horizontal (`max-height: 520px`, sin scroll ni `backdrop-blur`) con **Vista y HUD** (`S/M/L`, Zoom `−/+/Reset`, Tarjeta `Completa/Mini`), **Controles e Idioma** (`ES/EN` en vivo, Modo Táctil, Pantalla Completa, Cómo Jugar `?`) y **Audio** (sliders BGM y SFX).

---

### Hito 9D: Piso 0 (Tutorial Interactivo) *(Completado)*
- [x] **Mapa Fijo Determinista (`tutorialFloor.ts`):** `6 × 15` en `/src/engine` con héroe predefinido (**Guerrero**, `HP 3/3`, `MP 3/3`, `POD 2`, `PER 2`, `3 Ganzúas`) cubriendo **Paso 1** (`1` Rojo → desarmar Trampa #1), **Paso 2** (`2` Naranja → Runa `1 MP` → desarmar Trampa #2 → `1` Amarillo → recoger Poción de Maná), **Paso 3** (Gólem opcional `POD 5 / SIG 3 / BRUTAL + CURSED`: acercarse → Sombra `?` → Runa → clic/tap para inspeccionar su ficha y rodearlo por el pasillo seguro), y **Paso 4** (`2` Morado → Slime `POD 1 / SIG 1` revelado completo → `1` Azul → Portal).
- [x] **Flujo, Persistencia y Protecciones Anti-Bloqueo (`TutorialFloorOverlays.tsx`, `tutorialStorage.ts`, `useDungeonGame.ts`):** Modal de primera expedición al entrar a Un Jugador (`tutorialFloorDismissed` en `localStorage`), selector dual desde **Cómo Jugar** en Menú (**Piso 0 Interactivo** vs **Guía Visual 7 slides**), banner superior compacto PC/Móvil (`Paso X/11`) con botón **Saltar Tutorial**, inspección por clic/tap en PC y móvil, reposición automática de ganzúas/MP/HP, exclusión de telemetría y 100% bilingüe (`ES | EN`).

---

### Hito 9E: Biomas y Ambientaciones *(Siguiente)*
- [ ] Campañas/biomas con ambientación propia (Castillo Embrujado, Pantano, Bosque de las Hadas) usando `FloorConfig` / `FloorModifiers`.

---

### Hito 10A: Economía de Oro, Tienda entre Pisos, Gemas, Equipo Rúnico y Rework de `DISPEL` *(Completado — v0.10.0)*
- [x] **Economía de Oro (`GOLD_BALANCE`):** `20` oro inicial, recompensas por monstruo (escala por Tier y Boss), trampa desarmada, tesoros/bolsas amarillas y bono de fin de piso (incluidos Fantasmas caídos en MP), visible en Tarjeta de Héroe (Full y Mini) y en la Tienda.
- [x] **Buff de Ganzúas:** `5` ganzúas iniciales (`STARTING_LOCKPICKS = 5`), drops de `2–3` y `Estuche de Ganzúas` `+3`.
- [x] **Tienda entre Pisos (`ShopOverlay.tsx`, `shopSystem.ts`):** Reemplaza el modal 1-de-3 al completar un piso; muestra las 6 ofertas (atenuando no comprables hasta vender), venta al `50%` (Clic Der en PC o botón `Vender` en PC/Móvil), `Listo` coordinado en MP y `Pluma de Fénix` garantizada para revivir Fantasmas al descender.
- [x] **Gemas de Stat, `Gema del Rey` y Equipo Rúnico (`Tier I → III`):** Scrolls convertidos a Gemas, legendaria `Gema del Rey` (`KingsGemModal.tsx`), y `Espada Rúnica`, `Lentes Arcanos`, `Armadura Rúnica` y `Corona Mágica` elevando en `+1/+2/+3` los topes permanentes por nivel.
- [x] **Nuevos Consumibles y Rework de `DISPEL`:** `Pergamino de Dispel` (`5×5`), `Pergamino de Destierro` (`3×3`, `0 XP`), `Poción de Recuperación` (`+2 HP / +2 MP`), y `DISPEL` eliminando exactamente `1` rasgo/affix al azar.

---

### Hito 10B: Arquitectura Formal de Salas Amplias (`Room`) y 6 Nuevos Affixes *(Completado — v0.11.0)*
- [x] **Salas Formales Ampliadas (`dungeonGenerator.ts`, `balance.ts`, `types.ts`):** `tile.roomId` (`null` en pasillos), `Room` formal (`roomId`, `bounds`, `role`, `connectedRoomIds`, `entrances`, `biomeEffect`, `effectActive`), regulares `4×4`–`6×6`, `MINIBOSS` `5×5`–`6×6` y arena `BOSS` `7×7`–`9×9` con `>= 2–3` entradas en lados distintos.
- [x] **6 Nuevos Affixes Dinámicos (`roomAffixSystem.ts`, `monsters.ts`, `combatSystem.ts`, `abilitySystem.ts`):** `ELITE`, `CHAMPION` (mutuamente excluyentes, bonus XP/Oro), `COMMANDER`, `AMBUSHER`, `TRAPMASTER` y `AVATAR` con recálculo inmediato en muerte, destierro, `Stun` y `DISPEL` (incluyendo re-evaluación de Percepción y reversión de trampas).
- [x] **Seguridad MP, UI y Sandbox DEV (`security.ts`, `MonsterSprite.tsx`, `DungeonBoard2D.tsx`, `translations.ts`, `DevSandbox.tsx`):** Anti-MapHack sobre `roomId` en casillas ocultas y salas `SECRET`, `state_delta` sincronizando auras, coronas/anillos/badges SVG planos, desglose `POD`/`SIG` en tooltip y preset `?test=affixes`.

---

### Hito 10C: Los 5 Biomas en Tiers 1–6 y Mecánicas Ambientales por Sala *(Completado — v0.12.0)*
- [x] **Balance y Documentación (`biomeBalance.ts`, `docs/BIOMES_BALANCE.md`):** Tiers `1–6` por bloque de pisos (`0` salas afectadas en Piso 1, `+10%` compensación Tier 1 en Pisos `2+`), `MAX_AFFECTED_ROOMS_BY_FLOOR` y parámetros centralizados por mecánica.
- [x] **5 Biomas y Variantes A/B (`biomeSystem.ts`, `dungeonGenerator.ts`, `radarSystem.ts`, `perceptionSystem.ts`, `roomAffixSystem.ts`):** `CATACOMBS` (`DARKNESS`, `TRAPS_DENSE`), `ENCHANTED_FOREST` (`OVERGROWTH`, `SILENCE_ZONE`), `SPORE_SWAMP` (`SPORE_FOG`, `TOXIC_MIASMA`), `FROZEN_PEAK` (`FRAGILE_ICE`, `CRYSTAL_MIRROR`) y `VOLCANIC_ABYSS` (`LAVA_TILES`, `SILENCE_ZONE`), con `biome_altar` azul y garantías BFS anti-softlock.
- [x] **Seguridad MP, UI y DEV (`security.ts`, `stateDelta.ts`, `DungeonTile2D.tsx`, `Hud.tsx`, `translations.ts`, `DevSandbox.tsx`):** Anti-MapHack, `metaDelta.rooms`, paletas planas por bioma, badge `Bioma · T#`, tooltips de Lava/Espejo y `?test=biome&biome=<ID>&tier=<1-6>`.

---

### Hito 11A: Bestiario `1×1` por Bioma (19 Monstruos Nuevos, Sprites SVG y Promoción `ELITE`/`CHAMPION`) *(Completado — v0.13.0)*
- [x] **19 Monstruos Nuevos + Afinidades (`monsters.ts`, `types.ts`, `assetManifest.ts`, `public/assets/sprites/monsters/`):** `zombie`, `bandit`, `dark_fairy`, `orc`, `giant_toad`, `giant_spider`, `shadow_wolf`, `mummy`, `gargoyle`, `earth_elemental`, `water_elemental`, `winter_wolf`, `swamp_witch`, `lesser_demon`, `ice_elemental`, `fire_elemental`, `fallen_knight`, `vampire` y `void_knight`, integrando las 14 especies previas en pools de bioma coherentes con sprites SVG Kurzgesagt sin filtros pesados.
- [x] **Spawning Temático y Galería DEV (`biomeBalance.ts`, `dungeonGenerator.ts`, `translations.ts`, `DevSandbox.tsx`, `docs/BIOMES_BALANCE.md`):** `pickBiomeMonsterForTier` con promoción `ELITE`/`CHAMPION` controlada (`0% CHAMPION` en Pisos 1–2), nombres `ES | EN` y galería `?test=sprites` agrupada por Tiers `1–7` sobre baldosa revelada.

---

### Hito 11B: Motor Multi-Casilla (`2×2` Mini-Bosses, `3×3` Bosses Colosales y Fase 2) *(Completado — v0.14.0)*
- [x] **Motor Multi-Casilla (`multiTileBossSystem.ts`, `dungeonGenerator.ts`, `floorMechanicsSystem.ts`, `abilitySystem.ts`):** Entidades `2×2` y `3×3` con flancos independientes, núcleo invulnerable, inmunidad a `Stun`/`Banish`, bloqueo de parada en `Cloak of Shadows`, silueta sin saturar el radar tricolor y debilitamiento sincronizado por Altares de Ritual.
- [x] **5 Mini-Bosses `2×2` + 2 Dragones Colosales `3×3` + Fase 2:** `giant_turtle`, `guardian_tree`, `giant`, `yeti`, `fire_giant`, `magma_colossus`, `crystal_hydra`, `red_dragon`, `abyssal_dragon` y `crystal_dragon`, con sprites SVG planos (`120×120`/`180×180`), Fase 2 con empuje sin colisiones, niebla y peligros de bioma (`LAVA`/`FRAGILE_ICE`/trampas) + `TRAPMASTER`.
- [x] **Seguridad MP, UI y DEV (`security.ts`, `stateDelta.ts`, `MultiTileBossLayer.tsx`, `DevSandbox.tsx`):** Anti-MapHack sobre bosses sin descubrir y flancos en Sombra (`?`), `metaDelta.multiTileBosses`, tooltips tácticos (`ES | EN`), banner de Fase 2, `?test=sprites`, `?test=miniboss` y `?test=boss`.

---

### Hito 7B: Despliegue en la Nube (Vercel + Render) *(Actual)*
- [ ] Publicación del frontend en Vercel y del servidor autoritativo en Render/Koyeb con monitoreo continuo.
