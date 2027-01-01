import test from 'node:test';
import assert from 'node:assert/strict';
import {loadProfilePhoto,validProfilePhoto} from '../app/profile-photo.ts';
const jpeg='data:image/jpeg;base64,/9j/2Q==';
test('legacy profile photo migration reads only the matching account',()=>{const s={getItem:k=>k==='biru-profile-photo-v1:alice'?jpeg:null};assert.equal(loadProfilePhoto('alice',s),jpeg);assert.equal(loadProfilePhoto('bob',s),null)});
test('reject untrusted URLs, SVG, and oversized photo payloads',()=>{for(const value of ['https://example.test/image.jpg','data:image/svg+xml;base64,AAAA','data:image/jpeg;base64,'+'A'.repeat(96000)])assert.equal(validProfilePhoto(value),false)});
