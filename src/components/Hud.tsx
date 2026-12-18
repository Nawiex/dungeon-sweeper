import { useState } from 'react';
import { COLOR_LEGEND_ITEMS } from './signalPalette';

interface HudProps {
  floor: number;
}

/**
 * Compact top-center floating HUD overlay: Floor indicator + 7-color radar legend.
 * On low-height mobile screens, the legend collapses behind a compact dot-strip button
 * so PISO never collides with the Hero HUD or Top-Right toolbar.
 */
export function Hud({ floor }: HudProps) {
  const floorLabel = `PISO ${String(floor).padStart(2, '0')}`;
  const [compactLegendOpen, setCompactLegendOpen] = useState(false);

  return (
    <header className="top-center-hud" aria-label="Indicador de piso y leyenda de colores">
      <div className="top-center-floor-row">
        <div className="floor-banner is-compact">
          <span className="floor-dot" />
          <span className="floor-title">{floorLabel}</span>
          <span className="floor-dot" />
        </div>

        <button
          type="button"
          className={`legend-compact-toggle ${compactLegendOpen ? 'is-open' : ''}`}
          onClick={() => setCompactLegendOpen((prev) => !prev)}
          aria-expanded={compactLegendOpen}
          aria-label="Mostrar u ocultar leyenda de colores"
          title="Leyenda de colores del radar"
        >
          <span className="lct-dot" style={{ backgroundColor: '#ff3366' }} />
          <span className="lct-dot" style={{ backgroundColor: '#38e4ff' }} />
          <span className="lct-dot" style={{ backgroundColor: '#ffd84d' }} />
        </button>
      </div>

      <div
        className={`color-legend-bar is-overlay ${compactLegendOpen ? 'is-compact-open' : ''}`}
        aria-label="Leyenda de colores del radar"
      >
        {COLOR_LEGEND_ITEMS.map((item) => (
          <span key={item.key} className="legend-chip">
            <span
              className={`legend-dot ${item.key === 'white' ? 'is-white-dot' : ''}`}
              style={{ backgroundColor: item.dot }}
            />
            <span>{item.label}</span>
          </span>
        ))}
      </div>
    </header>
  );
}
