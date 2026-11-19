import { spawn, execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { common, assertLocal, kubectl } from './kube.mjs';
assertLocal();
const pods=JSON.parse(kubectl(['get','pods','-l','app=backend','-o','json'])).items.filter(p=>p.status.phase==='Running' && !p.metadata.deletionTimestamp && p.status.conditions?.some(c=>c.type==='Ready' && c.status==='True'));
assert.ok(pods.length>=2,'Need two backend pods');
const forwards=[];
async function forward(target,local,remote) {
 const child=spawn('kubectl',[...common,'port-forward','--address','127.0.0.1',target,`${local}:${remote}`],{stdio:'ignore'});forwards.push(child);
 for(let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${local}/api/health`);if(r.ok)return;}catch{}await new Promise(r=>setTimeout(r,250));}throw new Error('Port-forward did not become ready');
}
try {
 await forward(`pod/${pods[0].metadata.name}`,4201,4100);await forward(`pod/${pods[1].metadata.name}`,4202,4100);
 execFileSync('node',['scripts/integration.mjs'],{stdio:'inherit',env:{...process.env,BACKEND_A:'http://127.0.0.1:4201',BACKEND_B:'http://127.0.0.1:4202'}});
 await forward('service/proxy',8089,8080);
 assert.ok((await(await fetch('http://127.0.0.1:8089')).text()).includes('Cloud Chat Workshop'));
 execFileSync('node',['scripts/integration.mjs'],{stdio:'inherit',env:{...process.env,BACKEND_A:'http://127.0.0.1:8089',BACKEND_B:'http://127.0.0.1:8089'}});
 const room=`kube-persist-${Date.now()}`;const {message}=await(await fetch(`http://127.0.0.1:8089/api/rooms/${room}/messages`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({author:'Kubernetes test',text:'PVC survives a Postgres pod replacement.'})})).json();
 kubectl(['rollout','restart','deployment/postgres'],{stdio:'inherit'});kubectl(['rollout','status','deployment/postgres','--timeout=120s'],{stdio:'inherit'});
 let found=false;for(let i=0;i<60;i++){try{const data=await(await fetch(`http://127.0.0.1:8089/api/rooms/${room}/messages`)).json();if(data.messages?.some(m=>m.id===message.id)){found=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}assert.ok(found,'PVC history missing after Postgres pod replacement');
 console.log('PASS: local Kubernetes cross-pod delivery, NGINX Upgrade, competing workers and PVC history after Postgres pod replacement');
} finally { for(const child of forwards) child.kill('SIGTERM'); }
