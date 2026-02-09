require('dotenv').config()
const express = require('express')
const cookieParser = require('cookie-parser')
const rateLimit = require('express-rate-limit')
const axios = require('axios')
const { cache } = require('./middleware/cache')
const { sessionMiddleware, createSession, destroySession, SESSION_COOKIE, SESSION_TTL_SEC } = require('./middleware/session')

const app = express()
app.set('trust proxy', 1)

const CACHE_TTL_SEC = 60

app.use(express.json())
app.use(cookieParser())

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Too many requests, try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
})
app.use(limiter)

app.use(sessionMiddleware)

// Encrypts when ENCRYPTION_KEY is set in .env. Key includes user so login vs guest get different cache.
app.use(cache({
  ttlSec: CACHE_TTL_SEC,
  key: (req) => `route:${req.method}:${req.originalUrl}:${req.user?.id ?? 'guest'}`,
}))

app.get('/', (req, res) => {
  if (req.user) {
    res.json({
      app: 'redisplay',
      user: { id: req.user.id },
      message: 'You are logged in',
      links: { todos: '/todos', geo: '/geo', logout: 'POST /logout' },
      cachedAt: new Date().toISOString(),
    })
  } else {
    res.json({
      app: 'redisplay',
      user: null,
      message: 'You are a guest',
      links: { todos: '/todos', geo: '/geo', login: 'POST /login' },
      cachedAt: new Date().toISOString(),
    })
  }
})

app.post('/login', async (req, res, next) => {
  try {
    const userId = req.body?.userId ?? req.body?.username ?? 'anonymous'
    const sid = await createSession(userId)
    res.cookie(SESSION_COOKIE, sid, {
      httpOnly: true,
      maxAge: SESSION_TTL_SEC * 1000,
      sameSite: 'lax',
    })
    res.json({ ok: true, user: { id: userId } })
  } catch (err) {
    next(err)
  }
})

app.post('/logout', async (req, res, next) => {
  try {
    await destroySession(req.cookies?.[SESSION_COOKIE])
    res.clearCookie(SESSION_COOKIE)
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

app.get('/todos', async (req, res, next) => {
  try {
    const { data } = await axios.get('https://jsonplaceholder.typicode.com/todos')
    res.json(data)
  } catch (err) {
    next(err)
  }
})

app.use((err, req, res, next) => {
  res.status(err.response?.status ?? 500).json({ error: err.message })
})

const PORT = 3000
app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`))
