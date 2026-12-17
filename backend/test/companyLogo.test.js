import assert from 'node:assert/strict'
import test from 'node:test'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { decodeCompanyLogo } = require('../src/utils/companyLogo.js')

test('accepts a PNG logo with a matching file signature', () => {
  const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const result = decodeCompanyLogo({ data: bytes.toString('base64'), mimeType: 'image/png' })
  assert.deepEqual(result.buffer, bytes)
  assert.equal(result.mimeType, 'image/png')
})

test('rejects unsupported image types and files with mismatched signatures', () => {
  assert.throws(
    () =>
      decodeCompanyLogo({
        data: Buffer.from('not an image').toString('base64'),
        mimeType: 'image/svg+xml',
      }),
    /Choose a JPG, PNG, or WebP image/,
  )
  assert.throws(
    () =>
      decodeCompanyLogo({
        data: Buffer.from('not a PNG').toString('base64'),
        mimeType: 'image/png',
      }),
    /does not match its image type/,
  )
})

test('rejects logos larger than the upload limit', () => {
  const oversized = Buffer.alloc(3 * 1024 * 1024 + 1).toString('base64')
  assert.throws(
    () => decodeCompanyLogo({ data: oversized, mimeType: 'image/png' }),
    /must be 3 MB or smaller/,
  )
})
