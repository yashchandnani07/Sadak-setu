// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, test } from 'vitest';
import HomePage from '../apps/web/src/features/home/HomePage';

const show = () => render(<MemoryRouter><HomePage /></MemoryRouter>);

test('has one headline and two clear buttons', async () => {
  show();
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  expect(await screen.findByRole('link', { name: 'Start a ride' })).toHaveAttribute('href', '/ride');
  expect(screen.getByRole('link', { name: 'See the road map' })).toHaveAttribute('href', '/map');
});
test('explains the idea in exactly three steps', () => {
  show();
  expect(screen.getByRole('list', { name: 'How it works' }).children).toHaveLength(3);
});
test('shows a QR code that opens the ride screen on a phone', async () => {
  show();
  const qr = await screen.findByRole('img', { name: 'QR code to open SadakSetu on your phone' });
  expect(qr.getAttribute('src') ?? '').toMatch(/^data:image\//);
  expect(document.body).toHaveTextContent(`${window.location.host}/ride`);
});
// The page now has a video and an architecture section, so the limit applies to the first screen.
test('the first screen stays short: 80 words or fewer', () => {
  show();
  expect(screen.getByRole('region', { name: 'Introduction' }).textContent!.trim().split(/\s+/).length).toBeLessThanOrEqual(80);
});
