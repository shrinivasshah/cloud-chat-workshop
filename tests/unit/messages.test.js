import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMessage, validateMessage, mergeMessages } from '../../packages/core/index.js';
test('validates and normalizes message input', () => { assert.deepEqual(validateMessage({room:'general', author:' Ada ', text:' hello '}), {room:'general', author:'Ada', text:'hello'}); });
test('rejects invalid room and empty or oversized messages', () => { for (const input of [{room:'../other',author:'A',text:'x'},{room:'general',author:'A',text:' '},{room:'general',author:'A',text:'x'.repeat(2001)}]) assert.throws(() => validateMessage(input)); });
test('creates unique IDs and merges duplicate history/live messages', () => { const message=makeMessage({room:'general',author:'Ada',text:'hi'}); assert.equal(mergeMessages([message],[message]).length,1); assert.notEqual(message.id,makeMessage(message).id); });

test('rejects non-string inputs and PostgreSQL-incompatible NUL', () => { for (const input of [null,[],{room:'general',author:12,text:'x'},{room:'general',author:'A',text:'a\0b'}]) assert.throws(()=>validateMessage(input)); });
