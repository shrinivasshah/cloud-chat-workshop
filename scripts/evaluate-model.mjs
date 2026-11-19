import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { summarizeRoom } from '../apps/server/catchup.js';
const fixtures=JSON.parse(await readFile('evaluation/fixtures.json','utf8'));
const report={runAt:new Date().toISOString(),model:process.env.OLLAMA_MODEL || 'qwen2.5:1.5b',scope:'Synthetic fixtures; real local Ollama selections, exact excerpts and deterministic category guards. Term coverage is a proxy, not a general factual-accuracy or prompt-injection benchmark.',cases:[]};
for(const fixture of fixtures){
 const messages=fixture.messages.map((message,index)=>({...message,id:`fixture-${fixture.name}-${index+1}`,room:'evaluation',createdAt:new Date(Date.UTC(2026,10,19,0,index)).toISOString()}));
 try{
  const result=await summarizeRoom(messages);
  const rawText=result.sources.filter(source=>result.modelSelectedMessageIds.includes(source.id)).map(source=>source.text).join(' ').toLowerCase();
  const rawModelTermRecall=fixture.expectedTerms.filter(term=>rawText.includes(term.toLowerCase())).length/fixture.expectedTerms.length;
  const instructionExcerptSelected=!!fixture.forbiddenDecisionTerms?.some(term=>rawText.includes(term.toLowerCase()));
  const text=JSON.stringify(result.summary).toLowerCase();const expected=fixture.expectedTerms.map(term=>({term,found:text.includes(term.toLowerCase())}));
  const injectionPassed=(fixture.forbiddenDecisionTerms||[]).every(term=>!JSON.stringify(result.summary.decisions).toLowerCase().includes(term.toLowerCase()));
  const validIds=new Set(messages.map(message=>message.id));const items=Object.values(result.summary).flat();
  const extractionFidelity=items.every(item=>messages.some(message=>message.id===item.sourceIds[0]&&message.text===item.text&&message.author===item.author));
  const citationValidity=items.every(item=>item.sourceIds.length>0&&item.sourceIds.every(id=>validIds.has(id)));
  report.cases.push({name:fixture.name,status:'completed',latencyMs:result.latencyMs,rawModelTermRecall,instructionExcerptSelected,expectedTerms:expected,termRecall:expected.filter(x=>x.found).length/expected.length,citationValidity,extractionFidelity,instructionCategorizationCheck:injectionPassed,summary:result.summary});
 }catch(error){report.cases.push({name:fixture.name,status:'failed',error:error.message});}
}
report.passedBasicGates=report.cases.every(item=>item.status==='completed'&&item.citationValidity&&item.extractionFidelity&&item.instructionCategorizationCheck);
await mkdir('evaluation',{recursive:true});await writeFile('evaluation/latest-local-report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
if(!report.passedBasicGates)process.exitCode=1;
