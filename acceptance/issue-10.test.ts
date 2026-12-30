import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const sheet = () =>
  readFileSync('docs/testing/TEST_SHEET.md', 'utf8').split('\n').filter((l) => /^\| *T\d+/.test(l))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

test('every test in the sheet has a result, a phone or browser, and notes for failures', () => {
  const rows = sheet();
  expect(rows).toHaveLength(16);
  for (const [id, , , result, device, notes] of rows) {
    expect(result, `${id} result`).toMatch(/^(PASS|FAIL)$/);
    expect(device, `${id} device`).not.toBe('');
    if (result === 'FAIL') expect(notes, `${id} needs a bug link`).toMatch(/https:\/\/github\.com\/.+\/issues\/\d+/);
  }
});
test('the submission page has every link the judges need', () => {
  expect(existsSync('docs/submission/SUBMISSION.md')).toBe(true);
  const text = readFileSync('docs/submission/SUBMISSION.md', 'utf8');
  for (const label of ['Demo video', 'Live demo', 'GitHub repository']) {
    expect(text, label).toMatch(new RegExp(`${label}: https://\\S+`));
  }
  expect(text).not.toMatch(/TODO/);
});
