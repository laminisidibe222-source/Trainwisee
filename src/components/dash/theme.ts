/**
 * Account-area palette, rebuilt from the banking-dashboard reference: a floating
 * white app frame on a cool grey canvas, deep-green actions, lime highlights and
 * a single neutral ink. Legacy keys stay so the chart components keep compiling.
 */
export const C = {
  canvas: '#191130',
  canvasDeep: '#120d22',
  panel: '#2c2148',
  panelDeep: '#221a39',
  ink: '#fff6e8',
  muted: 'rgba(255, 246, 232, 0.55)',
  green: '#f5b455',
  greenDark: '#d99a3f',
  mint: 'rgba(245, 180, 85, 0.14)',
  limeAccent: '#d4579c',
  // Legacy aliases
  blue: '#f5b455',
  blueDark: '#d99a3f',
  paleBlue: 'rgba(245, 180, 85, 0.12)',
  amber: '#ffd98a',
  red: '#ff7a90',
  line: 'rgba(255, 246, 232, 0.12)',
  lime: '#ffd98a',
  limeSoft: 'rgba(255, 217, 138, 0.18)',
  orange: '#f2955c',
  sage: 'rgba(255, 246, 232, 0.07)',
  mustard: '#f5b455',
  mustardSoft: 'rgba(245, 180, 85, 0.16)',
  teal: '#a97bff',
} as const;
