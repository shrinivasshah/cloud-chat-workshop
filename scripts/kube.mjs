import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
export const kubeconfig=fileURLToPath(new URL('../.local/kubeconfig',import.meta.url));
export const context='kind-cloud-chat-workshop';
export const namespace='cloud-chat-workshop';
export const common=['--kubeconfig',kubeconfig,'--context',context,'--namespace',namespace];
export function kubectl(args,options={}) { return execFileSync('kubectl',[...common,...args],{encoding:'utf8',...options}); }
export function assertLocal() {
 const server=kubectl(['config','view','--minify','-o','jsonpath={.clusters[0].cluster.server}']).trim();
 if(!/^https:\/\/127\.0\.0\.1:\d+$/.test(server)) throw new Error('Refusing non-loopback Kubernetes endpoint');
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
 assertLocal();
 const chart='infrastructure/helm/cloud-chat';
 execFileSync('helm',['lint',chart],{stdio:'inherit'});
 const rendered=execFileSync('helm',['template','cloud-chat',chart,'--namespace',namespace],{encoding:'utf8'});
 const renderedPath=fileURLToPath(new URL('../.local/rendered.yaml',import.meta.url));
 mkdirSync(fileURLToPath(new URL('../.local/',import.meta.url)),{recursive:true});writeFileSync(renderedPath,rendered);
 execFileSync('kind',['load','docker-image','cloud-chat-api:local','cloud-chat-web:local','--name','cloud-chat-workshop'],{stdio:'inherit',env:{...process.env,KIND_EXPERIMENTAL_PROVIDER:'docker'}});
 execFileSync('helm',['upgrade','--install','cloud-chat',chart,'--namespace',namespace,'--create-namespace','--kubeconfig',kubeconfig,'--kube-context',context,'--wait','--timeout','5m'],{stdio:'inherit'});
 // The images keep a local teaching tag; restart explicitly after loading a rebuilt image.
 kubectl(['rollout','restart','deployment/backend','deployment/worker','deployment/web','deployment/proxy'],{stdio:'inherit'});
 for(const name of ['backend','worker','web','proxy']) kubectl(['rollout','status',`deployment/${name}`,'--timeout=180s'],{stdio:'inherit'});
 kubectl(['apply','--dry-run=server','-f',renderedPath],{stdio:'inherit'});
 console.log('Local deployment ready. Preview: kubectl '+common.join(' ')+' port-forward --address 127.0.0.1 service/proxy 8089:8080');
}
