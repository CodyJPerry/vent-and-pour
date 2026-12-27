import { RELICS } from './relics';

export interface Progress {
  readonly finished: ReadonlySet<string>;
  /** False when the browser refuses to save, for example because site data is blocked. */
  readonly canSave: boolean;
}

export interface ProgressStore {
  current(): Progress;
  finish(relicId: string): void;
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
    finish(relicId) {
      // Reads the file again, so a second tab's relics aren't lost.
      const finished = new Set([...load(openFile).finished, ...progress.finished, relicId]);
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
    const finished = new Set(parse(saved));
    // Saving is tried now, so the player hears about a problem before they rely on it.
    return { finished, canSave: save(openFile, finished) };
  } catch {
    return { finished: new Set(), canSave: false };
  }
}

function save(openFile: () => SaveFile, finished: ReadonlySet<string>): boolean {
  try {
    openFile().setItem(SAVE_KEY, JSON.stringify([...finished]));
    return true;
  } catch {
    return false;
  }
}

/** Damaged or unknown entries are dropped. */
function parse(saved: string | null): string[] {
  try {
    const ids: unknown = JSON.parse(saved ?? '[]');
    return Array.isArray(ids) ? RELICS.map(({ id }) => id).filter((id) => ids.includes(id)) : [];
  } catch {
    return [];
  }
}
