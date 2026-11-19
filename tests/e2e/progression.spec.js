import { test, expect } from '@playwright/test';
const mode=process.env.WORKSHOP_SIMPLE;
test('two-person server admits Ada and Ben, rejects third seat, and reconnects',async({browser})=>{
 test.skip(mode!=='pair','Run on v2/01-two-person with WORKSHOP_SIMPLE=pair.');
 const contexts=await Promise.all([browser.newContext(),browser.newContext(),browser.newContext()]);
 const [a,b,c]=await Promise.all(contexts.map(ctx=>ctx.newPage()));
 const url=process.env.BASE_URL||'http://127.0.0.1:3200';
 await a.goto(url);await a.getByRole('button',{name:'Join as Ada'}).click();await expect(a.getByRole('status')).toContainText('Connected');
 await b.goto(url);await b.getByRole('button',{name:'Join as Ben'}).click();await expect(b.getByRole('status')).toContainText('Connected');await expect(a.getByText('Two seats · 2/2 online')).toBeVisible();
 const text=`Ada says hello ${Date.now()}`;await a.getByLabel('Message #general').fill(text);await a.getByRole('button',{name:'Send message'}).click();await expect(b.getByText(text,{exact:true})).toHaveCount(1);
 const reply=`Hello back from Ben ${Date.now()}`;await b.getByLabel('Message #general').fill(reply);await b.getByRole('button',{name:'Send message'}).click();await expect(a.getByText(reply,{exact:true})).toBeVisible();
 await c.goto(url);await c.getByRole('button',{name:'Join as Ada'}).click();await expect(c.getByRole('region',{name:'Chat conversation'}).getByRole('alert')).toContainText('already connected');await expect(c.getByRole('button',{name:'Send message'})).toBeDisabled();
 await a.screenshot({path:'.local/v2-two-person.png',fullPage:true});
 await a.close();await expect(b.getByText('Two seats · 1/2 online')).toBeVisible();await c.getByRole('button',{name:'Retry connection'}).click();await expect(c.getByRole('status')).toContainText('Connected');await expect(c.getByText(text,{exact:true})).toBeVisible();
 await c.setViewportSize({width:390,height:844});expect(await c.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await Promise.all(contexts.map(ctx=>ctx.close()));
});
test('later checkpoint supports three real independent participants',async({browser})=>{
 test.skip(mode!=='group','Run on v2/02-group-chat with WORKSHOP_SIMPLE=group.');
 const contexts=await Promise.all([browser.newContext(),browser.newContext(),browser.newContext()]);const pages=await Promise.all(contexts.map(ctx=>ctx.newPage()));
 for(const [i,page] of pages.entries()){await page.goto(process.env.BASE_URL||'http://127.0.0.1:3200');await page.getByLabel('Your name').fill(['Ada','Ben','Charlie'][i]);await page.getByRole('button',{name:'Join chat'}).click();await expect(page.getByRole('status')).toContainText('Connected');}
 for(const [i,page] of pages.entries()){const text=`Person ${i+1} ${Date.now()}`;await page.getByLabel('Message #general').fill(text);await page.getByRole('button',{name:'Send message'}).click();for(const peer of pages)await expect(peer.getByText(text,{exact:true})).toHaveCount(1);}
 await expect(pages[0].getByText('In this room · 3 online')).toBeVisible();await pages[0].screenshot({path:'.local/v2-three-person.png',fullPage:true});await Promise.all(contexts.map(ctx=>ctx.close()));
});
test('full workshop delivers three-person traffic across backend replicas',async({browser})=>{
 test.skip(Boolean(mode),'Run against the final full stack.');
 const contexts=await Promise.all([browser.newContext(),browser.newContext(),browser.newContext()]);const pages=await Promise.all(contexts.map(ctx=>ctx.newPage()));
 const url=process.env.BASE_URL||'http://127.0.0.1:8088';
 for(const [i,page] of pages.entries()){await page.goto(`${url}/?backend=${i===1?'4102':'4101'}`);await expect(page.getByRole('status')).toContainText('Connected');await page.getByLabel('Your name').fill(['Ada','Ben','Charlie'][i]);}
 for(const [i,page] of pages.entries()){const text=`Group ${i+1} ${Date.now()}`;await page.getByLabel('Message #general').fill(text);await page.getByRole('button',{name:'Send message'}).click();for(const peer of pages)await expect(peer.getByText(text,{exact:true})).toHaveCount(1);}
 await Promise.all(contexts.map(ctx=>ctx.close()));
});
