#!/usr/bin/env node
/**
 * npm run verify -- 5
 * Runs every automatic check for one issue. Exit code 0 means they all passed.
 * This file and acceptance/ are locked. CI (scripts/ci.mjs) runs the copies from main, not yours.
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const ownership = JSON.parse(readFileSync('acceptance/ownership.json', 'utf8'));
const issue = process.argv[2];
if (!ownership[issue]) {
  console.error(`Usage: npm run verify -- <issue number>   (one of ${Object.keys(ownership).join(', ')})`);
  process.exit(2);
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean);

function changedFiles() {
  const base = git('merge-base', 'HEAD', 'origin/main')[0];
  // A file that is identical to main's copy was not changed by this branch.
  const notOnMain = new Set(git('diff', '--name-only', 'origin/main'));
  const edited = git('diff', '--name-only', base).filter((file) => notOnMain.has(file));
  return [...new Set([...edited, ...git('ls-files', '--others', '--exclude-standard')])];
}

function checkScope() {
  const { paths, owner } = ownership[issue];
  const outside = changedFiles().filter((file) => !paths.some((p) => (p.endsWith('/') ? file.startsWith(p) : file === p)));
  if (outside.length === 0) return { ok: true, output: '' };
  return {
    ok: false,
    output: `Issue #${issue} belongs to ${owner} and may only change:\n  ${paths.join('\n  ')}\nThese files are outside it:\n  ${outside.join('\n  ')}`,
  };
}

function run(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { shell: process.platform === 'win32' });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('error', (error) => resolve({ ok: false, output: String(error) }));
    child.on('close', (code) => resolve({ ok: code === 0, output }));
  });
}

const testFile = ['ts', 'tsx'].map((ext) => `acceptance/issue-${issue}.test.${ext}`).find((f) => existsSync(f));
const checks = {
  'Only your own files changed': Promise.resolve().then(checkScope),
  'Types are correct': run('npm', ['run', 'typecheck']),
  'Existing tests still pass': run('npm', ['test']),
  'Website builds': run('npm', ['run', 'build']),
  [`Acceptance tests for issue #${issue}`]: run('npx', ['vitest', 'run', '--project', 'acceptance', testFile]),
};

let failed = 0;
for (const [name, promise] of Object.entries(checks)) {
  const { ok, output } = await promise.catch((error) => ({ ok: false, output: String(error) }));
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) {
    failed += 1;
    console.log(output.trim().split('\n').slice(-60).map((line) => `      ${line}`).join('\n'));
  }
}
console.log(
  failed
    ? `\n${failed} check(s) failed. Do not open a PR yet.`
    : `\nAll automatic checks passed for issue #${issue}.\nNext: do the manual steps in the issue and wait for your human to say it works. Only then open a PR.`,
);
process.exit(failed ? 1 : 0);
