/**
 * Account-area palette, rebuilt from the banking-dashboard reference: a floating
 * white app frame on a cool grey canvas, deep-green actions, lime highlights and
 * a single neutral ink. Legacy keys stay so the chart components keep compiling.
 */
export const C = {
  canvas: '#EEF0F4',
  canvasDeep: '#E4E8EF',
  panel: '#1D6A52',
  panelDeep: '#155741',
  ink: '#20302B',
  muted: '#8A9299',
  green: '#1D6A52',
  greenDark: '#155741',
  mint: '#E7F2EC',
  limeAccent: '#84CC16',
  // Legacy aliases
  blue: '#1D6A52',
  blueDark: '#155741',
  paleBlue: '#E7F2EC',
  amber: '#F5A524',
  red: '#D6455D',
  line: 'rgba(32, 48, 43, 0.08)',
  lime: '#84CC16',
  limeSoft: '#D8EBC4',
  orange: '#F5A524',
  sage: '#EDF3EE',
  mustard: '#C98A1B',
  mustardSoft: '#F3E3C2',
  teal: '#2F8F7A',
} as const;
