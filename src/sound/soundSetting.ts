type SettingFile = Pick<Storage, 'getItem' | 'setItem'>;

export interface SoundSetting {
  isOn(): boolean;
  set(isOn: boolean): void;
  subscribe(onChange: () => void): () => void;
}

const SETTING_KEY = 'vent-and-pour.sound';

/** Remembers whether sound is on. If the browser refuses to save, the choice lasts for the visit. */
export function createSoundSetting(openFile: () => SettingFile): SoundSetting {
  const listeners = new Set<() => void>();
  let isOn = load(openFile);
  return {
    isOn: () => isOn,
    set(next) {
      isOn = next;
      try {
        openFile().setItem(SETTING_KEY, next ? 'on' : 'off');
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

function load(openFile: () => SettingFile): boolean {
  try {
    return openFile().getItem(SETTING_KEY) !== 'off';
  } catch {
    return true;
  }
}
