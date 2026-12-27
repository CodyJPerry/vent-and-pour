import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from './App';
import { canDraw3D } from './canDraw3D';
import { createProgressStore } from './progress';
import { RELICS } from './relics';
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

/** Progress kept in memory, with some relics already cast. */
const storeWith = (...finished: string[]) => {
  let contents = JSON.stringify(finished);
  return createProgressStore(() => ({
    getItem: () => contents,
    setItem: (_key, value) => {
      contents = value;
    },
  }));
};
const status = () => screen.getByRole('status').textContent;
const showsHeading = (name: string) => waitFor(async () => expect((await heading()).textContent).toBe(name));
const follow = (name: string) => fireEvent.click(screen.getByRole('link', { name }));
const linkNames = () => screen.getAllByRole('link').map((link) => link.textContent!.replace(' ✓', ''));

beforeEach(() => {
  vi.mocked(canDraw3D).mockReturnValue(true);
  // Reduced motion makes each pour quick.
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});

describe('the shelf', () => {
  test('a first visit offers the Horseshoe, and every relic is open and still wood', async () => {
    render(<App store={storeWith()} />);
    expect((await heading()).textContent).toBe('Vent & Pour');
    expect(linkNames()).toEqual([
      'Start with The Horseshoe',
      'The Horseshoe Bronze',
      'The Crown Bronze',
      'The Hammer Iron',
      'The Candlestand Bronze',
      'The Gate Key Iron',
      'The Sword Iron',
      'The Helm Iron',
      'The Dragon Iron',
    ]);
    expect(screen.queryByText(/can’t save progress/)).toBeNull();
  });

  test('cast relics are metal, and the main button names the next unmade one', () => {
    const { container } = render(<App store={storeWith('horseshoe', 'hammer')} />);
    expect(screen.getByText('2 of 8 relics cast. The rest are still wood.')).toBeTruthy();
    expect(linkNames().slice(0, 4)).toEqual([
      'Next: The Crown',
      'The Horseshoe Cast in bronze',
      'The Crown Bronze',
      'The Hammer Cast in iron',
    ]);
    const pictures = [...container.querySelectorAll('img')].map((img) => img.src);
    expect(pictures.slice(0, 3).map((src) => src.match(/\w+-(wood|metal)/)![0])).toEqual([
      'horseshoe-metal',
      'crown-wood',
      'hammer-metal',
    ]);
  });

  test('with everything cast there is no main button', () => {
    render(<App store={storeWith(...RELICS.map(({ id }) => id))} />);
    expect(screen.getByText(/All eight relics are cast/)).toBeTruthy();
    expect(linkNames()).toHaveLength(8);
  });

  test('says so when the browser can’t save, and still opens relics', async () => {
    render(
      <App
        store={createProgressStore(() => {
          throw new Error('Blocked');
        })}
      />,
    );
    expect(screen.getByText(/This browser can’t save progress/)).toBeTruthy();
    follow('Start with The Horseshoe');
    await showsHeading('The Horseshoe');
    castCurrentRelic();
    await waitFor(() => expect(status()).toContain('is cast.'));
    follow('Forge shelf');
    await showsHeading('Vent & Pour');
    expect(screen.getByText(/^1 of 8/)).toBeTruthy();
  });
});

test('explains what to do when the browser cannot draw 3D', async () => {
  vi.mocked(canDraw3D).mockReturnValue(false);
  location.hash = '#/bench/crown';
  render(<App store={storeWith()} />);
  expect((await heading()).textContent).toBe('The forge won’t light');
  expect(screen.getByRole('link', { name: 'Forge shelf' })).toBeTruthy();
});

test('relics can be cast one after another, then the shelf remembers them', async () => {
  const store = storeWith();
  render(<App store={store} />);
  follow('Start with The Horseshoe');

  const names = ['The Horseshoe', 'The Crown', 'The Hammer', 'The Candlestand', 'The Gate Key'];
  for (const [i, name] of names.slice(0, 4).entries()) {
    await showsHeading(name);
    expect(scene.current!.bench.holes).toEqual({ pour: null, vents: [] });
    expect(document.activeElement).toBe(screen.getByRole('application'));
    castCurrentRelic();
    await waitFor(() => expect(status()).toContain(`${name} is cast.`));
    follow(`Next: ${names[i + 1]}`);
  }
  await showsHeading('The Gate Key');
  fireEvent.keyDown(window, { key: 'Escape' });
  await showsHeading('Vent & Pour');
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  expect(screen.getByRole('link', { name: 'Next: The Gate Key' })).toBeTruthy();
  expect([...store.current().finished]).toEqual(['horseshoe', 'crown', 'hammer', 'candle']);
});

test('casting the last unmade relic leads back to the shelf', async () => {
  location.hash = '#/bench/horseshoe';
  render(<App store={storeWith(...RELICS.slice(1).map(({ id }) => id))} />);
  await showsHeading('The Horseshoe');
  castCurrentRelic();
  await waitFor(() => expect(status()).toContain('All eight relics are cast.'));
  follow('See the shelf');
  await showsHeading('Vent & Pour');
});

test('only the first three relics show a “New” line, until a pour hole is drilled', async () => {
  const withLesson: string[] = [];
  for (const { id, name } of RELICS) {
    location.hash = `#/bench/${id}`;
    render(<App store={storeWith()} />);
    await showsHeading(name);
    if (screen.queryByText('New.')) {
      withLesson.push(id);
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      fireEvent.keyDown(window, { key: ' ' });
      expect(screen.queryByText('New.')).toBeNull();
    }
    cleanup();
  }
  expect(withLesson).toEqual(['horseshoe', 'crown', 'hammer']);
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
