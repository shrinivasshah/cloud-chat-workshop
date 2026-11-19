import { InputError } from '@workshop/core';
export const sections = ['highlights','decisions','actions','questions'];
export function selectSources(messages, options={}) {
  const limit=options.limit ?? 20;
  if(!Number.isInteger(limit)||limit<1||limit>40) throw new InputError('Limit must be an integer from 1 to 40.');
  if(options.after!==undefined && (typeof options.after!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(options.after)||!Number.isFinite(Date.parse(options.after)))) throw new InputError('After must be an ISO date/time.');
  const eligible=messages.filter(message=>!options.after||Date.parse(message.createdAt)>Date.parse(options.after));
  let selected=[];
  for(const message of [...eligible].reverse()) {
    if(selected.length>=limit) break;
    const candidate=[message,...selected];
    if(new TextEncoder().encode(JSON.stringify(candidate)).length>6000) break;
    selected=candidate;
  }
  return {sources:selected.map((message,index)=>({...message,ref:`S${index+1}`})),retrieval:{snapshotCount:messages.length,eligibleCount:eligible.length,selectedCount:selected.length,omittedCount:eligible.length-selected.length,maxJsonBytes:6000,scope:'newest 100 room messages, then bounded recent selection'}};
}
export function summarySchema(refs) {
 return {type:'object',additionalProperties:false,required:['selectedRefs'],properties:{selectedRefs:{type:'array',minItems:1,maxItems:8,uniqueItems:true,items:{type:'string',enum:refs}}}};
}
export function classifySource(text) {
 if(/^Open question\s*:|\?$/i.test(text)) return 'questions';
 if(/^Decision\s*:/i.test(text)) return 'decisions';
 if(/^(?:Action|Todo)\s*:|^(?:I|We)(?:\s+will|'ll)\b/i.test(text)) return 'actions';
 return 'highlights';
}
export function validateSummary(raw,sources) {
 const allowed=new Map(sources.map(source=>[source.ref,source]));
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(key=>key!=='selectedRefs')||!Array.isArray(raw.selectedRefs)||raw.selectedRefs.length<1||raw.selectedRefs.length>8||new Set(raw.selectedRefs).size!==raw.selectedRefs.length||raw.selectedRefs.some(ref=>!allowed.has(ref))) throw new Error('Invalid or out-of-scope citation.');
 const result=Object.fromEntries(sections.map(section=>[section,[]]));
 // The model selects sources; the server renders exact quotes and conservative categories.
 // This prevents a model paraphrase from inventing an owner, commitment or date.
 const selected=new Set([...raw.selectedRefs,...sources.filter(source=>classifySource(source.text)!=='highlights').map(source=>source.ref)]);
 for(const source of sources.filter(source=>selected.has(source.ref))) {
  const text=source.text;
  const category=classifySource(text);
  result[category].push({author:source.author,text,sourceIds:[source.id]});
 }
 return result;
}
