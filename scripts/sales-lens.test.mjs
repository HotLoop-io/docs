// The sales lens engine: a rule that must match and matches nothing stops the sync. Run by the build.
//   node scripts/sales-lens.test.mjs
import assert from 'node:assert/strict';
import { applyLens } from './sales-lens.mjs';

const body = 'The Pi that outgrew its file.\n\nA second paragraph stays as it is.\n';
const ws = (s) => new RegExp(s.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'g');
let ran = 0;
const test = (name, fn) => { fn(); ran++; console.log(`ok  ${name}`); };

test('a page rule that matches rewrites the text', () => {
  const out = applyLens('iot/x', body, [], [{ sub: [ws('The Pi that outgrew its file.'), 'The box that outgrew its file.'] }]);
  assert.match(out, /The box that outgrew its file\./);
});

test('a page rule that matches nothing stops the sync, and names the slug and the rule', () => {
  const broken = [{ sub: [ws('This sentence is not on the page.'), 'Anything.'] }];
  assert.throws(() => applyLens('iot/x', body, [], broken), (e) => {
    assert.match(e.message, /iot\/x: a sales lens rule no longer matches its source/);
    assert.match(e.message, /This\\s\+sentence/);
    console.log(`     stopped with: ${e.message.slice(0, 120)}...`);
    return true;
  });
});

test('every kind of page rule that matches nothing stops the sync', () => {
  for (const rule of [{ cut: /Not on the page at all\./ }, { drop: /^Not on the page at all$/ }, { section: 'No such heading' }, { rewrite: 'No such heading', text: 'x' }]) {
    assert.throws(() => applyLens('iot/x', body, [], [rule]), /no longer matches its source/);
  }
});

test('a pre rule that matches nothing stops the sync too', () => {
  assert.throws(() => applyLens('iot/x', body, [], [], false, [{ sub: [ws('Not here.'), 'x'] }]), /no longer matches its source/);
});

test('a global rule never has to match', () => {
  const out = applyLens('iot/x', body, [{ sub: [ws('Not here.'), 'x'] }], []);
  assert.equal(out.trim(), body.trim());
});

test('the status pass, which reads a release tag, may be lenient and changes nothing', () => {
  const out = applyLens('iot/x', body, [], [{ sub: [ws('Not here.'), 'x'] }], true);
  assert.equal(out.trim(), body.trim());
});

console.log(`${ran} sales lens checks passed`);
