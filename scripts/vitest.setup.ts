import { afterEach } from 'vitest';

// Files that need a browser start with: // @vitest-environment jsdom
if (typeof document !== 'undefined') {
  await import('@testing-library/jest-dom/vitest');
  const { cleanup } = await import('@testing-library/react');
  afterEach(cleanup);
}
