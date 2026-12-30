import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';

const dir = 'ml/evaluation';
const read = (file: string) => {
  const [head, ...rows] = readFileSync(`${dir}/${file}`, 'utf8').trim().split(/\r?\n/).map((l) => l.split(',').map((c) => c.trim()));
  return rows.map((row) => Object.fromEntries(head!.map((h, i) => [h, row[i] ?? ''])));
};

test('labels.csv has at least 40 photos, including hard ones', () => {
  const labels = read('labels.csv');
  expect(labels.length).toBeGreaterThanOrEqual(40);
  expect(new Set(labels.map((l) => l.photo)).size).toBe(labels.length);
  expect(labels.filter((l) => l.has_pothole === 'yes').length).toBeGreaterThanOrEqual(20);
  expect(labels.filter((l) => l.has_pothole === 'no').length).toBeGreaterThanOrEqual(20);
  for (const type of ['clean_road', 'speed_breaker', 'shadow_or_water', 'manhole']) {
    expect(labels.filter((l) => l.type === type).length, `photos of type ${type}`).toBeGreaterThanOrEqual(4);
  }
  expect(labels.every((l) => l.source)).toBe(true);
});

test('every photo exists and has exactly one prediction', () => {
  const photos = existsSync(`${dir}/photos`) ? readdirSync(`${dir}/photos`) : [];
  const predicted = read('predictions.csv').map((p) => p.photo);
  for (const { photo } of read('labels.csv')) {
    expect(photos).toContain(photo);
    expect(predicted.filter((p) => p === photo)).toHaveLength(1);
  }
});

test('report.json matches the raw predictions: nobody typed the numbers in', () => {
  const report = JSON.parse(readFileSync(`${dir}/report.json`, 'utf8'));
  const confidence = new Map(read('predictions.csv').map((p) => [p.photo, Number(p.pothole_confidence)]));
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const { photo, has_pothole } of read('labels.csv')) {
    const c = confidence.get(photo)!;
    expect(c).toBeGreaterThanOrEqual(0);
    expect(c).toBeLessThanOrEqual(1);
    const found = c >= report.threshold;
    if (has_pothole === 'yes') found ? tp++ : fn++;
    else found ? fp++ : tn++;
  }
  expect(report).toMatchObject({ found_correctly: tp, false_alarms: fp, missed: fn, correctly_ignored: tn });
  expect(report.precision).toBeCloseTo(tp + fp ? tp / (tp + fp) : 0, 2);
  expect(report.recall).toBeCloseTo(tp + fn ? tp / (tp + fn) : 0, 2);
});
