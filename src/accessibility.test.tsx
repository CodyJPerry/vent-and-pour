import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from './App';
import { canDraw3D } from './canDraw3D';
import { createProgressStore } from './progress';

vi.mock('./canDraw3D', () => ({ canDraw3D: vi.fn() }));
vi.mock('./workbench/MoldScene', () => ({ default: () => null }));

beforeEach(() => {
  vi.mocked(canDraw3D).mockReturnValue(true);
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  document.documentElement.lang = 'en';
  document.title = 'Vent & Pour';
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  location.hash = '';
});

/** The test browser draws nothing, so contrast is checked by hand in a real one. */
async function problems() {
  const { violations } = await axe.run(document, { rules: { 'color-contrast': { enabled: false } } });
  return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`);
}

test.each([
  ['the shelf', '#/', 'Vent & Pour'],
  ['the workbench', '#/bench/crown', 'The Crown'],
  ['a finished relic', '#/relic/crown', 'The Crown'],
])('%s, and the rules over it, have no accessibility errors', async (_name, address, title) => {
  location.hash = address;
  const store = createProgressStore(() => ({ getItem: () => '{"crown":2}', setItem: () => {} }));
  render(<App store={store} />);
  await screen.findByRole('heading', { level: 1, name: title });
  expect(await problems()).toEqual([]);
  fireEvent.click(screen.getByRole('button', { name: 'Rules' }));
  expect(screen.getByRole('dialog', { name: 'Rules of the forge' })).toBeTruthy();
  expect(await problems()).toEqual([]);
});

test('the message for browsers without 3D has no accessibility errors', async () => {
  vi.mocked(canDraw3D).mockReturnValue(false);
  location.hash = '#/bench/crown';
  render(<App />);
  expect(await problems()).toEqual([]);
});

test('the welcome has no accessibility errors', async () => {
  location.hash = '#/welcome';
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: 'Welcome to the forge' })).toBeTruthy();
  expect(await problems()).toEqual([]);
});
