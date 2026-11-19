import { spawn } from 'node:child_process';
import { stage } from '../apps/web/app/stage.js';
const children=[];let stopping=false;
function stop(code=0){if(stopping)return;stopping=true;for(const child of children)child.kill('SIGTERM');setTimeout(()=>process.exit(code),1000).unref();}
for(const [cmd,args,env] of [
 [process.execPath,['apps/simple/server.js'],{CHAT_MODE:stage.pair?'pair':'group'}],
 [process.execPath,['node_modules/next/dist/bin/next',process.env.WORKSHOP_PRODUCTION?'start':'dev','apps/web','-p','3200','-H','127.0.0.1'],{API_URL:'http://127.0.0.1:4201'}]
]){const child=spawn(cmd,args,{stdio:'inherit',env:{...process.env,NEXT_TELEMETRY_DISABLED:'1',...env}});children.push(child);child.on('exit',code=>{if(!stopping)stop(code||0);});child.on('error',error=>{console.error(error.message);stop(1);});}
process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
