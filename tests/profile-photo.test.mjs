import test from 'node:test';
import assert from 'node:assert/strict';
import {loadProfilePhoto,saveProfilePhoto,validProfilePhoto} from '../app/profile-photo.ts';
const jpeg='data:image/jpeg;base64,/9j/2Q==';
const store=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};
test('profile photos remain isolated per account, survive reads and can be removed',()=>{const s=store();saveProfilePhoto('alice',jpeg,s);assert.equal(loadProfilePhoto('alice',s),jpeg);assert.equal(loadProfilePhoto('bob',s),null);saveProfilePhoto('bob',jpeg,s);saveProfilePhoto('alice',null,s);assert.equal(loadProfilePhoto('alice',s),null);assert.equal(loadProfilePhoto('bob',s),jpeg)});
test('reject untrusted URLs, SVG, and oversized photo payloads',()=>{const s=store();for(const value of ['https://example.test/image.jpg','data:image/svg+xml;base64,AAAA','data:image/jpeg;base64,'+'A'.repeat(96000)]){assert.equal(validProfilePhoto(value),false);assert.throws(()=>saveProfilePhoto('a',value,s))}assert.equal(loadProfilePhoto('a',s),null)});
