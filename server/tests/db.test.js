import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from '../src/config/env.js';
import { connectDatabase } from '../src/config/db.js';

test('database startup fails clearly when MONGODB_URI is not configured', async () => {
  const previousUri = env.mongoUri;
  env.mongoUri = '';

  try {
    await assert.rejects(
      connectDatabase(),
      { message: 'MONGODB_URI is required to start the FinSight API' }
    );
  } finally {
    env.mongoUri = previousUri;
  }
});
