// @vitest-environment node
import { expect, test, vi } from 'vitest';
import { createSavedSwitch } from './savedSwitch';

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

test('starts on', () => {
  expect(createSavedSwitch(fakeFile, 'test').isOn()).toBe(true);
});

test('the choice is still there after closing the browser', () => {
  const file = fakeFile();
  createSavedSwitch(() => file, 'test').set(false);
  expect(createSavedSwitch(() => file, 'test').isOn()).toBe(false);
  createSavedSwitch(() => file, 'test').set(true);
  expect(createSavedSwitch(() => file, 'test').isOn()).toBe(true);
});

test.each([
  ['storage that can’t be opened', refuse],
  ['storage that is full', () => ({ getItem: () => null, setItem: refuse })],
])('%s: the choice lasts for the visit', (_name, openFile) => {
  const setting = createSavedSwitch(openFile, 'test');
  const onChange = vi.fn();
  setting.subscribe(onChange);
  setting.set(false);
  expect(setting.isOn()).toBe(false);
  expect(onChange).toHaveBeenCalledOnce();
});
