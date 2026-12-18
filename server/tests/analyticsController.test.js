import test from 'node:test';
import assert from 'node:assert/strict';
import Transaction from '../src/models/Transaction.js';
import { summary } from '../src/controllers/analyticsController.js';

test('analytics summarizes persisted transactions for only the logged-in user', async (t) => {
  let query;
  const rows = [
    {
      credit: 1000,
      debit: 0,
      transactionDate: new Date('2026-11-02T00:00:00.000Z'),
      category: 'Other',
    },
    {
      credit: 0,
      debit: 250,
      transactionDate: new Date('2026-11-03T00:00:00.000Z'),
      category: 'Food',
    },
  ];
  t.mock.method(Transaction, 'find', (filter) => {
    query = filter;
    return { lean: async () => rows };
  });

  const res = {
    body: null,
    json(body) {
      this.body = body;
      return this;
    },
  };
  await summary({ user: { userId: 'user-a' } }, res, (error) => { throw error; });

  assert.deepEqual(query, { userId: 'user-a' });
  assert.deepEqual(res.body.summary, {
    totalIncome: 1000,
    totalExpenses: 250,
    netSavings: 750,
    totalTransactions: 2,
    savingsRate: 75,
    categories: { Food: 250 },
    monthly: [{ month: '2026-11', income: 1000, expenses: 250 }],
  });
});
