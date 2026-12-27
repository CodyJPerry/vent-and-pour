import { useSwitch } from '../useSwitch';
import { audibleSound } from './sounds';

export function SoundButton() {
  const isOn = useSwitch(audibleSound);
  return (
    <button
      className="text-link"
      role="switch"
      aria-checked={isOn}
      data-sound-switch
      onClick={() => audibleSound.set(!isOn)}
    >
      {/* The switch already says on or off, so a screen reader doesn't need to hear it twice. */}
      <span>
        Sound <span aria-hidden="true">{isOn ? 'on' : 'off'}</span>
      </span>
    </button>
  );
}
