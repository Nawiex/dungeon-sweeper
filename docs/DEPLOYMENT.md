# Infraestructura, despliegue y telemetria

Guia operativa para el monorepo Dungeon Sweeper. Los valores entre `<...>` son
placeholders: no pegues URLs de webhook, tokens ni credenciales en Git.

## 1. Arquitectura de produccion (monorepo)

| Componente | Plataforma | Funcion |
| --- | --- | --- |
| Frontend y PWA | Vercel (Hobby) | Sitio estatico compilado por Vite y React. `vercel.json` publica `dist`, enruta las rutas SPA a `index.html`, y da a `/assets/*` cache inmutable de un año. El service worker es network-first, cachea respuestas GET same-origin que ya se descargaron y no intercepta Socket.io ni trafico cross-origin. |
| Multiplayer | Railway (principal) | Servidor Node.js + Socket.io. `npm run build:server` ejecuta `tsc -p tsconfig.server.json --noEmit` y `scripts/buildServer.mjs`, que empaqueta `server/index.ts` con `/src/engine` en `dist-server/index.mjs`; `npm run start:server` lo inicia. Requiere Node.js 20 o compatible con el target del bundle. |
| Multiplayer de contingencia | Render Free (opcional) | Replica de contingencia, no segundo despliegue activo. El tier actual incluye 5 GB/mes de bandwidth por workspace; sin metodo de pago, Render suspende servicios Free si se agota el uso incluido. Verifica los limites vigentes en el dashboard. |
| Telemetria | Google Sheets + Apps Script | `doPost` recibe JSON en segundo plano. El cliente SP envia directamente a Apps Script; el servidor MP lo hace desde Railway o Render. No se usa un proyecto de Supabase para esta telemetria: se reserva el segundo proyecto gratuito para futuros proyectos. |

Verifica los limites vigentes de Render en la [guia de servicios Free](https://render.com/docs/free)
y en [precios](https://render.com/pricing); el ancho de banda se contabiliza en
el uso incluido del workspace y la suspension depende de la configuracion de
pago.

### Single Player y trafico de backend

El motor y el estado de una partida SP se ejecutan en el navegador; el gameplay
no envia estados de juego a Railway/Render. Socket.io se conecta solo cuando el
usuario entra al flujo Multiplayer y se desconecta al volver al Menu Principal
o entrar a Single Player. El Menu Principal, el Tutorial y las partidas SP no
abren WebSockets ni solicitan salas: generan **0 MB de trafico hacia el backend**
y permiten que Railway permanezca en reposo con App Sleeping. Si se configura
telemetria SP, el navegador la envia directamente a Apps Script, no a Railway.

### Backend

- Entry point: `server/index.ts`.
- Build: `npm run build:server`.
- Start: `npm run start:server`.
- Salud: `GET /health`; responde JSON con `status` y el numero de salas en
  memoria.
- Las salas y partidas viven solo en memoria. Un redeploy, reinicio o suspension
  que termine el proceso elimina las partidas activas; no hay persistencia ni
  restauracion de sala despues del reinicio.

## 2. Variables de entorno por plataforma

| Plataforma / variable | Valor | Notas |
| --- | --- | --- |
| **Vercel — Frontend, tipo `Config`** `VITE_SERVER_URL` | `<RAILWAY_BACKEND_URL>` | URL base del servidor Socket.io activo; usar la de Render durante una contingencia. Es publica en el bundle. |
| **Vercel — Frontend, tipo `Config`** `VITE_TELEMETRY_URL` | `<APPS_SCRIPT_EXEC_URL>` | Opcional. Web App de Apps Script para telemetria SP. La variable `VITE_` termina en el bundle del navegador; no es un secreto. |
| **Railway — Backend** `NODE_ENV` | `production` | Entorno de ejecucion. |
| **Railway — Backend** `CORS_ORIGIN` | `https://dungeon-sweeper.vercel.app` | Origen de produccion. Para previews, agrega el origen exacto o usa `*` solo temporalmente y vuelve a restringirlo. Se aceptan origenes separados por coma. |
| **Railway — Backend** `TELEMETRY_URL` | `<APPS_SCRIPT_EXEC_URL>` | Opcional. Web App de Apps Script para telemetria MP. |
| **Railway — Backend** `PORT` | Inyectado por Railway | No lo fijes manualmente. El servidor lee `PORT` y, como fallback, `SERVER_PORT` o `3001`. No agregues variables `VITE_` en Railway. |
| **Render — Respaldo** `NODE_ENV` | `production` | Configuracion del servidor Node. |
| **Render — Respaldo** `CORS_ORIGIN` | `https://dungeon-sweeper.vercel.app` | Debe permitir el origen actual de Vercel; restringir de nuevo despues de una prueba con `*`. |
| **Render — Respaldo** `TELEMETRY_URL` | `<APPS_SCRIPT_EXEC_URL>` | Opcional; configurar tambien en el backend de respaldo si debe reportar partidas. |
| **Render — Respaldo** `PORT` | Inyectado por Render | No fijes el puerto. |
| **Local / LAN** `VITE_SERVER_URL` | Vacio | El cliente usa `http://${window.location.hostname}:3001` si no esta definido. |
| **Local / LAN** `PORT`, `CORS_ORIGIN`, `NODE_ENV` | `3001`, `*`, `development` | Defaults locales del `.env.example`. `VITE_TELEMETRY_URL` y `TELEMETRY_URL` pueden quedar vacios. |

Los valores `VITE_` se sustituyen durante el build estatico de Vite. Cualquier
cambio de `VITE_SERVER_URL` o `VITE_TELEMETRY_URL` en Vercel requiere un
**redeploy**. No guardes secretos en variables `VITE_`: el frontend puede
inspeccionarse desde el navegador.

En local, copia `.env.example` a `.env` si necesitas cambiar defaults. No
completes los placeholders con valores reales antes de guardar el archivo en
Git.

## 3. Seguridad y optimizacion de red (WebSockets)

- **Protocolo dual:** `game:state` contiene un snapshot completo y se usa al
  iniciar/entrar/reconectar, al cambiar de piso, tras un wipe o ante un resync
  explicito. En acciones ordinarias se envia `state_delta`; no se retransmite
  el tablero entero en cada accion.
- **Structural Sharing:** el cliente aplica deltas preservando referencias de
  las partes del estado que no cambiaron, reduciendo trabajo de React.
- **Anti-maphack:** el servidor sanitiza snapshots y deltas por jugador; la
  sanitizacion quita datos de tiles secretos.
- **Limites actuales:** maximo `MAX_ROOMS=50`; rate limit general de
  `SOCKET_MAX_EVENTS_PER_SEC=20` eventos/s por socket; payload Socket.io maximo
  `100000` bytes (`maxHttpBufferSize: 1e5`).
- **Resync:** el cliente y servidor limitan `game:request_sync` a una solicitud
  por socket cada `2000 ms` (`SocketCooldownLimiter`). Esto reduce el riesgo de
  un ciclo delta/snapshot costoso.
- **Compresion:** Socket.io configura `perMessageDeflate: { threshold: 1024 }`;
  se comprimen paquetes por encima del umbral de 1024 bytes.
  `httpCompression: false`
  desactiva compresion HTTP aparte de WebSocket.
- **Ciclo de vida de salas:** TTL de sala vacia `45 s`; si la sala estaba en
  juego, la ventana sin conexiones se extiende al menos a `60 s`, igual que el
  plazo de reconexion (`PLAYER_RECONNECT_TIMEOUT_MS=60000`).

La memoria de salas no es persistente: los limites de reconexion no sobreviven
a un reinicio del proceso.

## 4. Operacion y monitoreo en Railway

### Serverless / App-Sleeping

En el plan Free, **Serverless** (antes App-Sleeping) puede dormir el contenedor
tras **5–10 minutos sin trafico saliente**; despierta al recibir una solicitud.
La configuracion se aplica al crear/recrear el contenedor, por lo que despues
de activarla se debe redesplegar. El primer request puede tener cold boot y
Railway advierte que puede responder `502` en algunos casos; no hay una latencia
fija garantizada.

Una sesion Multiplayer con WebSocket y trafico/heartbeats salientes deberia
mantener el servicio despierto segun el criterio de actividad de Railway. Esto
no protege frente a un redeploy, crash, agotamiento de recursos ni reinicio.
Las partidas son in-memory, asi que programa los despliegues cuando no haya
partidas activas. Confirma la conducta real con una partida de prueba.

### Trial y plan Free

Al terminar el Trial de 30 dias (o consumirse el credito de prueba), Railway
detiene los servicios hasta cambiar manualmente de plan. Cambia a **Free**
desde la pagina de planes y redespliega, o elige Hobby si necesitas servicios
siempre activos. La informacion oficial consultada indica que Free cuesta
`$0/mes`, incluye `$5` de uso por ciclo mensual (no se acumula), y el egress
cuesta `$0.05/GB` contra ese mismo credito. Si se agota el credito, el servicio
se detiene hasta el siguiente ciclo o un upgrade. Verifica los importes y
condiciones vigentes en la cuenta antes de tomar decisiones de facturacion:
[planes](https://docs.railway.com/pricing/plans) y
[Free / Trial](https://docs.railway.com/pricing/free-plan).

### Dashboard y pruebas

Fija estas cuatro tarjetas/metricas:

1. `Project usage`
2. `Network egress`
3. `Memory usage`
4. `Error logs`

Checklist de cambios de red:

1. **Redeploy con una partida abierta:** observar disconnect/reconnect y
   confirmar el impacto esperado: la instancia nueva no recupera la sala
   anterior. Hacerlo en una ventana de mantenimiento; no validar con una
   partida de usuario que deba conservarse.
2. **Offline → Online:** en DevTools, activar/desactivar `Network → Offline`,
   volver a `Online` y observar `Network → WS → Messages`. Confirmar que no se
   generan snapshots en bucle y que `/health` vuelve a responder.
3. **Movil en segundo plano:** minimizar y restaurar la pestaña; revisar la
   reconexion y el limite de gracia de 60 segundos.
4. **Cambio simultaneo de piso:** con varios jugadores listos en el portal,
   confirmar una sola difusion `game:state` por jugador para la transicion de
   piso, no una copia por cada accion concurrente.
5. Revisar egress, memoria y logs despues de cada prueba; repetir con el
   backend de contingencia antes de declararlo listo.

## 5. Telemetria de partidas (Google Sheets + Apps Script)

### Configuracion y flujo

Publica un Apps Script Web App con `doPost(e)` que lea el JSON de
`e.postData.contents` y agregue una fila a la hoja. Configura la URL solo en el
proveedor correspondiente usando el placeholder `<APPS_SCRIPT_EXEC_URL>`:

- **SP:** `VITE_TELEMETRY_URL` llama directamente desde
  `src/net/runTelemetry.ts` con `fetch`, `mode: 'no-cors'`, `keepalive: true` y
  `Content-Type: text/plain;charset=utf-8`. Reporta victoria, derrota, salida o
  reinicio; `pagehide` reporta abandono solo si ya hubo al menos una accion. No
  pasa por Railway/Render.
- **MP:** `TELEMETRY_URL` llama desde `server/runTelemetry.ts` al terminar la
  partida: `VICTORY`, `DEFEAT` o `ABANDONED` al cerrar, reiniciar o expirar una
  sala iniciada. El servidor marca cada partida antes del envio para producir
  como maximo una fila, no una por cliente.
- Sin URL configurada no se hace ninguna solicitud. Los errores de red se
  descartan: no bloquean la partida ni se reintentan.
- La URL de Apps Script es visible en el cliente si se configura como
  `VITE_TELEMETRY_URL`; tratalo como un endpoint publico, no como una clave
  secreta. No incluyas la URL real en Git ni en capturas.

### Esquema de la hoja

Usa una pestana `Runs` con estas columnas A–L. Apps Script agrega `timestamp`
al recibir la solicitud; no forma parte del payload enviado por el juego.

| Columna | Campo | Contenido |
| --- | --- | --- |
| A | `timestamp` | Fecha/hora de recepcion generada por Apps Script. |
| B | `mode` | `SP` o `MP`. |
| C | `expedition_length` | `SHORT`, `MEDIUM` o `LONG`. |
| D | `player_count` | De 1 a 4. |
| E | `classes` | Array serializado de IDs de clase, por ejemplo `["MAGE"]`. |
| F | `players` | Array serializado de `{nick, job}`. |
| G | `floor_reached` | Piso alcanzado. |
| H | `level_reached` | Nivel maximo alcanzado. |
| I | `outcome` | `VICTORY`, `DEFEAT` o `ABANDONED`. |
| J | `death_cause` | Texto o vacio/null. |
| K | `duration_sec` | Duracion en segundos. |
| L | `device` | `mobile`, `desktop` o `server` en MP. |

El esquema es compatible con una futura tabla `runs` en Supabase; Supabase no
participa en este flujo actual.

### Resumen de popularidad de clases

En la pestana `Resumen`, cuenta runs que incluyeron la clase MAGE (columna E):

```text
English: =COUNTIF(Runs!E2:E,"*MAGE*")
Espanol: =CONTAR.SI(Runs!E2:E;"*MAGE*")
```

Repite cambiando `MAGE` por `WARRIOR`, `ROGUE` o `CLERIC`. Las comas o punto y
coma pueden variar segun la configuracion regional de la hoja.

## 6. Playbook de contingencia (Railway ↔ Render y Git)

### Flujo Git

`git push origin main` actualiza el repositorio. Vercel y Railway despliegan
automaticamente solo si su integracion y Auto-Deploy estan habilitados. En
Render, desactiva **Auto-Deploy** para el servicio de respaldo: asi no se
despliega una segunda copia en cada push ni se confunde que backend esta
recibiendo trafico. Cuando haga falta, despliega Render manualmente desde el
commit aprobado de `main`.

### Mover el trafico de Railway a Render

1. Confirma que no hay partidas activas; cambiar el backend reinicia conexiones
   y las salas in-memory no se transfieren.
2. En Render configura `NODE_ENV=production`, `CORS_ORIGIN` para el origen de
   Vercel y `TELEMETRY_URL` si se necesita. Define Build Command
   `npm install --include=dev && npm run build:server` y Start Command
   `npm run start:server`. `--include=dev` es necesario porque el build requiere
   TypeScript y herramientas de build declaradas como dev dependencies; npm
   puede omitirlas al instalar con `NODE_ENV=production`.
3. Despliega Render y comprueba `GET /health`; espera HTTP 200 y JSON con
   `status: "ok"`. Prueba tambien una conexion Socket.io real.
4. En Vercel cambia `VITE_SERVER_URL` a `<RENDER_BACKEND_URL>`. Conserva
   `VITE_TELEMETRY_URL` sin cambios. Asegura que `CORS_ORIGIN` en Render permita
   el origen de Vercel.
5. Ejecuta **Redeploy** en Vercel: las variables `VITE_` quedan incorporadas
   durante el build, no cambian en clientes ya publicados.
6. Valida entrada a sala, reconexion, deltas, snapshots y `/health`. Mantén
   Railway disponible hasta completar la prueba.

### Volver de Render a Railway

1. Verifica `NODE_ENV`, `CORS_ORIGIN` y `TELEMETRY_URL` en Railway; despliega
   `npm run build:server` / `npm run start:server` y valida `GET /health`.
2. Cambia `VITE_SERVER_URL` en Vercel a `<RAILWAY_BACKEND_URL>` y confirma CORS
   para `https://dungeon-sweeper.vercel.app`.
3. Haz Redeploy de Vercel y prueba Socket.io y una partida MP antes de apagar o
   dejar dormir el respaldo.

En ambos sentidos el cambio solo mueve conexiones nuevas; no migra estado de
partidas ni sesiones activas. Coordina una ventana sin partidas, y cambia una
sola plataforma de backend a la vez.
