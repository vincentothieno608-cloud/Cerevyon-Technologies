const { promisify } = require('node:util');
const { scrypt: scryptCallback, timingSafeEqual } = require('node:crypto');
const scrypt = promisify(scryptCallback);

exports.verifyBootstrapCode = async (code, storedHash) => {
  if (typeof code !== 'string' || !/^\d{18}$/.test(code) || typeof storedHash !== 'string') return false;
  const match = storedHash.match(/^([a-f0-9]{32}):([a-f0-9]{128})$/i);
  if (!match) return false;

  const salt = Buffer.from(match[1], 'hex');
  const expected = Buffer.from(match[2], 'hex');
  const derived = await scrypt(code, salt, expected.length);
  return timingSafeEqual(derived, expected);
};
