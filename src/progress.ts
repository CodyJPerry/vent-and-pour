import { RELICS } from './relics';

export type Finished = ReadonlyMap<string, number | null>;

export interface Progress {
  /** Cast relics and the fewest pours each has taken, or null if that wasn't counted. */
  readonly finished: Finished;
  /** False when the browser refuses to save, for example because site data is blocked. */
  readonly canSave: boolean;
}

export interface ProgressStore {
  current(): Progress;
  finish(relicId: string, pours: number): void;
  subscribe(onChange: () => void): () => void;
}

type SaveFile = Pick<Storage, 'getItem' | 'setItem'>;

const SAVE_KEY = 'vent-and-pour.finished';

/** Remembers which relics are cast. `openFile` is a function because some browsers refuse even to open storage. */
export function createProgressStore(openFile: () => SaveFile): ProgressStore {
  const listeners = new Set<() => void>();
  let progress = load(openFile);

  return {
    current: () => progress,
    finish(relicId, pours) {
      // Reads the file again, so a second tab's relics aren't lost.
      const finished = new Map([...load(openFile).finished, ...progress.finished]);
      finished.set(relicId, Math.min(pours, finished.get(relicId) ?? Infinity));
      progress = { finished, canSave: save(openFile, finished) };
      listeners.forEach((notify) => notify());
    },
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
}

function load(openFile: () => SaveFile): Progress {
  try {
    const saved = openFile().getItem(SAVE_KEY);
    const finished = parse(saved);
    // Saving is tried now, so the player hears about a problem before they rely on it.
    return { finished, canSave: save(openFile, finished) };
  } catch {
    return { finished: new Map(), canSave: false };
  }
}

function save(openFile: () => SaveFile, finished: Finished): boolean {
  try {
    openFile().setItem(SAVE_KEY, JSON.stringify(Object.fromEntries(finished)));
    return true;
  } catch {
    return false;
  }
}

/** Damaged or unknown entries are dropped. The first version saved a plain list, without counting pours. */
function parse(saved: string | null): Map<string, number | null> {
  const finished = new Map<string, number | null>();
  let contents: unknown;
  try {
    contents = JSON.parse(saved ?? '{}');
  } catch {
    return finished;
  }
  if (typeof contents !== 'object' || contents === null) return finished;
  for (const { id } of RELICS) {
    if (Array.isArray(contents)) {
      if (contents.includes(id)) finished.set(id, null);
      continue;
    }
    const pours: unknown = (contents as Record<string, unknown>)[id];
    if (pours === null || (Number.isInteger(pours) && Number(pours) > 0)) finished.set(id, pours as number | null);
  }
  return finished;
}
