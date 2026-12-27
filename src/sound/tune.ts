/** The welcome tune: a slow dwarven working song in D, written for this game. Times are in seconds. */
export const ROUND_SECONDS = 32;
const BEAT = 1;
const BAR = 4 * BEAT;

export interface Note {
  /** As a MIDI number: 60 is middle C, and each step is a semitone. */
  pitch: number;
  at: number;
  length: number;
}
export interface Strike {
  at: number;
  volume: number;
}

const PITCHES = { Bb1: 34, C2: 36, D2: 38, F2: 41, C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69 };
type Line = [name: keyof typeof PITCHES, beats: number][];

/** Turns notes that follow each other into notes with start times. */
function inOrder(line: Line): Note[] {
  let at = 0;
  return line.map(([name, beats]) => {
    const note = { pitch: PITCHES[name], at, length: beats * BEAT };
    at += note.length;
    return note;
  });
}

export const MELODY = inOrder([
  ...([['D4', 1.5], ['F4', 0.5], ['G4', 1], ['A4', 1]] as Line),
  ...([['G4', 1.5], ['F4', 0.5], ['D4', 2]] as Line),
  ...([['C4', 1.5], ['E4', 0.5], ['G4', 1], ['E4', 1]] as Line),
  ...([['F4', 1], ['E4', 1], ['D4', 2]] as Line),
  ...([['A4', 1.5], ['G4', 0.5], ['F4', 1], ['A4', 1]] as Line),
  ...([['G4', 1.5], ['E4', 0.5], ['C4', 2]] as Line),
  ...([['D4', 1], ['F4', 1], ['E4', 1], ['C4', 1]] as Line),
  ...([['D4', 4]] as Line),
]);

export const DRONE = inOrder([
  ['D2', 8],
  ['C2', 4],
  ['D2', 4],
  ['F2', 4],
  ['C2', 4],
  ['Bb1', 2],
  ['C2', 2],
  ['D2', 4],
]);

/** The anvil: a firm strike to open every other bar, and a light answer halfway through the next. */
export const ANVIL: Strike[] = Array.from({ length: ROUND_SECONDS / BAR }, (_, bar) =>
  bar % 2 === 0 ? { at: bar * BAR, volume: 1 } : { at: (bar + 0.5) * BAR, volume: 0.5 },
);
