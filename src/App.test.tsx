import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './App';
import { canDraw3D } from './canDraw3D';

// The test browser has no graphics card, so 3D is switched on and off by hand.
vi.mock('./canDraw3D', () => ({ canDraw3D: vi.fn() }));
vi.mock('./workbench/MoldScene', () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  location.hash = '';
});
const heading = () => screen.findByRole('heading', { level: 1 });

test('opens the Horseshoe', async () => {
  vi.mocked(canDraw3D).mockReturnValue(true);
  render(<App />);
  expect((await heading()).textContent).toBe('The Horseshoe');
});

test('opens the relic named in the address', async () => {
  vi.mocked(canDraw3D).mockReturnValue(true);
  render(<App />);
  await heading();
  await act(async () => {
    location.hash = '#/bench/crown';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  expect((await heading()).textContent).toBe('The Crown');
});

test('explains what to do when the browser cannot draw 3D', async () => {
  vi.mocked(canDraw3D).mockReturnValue(false);
  render(<App />);
  expect((await heading()).textContent).toBe('The forge won’t light');
});
