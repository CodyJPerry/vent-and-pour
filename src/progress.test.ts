// @vitest-environment node
import { expect, test } from 'vitest';
import { createProgressStore } from './progress';

function fakeFile(contents: string | null = null) {
  return {
    contents,
    getItem() {
      return this.contents;
    },
    setItem(_key: string, value: string) {
      this.contents = value;
    },
  };
}
const refuse = () => {
  throw new Error('Blocked');
};
const finishedIn = (store: ReturnType<typeof createProgressStore>) => [...store.current().finished.keys()];

test('finished relics are still there after closing the browser', () => {
  const file = fakeFile();
  createProgressStore(() => file).finish('crown', 1);
  const reopened = createProgressStore(() => file);
  expect(finishedIn(reopened)).toEqual(['crown']);
  expect(reopened.current().canSave).toBe(true);
});

test.each([
  ['storage that can’t be opened', refuse],
  ['storage that can’t be read', () => ({ getItem: refuse, setItem: refuse })],
  ['storage that is full', () => ({ getItem: () => null, setItem: refuse })],
])('%s: progress lasts for the visit, and the game knows it isn’t saved', (_name, openFile) => {
  const store = createProgressStore(openFile);
  expect(store.current().canSave).toBe(false);
  store.finish('crown', 1);
  store.finish('hammer', 1);
  expect(finishedIn(store)).toEqual(['crown', 'hammer']);
  expect(store.current().canSave).toBe(false);
});

test.each(['not json', '{"crown":true}', 'null', '7'])('damaged progress (%s) starts empty and can be saved over', (contents) => {
  const file = fakeFile(contents);
  const store = createProgressStore(() => file);
  expect(finishedIn(store)).toEqual([]);
  store.finish('crown', 1);
  expect(finishedIn(createProgressStore(() => file))).toEqual(['crown']);
});

test('unknown relics and impossible counts are dropped', () => {
  const file = fakeFile('{"teapot":1,"horseshoe":0,"hammer":"2","sword":1.5,"crown":3}');
  expect([...createProgressStore(() => file).current().finished]).toEqual([['crown', 3]]);
});

test('a list saved by the first version still counts, and survives being saved again', () => {
  const file = fakeFile('["crown","crown","teapot",3]');
  createProgressStore(() => file).finish('hammer', 2);
  expect([...createProgressStore(() => file).current().finished]).toEqual([
    ['crown', null],
    ['hammer', 2],
  ]);
});

test('keeps the fewest pours', () => {
  const store = createProgressStore(() => fakeFile());
  for (const pours of [4, 2, 3]) store.finish('crown', pours);
  expect(store.current().finished.get('crown')).toBe(2);
});

test('two open tabs keep each other’s relics', () => {
  const file = fakeFile();
  const [first, second] = [createProgressStore(() => file), createProgressStore(() => file)];
  first.finish('crown', 1);
  second.finish('hammer', 1);
  expect(finishedIn(createProgressStore(() => file)).sort()).toEqual(['crown', 'hammer']);
});

test('tells listeners about changes until they stop listening', () => {
  const store = createProgressStore(() => fakeFile());
  let changes = 0;
  const stop = store.subscribe(() => changes++);
  store.finish('crown', 1);
  stop();
  store.finish('hammer', 1);
  expect(changes).toBe(1);
});
