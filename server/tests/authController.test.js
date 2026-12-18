import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import User from '../src/models/User.js';
import app from '../src/app.js';

test('registration reports duplicate emails as an account conflict', async (t) => {
  t.mock.method(User, 'findOne', async () => null);
  t.mock.method(User, 'create', async () => {
    const error = new Error('duplicate key');
    error.code = 11000;
    error.keyPattern = { email: 1 };
    throw error;
  });

  const server = createServer(app);
  t.after(() => server.close());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Assessment User',
      email: 'assessment@example.com',
      password: 'valid-test-password',
    }),
  });

  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), {
    ok: false,
    message: 'An account with that email already exists.',
    code: 'ACCOUNT_EXISTS',
  });
});
