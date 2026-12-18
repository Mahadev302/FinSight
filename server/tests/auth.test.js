import test from 'node:test';
import assert from 'node:assert/strict';
import { validateJwtSecret } from '../src/utils/auth.js';

test('JWT secrets must be at least 32 bytes', () => {
  assert.throws(() => validateJwtSecret('too-short'), /at least 32 bytes/);
  assert.equal(validateJwtSecret('a'.repeat(32)), 'a'.repeat(32));
});
