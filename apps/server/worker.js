import { connectBroker, publishEvent, JOBS } from './broker.js';
const workerId = process.env.WORKER_ID || 'worker-local';
const { connection, channel } = await connectBroker();
let inFlight = 0, stopping = false;
await channel.prefetch(1);
const { consumerTag } = await channel.consume(JOBS, async envelope => {
  if (!envelope) { if (!stopping) process.exit(1); return; }
  let job;
  try { job = JSON.parse(envelope.content.toString()); if (typeof job.id !== 'string' || !/^[0-9a-f-]{36}$/.test(job.id)) throw new Error('Invalid job ID'); }
  catch (error) { console.error('Rejected invalid job:', error.message); channel.nack(envelope,false,false); return; }
  inFlight++;
  try {
    await new Promise(resolve => setTimeout(resolve, 250));
    const event = { type:'job.completed', jobId:job.id, workerId, completedAt:new Date().toISOString() };
    await publishEvent(channel,event); channel.ack(envelope); console.log(JSON.stringify(event));
  } catch (error) { console.error('Transient job failure, requeueing:',error.message); try { channel.nack(envelope,false,true); } catch {} }
  finally { inFlight--; }
});
async function shutdown() {
  if (stopping) return; stopping = true;
  setTimeout(()=>process.exit(1),8000).unref();
  try { await channel.cancel(consumerTag); while(inFlight) await new Promise(resolve=>setTimeout(resolve,25)); connection.workshopClosing=true; await connection.close(); process.exit(0); }
  catch { process.exit(1); }
}
process.on('SIGTERM',shutdown); process.on('SIGINT',shutdown);
console.log(`${workerId} consuming from the shared ${JOBS} queue`);
