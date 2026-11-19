import pg from 'pg';
import { readFile } from 'node:fs/promises';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL || 'postgres://workshop:workshop-local@127.0.0.1:5439/workshop', max: 5, connectionTimeoutMillis: 3000 });
pool.on('error', error => console.error('Idle PostgreSQL connection:', error.message));
export const storageMode = 'PostgreSQL + transactional outbox';
export async function initializeStore() {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  for (let attempt = 0; ; attempt++) {
    let client;
    try {
      client = await pool.connect(); await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(4433100)');
      await client.query(schema); await client.query('COMMIT'); return;
    } catch (error) { if (client) await client.query('ROLLBACK').catch(() => {}); if (attempt >= 29) throw error; await new Promise(resolve => setTimeout(resolve,1000)); }
    finally { client?.release(); }
  }
}
export async function checkStorage() { await pool.query('SELECT 1'); }
export async function saveMessage(message) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('INSERT INTO messages (id,room,author,text,created_at) VALUES ($1,$2,$3,$4,$5)', [message.id,message.room,message.author,message.text,message.createdAt]);
    await client.query('INSERT INTO outbox (id,event) VALUES ($1,$2)', [message.id,JSON.stringify({type:'message',message})]);
    await client.query('COMMIT'); return message;
  } catch (error) { await client.query('ROLLBACK').catch(rollback => console.error('Rollback:',rollback.message)); throw error; } finally { client.release(); }
}
export function recordMessage() { /* PostgreSQL is the shared history source; events must not reinsert it. */ }
export async function listMessages(room) {
  const { rows } = await pool.query('SELECT id,room,author,text,created_at FROM messages WHERE room=$1 ORDER BY created_at DESC,id DESC LIMIT 100',[room]);
  return rows.reverse().map(row => ({id:row.id,room:row.room,author:row.author,text:row.text,createdAt:row.created_at.toISOString()}));
}
export function startOutbox(publish) {
  let running = false;
  async function flush() {
    if (running) return; running = true; let client;
    try {
      client = await pool.connect(); await client.query('BEGIN');
      const {rows} = await client.query('SELECT id,event FROM outbox WHERE published=false ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 20');
      for (const row of rows) { await publish(row.event); await client.query('UPDATE outbox SET published=true WHERE id=$1',[row.id]); }
      await client.query('COMMIT');
    } catch (error) { await client?.query('ROLLBACK').catch(()=>{}); console.error('Outbox will retry:',error.message); }
    finally { client?.release(); running = false; }
  }
  const timer = setInterval(flush,250); timer.unref(); void flush(); return async () => { clearInterval(timer); while (running) await new Promise(resolve => setTimeout(resolve, 25)); };
}

export async function closeStore() { await pool.end(); }
