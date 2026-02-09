const crypto = require('crypto')
const client = require('../client')
const { encrypt, decrypt } = require('../lib/encrypt')

const CACHE_KEY_PREFIX = 'c:'

function hashKey(logicalKey) {
  const h = crypto.createHash('sha256').update(logicalKey).digest('hex')
  return CACHE_KEY_PREFIX + h
}

function maybeDecrypt(cached, useEncrypt) {
  if (!cached) return null
  const raw = useEncrypt ? decrypt(cached) : cached
  return JSON.parse(raw)
}

function maybeEncrypt(value, useEncrypt) {
  const raw = JSON.stringify(value)
  return useEncrypt ? encrypt(raw) : raw
}

/**
 * Get from Redis cache, or compute with fn() and store. Use in any handler.
 * @param {string} key - Cache key
 * @param {number} ttlSec - TTL in seconds
 * @param {() => Promise<any>} fn - Async function that returns the value to cache
 * @param {{ encrypt?: boolean }} [opts] - Set encrypt: true to store encrypted in Redis
 * @returns {Promise<any>}
 */
async function getOrSet(key, ttlSec, fn, opts = {}) {
  const useEncrypt = opts.encrypt === true
  const cached = await client.get(key)
  if (cached) return maybeDecrypt(cached, useEncrypt)
  const value = await fn()
  const toStore = maybeEncrypt(value, useEncrypt)
  await client.setex(key, ttlSec, toStore)
  return value
}

/**
 * Express route wrapper: cache by key, run handler only on miss. Handler returns data (no res.json).
 * @param {string | ((req) => string)} keyOrFn - Cache key, or function (req) => key
 * @param {number} ttlSec - TTL in seconds
 * @param {(req, res) => Promise<any>} handler - Async handler that returns the JSON-serializable value
 */
function cachedRoute(keyOrFn, ttlSec, handler, opts = {}) {
  return async (req, res, next) => {
    try {
      const key = typeof keyOrFn === 'function' ? keyOrFn(req) : keyOrFn
      const data = await getOrSet(key, ttlSec, () => handler(req, res), opts)
      res.json(data)
    } catch (err) {
      next(err)
    }
  }
}

/**
 * Express middleware: cache responses by key. On hit, send cached JSON; on miss, wrap res.json to store then send.
 * @param {Object} options
 * @param {number} [options.ttlSec=60] - TTL in seconds
 * @param {(req) => string} [options.key] - Cache key from request (default: method + originalUrl)
 * @param {boolean} [options.encrypt=false] - Encrypt cached values in Redis (requires ENCRYPTION_KEY env)
 * @param {boolean} [options.hideKey=true] - Store hashed key in Redis so route/user are not visible (e.g. c:abc123...)
 */
function cache(options = {}) {
  const ttlSec = options.ttlSec ?? 60
  const getKey = options.key ?? (req => `route:${req.method}:${req.originalUrl}`)
  const hideKey = options.hideKey !== false
  // Encrypt when encrypt: true or when ENCRYPTION_KEY is set (unless encrypt: false)
  const useEncrypt = options.encrypt === true || (options.encrypt !== false && !!process.env.ENCRYPTION_KEY)

  return (req, res, next) => {
    const logicalKey = getKey(req)
    const key = hideKey ? hashKey(logicalKey) : logicalKey
    client.get(key).then(cached => {
      if (cached) {
        const body = maybeDecrypt(cached, useEncrypt)
        return res.json(body)
      }
      req._cacheKey = key
      req._cacheTtl = ttlSec
      req._cacheEncrypt = useEncrypt
      const _json = res.json.bind(res)
      res.json = function (body) {
        if (req._cacheKey) {
          const toStore = maybeEncrypt(body, req._cacheEncrypt)
          client.setex(req._cacheKey, req._cacheTtl, toStore)
            .then(() => _json(body))
            .catch(() => _json(body))
        } else {
          _json(body)
        }
      }
      next()
    }).catch(err => next(err))
  }
}

module.exports = { getOrSet, cachedRoute, cache }
