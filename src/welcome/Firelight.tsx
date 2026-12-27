import type { CSSProperties } from 'react';
import './firelight.css';

const FLAMES = 26;
const EMBERS = 16;

/** Scatters evenly between 0 and 1. The same every time, so the fire never jumps when the screen redraws. */
const scatter = (i: number, seed: number) => (i * 0.618034 + seed * 0.37) % 1;

const flames = Array.from({ length: FLAMES }, (_, i) => ({
  '--x': `${((i + scatter(i, 1) * 0.8) / FLAMES) * 100}%`,
  '--tall': 0.5 + scatter(i, 2) * 0.5,
  '--facing': i % 2 === 0 ? 1 : -1,
  '--time': `${1.7 + scatter(i, 3) * 1.6}s`,
  '--start': `${-scatter(i, 4) * 4}s`,
}));
const embers = Array.from({ length: EMBERS }, (_, i) => ({
  '--x': `${scatter(i, 5) * 100}%`,
  '--drift': `${(scatter(i, 6) - 0.5) * 160}px`,
  '--size': `${2 + scatter(i, 7) * 3}px`,
  '--time': `${6 + scatter(i, 8) * 6}s`,
  '--start': `${-scatter(i, 9) * 12}s`,
}));

/** The fire along the bottom of the welcome: glow on the wall, flames and embers. Decoration only. */
export function Firelight() {
  return (
    <div className="firelight" aria-hidden="true">
      <div className="glow glow-wide" />
      <div className="glow glow-near" />
      <div className="flames">
        {flames.map((flame, i) => (
          <i key={i} style={flame as CSSProperties} />
        ))}
      </div>
      <div className="embers">
        {embers.map((ember, i) => (
          <i key={i} style={ember as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
