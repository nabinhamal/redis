const { Worker } = require('bullmq')
const { bullConnection } = require('./client')

const sendEmail = async (email, subject, body) => {
    console.log(`Sending email to ${email}`)
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log(`Email sent to ${email}`)
            resolve()
        }, 5 * 1000)
    })
}

const worker = new Worker(
    'email-queue',
    async (job) => {
        console.log(`Message rec id: ${job.id}`)
        console.log(`Message data: ${JSON.stringify(job.data)}`)
        console.log(`Sending email to ${job.data.email}`)
        await sendEmail(job.data.email, job.data.subject, job.data.body)
        console.log(`Email sent to ${job.data.email}`)
        return {
            success: true,
            message: `Email sent to ${job.data.email}`,
        }
    },
    { connection: bullConnection }
)

