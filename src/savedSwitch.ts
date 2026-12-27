type SaveFile = Pick<Storage, 'getItem' | 'setItem'>;

export interface SavedSwitch {
  isOn(): boolean;
  set(isOn: boolean): void;
  subscribe(onChange: () => void): () => void;
}

/** An on or off choice that starts on and is remembered. If the browser refuses to save, it lasts for the visit. */
export function createSavedSwitch(openFile: () => SaveFile, key: string): SavedSwitch {
  const listeners = new Set<() => void>();
  let isOn = load(openFile, key);
  return {
    isOn: () => isOn,
    set(next) {
      isOn = next;
      try {
        openFile().setItem(key, next ? 'on' : 'off');
      } catch {
        // The shelf already says when this browser can't save.
      }
      listeners.forEach((notify) => notify());
    },
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
}

function load(openFile: () => SaveFile, key: string): boolean {
  try {
    return openFile().getItem(key) !== 'off';
  } catch {
    return true;
  }
}
