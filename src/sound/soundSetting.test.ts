// @vitest-environment node
import { expect, test, vi } from 'vitest';
import { createSoundSetting } from './soundSetting';

function fakeFile() {
  const saved = new Map<string, string>();
  return {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  };
}
const refuse = () => {
  throw new Error('Blocked');
};

test('sound starts on', () => {
  expect(createSoundSetting(fakeFile).isOn()).toBe(true);
});

test('the choice is still there after closing the browser', () => {
  const file = fakeFile();
  createSoundSetting(() => file).set(false);
  expect(createSoundSetting(() => file).isOn()).toBe(false);
  createSoundSetting(() => file).set(true);
  expect(createSoundSetting(() => file).isOn()).toBe(true);
});

test.each([
  ['storage that can’t be opened', refuse],
  ['storage that is full', () => ({ getItem: () => null, setItem: refuse })],
])('%s: the choice lasts for the visit', (_name, openFile) => {
  const setting = createSoundSetting(openFile);
  const onChange = vi.fn();
  setting.subscribe(onChange);
  setting.set(false);
  expect(setting.isOn()).toBe(false);
  expect(onChange).toHaveBeenCalledOnce();
});
