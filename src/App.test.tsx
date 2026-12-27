import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App as FullApp } from './App';
import { canDraw3D } from './canDraw3D';
import { type ProgressStore, createProgressStore } from './progress';
import { RELICS } from './relics';
import { createSavedSwitch } from './savedSwitch';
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
const welcomeSwitch = (saved: string | null) =>
  createSavedSwitch(() => ({ getItem: () => saved, setItem: () => {} }), 'welcome');
/** Most tests start on the shelf, as a returning player does. */
const App = ({ store }: { store: ProgressStore }) => {
  const [welcome] = useState(() => welcomeSwitch('off'));
  return <FullApp store={store} welcome={welcome} />;
};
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
  test('an empty shelf offers the Horseshoe, and every relic is open and still wood', async () => {
    render(<App store={storeWith()} />);
    expect((await heading()).textContent).toBe('Vent & Pour');
    expect(linkNames()).toEqual([
      'Start with The Horseshoe',
      'Welcome',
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
    expect(linkNames().slice(0, 5)).toEqual([
      'Next: The Crown',
      'Welcome',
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
    expect(linkNames()).toHaveLength(9);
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
    await waitFor(() => expect(status()).toContain('Cast on'));
    follow('Forge shelf');
    await showsHeading('Vent & Pour');
    expect(screen.getByText(/^1 of 8/)).toBeTruthy();
  });
});

describe('the welcome', () => {
  test('has the same sound switch as the workbench, and hides its fire from screen readers', () => {
    const { container } = render(<FullApp store={storeWith()} welcome={welcomeSwitch(null)} />);
    expect(screen.getByRole('switch', { name: 'Sound' })).toBeTruthy();
    expect(container.querySelector('.firelight')!.getAttribute('aria-hidden')).toBe('true');
  });

  const firstVisit = (...finished: string[]) =>
    render(<FullApp store={storeWith(...finished)} welcome={welcomeSwitch(null)} />);

  test('greets a new player, then leads to the first relic', async () => {
    firstVisit();
    await showsHeading('Welcome to the forge');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    follow('Light the forge');
    await showsHeading('The Horseshoe');
    follow('Forge shelf');
    await showsHeading('Vent & Pour');
  });

  test('or to the shelf, which can open it again', async () => {
    // The welcome and the shelf share this address, so pressing the link doesn't change it.
    location.hash = '#/';
    firstVisit();
    follow('Look around first');
    await showsHeading('Vent & Pour');
    follow('Welcome');
    await showsHeading('Welcome to the forge');
    expect(document.activeElement).toBe(await heading());
    follow('Look around first');
    await showsHeading('Vent & Pour');
  });

  test('is skipped by anyone who has cast a relic or opened one directly', async () => {
    firstVisit('crown');
    await showsHeading('Vent & Pour');
    cleanup();
    location.hash = '#/bench/crown';
    firstVisit();
    await showsHeading('The Crown');
    follow('Forge shelf');
    await showsHeading('Vent & Pour');
  });

  test('says so when the browser can’t save', () => {
    const store = createProgressStore(() => {
      throw new Error('Blocked');
    });
    render(<FullApp store={store} welcome={welcomeSwitch(null)} />);
    expect(screen.getByText(/This browser can’t save progress/)).toBeTruthy();
  });
});

test('explains what to do when the browser cannot draw 3D', async () => {
  vi.mocked(canDraw3D).mockReturnValue(false);
  location.hash = '#/bench/crown';
  render(<App store={storeWith()} />);
  expect((await heading()).textContent).toBe('The forge won’t light');
  expect(screen.getByRole('link', { name: 'Forge shelf' })).toBeTruthy();
});

test('all eight relics can be cast in order, and the shelf fills up', { timeout: 60_000 }, async () => {
  const store = storeWith();
  render(<App store={store} />);
  follow('Start with The Horseshoe');

  for (const [i, { name }] of RELICS.entries()) {
    await showsHeading(name);
    expect(scene.current!.bench.holes).toEqual({ pour: null, vents: [] });
    expect(document.activeElement).toBe(screen.getByRole('application'));
    castCurrentRelic();
    await waitFor(() => expect(status()).toContain('Cast on the first pour.'));
    follow(i < 7 ? `Next: ${RELICS[i + 1].name}` : 'See the full shelf');
  }
  await showsHeading('Vent & Pour');
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  expect(screen.getByText(/All eight relics are cast/)).toBeTruthy();
  expect([...store.current().finished.keys()]).toEqual(RELICS.map(({ id }) => id));
});

test('a finished relic opens from the shelf, and can be cast again', async () => {
  const store = createProgressStore(() => ({ getItem: () => '{"crown":3}', setItem: () => {} }));
  render(<App store={store} />);
  follow('The Crown Cast in bronze ✓'.replace(' ✓', ''));
  await showsHeading('The Crown');
  expect(status()).toBe('Cast on pour 3.');
  expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Next: The Horseshoe' }));
  expect(screen.getByRole('link', { name: 'Next: The Horseshoe' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cast it again' }));
  await screen.findByRole('button', { name: 'Pour' });
  expect(location.hash).toBe('#/bench/crown');
});

test('the finished address of an unmade relic shows the shelf', async () => {
  location.hash = '#/relic/dragon';
  render(<App store={storeWith()} />);
  await showsHeading('Vent & Pour');
});

test('casting the last unmade relic leads back to the shelf', async () => {
  location.hash = '#/bench/horseshoe';
  render(<App store={storeWith(...RELICS.slice(1).map(({ id }) => id))} />);
  await showsHeading('The Horseshoe');
  castCurrentRelic();
  await waitFor(() => expect(status()).toBe('Cast on the first pour. That was the last one. The shelf is full.'));
  follow('See the full shelf');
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
