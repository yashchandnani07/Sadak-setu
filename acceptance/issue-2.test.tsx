// @vitest-environment jsdom
import { demoDefects, demoScored } from '@sadaksetu/core/fixtures';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { FixFirstPanel, type FixFirstPanelProps } from '../apps/web/src/features/map/FixFirstPanel';
import { applyUpdate } from '../apps/web/src/features/map/live';
import type { RoadData } from '../apps/web/src/lib/api';

const props = (over: Partial<FixFirstPanelProps> = {}): FixFirstPanelProps => ({
  segments: demoScored, budget: 500_000, onBudgetChange: vi.fn(), selectedId: null, onSelect: vi.fn(),
  plan: { fixNow: demoScored.slice(0, 7), contractorFixes: demoScored.slice(7, 10), spent: 432_100, priorityFixed: 900 },
  ...over,
});

test('lists the worst roads first, with score and reason, and never more than 10', () => {
  render(<FixFirstPanel {...props()} />);
  const rows = within(screen.getByRole('list', { name: 'Fix first' })).getAllByRole('listitem');
  expect(rows.length).toBeGreaterThanOrEqual(5);
  expect(rows.length).toBeLessThanOrEqual(10);
  expect(rows[0]).toHaveTextContent(demoScored[0]!.reason);
  expect(within(rows[0]!).getByRole('img', { name: new RegExp(`Road score ${demoScored[0]!.score} `) })).toBeInTheDocument();
});

test('choosing a road tells the map which one', () => {
  const onSelect = vi.fn();
  render(<FixFirstPanel {...props({ onSelect })} />);
  const rows = within(screen.getByRole('list', { name: 'Fix first' })).getAllByRole('listitem');
  fireEvent.click(within(rows[1]!).getByRole('button'));
  expect(onSelect).toHaveBeenCalledWith(demoScored[1]!.id);
});

test('the budget slider reports rupees and shows the plan in Indian number format', () => {
  const onBudgetChange = vi.fn();
  render(<FixFirstPanel {...props({ onBudgetChange })} />);
  const slider = screen.getByRole('slider', { name: 'Repair budget' });
  expect(slider).toHaveValue('500000');
  fireEvent.change(slider, { target: { value: '250000' } });
  expect(onBudgetChange).toHaveBeenCalledWith(250_000);
  expect(document.body).toHaveTextContent('₹5,00,000');
  expect(document.body).toHaveTextContent('₹4,32,100');
  expect(document.body).toHaveTextContent(/(?<!\d)7 (roads|stretches)/);
  expect(document.body).toHaveTextContent(/(?<!\d)3 (roads|stretches)[^.]*contractor/i);
});

test('a live update changes one segment, adds the defect, re-ranks, and leaves the old data alone', () => {
  const road: RoadData = { segments: demoScored, defects: demoDefects, offline: false };
  const before = structuredClone(road);
  const last = demoScored.at(-1)!;
  const worse = { ...last, score: 0, priority: 9999, defectCount: 1 };
  const defect = { ...demoDefects[0]!, id: 'live-1', segmentId: last.id };
  const next = applyUpdate(road, { defects: [defect], changedSegments: [worse] });
  expect(next.segments).toHaveLength(demoScored.length);
  expect(next.segments[0]).toEqual(worse);
  expect(next.defects).toHaveLength(demoDefects.length + 1);
  expect(road).toEqual(before);
  const twice = applyUpdate(next, { defects: [{ ...defect, passes: 5 }], changedSegments: [] });
  expect(twice.defects).toHaveLength(demoDefects.length + 1);
  expect(twice.defects.find((d) => d.id === 'live-1')!.passes).toBe(5);
});
