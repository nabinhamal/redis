const { Redis } = require('ioredis')

const opts = {
  // host: 'localhost',
  // port: 6379,
}

const client = new Redis(opts)

/** Use this for BullMQ (Worker/Queue). Required: maxRetriesPerRequest: null */
const bullConnection = new Redis({ ...opts, maxRetriesPerRequest: null })

module.exports = client
module.exports.bullConnection = bullConnection