export type ToneName = 'neutral' | 'info' | 'warn' | 'danger' | 'success' | 'pink' | 'green';
export type Tone = {bg: string; fg: string; solid: string};

export declare const palette: {
  ink: string;
  inkSoft: string;
  inkLine: string;
  inkMuted: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  highlight: string;
  onHighlight: string;
  canvas: string;
  surface: string;
  text: string;
  body: string;
  muted: string;
  faint: string;
  line: string;
  field: string;
  border: string;
};
export declare const tones: Record<ToneName, Tone>;
export declare function mix(a: string, b: string, amount: number): string;
export declare function contrast(a: string, b: string): number;
