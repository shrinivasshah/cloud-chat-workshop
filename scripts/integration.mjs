import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
const A=process.env.BACKEND_A || 'http://127.0.0.1:4101';
const B=process.env.BACKEND_B || 'http://127.0.0.1:4102';
const room=`test-${Date.now()}`;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function joined(base, room) {
 const messages=[]; const socket=new WebSocket(`${base.replace('http','ws')}/ws?room=${room}`);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('join timeout')),10000);socket.on('error',reject);socket.on('message',raw=>{const data=JSON.parse(raw);if(data.type==='joined'){clearTimeout(timer);resolve();}if(data.type==='message')messages.push(data.message);});});
 return {socket,messages};
}
const clients=[];
try {
 const a=await joined(A,room),b=await joined(B,room),other=await joined(B,`${room}-other`);clients.push(a,b,other);
 const response=await fetch(`${A}/api/rooms/${room}/messages`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({author:'Integration',text:'Across backend processes'})});assert.equal(response.status,201);const {message}=await response.json();
 for(let i=0;i<50 && (!a.messages.length||!b.messages.length);i++)await delay(100);
 assert.equal(a.messages.filter(m=>m.id===message.id).length,1);assert.equal(b.messages.filter(m=>m.id===message.id).length,1);assert.equal(other.messages.length,0);
 console.log('PASS: A → RabbitMQ → A + B, once each; isolated room receives nothing');
 const jobIds=[];for(let i=0;i<8;i++){const r=await fetch(`${A}/api/jobs`,{method:'POST'});assert.equal(r.status,202);jobIds.push((await r.json()).job.id);}
 let results=[];for(let i=0;i<100;i++){results=(await(await fetch(`${B}/api/jobs/results`)).json()).results.filter(r=>jobIds.includes(r.jobId));if(results.length===8)break;await delay(100);}
 assert.equal(results.length,8);assert.equal(new Set(results.map(r=>r.jobId)).size,8);assert.equal(new Set(results.map(r=>r.workerId)).size,2);
 console.log('PASS: eight shared-queue jobs completed across two competing workers');
 const invalid=await fetch(`${A}/api/rooms/${room}/messages`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({author:'x',text:''})});assert.equal(invalid.status,400);
} finally { for(const client of clients)client.socket.close(); }
