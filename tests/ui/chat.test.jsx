import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import Chat from '../../apps/web/app/Chat.jsx';
import { makeMessage } from '../../packages/core/index.js';
let failNext=false, latestMessage;
class FakeSocket {
 static all=[];
 constructor(url) { this.room=new URL(url).searchParams.get('room'); this.closed=false; FakeSocket.all.push(this); queueMicrotask(()=>this.onmessage?.({data:JSON.stringify({type:'joined',backendId:'component-test'})})); }
 close() { this.closed=true; }
}
beforeEach(()=>{
 FakeSocket.all=[];failNext=false;latestMessage=null;vi.stubGlobal('WebSocket',FakeSocket);
 vi.stubGlobal('fetch',vi.fn(async(url,options={})=>{
  if(String(url).includes('/catch-up')) return {ok:true,json:async()=>({room:'general',model:'test-only',latencyMs:10,retrieval:{selectedCount:1,omittedCount:0},sources:[latestMessage],summary:{highlights:[{author:latestMessage.author,text:latestMessage.text,sourceIds:[latestMessage.id]}],decisions:[],actions:[],questions:[]},notice:'Exact source excerpts.'})};
  if(options.method==='POST' && String(url).includes('/messages')) {
   if(failNext){failNext=false;return {ok:false,json:async()=>({error:'Try again'})};}
   const message=makeMessage({...JSON.parse(options.body),room:String(url).split('/')[3]});
   latestMessage=message;
   for(const ws of FakeSocket.all)if(!ws.closed && ws.room===message.room)ws.onmessage?.({data:JSON.stringify({type:'message',message})});
   return {ok:true,json:async()=>({message})};
  }
  return {ok:true,json:async()=>({messages:[]})};
 }));
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
async function ready(){render(<Chat/>);await screen.findByText(/Connected · component-test/);}
test('merges live and HTTP copies into one visible message',async()=>{
 await ready();fireEvent.change(screen.getByLabelText('Message #general'),{target:{value:'A useful message'}});fireEvent.click(screen.getByRole('button',{name:'Send message'}));
 await waitFor(()=>expect(screen.getAllByText('A useful message')).toHaveLength(1));expect(screen.getByLabelText('Message #general')).toHaveValue('');
});
test('failed sends retain the draft and show an actionable error',async()=>{
 await ready();failNext=true;fireEvent.change(screen.getByLabelText('Message #general'),{target:{value:'Do not lose this'}});fireEvent.click(screen.getByRole('button',{name:'Send message'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('Try again');expect(screen.getByLabelText('Message #general')).toHaveValue('Do not lose this');
});
test('changing rooms clears a draft and closes the old subscription',async()=>{
 await ready();fireEvent.change(screen.getByLabelText('Message #general'),{target:{value:'Only for general'}});fireEvent.change(screen.getByLabelText('Room'),{target:{value:'engineering'}});
 await screen.findByLabelText('Message #engineering');expect(screen.getByLabelText('Message #engineering')).toHaveValue('');expect(FakeSocket.all.filter(ws=>!ws.closed)).toHaveLength(1);expect(FakeSocket.all[0].closed).toBe(true);
});
test('unmount closes the WebSocket and prevents a reconnect',async()=>{await ready();cleanup();expect(FakeSocket.all.every(ws=>ws.closed)).toBe(true);});

test('catch-up renders citations and is cleared when changing rooms',async()=>{await ready();fireEvent.change(screen.getByLabelText('Message #general'),{target:{value:'A source message'}});fireEvent.click(screen.getByRole('button',{name:'Send message'}));await screen.findByText('A source message');fireEvent.click(screen.getByRole('button',{name:'Catch me up'}));const summary=await screen.findByRole('region',{name:'Room catch-up'});expect(summary.querySelector('a')).toHaveAttribute('href',`#message-${latestMessage.id}`);fireEvent.change(screen.getByLabelText('Room'),{target:{value:'engineering'}});expect(screen.queryByRole('region',{name:'Room catch-up'})).not.toBeInTheDocument();});
