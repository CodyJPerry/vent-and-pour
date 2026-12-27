/** Each level keeps the savings of the one before: 1 draws fewer pixels, 2 drops the glow, 3 draws fewer pixels again. */
export type Level = 0 | 1 | 2 | 3;
const LOWEST: Level = 3;

/** Slower than this, about 37 frames a second, is worth fixing. */
const SLOW_FRAME = 0.027;
/** A step has to save at least this share of the frame time to be kept. */
const WORTHWHILE = 0.1;
/** The first frames after a change are slow while the graphics card gets ready. */
const SETTLING_FRAMES = 20;
const FRAMES = 50;
/** On a very slow device, waiting for every frame would take too long. */
const LONGEST_WAIT = 4;
const FEWEST_FRAMES = 6;
/** A gap this long means the page was hidden, not slow. */
const HIDDEN = 1;

/**
 * Lowers the picture's quality while frames are slow. A step that doesn't help is undone, because then something else
 * sets the speed. An iPhone in Low Power Mode, for example, never draws more than 30 frames a second.
 */
export function createStepDown({ hasSharpScreen }: { hasSharpScreen: boolean }) {
  const listeners = new Set<() => void>();
  let level: Level = 0;
  let isDone = false;
  let before: { level: Level; frame: number } | null = null;
  let frames: number[] = [];

  const change = (next: Level) => {
    level = next;
    listeners.forEach((notify) => notify());
  };
  const measure = () => {
    const isVerySlow = frames.length > FEWEST_FRAMES && frames.reduce((a, b) => a + b, 0) > LONGEST_WAIT;
    if (frames.length < SETTLING_FRAMES + FRAMES && !isVerySlow) return null;
    const settled = frames.slice(frames.length > SETTLING_FRAMES * 1.5 ? SETTLING_FRAMES : FEWEST_FRAMES / 2);
    frames = [];
    return settled.sort((a, b) => a - b)[Math.floor(settled.length / 2)];
  };

  return {
    level: () => level,
    subscribe(onChange: () => void) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    /** Forgets half-finished measurements, for when a new scene opens. */
    restart() {
      frames = [];
    },
    addFrame(seconds: number) {
      if (isDone) return;
      if (seconds > HIDDEN) {
        frames = [];
        return;
      }
      frames.push(seconds);
      const frame = measure();
      if (frame === null) return;

      if (before && frame > before.frame * (1 - WORTHWHILE)) {
        isDone = true;
        change(before.level);
        return;
      }
      before = null;
      if (frame <= SLOW_FRAME) return;
      if (level === LOWEST) {
        isDone = true;
        return;
      }
      before = { level, frame };
      // On an ordinary screen the first step would change nothing.
      change(level === 0 && !hasSharpScreen ? 2 : ((level + 1) as Level));
    },
  };
}
