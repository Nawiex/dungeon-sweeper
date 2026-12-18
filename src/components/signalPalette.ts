import type { SignalColor } from '../engine';

export interface SignalVisualStyle {
  fill: string;
  stroke: string;
  label: string;
}

export const SIGNAL_PALETTE: Record<Exclude<SignalColor, 'none'>, SignalVisualStyle> = {
  red: {
    fill: '#ff2b59',
    stroke: '#4f071a',
    label: 'Peligro',
  },
  blue: {
    fill: '#0ea5e9',
    stroke: '#082f49',
    label: 'Salida',
  },
  yellow: {
    fill: '#ffe135',
    stroke: '#523400',
    label: 'Power-up',
  },
  orange: {
    fill: '#ff7b00',
    stroke: '#4d1f00',
    label: 'Peligro+Power',
  },
  purple: {
    fill: '#a855f7',
    stroke: '#320a5c',
    label: 'Peligro+Salida',
  },
  green: {
    fill: '#10d97d',
    stroke: '#043d23',
    label: 'Salida+Power',
  },
  white: {
    fill: '#ffffff',
    stroke: '#1b1d4f',
    label: 'Los 3',
  },
};

export const COLOR_LEGEND_ITEMS = (
  Object.keys(SIGNAL_PALETTE) as Array<Exclude<SignalColor, 'none'>>
).map((key) => ({
  key,
  dot: SIGNAL_PALETTE[key].fill,
  label: SIGNAL_PALETTE[key].label,
}));
