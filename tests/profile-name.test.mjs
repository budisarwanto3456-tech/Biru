import test from 'node:test';
import assert from 'node:assert/strict';
import {loadProfileName,saveProfileName,defaultProfileName,normalizeProfileName} from '../app/profile-name.ts';
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
test('display name is trimmed, saved, and isolated per account',()=>{const s=storage();assert.equal(saveProfileName('alice','  Uqbah   Ahmad  ',s),'Uqbah Ahmad');assert.equal(loadProfileName('alice',s),'Uqbah Ahmad');assert.equal(loadProfileName('bob',s),null);saveProfileName('bob','Budi',s);assert.equal(loadProfileName('alice',s),'Uqbah Ahmad')});
test('invalid names are rejected and email fallback does not show domain',()=>{const s=storage();assert.throws(()=>saveProfileName('a',' '.repeat(8),s));assert.equal(normalizeProfileName('a'.repeat(51)),null);assert.equal(defaultProfileName('budi.sarwanto@example.com',''),'budi sarwanto')});
