import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './App';
import { canDraw3D } from './canDraw3D';

// The test browser has no graphics card, so 3D is switched on and off by hand.
vi.mock('./canDraw3D', () => ({ canDraw3D: vi.fn() }));
vi.mock('./StoneBlock', () => ({ default: () => <div data-testid="stone-block" /> }));

afterEach(cleanup);

test('shows the title and the 3D block', async () => {
  vi.mocked(canDraw3D).mockReturnValue(true);
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Vent & Pour');
  expect(await screen.findByTestId('stone-block')).toBeTruthy();
});

test('still shows the title when the browser cannot draw 3D', () => {
  vi.mocked(canDraw3D).mockReturnValue(false);
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Vent & Pour');
  expect(screen.queryByTestId('stone-block')).toBeNull();
});
