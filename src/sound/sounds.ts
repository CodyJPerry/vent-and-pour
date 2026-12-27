import { createSavedSwitch } from '../savedSwitch';
import type { SoundName } from '../workbench/soundCue';
import { playEffect } from './effects';

export const soundSetting = createSavedSwitch(() => localStorage, 'vent-and-pour.sound');

let context: AudioContext | null = null;
let playing: GainNode | null = null;
const wakeListeners: (() => void)[] = [];

/** The device's sound, or null until the player has pressed something. */
export const speaker = () => context;
export const onWake = (listener: () => void) => wakeListeners.push(listener);

/** Browsers keep sound off until the player does something, so every press tries to wake it. */
function wake() {
  if (!soundSetting.isOn()) return;
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') void context.resume().catch(() => {});
    wakeListeners.forEach((listener) => listener());
  } catch {
    // No sound on this device. Everything it says is also on screen.
  }
}
for (const press of ['click', 'keydown']) window.addEventListener(press, wake, { capture: true });
// Music shouldn't play on from a tab nobody is looking at.
document.addEventListener('visibilitychange', () => {
  if (!context) return;
  if (document.hidden) void context.suspend().catch(() => {});
  else wake();
});
soundSetting.subscribe(() => (soundSetting.isOn() ? wake() : stopSound()));

/** Plays a sound in place of the one before it. `seconds` is only used by the pour, which lasts as long as it takes. */
export function playSound(name: SoundName, seconds = 0) {
  if (!soundSetting.isOn() || !context) return;
  try {
    stopSound();
    playing = context.createGain();
    playing.connect(context.destination);
    playEffect(context, playing, name, seconds);
  } catch {
    // As above: a sound that can't play is never worth stopping the game for.
  }
}

/** Fades quickly instead of cutting off, which would click. */
export function stopSound() {
  if (context && playing) playing.gain.setTargetAtTime(0, context.currentTime, 0.02);
  playing = null;
}
