/**
 * Mutation based reverse control.
 *
 * The positive unit tests are only meaningful if they can actually go red. This
 * script therefore mutates the shipped implementation, re-runs the positive test
 * suite and asserts that the suite fails. Afterwards the original file is restored
 * byte for byte.
 *
 * Mutations applied (one per run):
 *   1. publishBadgeCount() drops the rejected count  -> AC3 check must fail
 *   2. deriveMineView() hard codes the "certified" badge -> AC1 check must fail
 *   3. the controller stops writing the tab bar badge -> AC3 check must fail
 *   4. the page stops passing size="compact" to enterprise-card -> AC1 check must fail
 *
 * Usage: node scripts/mutation-check.mjs
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LOG_DIR = join(ROOT, 'docs', 'checks');
const LOG = join(LOG_DIR, 'mutation-check.log');
mkdirSync(LOG_DIR, { recursive: true });

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

/** Run the positive test suite and return the exit code plus the output. */
function runSuite() {
  const result = spawnSync(npm, ['exec', '--', 'vitest', 'run'], {
    cwd: ROOT,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  return {
    exitCode: result.status === null ? 1 : result.status,
    output: ((result.stdout || '') + '\n' + (result.stderr || '')).trim(),
  };
}

/** Apply a mutation to a source file, run the suite and restore the file. */
function mutate(name, file, from, to) {
  const target = join(ROOT, file);
  const original = readFileSync(target, 'utf8');
  if (original.indexOf(from) < 0) {
    throw new Error('mutation anchor not found in ' + file + ': ' + from);
  }
  writeFileSync(target, original.replace(from, to), 'utf8');
  let run;
  try {
    run = runSuite();
  } finally {
    writeFileSync(target, original, 'utf8');
  }
  return { name, file, exitCode: run.exitCode, output: run.output };
}

const mutations = [
  {
    name: 'AC3 badge count drops the rejected count',
    file: 'miniprogram/utils/mine-view.ts',
    from: 'return summary.pendingPublishCount + summary.rejectedPublishCount;',
    to: 'return summary.pendingPublishCount;',
  },
  {
    name: 'AC1 badge label is hard coded to verified',
    file: 'miniprogram/utils/mine-view.ts',
    from: "certificationLabel: meta.label,",
    to: "certificationLabel: '已认证',",
  },
  {
    name: 'AC3 the controller stops writing the tab bar badge',
    file: 'miniprogram/controller/mine-controller.ts',
    from: 'this.badgeStore.setBadge(this.tabIndex, badgeText);',
    to: 'void badgeText;',
  },
  {
    name: 'AC1 the page stops passing size="compact" to enterprise-card',
    file: 'miniprogram/pages/mine/index.wxml',
    from: 'size="compact"',
    to: 'size="medium"',
  },
];

const lines = [];
lines.push('$ node scripts/mutation-check.mjs');
lines.push('mutation-check: each mutation must turn the positive suite red');
lines.push('');

let failed = 0;
for (const mutation of mutations) {
  const result = mutate(mutation.name, mutation.file, mutation.from, mutation.to);
  const red = result.exitCode !== 0;
  if (!red) {
    failed += 1;
  }
  lines.push('--- mutation: ' + mutation.name + ' ---');
  lines.push('file: ' + mutation.file);
  lines.push('suite exit_code=' + result.exitCode);
  lines.push('expected: non-zero (the check must turn red)');
  lines.push('observed: ' + (red ? 'non-zero, the check turned red' : 'zero, THE CHECK DID NOT TURN RED'));
  lines.push('');
  lines.push(result.output.split('\n').filter((line) => /FAIL|Tests |Test Files |AssertionError/.test(line)).slice(0, 12).join('\n'));
  lines.push('');
}

lines.push('mutation-check result: ' + (failed === 0 ? 'PASS (all ' + mutations.length + ' mutations turned the suite red)' : 'FAIL (' + failed + ' mutation(s) stayed green)'));
const report = lines.join('\n');
writeFileSync(LOG, report + '\n', 'utf8');
console.log(report);
console.log('[mutation-check] log written to ' + LOG);
process.exit(failed === 0 ? 0 : 1);

