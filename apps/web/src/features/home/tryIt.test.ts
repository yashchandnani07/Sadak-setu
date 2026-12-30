import { expect, test } from 'vitest';
import { judge } from './tryIt';

test('only the real pothole is confirmed', () => {
  expect([judge('shadow'), judge('joint'), judge('pothole')]).toEqual(['needs_review', 'needs_review', 'confirmed']);
});
