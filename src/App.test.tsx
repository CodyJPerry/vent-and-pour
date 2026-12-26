import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './App';
import { canDraw3D } from './canDraw3D';
import { RELICS, nextRelic } from './relics';
import { solve } from './solver';
import type { Workbench as Bench } from './workbench/benchState';

// The test browser has no graphics card, so 3D is switched on and off by hand.
vi.mock('./canDraw3D', () => ({ canDraw3D: vi.fn() }));
// The scene only reports what it was given.
const scene = vi.hoisted(() => ({ current: null as null | { bench: Bench; onTap: (block: string) => void } }));
vi.mock('./workbench/MoldScene', () => ({
  default: (props: { bench: Bench; onTap: (block: string) => void }) => {
    scene.current = props;
    return null;
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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

test('the first four relics can be cast one after another, then lead back to the first', async () => {
  vi.mocked(canDraw3D).mockReturnValue(true);
  // Reduced motion makes each pour quick.
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  render(<App />);
  const status = () => screen.getByRole('status').textContent;
  const names = ['The Horseshoe', 'The Crown', 'The Hammer', 'The Candlestand'];

  for (const [i, name] of names.entries()) {
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(name));
    expect(scene.current!.bench.holes).toEqual({ pour: null, vents: [] });
    expect(document.activeElement === screen.getByRole('application')).toBe(i > 0);

    castCurrentRelic();
    await waitFor(() => expect(status()).toContain(`${name} is cast.`));
    const isLast = i === names.length - 1;
    expect(status()!.includes('That’s the last relic for now.')).toBe(isLast);
    fireEvent.click(screen.getByRole('link', { name: isLast ? 'Back to The Horseshoe' : `Next: ${names[i + 1]}` }));
  }
  await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('The Horseshoe'));
  expect(document.activeElement).toBe(screen.getByRole('application'));
});

test('relics that aren’t ready yet are never offered', () => {
  const offered = RELICS.map((relic) => nextRelic(relic)?.id ?? null);
  expect(offered).toEqual(['crown', 'hammer', 'candle', null, null, null, null, null]);
});

/** Plays the solver's answer through the real controls, without ever printing it. */
function castCurrentRelic() {
  const keys: Record<string, string> = { left: 'a', right: 'd', toward: 's', away: 'w' };
  const side = solve(scene.current!.bench.relic).find(({ winning }) => winning.length > 0)!;
  const { pour, vents } = side.winning[0];
  for (const move of side.moves) fireEvent.keyDown(window, { key: keys[move] });
  for (const block of [pour!, ...vents]) act(() => scene.current!.onTap(block));
  fireEvent.click(screen.getByRole('button', { name: 'Pour' }));
}
