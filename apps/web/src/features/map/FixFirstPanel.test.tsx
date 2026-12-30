// @vitest-environment jsdom
import { demoScored } from '@sadaksetu/core/fixtures';
import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { FixFirstPanel } from './FixFirstPanel';

const show = (fixNow: number, contractor: number) =>
  render(
    <FixFirstPanel
      segments={demoScored} budget={0} onBudgetChange={() => {}} selectedId={null} onSelect={() => {}}
      plan={{ fixNow: demoScored.slice(0, fixNow), contractorFixes: demoScored.slice(0, contractor), spent: 1000, priorityFixed: 1 }}
    />,
  ).container;

test('says plainly when nothing fits the budget', () => {
  expect(show(0, 0)).toHaveTextContent('No repair fits this budget yet.');
});
test('uses "road" for one', () => {
  expect(show(1, 1)).toHaveTextContent('₹1,000 fixes 1 road.');
});
