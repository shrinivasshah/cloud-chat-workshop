import test from 'node:test';
import assert from 'node:assert/strict';
const base=process.env.BACKEND_A || 'http://127.0.0.1:4101';
const path=`${base}/api/rooms/api-tests/messages`;
const send=body=>fetch(path,{method:'POST',headers:{'content-type':'application/json'},body});
test('rejects malformed JSON, non-object input, wrong types and NUL',async()=>{for(const body of ['{','null','[]',JSON.stringify({author:12,text:'hi'}),JSON.stringify({author:'A',text:'a\0b'})]){const r=await send(body);assert.equal(r.status,400);}});
test('body size is bounded by bytes with a 413 response',async()=>{const r=await send(JSON.stringify({author:'A',text:'x'.repeat(20000)}));assert.equal(r.status,413);});
test('preserves non-ASCII text through persistence',async()=>{const text='Hello नमस्कार 👋 こんにちは';const r=await send(JSON.stringify({author:'श्री',text}));assert.equal(r.status,201);assert.equal((await r.json()).message.text,text);});
test('rejects browser requests from an unrelated origin',async()=>{const r=await fetch(path,{headers:{origin:'https://unrelated.example'}});assert.equal(r.status,403);});
