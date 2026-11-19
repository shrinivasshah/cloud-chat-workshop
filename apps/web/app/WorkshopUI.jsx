"use client";
import { MessageSquare, ArrowUpRight, Send, Radio, ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Separator } from '../components/ui/separator';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Alert, AlertDescription } from '../components/ui/alert';
import { stage } from './stage';
export function Shell({children}) {
 return <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
  <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
   <div><div className="mb-4 flex items-center gap-2.5 text-xs font-semibold tracking-[.16em] uppercase"><span className="flex size-8 items-center justify-center rounded-lg bg-primary text-white"><MessageSquare className="size-4" aria-hidden="true"/></span> Build. Trace. Understand.</div><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Cloud Chat Workshop</h1><p className="mt-3 text-sm text-muted-foreground">{stage.pair?'Two people. One conversation. Start here.':'One conversation, more possibilities. Add a layer at a time.'}</p></div>
   <Badge variant="outline" className="mt-1 gap-2 bg-card px-3 py-1.5"><span className="size-1.5 rounded-full bg-emerald-600"/>Local learning lab</Badge>
  </header>
  {children}
  <footer className="mt-6 flex flex-wrap justify-between gap-3 text-xs leading-5 text-muted-foreground"><span className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true"/>Local demo only. No authentication. Keep ports private and use test data.</span><span>Built with Next.js + shadcn/ui</span></footer>
 </main>;
}
export function Lesson({children}) { return <Card className="gap-3 bg-secondary/50 p-5 shadow-none"><div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-muted-foreground"><span>Checkpoint {String(stage.number).padStart(2,'0')}</span><ArrowUpRight className="size-4" aria-hidden="true"/></div><h2 className="font-semibold">{stage.title}</h2><div className="text-sm leading-6 text-muted-foreground">{children}</div></Card>; }
export function Connection({status}) { return <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Radio aria-hidden="true" className={`size-3.5 shrink-0 ${status.startsWith('Connected')?'text-emerald-700':''}`}/>{status}</p>; }
export function Person({name,small=false}) { return <Avatar className={small?'size-7':'size-9'}><AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">{name.split(' ').map(part=>part[0]).join('').slice(0,2).toUpperCase()}</AvatarFallback></Avatar>; }
export function Messages({messages,author}) {
 return <div className="messages flex min-h-56 max-h-[430px] flex-1 flex-col gap-5 overflow-y-auto px-5 py-6 sm:px-7" aria-live="polite" aria-relevant="additions text" aria-label="Messages">
  {!messages.length&&<div className="m-auto max-w-xs py-12 text-center"><div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-secondary"><MessageSquare className="size-5 text-primary" aria-hidden="true"/></div><h3 className="text-base font-semibold">A conversation starts with hello.</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{stage.pair?'Join as Ada in one tab and Ben in another, then send your first message.':'Bring another person into this room and try a message.'}</p></div>}
  {messages.map(message=><article className={`message flex gap-3 rounded-lg p-2 ${message.author===author?'bg-secondary/50':''}`} key={message.id} id={`message-${message.id}`}><Person name={message.author} small/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline gap-2"><strong className="text-sm font-semibold">{message.author}</strong>{message.author===author&&<span className="text-[10px] uppercase tracking-wide text-muted-foreground">You</span>}<time className="text-[11px] text-muted-foreground">{new Date(message.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</time></div><p className="mt-1 whitespace-pre-wrap text-sm leading-6">{message.text}</p></div></article>)}
 </div>;
}
export function Composer({room,draft,setDraft,sending,connected,send,error}) {
 return <div className="mt-auto"><Separator/><form onSubmit={send} className="space-y-3 p-5 sm:p-7"><Label htmlFor="message" className="text-xs text-muted-foreground">Message #{room}</Label><Textarea id="message" disabled={sending} value={draft} onChange={e=>setDraft(e.target.value)} maxLength={2000} placeholder="Write something worth sharing…" className="min-h-20 resize-y bg-background/40"/><div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-muted-foreground">{stage.persistence?'History is saved in PostgreSQL.':'In-memory lab. Restarting the server clears history.'}</span><Button disabled={sending||!draft.trim()||!connected} type="submit"><Send className="size-4" aria-hidden="true"/>{sending?'Sending…':'Send message'}</Button></div></form>{error&&<Alert variant="destructive" className="mx-5 mb-5 w-auto"><AlertDescription>{error}</AlertDescription></Alert>}</div>;
}
