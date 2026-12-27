// @vitest-environment node
import { expect, test } from 'vitest';
import { type Level, createStepDown } from './stepDown';

/** Runs for a while on a device whose frame time depends on the quality level. */
function run(frameTime: (level: Level) => number, { hasSharpScreen = true, frames = 1000 } = {}) {
  const stepDown = createStepDown({ hasSharpScreen });
  const seen: Level[] = [];
  stepDown.subscribe(() => seen.push(stepDown.level()));
  for (let i = 0; i < frames; i++) stepDown.addFrame(frameTime(stepDown.level()));
  return seen;
}

test('a fast device keeps full quality', () => {
  expect(run(() => 1 / 60)).toEqual([]);
});

test('a slow device steps down only as far as it needs to', () => {
  expect(run((level) => [0.05, 0.02, 0.01, 0.01][level])).toEqual([1]);
  expect(run((level) => [0.09, 0.06, 0.04, 0.02][level])).toEqual([1, 2, 3]);
});

test('an ordinary screen skips straight to dropping the glow', () => {
  expect(run((level) => [0.05, 0.05, 0.02, 0.01][level], { hasSharpScreen: false })).toEqual([2]);
});

test('a step that doesn’t help is undone, and no more are tried', () => {
  expect(run(() => 1 / 30)).toEqual([1, 0]);
  expect(run((level) => (level === 0 ? 0.06 : 0.04))).toEqual([1, 2, 1]);
});

test('a very slow device doesn’t wait for every frame', () => {
  expect(run((level) => (level === 0 ? 0.8 : 0.02), { frames: 10 })).toEqual([1]);
});

test('one slow moment, or a hidden page, changes nothing', () => {
  let frame = 0;
  expect(run(() => (frame++ % 40 === 0 ? 0.4 : 1 / 60))).toEqual([]);
  expect(run(() => (frame++ % 2 ? 5 : 1 / 60))).toEqual([]);
});
