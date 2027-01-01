import test from 'node:test';
import assert from 'node:assert/strict';
import {loadProfileName,defaultProfileName,normalizeProfileName} from '../app/profile-name.ts';
test('legacy name migration is scoped to the authenticated account',()=>{const s={getItem:k=>k==='biru-profile-name-v1:alice'?'  Uqbah   Ahmad  ':null};assert.equal(loadProfileName('alice',s),'Uqbah Ahmad');assert.equal(loadProfileName('bob',s),null)});
test('invalid names are rejected and email fallback does not show domain',()=>{assert.equal(normalizeProfileName(' '.repeat(8)),null);assert.equal(normalizeProfileName('a'.repeat(51)),null);assert.equal(defaultProfileName('budi.sarwanto@example.com',''),'budi sarwanto')});
