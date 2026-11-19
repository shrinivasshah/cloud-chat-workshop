import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const A='http://127.0.0.1:4101',B='http://127.0.0.1:4102';
const room=`persist-${Date.now()}`;
const response=await fetch(`${A}/api/rooms/${room}/messages`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({author:'Persistence test',text:'This must survive database container recreation.'})});assert.equal(response.status,201);const {message}=await response.json();
execFileSync('docker',['--context',process.env.DOCKER_CONTEXT || 'colima','compose','up','-d','--force-recreate','--no-deps','postgres'],{stdio:'inherit'});
execFileSync('docker',['--context',process.env.DOCKER_CONTEXT || 'colima','compose','restart','backend-a','backend-b'],{stdio:'inherit'});
for (const base of [A,B]) {
 let healthy=false;for(let i=0;i<120;i++){try{if((await fetch(`${base}/api/health`)).ok){healthy=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}assert.ok(healthy,'backend did not recover');
 const history=await(await fetch(`${base}/api/rooms/${room}/messages`)).json();assert.ok(history.messages.some(item=>item.id===message.id && item.text===message.text));
}
console.log('PASS: same message ID and text survive PostgreSQL container recreation and both backend restarts; named volume retained');
