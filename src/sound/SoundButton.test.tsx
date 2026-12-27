import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

/** Like a phone's browser: silent until something asks for sound during a press. */
class BlockedAudio {
  state = 'suspended';
  onstatechange = () => {};
  async resume() {
    this.state = 'running';
    this.onstatechange();
  }
}

beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  vi.stubGlobal('AudioContext', BlockedAudio);
  const { SoundButton } = await import('./SoundButton');
  render(<SoundButton />);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const isOn = () => screen.getByRole('switch', { name: 'Sound' }).getAttribute('aria-checked') === 'true';

test('says off while the browser blocks sound, and a tap anywhere turns it on without a click', async () => {
  expect(isOn()).toBe(false);
  await act(async () => fireEvent.touchEnd(document.body));
  expect(isOn()).toBe(true);
});

test('when the switch is the first thing pressed, one press turns sound on and the next turns it off', async () => {
  const press = () =>
    act(async () => {
      fireEvent.touchEnd(screen.getByRole('switch'));
      fireEvent.click(screen.getByRole('switch'));
    });
  await press();
  expect(isOn()).toBe(true);
  expect(localStorage.getItem('vent-and-pour.sound')).not.toBe('off');
  await press();
  expect(isOn()).toBe(false);
  expect(localStorage.getItem('vent-and-pour.sound')).toBe('off');
});
