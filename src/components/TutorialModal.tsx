import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { JOB_BALANCE } from '../engine';

interface TutorialModalProps {
  onClose: () => void;
}

interface TutorialSlide {
  id: string;
  tag: string;
  title: string;
  summary: string;
  renderVisual: () => JSX.Element;
}

/** Slide 1: Goal — Reach the Blue EXIT portal, no need to clear the whole map. */
function GoalDiagram() {
  return (
    <div className="tut-visual-stage">
      <svg viewBox="0 0 420 170" className="tut-svg-diagram" aria-hidden="true">
        <defs>
          <radialGradient id="tutExitGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#38e4ff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Dungeon corridor path */}
        {[0, 1, 2, 3, 4].map((i) => {
          const x = 34 + i * 74;
          const isExit = i === 4;
          const isDanger = i === 2;
          return (
            <g key={i} transform={`translate(${x}, 55)`}>
              <rect
                x="0"
                y="0"
                width="58"
                height="54"
                rx="11"
                fill={isExit ? '#14446b' : isDanger ? '#2c3363' : '#dfd7c8'}
                stroke={isExit ? '#38e4ff' : isDanger ? '#ff3366' : '#a8a29e'}
                strokeWidth="2"
              />
              {i === 0 && (
                <g transform="translate(29, 27)">
                  <circle cx="0" cy="0" r="14" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2" />
                  <rect x="-8" y="-4" width="16" height="6" rx="3" fill="#0f172a" />
                  <circle cx="-3.5" cy="-1" r="1.8" fill="#38e4ff" />
                  <circle cx="3.5" cy="-1" r="1.8" fill="#38e4ff" />
                </g>
              )}
              {i === 1 && (
                <text x="29" y="36" textAnchor="middle" fontFamily="'Outfit', sans-serif" fontWeight="800" fontSize="24" fill="#ff3366">
                  1
                </text>
              )}
              {i === 2 && (
                <g transform="translate(29, 27)">
                  <polygon points="0,-12 3,-4 11,-6 5,0 10,7 2,4 0,11 -2,4 -10,7 -5,0 -11,-6 -3,-4" fill="#ff3366" />
                  <circle cx="0" cy="0" r="3.5" fill="#ffd84d" />
                </g>
              )}
              {i === 3 && (
                <text x="29" y="36" textAnchor="middle" fontFamily="'Outfit', sans-serif" fontWeight="800" fontSize="24" fill="#38e4ff">
                  1
                </text>
              )}
              {isExit && (
                <g transform="translate(29, 27)">
                  <circle cx="0" cy="0" r="20" fill="url(#tutExitGlow)" />
                  <circle cx="0" cy="0" r="7" fill="#ffffff" />
                </g>
              )}
            </g>
          );
        })}

        {/* Curved detour arrow bypassing danger tile */}
        <path
          d="M 135 50 Q 210 4 282 50"
          fill="none"
          stroke="#2ceaa3"
          strokeWidth="3"
          strokeDasharray="6 4"
          strokeLinecap="round"
        />
        <polygon points="287,52 276,43 279,55" fill="#2ceaa3" />

        <text x="210" y="18" textAnchor="middle" fontFamily="'Outfit', sans-serif" fontWeight="700" fontSize="12" fill="#6effc8">
          Rodea peligros · No necesitas limpiar el mapa
        </text>
        <text x="360" y="132" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight="700" fontSize="12" fill="#67e8f9">
          META: EXIT
        </text>
        <text x="63" y="132" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight="700" fontSize="11" fill="#cbd5e1">
          INICIO
        </text>
      </svg>
    </div>
  );
}

/** Slide 2: 3x3 Radar & Color Mixing diagram. */
function RadarColorDiagram() {
  return (
    <div className="tut-radar-layout">
      {/* Mini 3x3 grid */}
      <div className="tut-mini-grid-box">
        <div className="tut-mini-grid-label">RADAR 3×3 (8 VECINOS)</div>
        <div className="tut-mini-3x3">
          <div className="tut-cell is-danger">☠</div>
          <div className="tut-cell is-aura">·</div>
          <div className="tut-cell is-loot">✦</div>
          <div className="tut-cell is-aura">·</div>
          <div className="tut-cell is-hero-num">
            <span>2</span>
          </div>
          <div className="tut-cell is-aura">·</div>
          <div className="tut-cell is-aura">·</div>
          <div className="tut-cell is-aura">·</div>
          <div className="tut-cell is-aura">·</div>
        </div>
        <div className="tut-mini-caption">
          <strong style={{ color: '#ff9234' }}>2 Naranja</strong> = 1 Peligro + 1 Botín alrededor
        </div>
      </div>

      {/* Primary + Secondary Color Mix Legend */}
      <div className="tut-mix-panel">
        <div className="tut-mix-group">
          <span className="tut-mix-heading">COLORES PRIMARIOS</span>
          <div className="tut-mix-row">
            <span className="tut-pill is-red">ROJO</span>
            <span>Peligro (monstruos y trampas)</span>
          </div>
          <div className="tut-mix-row">
            <span className="tut-pill is-yellow">AMARILLO</span>
            <span>Recursos (ítems, power-ups y Pozos Mágicos)</span>
          </div>
          <div className="tut-mix-row">
            <span className="tut-pill is-blue">AZUL</span>
            <span>Progreso y Secretos (Portal EXIT, Llaves e Interruptores)</span>
          </div>
        </div>

        <div className="tut-mix-group">
          <span className="tut-mix-heading">MEZCLAS SECUNDARIAS</span>
          <div className="tut-mix-grid-2">
            <div className="tut-mix-chip">
              <span className="tut-dot" style={{ background: '#ff9234' }} />
              <strong>Naranja</strong>
              <small>R + A</small>
            </div>
            <div className="tut-mix-chip">
              <span className="tut-dot" style={{ background: '#c45cff' }} />
              <strong>Morado</strong>
              <small>R + Az</small>
            </div>
            <div className="tut-mix-chip">
              <span className="tut-dot" style={{ background: '#2ceaa3' }} />
              <strong>Verde</strong>
              <small>Az + A</small>
            </div>
            <div className="tut-mix-chip">
              <span className="tut-dot is-white-dot" style={{ background: '#ffffff' }} />
              <strong>Blanco</strong>
              <small>Los 3</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Slide 3: Controls & 3x3 Exploration actions. */
function ControlsDiagram() {
  return (
    <div className="tut-controls-grid">
      <div className="tut-ctrl-card is-move">
        <div className="tut-ctrl-keys">
          <span className="tut-key">W</span>
          <div className="tut-key-row">
            <span className="tut-key">A</span>
            <span className="tut-key">S</span>
            <span className="tut-key">D</span>
          </div>
        </div>
        <strong>Mover y Atacar</strong>
        <p>Camina en 4 direcciones ortogonales. Chocar con un monstruo inicia combate.</p>
      </div>

      <div className="tut-ctrl-card is-disarm">
        <div className="tut-ctrl-icon">🗝️</div>
        <span className="tut-ctrl-tag">CLIC IZQ · ÁREA 3×3</span>
        <strong>Disable Device (-1 Ganzúa)</strong>
        <p>Desarma trampas (+XP) y despeja paso. Si había un monstruo, lo revela sin herirte.</p>
      </div>

      <div className="tut-ctrl-card is-rune">
        <div className="tut-ctrl-icon">✦</div>
        <span className="tut-ctrl-tag">CLIC DER · ÁREA 3×3</span>
        <strong>Runa de Exploración (-1 MP)</strong>
        <p>Determinista por capas: revela casillas seguras, revela y sella trampas, monstruo oculto → Sombrío (?) y 2ª Runa → revelado completo.</p>
      </div>

      <div className="tut-ctrl-card is-items">
        <div className="tut-ctrl-keys is-inline">
          <span className="tut-key">1</span>
          <span className="tut-key">2</span>
          <span className="tut-key">3</span>
          <span className="tut-key">4</span>
        </div>
        <strong>Consumibles Rápidos</strong>
        <p>Usa Pociones de Vida (+2 HP), Maná (+2 MP) o Pergaminos de Radar 3×3.</p>
      </div>
    </div>
  );
}

/** Slide 4: Deterministic Combat & 3-Level Perception. */
function CombatPerceptionDiagram() {
  return (
    <div className="tut-combat-layout">
      {/* Deterministic Combat */}
      <div className="tut-sub-box">
        <div className="tut-mix-heading">COMBATE 100% DETERMINISTA</div>
        <div className="tut-combat-rule is-win">
          <span className="tut-formula">TU PWR ≥ MONSTRUO</span>
          <span>Victoria limpia · Ganas XP y avanzas.</span>
        </div>
        <div className="tut-combat-rule is-bounce">
          <span className="tut-formula">TU PWR &lt; MONSTRUO</span>
          <span>Rebotas, recibes daño (Escudo primero) y debilitas al enemigo en <strong>-1 PWR</strong>.</span>
        </div>
      </div>

      {/* 3 Levels of Passive Perception */}
      <div className="tut-sub-box">
        <div className="tut-mix-heading">PERCEPCIÓN PASIVA AL CAMINAR (SIGILO vs PER)</div>
        <div className="tut-perc-row">
          <div className="tut-perc-card is-hidden-lvl">
            <span className="tut-perc-badge">Dif ≥ 3</span>
            <div className="tut-perc-glyph">?</div>
            <strong>Oculto</strong>
            <small>Bajo niebla</small>
          </div>
          <div className="tut-perc-card is-shadow-lvl">
            <span className="tut-perc-badge">Dif 1–2</span>
            <div className="tut-perc-glyph is-shadow">👀</div>
            <strong>Sombrío (?)</strong>
            <small>PWR oculto</small>
          </div>
          <div className="tut-perc-card is-full-lvl">
            <span className="tut-perc-badge">Dif ≤ 0</span>
            <div className="tut-perc-glyph is-full">⚔</div>
            <strong>Revelado</strong>
            <small>PWR y rasgos</small>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Slide 5: Jobs, Unlock Levels & Mana Economy. */
function JobsPowersDiagram() {
  const { tier1, tier2, tier3 } = JOB_BALANCE.abilityUnlockLevels;

  return (
    <div className="tut-jobs-layout">
      <div className="tut-job-chips-4">
        <div className="tut-job-mini is-warrior">
          <strong>Guerrero</strong>
          <span>+1 PWR inicial</span>
        </div>
        <div className="tut-job-mini is-rogue">
          <strong>Pícaro</strong>
          <span>+1 PER inicial</span>
        </div>
        <div className="tut-job-mini is-mage">
          <strong>Mago</strong>
          <span>+1 MP inicial</span>
        </div>
        <div className="tut-job-mini is-cleric">
          <strong>Clérigo</strong>
          <span>+1 HP inicial</span>
        </div>
      </div>

      <div className="tut-timeline">
        <div className="tut-tl-node">
          <span className="tut-tl-lvl">NV {tier1}</span>
          <strong>Poder Básico</strong>
          <small>Activo · 1 MP</small>
        </div>
        <div className="tut-tl-line" />
        <div className="tut-tl-node is-passive">
          <span className="tut-tl-lvl">NV {tier2}</span>
          <strong>Pasiva de Clase</strong>
          <small>Siempre activa</small>
        </div>
        <div className="tut-tl-line" />
        <div className="tut-tl-node is-ult">
          <span className="tut-tl-lvl">NV {tier3}</span>
          <strong>Ultimate</strong>
          <small>Activo · 2 MP</small>
        </div>
      </div>

      <div className="tut-mana-callout">
        <strong>Economía de Maná:</strong> El Maná solo se recarga al <strong>subir de nivel</strong>, en la{' '}
        <strong>Hoguera (+2 HP / +2 MP)</strong> o usando <strong>Pociones de Maná</strong> (y el Mago Nv {tier2}{' '}
        recupera +1 MP al cambiar de piso).
      </div>
    </div>
  );
}

const SLIDES: TutorialSlide[] = [
  {
    id: 'goal',
    tag: '1 / 5 · OBJETIVO',
    title: 'La Meta: Alcanza el Portal EXIT',
    summary:
      'El Buscaminas es tu radar de exploración, no el objetivo final. Administra vidas, ganzúas y maná para encontrar el portal azul y descender.',
    renderVisual: () => <GoalDiagram />,
  },
  {
    id: 'radar',
    tag: '2 / 5 · RADAR DE COLORES',
    title: 'Números 3×3 y Mezcla de Colores',
    summary:
      'Cada casilla revelada suma todos los elementos ocultos en sus 8 vecinos adyacentes (incluyendo diagonales) y tiñe el número según qué categorías hay.',
    renderVisual: () => <RadarColorDiagram />,
  },
  {
    id: 'controls',
    tag: '3 / 5 · CONTROLES',
    title: 'Explora, Desarma y Sella en 3×3',
    summary:
      'Muévete con teclado paso a paso y usa el ratón (o el panel inferior derecho) para interactuar con cualquier casilla dentro de tu aura 3×3.',
    renderVisual: () => <ControlsDiagram />,
  },
  {
    id: 'combat',
    tag: '4 / 5 · COMBATE Y PERCEPCIÓN',
    title: 'Sin Azar: Lee al Enemigo Antes de Atacar',
    summary:
      'Compara tu POWER con el del enemigo antes de caminar sobre él. Sube tu PERCEPCIÓN o lanza Runas para descubrir enemigos sigilosos.',
    renderVisual: () => <CombatPerceptionDiagram />,
  },
  {
    id: 'jobs',
    tag: '5 / 5 · PROGRESIÓN',
    title: '4 Clases y Poderes por Nivel',
    summary: `Al subir de nivel eliges +1 directo a POWER, PERCEPCIÓN, HP o MANÁ, y desbloqueas las habilidades exclusivas de tu clase en los niveles ${JOB_BALANCE.abilityUnlockLevels.tier1}, ${JOB_BALANCE.abilityUnlockLevels.tier2} y ${JOB_BALANCE.abilityUnlockLevels.tier3}.`,
    renderVisual: () => <JobsPowersDiagram />,
  },
];

export function TutorialModal({ onClose }: TutorialModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const current = SLIDES[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === SLIDES.length - 1;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setStepIndex((i) => Math.min(SLIDES.length - 1, i + 1));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="modal-fullscreen-backdrop is-tutorial-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      <motion.div
        className="tutorial-card"
        role="dialog"
        aria-modal="true"
        aria-label="Tutorial gráfico de Dungeon Sweeper"
        initial={{ scale: 0.9, y: 18, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.93, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tut-header-bar">
          <span className="tut-step-tag">{current.tag}</span>
          <button
            type="button"
            className="tut-close-btn"
            onClick={onClose}
            aria-label="Cerrar tutorial"
          >
            ✕
          </button>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            className="tut-slide-body"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <h2 className="tut-slide-title">{current.title}</h2>
            <p className="tut-slide-summary">{current.summary}</p>
            {current.renderVisual()}
          </motion.div>
        </AnimatePresence>

        <div className="tut-footer-bar">
          <button
            type="button"
            className="tut-nav-btn"
            disabled={isFirst}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          >
            ← Anterior
          </button>

          <div className="tut-dots" role="tablist" aria-label="Diapositivas del tutorial">
            {SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={idx === stepIndex}
                aria-label={`Diapositiva ${idx + 1}: ${slide.title}`}
                className={`tut-dot-btn ${idx === stepIndex ? 'is-active' : ''}`}
                onClick={() => setStepIndex(idx)}
              />
            ))}
          </div>

          {isLast ? (
            <button type="button" className="tut-nav-btn is-primary" onClick={onClose}>
              ¡Entendido!
            </button>
          ) : (
            <button
              type="button"
              className="tut-nav-btn is-primary"
              onClick={() => setStepIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
            >
              Siguiente →
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
