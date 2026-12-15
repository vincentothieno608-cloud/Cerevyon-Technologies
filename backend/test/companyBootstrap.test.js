import assert from 'node:assert/strict';
import test from 'node:test';
import { randomBytes, scryptSync } from 'node:crypto';

const { verifyBootstrapCode } = (await import('../src/utils/companyBootstrap.js')).default;

test('company bootstrap code matches only its stored scrypt hash', async () => {
  const code = '123456789012345678';
  const salt = randomBytes(16);
  const hash = `${salt.toString('hex')}:${scryptSync(code, salt, 64).toString('hex')}`;

  assert.equal(await verifyBootstrapCode(code, hash), true);
  assert.equal(await verifyBootstrapCode('123456789012345679', hash), false);
  assert.equal(await verifyBootstrapCode('12345678901234567', hash), false);
  assert.equal(await verifyBootstrapCode(code, ''), false);
});
