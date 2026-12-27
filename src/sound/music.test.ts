// @vitest-environment node
import { beforeEach, expect, test, vi } from 'vitest';
import { createMusic } from './music';
import { ROUND_SECONDS } from './tune';

/** A pretend speaker that records when each piece of music was told to stop. */
let sources: { loop: boolean; stop: ReturnType<typeof vi.fn>; onended: () => void }[];
let context: { currentTime: number } | null;
let isOn: boolean;

function newContext() {
  const connect = (next: unknown) => next;
  return {
    currentTime: 0,
    destination: {},
    createGain: () => ({
      connect,
      gain: {
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        cancelScheduledValues() {},
        setTargetAtTime() {},
      },
    }),
    createBufferSource() {
      const source = { connect, start() {}, stop: vi.fn(), loop: false, onended() {} };
      sources.push(source);
      return source;
    },
  };
}
const mix = vi.fn(async () => ({}) as AudioBuffer);
const newMusic = () =>
  createMusic({ speaker: () => context as unknown as AudioContext | null, mix, isAllowed: () => isOn });
const mixed = () => new Promise((done) => setTimeout(done));

beforeEach(() => {
  sources = [];
  context = newContext();
  isOn = true;
  mix.mockClear();
});

test('waits for the first press, then plays one looping tune however often the player presses', async () => {
  const music = newMusic();
  context = null;
  music.start();
  await mixed();
  expect(sources).toHaveLength(0);
  context = newContext();
  music.play();
  music.play();
  expect(sources).toHaveLength(1);
  expect(sources[0].loop).toBe(true);
});

test('on the shelf it stops at the end of the round', async () => {
  const music = newMusic();
  music.start();
  await mixed();
  context!.currentTime = ROUND_SECONDS + 12;
  music.endWithRound();
  expect(sources[0].stop).toHaveBeenLastCalledWith(2 * ROUND_SECONDS);
});

test('opening a relic ends it sooner, but never later than already planned', async () => {
  const music = newMusic();
  music.start();
  await mixed();
  context!.currentTime = 5;
  music.endWithRound();
  music.endWithin(10);
  expect(sources[0].stop).toHaveBeenLastCalledWith(15);
  context!.currentTime = 12;
  music.endWithin(10);
  expect(sources[0].stop).toHaveBeenLastCalledWith(15);
});

test('a press after leaving the welcome does not start it', async () => {
  const music = newMusic();
  context = null;
  music.start();
  music.endWithRound();
  await mixed();
  context = newContext();
  music.play();
  expect(sources).toHaveLength(0);
});

test('coming back while it fades starts it again', async () => {
  const music = newMusic();
  music.start();
  await mixed();
  music.endWithin(10);
  music.start();
  expect(sources).toHaveLength(2);
});

test('with sound off nothing is mixed or played, and turning it on starts the music', async () => {
  const music = newMusic();
  isOn = false;
  music.start();
  await mixed();
  expect(mix).not.toHaveBeenCalled();
  isOn = true;
  music.play();
  await mixed();
  expect(sources).toHaveLength(1);
});

test('a device that cannot mix the tune stays quiet', async () => {
  mix.mockRejectedValueOnce(new Error('no sound'));
  newMusic().start();
  await mixed();
  expect(sources).toHaveLength(0);
});
