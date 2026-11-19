"use client";
import { useEffect, useState, useRef } from 'react';
import { mergeMessages } from '@workshop/core';
import { Sparkles, Layers, Users } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import { NativeSelect, NativeSelectOption } from '../components/ui/native-select';
import { Shell, Lesson, Person, Connection, Messages, Composer } from './WorkshopUI';
import { stage } from './stage';
export default function Chat() {
  const [room, setRoom] = useState('general');
  const [author, setAuthor] = useState('Learner');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('Connecting…');
  const [sending, setSending] = useState(false);
  const [jobNotice, setJobNotice] = useState('');
  const [summary, setSummary] = useState(null);
  const [summarizing, setSummarizing] = useState(false);
  const summaryAbort = useRef(null);
  useEffect(()=>{ const initial=new URLSearchParams(location.search).get('room');if(['general','engineering','random','workshop-demo'].includes(initial))setRoom(initial); },[]);
  async function catchUp() {
    summaryAbort.current?.abort();const controller=new AbortController();summaryAbort.current=controller;
    setSummarizing(true);setError('');setSummary(null);
    try { const response=await fetch(`/api/rooms/${room}/catch-up`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({limit:20}),signal:controller.signal});const data=await response.json();if(!response.ok)throw new Error(data.error);if(!controller.signal.aborted)setSummary(data); }
    catch(error) {if(!controller.signal.aborted)setError(error.message);}
    finally {if(!controller.signal.aborted)setSummarizing(false);}
  }
  useEffect(() => {
    let stopped = false, socket, retry;
    const abort = new AbortController();
    summaryAbort.current?.abort();setSummary(null);setSummarizing(false);
    setMessages([]); setDraft(''); setError(''); setStatus('Connecting…');
    function connect() {
      const directPort = new URLSearchParams(location.search).get('backend');
      const url = directPort && ['4101','4102'].includes(directPort)
        ? new URL(`ws://127.0.0.1:${directPort}/ws`)
        : new URL(['3100','3200'].includes(location.port) ? `ws://${location.hostname}:4101/ws` : `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/ws`);
      url.searchParams.set('room', room);
      socket = new WebSocket(url);
      socket.onmessage = async event => {
        if (stopped) return;
        const data = JSON.parse(event.data);
        if (data.type === 'joined') {
          setStatus(`Connected · ${data.backendId}`);
          // Subscribe first, then fetch history and deduplicate the overlap.
          try { const response = await fetch(`/api/rooms/${room}/messages`, {signal:abort.signal}); const history = await response.json(); if (!response.ok) throw new Error(history.error); if (!stopped) setMessages(current => mergeMessages(current, history.messages)); }
          catch (error) { if (!stopped) setError(error.message); }
        }
        if (data.type === 'message' && data.message.room === room) setMessages(current => mergeMessages(current, [data.message]));
      };
      socket.onerror = () => { if (!stopped) setStatus('Connection interrupted'); };
      socket.onclose = () => { if (!stopped) { setStatus('Reconnecting…'); retry = setTimeout(connect, 1500); } };
    }
    connect();
    return () => { stopped = true; summaryAbort.current?.abort(); abort.abort(); clearTimeout(retry); socket?.close(); };
  }, [room]);
  async function send(event) {
    event.preventDefault(); if (sending) return; setSending(true); setError('');
    try { const response = await fetch(`/api/rooms/${room}/messages`, {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({author,text:draft})}); const data = await response.json(); if (!response.ok) throw new Error(data.error); setMessages(current => mergeMessages(current,[data.message])); setDraft(''); }
    catch (error) { setError(error.message); } finally { setSending(false); }
  }
  async function queueJob() {
    try { const response=await fetch('/api/jobs',{method:'POST'}); if(!response.ok) throw new Error('Job queue unavailable'); const {job}=await response.json(); setJobNotice(`Queued ${job.id.slice(0,8)}. Inspect /api/jobs/results or worker logs.`); } catch(error) {setError(error.message);}
  }
  return <Shell><div className="grid items-start gap-5 md:grid-cols-[250px_minmax(0,1fr)]"><aside className="space-y-4">
    <Card className="gap-5 p-5 shadow-none"><div className="flex items-center gap-3"><Person name={author||'You'}/><div><h2 className="text-sm font-semibold">Your workspace</h2><p className="text-xs text-muted-foreground">Everyone is welcome here</p></div></div>
      <div className="space-y-2"><Label htmlFor="author">Your name</Label><Input id="author" value={author} onChange={e=>setAuthor(e.target.value)} maxLength={40}/></div>
      <div className="space-y-2"><Label htmlFor="room">Room</Label><NativeSelect id="room" className="w-full" value={room} disabled={sending} onChange={e=>{summaryAbort.current?.abort();setSummary(null);setRoom(e.target.value);}}>{['general','engineering','random',...(stage.ai?['workshop-demo']:[])].map(name=><NativeSelectOption key={name}>{name}</NativeSelectOption>)}</NativeSelect></div><Separator/><Connection status={status}/>
    </Card>
    <Lesson><p>{stage.persistence?'Follow a message from browser to broker to database.':'Open three tabs with different names. Follow one message to every subscriber.'}</p><p className="mt-2">The same chat, one new idea.</p></Lesson>
    {(stage.ai||stage.jobs)&&<Card className="gap-4 p-5 shadow-none"><h2 className="text-sm font-semibold">Explore the lab</h2>{stage.ai&&<div className="space-y-2"><Button variant="secondary" className="w-full justify-start" type="button" onClick={catchUp} disabled={summarizing||!messages.length}><Sparkles className="size-4"/>{summarizing?'Summarizing locally…':'Catch me up'}</Button><p className="text-xs leading-5 text-muted-foreground">20 recent messages, your local model, exact source citations.</p></div>}{stage.jobs&&<div className="space-y-2"><Button variant="outline" className="w-full justify-start" type="button" onClick={queueJob}><Layers className="size-4"/>Queue a demo job</Button><p className="text-xs leading-5 text-muted-foreground">{jobNotice||'A separate queue. Two workers compete for each job.'}</p></div>}</Card>}
  </aside><Card role="region" aria-label="Chat conversation" className="min-w-0 gap-0 overflow-hidden py-0 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-5 sm:px-7"><div><h2 className="text-lg font-semibold">#{room}</h2><p className="mt-1 text-xs text-muted-foreground">A place to build, ask and learn together</p></div><Badge variant="secondary"><Users className="mr-1 size-3"/>Group conversation</Badge></div>
  {summary?.room===room&&<section aria-label="Room catch-up" className="m-5 space-y-4 rounded-xl border bg-secondary/50 p-5"><div className="flex items-center gap-2"><Sparkles className="size-4 text-primary"/><h3 className="text-sm font-semibold">Room catch-up</h3></div><p className="text-xs text-muted-foreground">{summary.model||'No model needed'} · {summary.retrieval.selectedCount} selected messages · {(summary.latencyMs/1000).toFixed(1)}s</p>{Object.entries(summary.summary).map(([section,items])=>items.length>0&&<div key={section}><h4 className="mb-2 text-xs font-semibold uppercase tracking-wider">{section}</h4><ul className="space-y-2 text-sm leading-6">{items.map((item,index)=><li key={index}><strong>{item.author}: </strong>{item.text} {item.sourceIds.map(id=><a key={id} className="font-semibold text-primary underline" href={`#message-${id}`} title={summary.sources.find(source=>source.id===id)?.text}>[{summary.sources.findIndex(source=>source.id===id)+1}]</a>)}</li>)}</ul></div>)}<details className="text-xs leading-6"><summary className="cursor-pointer font-medium">Show source excerpts</summary>{summary.sources.filter(source=>Object.values(summary.summary).flat().some(item=>item.sourceIds.includes(source.id))).map(source=><article className="mt-2" key={source.id}><strong>{source.author}</strong><p>{source.text}</p></article>)}</details><p className="text-xs leading-5 text-muted-foreground">{summary.notice}</p>{summary.retrieval.omittedCount>0&&<p className="text-xs">{summary.retrieval.omittedCount} messages were outside this selection.</p>}</section>}
  <Messages messages={messages} author={author}/><Composer room={room} draft={draft} setDraft={setDraft} sending={sending} connected={status.startsWith('Connected')} send={send} error={error}/>
  </Card></div></Shell>;
}
