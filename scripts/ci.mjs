#!/usr/bin/env node
/**
 * The automatic checks, run by Vercel on every push (see vercel.json). `node scripts/ci.mjs`
 *   issue-<n>-… branches: everything in `npm run verify -- <n>`, with the original tests from main.
 *   main and other branches: types, unit tests and build.
 * A failure stops the deployment and shows a red mark on the commit.
 */
import { execFileSync, spawn } from 'node:child_process';

const REPO = 'https://github.com/yashchandnani07/Sadak-setu.git';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const branch = process.env.VERCEL_GIT_COMMIT_REF || process.env.BRANCH || git('branch', '--show-current');
const issue = /^issue-(\d+)-/.exec(branch)?.[1];

function run(args) {
  return new Promise((resolve) => {
    const child = spawn('npm', args, { shell: process.platform === 'win32' });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('close', (code) => {
      console.log(`\n${code === 0 ? 'PASS' : 'FAIL'}  npm ${args.join(' ')}\n${output.trim()}`);
      resolve(code === 0);
    });
  });
}

/** Vercel clones only the last few commits, so fetch the history needed to compare with main. */
function fetchMain() {
  const shallow = git('rev-parse', '--is-shallow-repository') === 'true';
  git('fetch', '--quiet', ...(shallow ? ['--unshallow'] : []), REPO, git('rev-parse', 'HEAD'));
  git('fetch', '--quiet', REPO, '+main:refs/remotes/origin/main');
}

let commands;
if (issue) {
  fetchMain();
  // Judge the branch with the tests and checker from main, not with its own copies.
  git('checkout', 'origin/main', '--', 'acceptance', 'scripts', 'vitest.config.ts');
  commands = [['run', 'verify', '--', issue]];
} else {
  console.log(`Branch "${branch}" is not an issue branch: running the basic checks.`);
  commands = [['run', 'typecheck'], ['test'], ['run', 'build']];
}

const results = await Promise.all(commands.map(run));
process.exit(results.every(Boolean) ? 0 : 1);
