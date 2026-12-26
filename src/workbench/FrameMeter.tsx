import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';

const WARM_UP_SECONDS = 2;
/** A gap this long means the page was hidden, not slow. */
const HIDDEN_SECONDS = 1;

/** Counts frames each second, for checking speed on real devices. */
export function FrameMeter({ onReading }: { onReading: (text: string) => void }) {
  const gl = useThree((state) => state.gl);
  const tally = useRef({ warmUp: 0, frames: 0, seconds: 0, lowest: Infinity });

  useFrame((_, seconds) => {
    const count = tally.current;
    if (seconds > HIDDEN_SECONDS) {
      count.frames = count.seconds = 0;
      return;
    }
    if (count.warmUp < WARM_UP_SECONDS) {
      count.warmUp += seconds;
      return;
    }
    count.frames += 1;
    count.seconds += seconds;
    if (count.seconds < 1) return;
    const rate = Math.round(count.frames / count.seconds);
    count.lowest = Math.min(count.lowest, rate);
    count.frames = count.seconds = 0;
    onReading(`${rate} fps, lowest ${count.lowest}, ${gl.domElement.width} × ${gl.domElement.height}`);
  });
  return null;
}
