const crypto = require('crypto')
const client = require('../client')

const SESSION_COOKIE = 'sid'
const SESSION_PREFIX = 'session:'
const SESSION_TTL_SEC = 60 * 60 * 24 * 7 // 7 days

function sessionMiddleware(req, res, next) {
  req.session = null
  req.user = null

  const sid = req.cookies?.[SESSION_COOKIE]
  if (!sid) return next()

  const key = SESSION_PREFIX + sid
  client.get(key)
    .then(raw => {
      if (raw) {
        try {
          req.session = JSON.parse(raw)
          if (req.session?.userId) {
            req.user = { id: req.session.userId }
          }
        } catch (_) {}
      }
      next()
    })
    .catch(() => next())
}

function createSession(userId) {
  const sid = crypto.randomUUID()
  const key = SESSION_PREFIX + sid
  const data = JSON.stringify({ userId })
  return client.setex(key, SESSION_TTL_SEC, data).then(() => sid)
}

function destroySession(sid) {
  if (!sid) return Promise.resolve()
  return client.del(SESSION_PREFIX + sid)
}

module.exports = {
  sessionMiddleware,
  createSession,
  destroySession,
  SESSION_COOKIE,
  SESSION_TTL_SEC,
}
