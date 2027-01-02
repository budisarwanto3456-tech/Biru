import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizedCaret} from '../app/mascot-gaze.ts';
test('gaze moves continuously with visible caret and scroll',()=>{
 assert.equal(normalizedCaret(0,0,200),-1);
 assert.equal(normalizedCaret(100,0,200),0);
 assert.equal(normalizedCaret(200,0,200),1);
 assert.equal(normalizedCaret(300,200,200),0);
});
test('gaze stays within safe range and rejects invalid measurements',()=>{
 assert.equal(normalizedCaret(-50,0,200),-1);
 assert.equal(normalizedCaret(900,0,200),1);
 assert.equal(normalizedCaret(100,0,0),0);
 assert.equal(normalizedCaret(NaN,0,200),0);
});
