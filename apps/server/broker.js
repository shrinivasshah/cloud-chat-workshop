import amqp from 'amqplib';
export const EXCHANGE = 'workshop.events';
export const JOBS = 'workshop.jobs';
export async function connectBroker() {
  let lastError;
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const connection = await amqp.connect(process.env.AMQP_URL || 'amqp://workshop:workshop-local@127.0.0.1:5678');
      connection.on('error', error => console.error('RabbitMQ connection:', error.message));
      connection.on('close', () => { if (connection.workshopClosing) return; console.error('RabbitMQ disconnected; restart to reconnect safely'); process.exit(1); });
      const channel = await connection.createConfirmChannel();
      channel.on('error', error => { console.error('RabbitMQ channel:', error.message); process.exit(1); });
      await channel.assertExchange(EXCHANGE, 'fanout', { durable: true });
      await channel.assertQueue(JOBS, { durable: true });
      return { connection, channel };
    } catch (error) { lastError = error; await new Promise(resolve => setTimeout(resolve, 1000)); }
  }
  throw lastError;
}
export async function publishEvent(channel, event) {
  channel.publish(EXCHANGE, '', Buffer.from(JSON.stringify(event)), { persistent: true, contentType: 'application/json' });
  await channel.waitForConfirms();
}
