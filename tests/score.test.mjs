import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pointsForRarity,normalizedName} from '../lib/score.ts';

test('rarity 1, 5, 7 and 10 score correctly',()=>{
  assert.equal(pointsForRarity(1),1);
  assert.equal(pointsForRarity(5),25);
  assert.equal(pointsForRarity(7),49);
  assert.equal(pointsForRarity(10),100);
});
test('reject invalid rarity values',()=>{
  for(const n of [0,11,2.5,NaN,Infinity]) assert.throws(()=>pointsForRarity(n));
});
test('normalize text fingerprints',()=>{
  assert.equal(normalizedName('  Porsche   911 GT3 RS  '),'porsche 911 gt3 rs');
});
test('firebase rules deny all direct client reads and writes',()=>{
  for(const path of ['../firebase/firestore.rules'])
    assert.match(readFileSync(new URL(path,import.meta.url),'utf8'),/allow read, write: if false/);
});
