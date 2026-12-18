import test from 'node:test';
import assert from 'node:assert/strict';
import Transaction from '../src/models/Transaction.js';
import {
  bulkCreateTransactions,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from '../src/controllers/transactionController.js';

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('bulk save discards invalid rows, deduplicates the batch, and forces the logged-in user', async (t) => {
  let operations;
  t.mock.method(Transaction, 'bulkWrite', async (nextOperations) => {
    operations = nextOperations;
    return { upsertedCount: 1, upsertedIds: { 0: 'saved-id' } };
  });
  t.mock.method(Transaction, 'find', (query) => {
    assert.equal(query.userId, 'user-a');
    return { lean: async () => [{ _id: 'saved-id' }] };
  });

  const validRow = {
    transactionDate: '2026-11-02',
    description: 'Rent',
    debit: 1200,
    credit: 0,
    valid: true,
    userId: 'user-b',
  };
  const res = responseRecorder();
  let nextError;

  await bulkCreateTransactions(
    {
      user: { userId: 'user-a' },
      body: {
        rows: [
          validRow,
          { ...validRow },
          {
            transactionDate: '2026-11-02',
            description: 'Opening balance',
            debit: 0,
            credit: 0,
            balance: 5000,
            valid: true,
          },
        ],
      },
    },
    res,
    (error) => { nextError = error; }
  );

  assert.equal(nextError, undefined);
  assert.equal(operations.length, 1);
  assert.equal(operations[0].updateOne.filter.userId, 'user-a');
  assert.equal(operations[0].updateOne.update.$setOnInsert.userId, 'user-a');
  assert.equal(res.body.count, 1);
  assert.equal(res.body.skippedInvalid, 1);
  assert.equal(res.body.skippedDuplicates, 1);
});

test('bulk save treats records already in MongoDB as duplicates', async (t) => {
  let operation;
  t.mock.method(Transaction, 'bulkWrite', async (operations) => {
    operation = operations[0];
    return { upsertedCount: 0, upsertedIds: {} };
  });

  const res = responseRecorder();
  await bulkCreateTransactions(
    {
      user: { userId: 'user-a' },
      body: {
        rows: [{
          transactionDate: '2026-11-02',
          description: 'Rent',
          debit: 1200,
          credit: 0,
          valid: true,
        }],
      },
    },
    res,
    (error) => { throw error; }
  );

  assert.equal(operation.updateOne.filter.userId, 'user-a');
  assert.equal(operation.updateOne.upsert, true);
  assert.equal(res.body.count, 0);
  assert.equal(res.body.skippedDuplicates, 1);
});

test('transaction listing is scoped to the authenticated user', async (t) => {
  let findFilter;
  let countFilter;
  t.mock.method(Transaction, 'find', (filter) => {
    findFilter = filter;
    return {
      sort() { return this; },
      skip() { return this; },
      limit() { return Promise.resolve([]); },
    };
  });
  t.mock.method(Transaction, 'countDocuments', async (filter) => {
    countFilter = filter;
    return 0;
  });

  const res = responseRecorder();
  await listTransactions({ user: { userId: 'user-a' }, query: {} }, res, (error) => { throw error; });

  assert.deepEqual(findFilter, { userId: 'user-a' });
  assert.deepEqual(countFilter, findFilter);
});

test('transaction listing treats search characters literally', async (t) => {
  let findFilter;
  t.mock.method(Transaction, 'find', (filter) => {
    findFilter = filter;
    return {
      sort() { return this; },
      skip() { return this; },
      limit() { return Promise.resolve([]); },
    };
  });
  t.mock.method(Transaction, 'countDocuments', async () => 0);

  const res = responseRecorder();
  await listTransactions(
    { user: { userId: 'user-a' }, query: { search: 'rent.*' } },
    res,
    (error) => { throw error; }
  );

  assert.deepEqual(findFilter.description, { $regex: 'rent\\.\\*', $options: 'i' });
});

test('transaction updates cannot target another user’s record', async (t) => {
  let query;
  t.mock.method(Transaction, 'findOne', async (filter) => {
    query = filter;
    return null;
  });

  const res = responseRecorder();
  await updateTransaction(
    {
      params: { id: '507f1f77bcf86cd799439011' },
      user: { userId: 'user-a' },
      body: { description: 'Changed' },
    },
    res,
    (error) => { throw error; }
  );

  assert.deepEqual(query, {
    _id: '507f1f77bcf86cd799439011',
    userId: 'user-a',
  });
  assert.equal(res.statusCode, 404);
});

test('transaction deletes are scoped to the authenticated user', async (t) => {
  let query;
  t.mock.method(Transaction, 'deleteOne', async (filter) => {
    query = filter;
    return { deletedCount: 0 };
  });

  const res = responseRecorder();
  await deleteTransaction(
    {
      params: { id: '507f1f77bcf86cd799439011' },
      user: { userId: 'user-a' },
    },
    res,
    (error) => { throw error; }
  );

  assert.deepEqual(query, {
    _id: '507f1f77bcf86cd799439011',
    userId: 'user-a',
  });
  assert.equal(res.statusCode, 404);
});

test('transaction edits recalculate their duplicate fingerprint', async (t) => {
  const transaction = {
    toObject() {
      return {
        transactionDate: new Date('2026-11-02T00:00:00.000Z'),
        description: 'Rent',
        debit: 1200,
        credit: 0,
        balance: null,
        category: 'Other',
        userId: 'user-a',
      };
    },
    async save() {},
  };
  t.mock.method(Transaction, 'findOne', async () => transaction);

  const res = responseRecorder();
  await updateTransaction(
    {
      params: { id: '507f1f77bcf86cd799439011' },
      user: { userId: 'user-a' },
      body: { description: 'Monthly rent' },
    },
    res,
    (error) => { throw error; }
  );

  assert.equal(transaction.description, 'Monthly rent');
  assert.notEqual(transaction.fingerprint, undefined);
  assert.equal(res.statusCode, 200);
});
