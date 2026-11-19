"use client";
import { useEffect, useState, useRef } from 'react';
import { mergeMessages } from '@workshop/core';
import { Users, ArrowRight, LogOut } from 'lucide-react';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import { Shell, Lesson, Person, Connection, Messages, Composer } from './WorkshopUI';
import { stage } from './stage';
export default function SimpleChat() {
 const [person,setPerson]=useState(''),[name,setName]=useState(''),[attempt,setAttempt]=useState(0),[status,setStatus]=useState('Choose your seat'),[participants,setParticipants]=useState([]),[messages,setMessages]=useState([]),[draft,setDraft]=useState(''),[sending,setSending]=useState(false),[error,setError]=useState('');
 const socket=useRef(null),pending=useRef(null);
 useEffect(()=>{const initial=new URLSearchParams(location.search).get('person');if(initial&&(stage.pair?['Ada','Ben'].includes(initial):initial.length<=40))setPerson(initial);},[]);
 useEffect(()=>{
  if(!person)return;
  let closed=false;
  setStatus('Connecting…');setError('');setMessages([]);setParticipants([]);setSending(false);
  const ws=new WebSocket(`ws://${location.hostname}:4201/ws?person=${encodeURIComponent(person)}`);socket.current=ws;
  ws.onmessage=e=>{
   if(closed)return;let data;try{data=JSON.parse(e.data);}catch{return;}
   if(data.type==='joined'){setStatus('Connected · one local server');setMessages(data.messages);}
   if(data.type==='presence')setParticipants(data.participants);
   if(data.type==='message')setMessages(current=>mergeMessages(current,[data.message]));
   if(data.type==='sent'&&data.requestId===pending.current){pending.current=null;setSending(false);setDraft('');}
   if(data.type==='error'){setError(data.error);setSending(false);pending.current=null;}
   if(data.type==='rejected'){setError(data.error);setStatus('Seat unavailable');}
  };
  ws.onerror=()=>{if(!closed)setError('Cannot reach the local chat server. Check the terminal, then retry.');};
  ws.onclose=e=>{if(!closed){if(e.code!==4003)setStatus('Disconnected');setSending(false);pending.current=null;}};
  return()=>{closed=true;ws.close();socket.current=null;};
 },[person,attempt]);
 function send(e){e.preventDefault();if(sending||socket.current?.readyState!==WebSocket.OPEN)return;setError('');setSending(true);pending.current=crypto.randomUUID();try{socket.current.send(JSON.stringify({type:'message',text:draft,requestId:pending.current}));}catch{setError('Connection interrupted. Reconnect and retry your draft.');setSending(false);}}
 function leave(){setPerson('');setStatus('Choose your seat');setError('');setMessages([]);setParticipants([]);setDraft('');}
 return <Shell><div className="grid items-start gap-5 md:grid-cols-[250px_minmax(0,1fr)]"><aside className="space-y-4"><Card className="gap-4 p-5 shadow-none"><div><h2 className="text-sm font-semibold">{stage.pair?'Just Ada & Ben':'Bring your team'}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">{stage.pair?'One seat per person. Two active connections, enforced by the server.':'Three people, one room. One server still does all the work.'}</p></div>
  {!person?<div className="space-y-3">{stage.pair?['Ada','Ben'].map(p=><Button key={p} variant="outline" className="h-12 w-full justify-start" onClick={()=>setPerson(p)}><Person name={p} small/>Join as {p}<ArrowRight className="ml-auto size-3"/></Button>):<form onSubmit={e=>{e.preventDefault();if(name.trim())setPerson(name.trim());}} className="space-y-3"><Label htmlFor="name">Your name</Label><Input id="name" value={name} onChange={e=>setName(e.target.value)} maxLength={40} placeholder="e.g. Charlie"/><Button className="w-full" disabled={!name.trim()}>Join chat</Button></form>}</div>:<><div className="flex items-center gap-2"><Person name={person}/><strong className="text-sm">{person}</strong><Badge variant="secondary" className="ml-auto">You</Badge></div><Connection status={status}/><Button variant="outline" onClick={leave}><LogOut className="size-3"/>Change person</Button>{!status.startsWith('Connected')&&status!=='Connecting…'&&<Button onClick={()=>setAttempt(n=>n+1)}>Retry connection</Button>}</>}
  <Separator/><div className="space-y-2"><p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{stage.pair?'Two seats':'In this room'} · {participants.length}{stage.pair?'/2':''} online</p>{(stage.pair?['Ada','Ben']:participants).map(p=><div key={p} className="flex items-center gap-2 text-sm"><span className={`size-1.5 rounded-full ${participants.includes(p)?'bg-emerald-600':'bg-slate-300'}`}/>{p}<span className="ml-auto text-xs text-muted-foreground">{participants.includes(p)?'Online':'Not connected'}</span></div>)}</div>
 </Card><Lesson><p>{stage.pair?'Choose Ada here, then open a second tab and choose Ben. Send a message in both directions.':'Open three independent tabs. Join with three different names and send messages in all directions.'}</p><p className="mt-2">No database. No broker. Just WebSockets.</p></Lesson></aside><Card role="region" aria-label="Chat conversation" className="min-w-0 gap-0 overflow-hidden py-0 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-5 sm:px-7"><div><h2 className="text-lg font-semibold">{stage.pair?'Ada & Ben':'#general'}</h2><p className="mt-1 text-xs text-muted-foreground">{stage.pair?'A two-person conversation':'A shared group conversation'}</p></div><Badge variant="secondary"><Users className="mr-1 size-3"/>{stage.pair?'2 people':'Group chat'}</Badge></div><Messages messages={messages} author={person}/><Composer room="general" draft={draft} setDraft={setDraft} sending={sending} connected={status.startsWith('Connected')} send={send} error={error}/></Card></div></Shell>;
}
