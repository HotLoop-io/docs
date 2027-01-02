import test from 'node:test';
import assert from 'node:assert/strict';
import { spellEmberNET } from './spelling.mjs';

test('the product name is written EmberNET in prose, whichever way the source spells it', () => {
  assert.equal(spellEmberNET('The EmberNet App Store lists it.'), 'The EmberNET App Store lists it.');
  assert.equal(spellEmberNET('The EmberNET dashboard reads it.'), 'The EmberNET dashboard reads it.');
  assert.equal(spellEmberNET('EmberNet, EmberNet.'), 'EmberNET, EmberNET.');
  assert.equal(spellEmberNET('(EmberNet)'), '(EmberNET)');
});

test('hosts, paths and longer identifiers are left alone', () => {
  assert.equal(spellEmberNET('https://embernet.ai/docs'), 'https://embernet.ai/docs');
  assert.equal(spellEmberNET('github.com/Embernet-ai/flux-core'), 'github.com/Embernet-ai/flux-core');
  assert.equal(spellEmberNET('EmberNETEndpoint and EmberNet-ai and EmberNet/app'), 'EmberNETEndpoint and EmberNet-ai and EmberNet/app');
  assert.equal(spellEmberNET('embernet0 and emberNET'), 'embernet0 and emberNET');
  assert.equal(spellEmberNET('[EmberNet](https://embernet.ai/x/EmberNet.md)'), '[EmberNET](https://embernet.ai/x/EmberNet.md)');
});

test('a sync never undoes the spelling a page already has', () => {
  const once = spellEmberNET('EmberNet and EmberNET');
  assert.equal(spellEmberNET(once), once);
});
