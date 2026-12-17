const MAX_LOGO_BYTES = 3 * 1024 * 1024
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function hasExpectedSignature(buffer, mimeType) {
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    )
  }
  return (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  )
}

function decodeCompanyLogo({ data, mimeType }) {
  if (!ALLOWED_TYPES.has(mimeType)) {
    throw new Error('Choose a JPG, PNG, or WebP image.')
  }
  if (typeof data !== 'string' || !data || data.length > Math.ceil(MAX_LOGO_BYTES / 3) * 4) {
    throw new Error('The company logo must be 3 MB or smaller.')
  }
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data)) {
    throw new Error('The selected logo is not valid base64 image data.')
  }

  const buffer = Buffer.from(data, 'base64')
  if (buffer.length > MAX_LOGO_BYTES) {
    throw new Error('The company logo must be 3 MB or smaller.')
  }
  if (buffer.toString('base64') !== data || !hasExpectedSignature(buffer, mimeType)) {
    throw new Error('The selected file does not match its image type.')
  }
  return { buffer, mimeType }
}

module.exports = { decodeCompanyLogo }
