const { Queue } = require('bullmq')
const { bullConnection } = require('./client')

const notificationQueue = new Queue('email-queue', { connection: bullConnection })

async function init() {
  const result = await notificationQueue.add('email to nabin', {
    email: 'nabinhamal2@gmail.com',
    subject: 'Hello World',
    body: 'This is a test email',
  })
  console.log('Job added to the queue:', result.id)
}

init().catch(console.error);