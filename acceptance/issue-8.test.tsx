// @vitest-environment jsdom
import { demoDefects } from '@sadaksetu/core/fixtures';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { WorkOrder, type WorkOrderProps } from '../apps/web/src/features/workorder/WorkOrder';
import { segment } from './helpers';

const props = (over: Partial<WorkOrderProps> = {}): WorkOrderProps => ({
  segment: segment({ id: 'seg-021', road: 'Yeshwantrao Chavan Road', score: 34, repairCost: 123_456, contractor: 'Demo Contractor A' }),
  defects: demoDefects.slice(0, 3), contractorPays: false, date: new Date('2026-12-31T06:30:00Z'), ...over,
});

test('shows everything a repair crew needs', () => {
  render(<WorkOrder {...props()} />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Work order');
  for (const text of ['Yeshwantrao Chavan Road', 'SEG-021', '₹1,23,456', 'Severity 8/10, 12 days unrepaired', '31 December 2026']) {
    expect(document.body).toHaveTextContent(text);
  }
  expect(screen.getByRole('img', { name: /Road score 34 / })).toBeInTheDocument();
  expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(4);
});
test('says clearly when the contractor pays', () => {
  const { rerender } = render(<WorkOrder {...props({ contractorPays: true })} />);
  expect(document.body).toHaveTextContent('Demo Contractor A must repair this for free');
  rerender(<WorkOrder {...props()} />);
  expect(document.body).not.toHaveTextContent('must repair this for free');
});
test('switches to Marathi and back', () => {
  render(<WorkOrder {...props()} />);
  fireEvent.click(screen.getByRole('button', { name: 'मराठी' }));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('कार्यादेश');
  expect(document.body).toHaveTextContent('Yeshwantrao Chavan Road');
  fireEvent.click(screen.getByRole('button', { name: 'English' }));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Work order');
});
test('prints, says it is demo data, and links to the spot', () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => {});
  render(<WorkOrder {...props()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));
  expect(print).toHaveBeenCalledOnce();
  expect(document.body).toHaveTextContent('Demo data');
  const [lng, lat] = props().segment.path[0]!;
  expect(screen.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute('href', expect.stringContaining(`${lat},${lng}`));
});
