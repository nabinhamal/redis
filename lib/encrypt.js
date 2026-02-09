const crypto = require('crypto')

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12
const AUTH_TAG_LENGTH = 16
const KEY_LENGTH = 32
const SALT_LENGTH = 16

function getKey(secret) {
  if (!secret || secret.length < 16) {
    throw new Error('ENCRYPTION_KEY must be set and at least 16 characters')
  }
  return crypto.scryptSync(secret, 'redisplay-cache', KEY_LENGTH)
}

/**
 * Encrypt a string. Output is base64: iv + authTag + ciphertext.
 * @param {string} plaintext
 * @param {string} [secret] - From process.env.ENCRYPTION_KEY if omitted
 * @returns {string}
 */
function encrypt(plaintext, secret = process.env.ENCRYPTION_KEY) {
  const key = getKey(secret)
  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ])
  const authTag = cipher.getAuthTag()
  return Buffer.concat([iv, authTag, encrypted]).toString('base64')
}

/**
 * Decrypt a string produced by encrypt().
 * @param {string} encryptedBase64
 * @param {string} [secret] - From process.env.ENCRYPTION_KEY if omitted
 * @returns {string}
 */
function decrypt(encryptedBase64, secret = process.env.ENCRYPTION_KEY) {
  const key = getKey(secret)
  const buf = Buffer.from(encryptedBase64, 'base64')
  const iv = buf.subarray(0, IV_LENGTH)
  const authTag = buf.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH)
  const ciphertext = buf.subarray(IV_LENGTH + AUTH_TAG_LENGTH)
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(authTag)
  return decipher.update(ciphertext) + decipher.final('utf8')
}

module.exports = { encrypt, decrypt }
