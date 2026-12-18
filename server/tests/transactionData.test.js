import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTransaction } from '../src/utils/transactionData.js';

test('normalizes valid transaction input and ignores client-supplied ownership', () => {
  const transaction = normalizeTransaction({
    transactionDate: '2026-11-02',
    description: '  Rent  ',
    debit: 1200,
    credit: 0,
    userId: 'another-user',
    valid: true,
  });

  assert.equal(transaction.description, 'Rent');
  assert.equal(transaction.debit, 1200);
  assert.equal(transaction.transactionType, 'debit');
  assert.equal(transaction.userId, undefined);
  assert.match(transaction.fingerprint, /^[a-f0-9]{64}$/);
});

test('rejects invalid date, missing amount, negative amounts, and debit-credit conflicts', () => {
  const base = {
    transactionDate: '2026-11-02',
    description: 'Rent',
    debit: 1200,
    credit: 0,
  };

  assert.equal(normalizeTransaction({ ...base, transactionDate: 'not-a-date' }), null);
  assert.equal(normalizeTransaction({ ...base, debit: 0, balance: 5000 }), null);
  assert.equal(normalizeTransaction({ ...base, debit: -1 }), null);
  assert.equal(normalizeTransaction({ ...base, credit: 100 }), null);
  assert.equal(normalizeTransaction({ ...base, valid: false }), null);
});
