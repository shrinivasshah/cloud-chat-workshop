import { test, expect } from '@playwright/test';
test('cross-backend chat, reload history, rooms and escaping',async({browser})=>{
 const context=await browser.newContext({baseURL:process.env.BASE_URL || 'http://127.0.0.1:8088'});const a=await context.newPage(),b=await context.newPage();
 await a.goto('/?backend=4101');await b.goto('/?backend=4102');
 await expect(a.getByRole('status')).toContainText('Connected');await expect(b.getByRole('status')).toContainText('Connected');
 await a.getByLabel('Your name').fill('Playwright Ada');
 const text=`E2E-${Date.now()} <img src=x onerror=alert(1)>`;
 await a.getByLabel('Message #general').fill(text);await a.getByRole('button',{name:'Send message'}).click();
 await expect(a.getByText(text,{exact:true})).toHaveCount(1);await expect(b.getByText(text,{exact:true})).toHaveCount(1);await expect(a.locator('.messages img')).toHaveCount(0);
 await b.reload();await expect(b.getByText(text,{exact:true})).toBeVisible();
 await b.getByRole('combobox',{name:'Room',exact:true}).selectOption('engineering');await expect(b.getByRole('heading',{name:'#engineering',exact:true})).toBeVisible();await expect(b.getByRole('status')).toContainText('Connected');
 const privateRoomText=`Engineering-only-${Date.now()}`;await b.getByLabel('Message #engineering').fill(privateRoomText);await b.getByRole('button',{name:'Send message'}).click();await expect(b.getByText(privateRoomText,{exact:true})).toBeVisible();await expect(a.getByText(privateRoomText,{exact:true})).toHaveCount(0);
 await context.close();
});
test('a failed request preserves the draft and retry succeeds',async({page})=>{
 await page.goto('/');await expect(page.getByRole('status')).toContainText('Connected');const text=`Retry-${Date.now()}`;
 await page.route('**/api/rooms/general/messages',route=>route.request().method()==='POST'?route.abort():route.continue(),{times:1});
 await page.getByLabel('Message #general').fill(text);await page.getByRole('button',{name:'Send message'}).click();await expect(page.getByRole('region',{name:'Chat conversation'}).getByRole('alert')).toBeVisible();await expect(page.getByLabel('Message #general')).toHaveValue(text);
 await page.getByRole('button',{name:'Send message'}).click();await expect(page.getByText(text,{exact:true})).toHaveCount(1);
});
test('mobile layout stays within the viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.getByRole('status')).toContainText('Connected');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await expect(page.getByRole('button',{name:'Send message'})).toBeVisible();
});

test('local catch-up shows real cited excerpts',async({page})=>{
 test.skip(!process.env.RUN_LOCAL_MODEL,'Run with RUN_LOCAL_MODEL=1 after starting the local model.');
 test.setTimeout(90000);
 const room='workshop-demo';
 const history=await page.request.get('/api/rooms/'+room+'/messages');
 expect(history.status()).toBe(200);
 const {messages}=await history.json();
 if (!messages.length) for (const data of [
  {author:'Mira',text:'Decision: the workshop demo is on Friday.'},
  {author:'Ada',text:'I will write the rollback checklist before Thursday.'},
 ]) {
  const response=await page.request.post('/api/rooms/'+room+'/messages',{data});
  expect(response.status()).toBe(201);
 }
 await page.goto('/?room='+room);
 await expect(page.getByRole('heading',{name:'#'+room,exact:true})).toBeVisible();
 await expect(page.getByRole('status')).toContainText('Connected');
 await page.getByRole('button',{name:'Catch me up'}).click();
 const summary=page.getByRole('region',{name:'Room catch-up'});
 await expect(summary).toBeVisible({timeout:70000});
 await expect(summary).toContainText('qwen2.5:1.5b');
 const citation=summary.locator('a[href^="#message-"]').first();
 await expect(citation).toBeVisible();
 await citation.click();
 expect(new URL(page.url()).hash).toMatch(/^#message-/);
 await page.screenshot({path:'.local/workshop-final.png',fullPage:true});
});
