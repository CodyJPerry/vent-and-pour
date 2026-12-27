import { useSyncExternalStore } from 'react';
import { soundSetting } from './sounds';

export function SoundButton() {
  const isOn = useSyncExternalStore(soundSetting.subscribe, soundSetting.isOn);
  return (
    <button className="text-link sound-button" role="switch" aria-checked={isOn} onClick={() => soundSetting.set(!isOn)}>
      {/* The switch already says on or off, so a screen reader doesn't need to hear it twice. */}
      <span>
        Sound <span aria-hidden="true">{isOn ? 'on' : 'off'}</span>
      </span>
    </button>
  );
}
