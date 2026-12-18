import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';

test('health route returns service status', async (t) => {
  const server = createServer(app);
  t.after(() => server.close());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    ok: true,
    service: 'finsight-api',
    environment: 'development',
  });
});

test('root route confirms the API is running', async (t) => {
  const server = createServer(app);
  t.after(() => server.close());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).health, '/api/health');
});

test('protected routes reject requests without a bearer token', async (t) => {
  const server = createServer(app);
  t.after(() => server.close());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
  assert.equal(response.status, 401);
});

test('malformed JSON receives a client error response', async (t) => {
  const server = createServer(app);
  t.after(() => server.close());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid',
  });

  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, 'INVALID_REQUEST');
});

test('unsupported statement uploads return 415', async (t) => {
  const secret = 'finsight-test-secret';
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  const server = createServer(app);
  t.after(() => {
    server.close();
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const form = new FormData();
  form.append('statement', new Blob(['not a statement'], { type: 'text/plain' }), 'notes.txt');
  const response = await fetch(`http://127.0.0.1:${port}/api/statements/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${jwt.sign({ userId: 'test-user' }, secret)}` },
    body: form,
  });

  assert.equal(response.status, 415);
  assert.equal((await response.json()).code, 'UNSUPPORTED_FILE_TYPE');
});

test('statement upload rejects a PDF MIME type with a non-PDF filename', async (t) => {
  const secret = 'finsight-test-secret';
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  const server = createServer(app);
  t.after(() => {
    server.close();
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const form = new FormData();
  form.append('statement', new Blob(['not a PDF'], { type: 'application/pdf' }), 'notes.txt');
  const response = await fetch(`http://127.0.0.1:${port}/api/statements/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${jwt.sign({ userId: 'test-user' }, secret)}` },
    body: form,
  });

  assert.equal(response.status, 415);
  assert.equal((await response.json()).code, 'UNSUPPORTED_FILE_TYPE');
});

test('unreadable statement files return a client error instead of an internal error', async (t) => {
  const secret = 'finsight-test-secret';
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  const server = createServer(app);
  t.after(() => {
    server.close();
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const form = new FormData();
  form.append('statement', new Blob(['not a PDF'], { type: 'application/pdf' }), 'invalid.pdf');
  const response = await fetch(`http://127.0.0.1:${port}/api/statements/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${jwt.sign({ userId: 'test-user' }, secret)}` },
    body: form,
  });

  assert.equal(response.status, 422);
  assert.match((await response.json()).message, /statement/i);
});

test('oversized statement uploads return 413', async (t) => {
  const secret = 'finsight-test-secret';
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  const server = createServer(app);
  t.after(() => {
    server.close();
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const form = new FormData();
  const oversizedFile = new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], { type: 'text/csv' });
  form.append('statement', oversizedFile, 'large.csv');
  const response = await fetch(`http://127.0.0.1:${port}/api/statements/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${jwt.sign({ userId: 'test-user' }, secret)}` },
    body: form,
  });

  assert.equal(response.status, 413);
  assert.equal((await response.json()).code, 'UPLOAD_TOO_LARGE');
});
