import { COLOR_LEGEND_ITEMS } from './signalPalette';

interface HudProps {
  floor: number;
}

/**
 * Compact top-center floating HUD overlay: Floor indicator + 7-color radar legend.
 */
export function Hud({ floor }: HudProps) {
  const floorLabel = `PISO ${String(floor).padStart(2, '0')}`;

  return (
    <header className="top-center-hud" aria-label="Indicador de piso y leyenda de colores">
      <div className="floor-banner is-compact">
        <span className="floor-dot" />
        <span className="floor-title">{floorLabel}</span>
        <span className="floor-dot" />
      </div>

      <div className="color-legend-bar is-overlay" aria-label="Leyenda de colores del radar">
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
