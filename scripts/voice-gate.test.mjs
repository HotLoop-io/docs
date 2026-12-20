// Proves the sales-voice gate trips: a page with filler words must fail scripts/voice-gate.mjs with a Filler line, and a plain page must pass.
// Runs before the real gate in the build, so a rule that stops loading fails the build instead of passing every page.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const gate = resolve(HERE, 'voice-gate.mjs');

function run(body) {
  const dist = mkdtempSync(join(tmpdir(), 'voice-gate-test-'));
  mkdirSync(join(dist, 'voice-test'), { recursive: true });
  writeFileSync(join(dist, 'voice-test', 'index.html'), `<html><body><main><h1>Test page</h1><p>${body}</p></main></body></html>`);
  const r = spawnSync('node', [gate, dist], { encoding: 'utf8' });
  rmSync(dist, { recursive: true, force: true });
  return r;
}

const bad = run('Seamless and robust, we leverage everything.');
if (bad.status !== 1 || !/Filler/.test(bad.stderr)) {
  console.error('voice-gate.test: a page with filler words did not fail the gate (status ' + bad.status + ')\n' + bad.stderr + bad.stdout);
  process.exit(1);
}
const good = run('The pump runs. The valve opens. You see it on screen.');
if (good.status !== 0) {
  console.error('voice-gate.test: a plain page failed the gate (status ' + good.status + ')\n' + good.stderr + good.stdout);
  process.exit(1);
}
console.log('voice-gate.test: ok (filler words fail the gate, a plain page passes)');
