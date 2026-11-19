import { connectBroker, publishEvent, JOBS } from './broker.js';
const workerId = process.env.WORKER_ID || 'worker-local';
const { channel } = await connectBroker();
await channel.prefetch(1);
await channel.consume(JOBS, async envelope => {
  if (!envelope) return;
  try {
    const job = JSON.parse(envelope.content.toString());
    await new Promise(resolve => setTimeout(resolve, 250));
    const event = { type:'job.completed', jobId:job.id, workerId, completedAt:new Date().toISOString() };
    await publishEvent(channel, event);
    channel.ack(envelope);
    console.log(JSON.stringify(event));
  } catch (error) { console.error(error.message); channel.nack(envelope, false, false); }
});
console.log(`${workerId} consuming from the shared ${JOBS} queue`);
