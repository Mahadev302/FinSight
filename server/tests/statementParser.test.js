import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, parseDate, parsePdfText } from '../src/services/statementParser.js';

test('parses day/month/year dates without epoch fallback', () => {
  assert.equal(parseDate('02/11/2026').toISOString(), '2026-11-02T00:00:00.000Z');
  assert.equal(parseDate(''), null);
  assert.equal(parseDate('not-a-date'), null);
});

test('extracts PDF-style rows with description and debit/credit columns', () => {
  const text = [
    '02/11/2026 Monthly Salary 0.00 65000.00 65000.00',
    '03/11/2026 Rent 18000.00 0.00 47000.00',
    '04/11/2026 FreshMart 2450.50 0.00 44549.50',
    '13/11/2026 Freelance Payment 0.00 7500.00 52049.50',
  ].join('\n');
  const rows = parsePdfText(text);
  assert.equal(rows.length, 4);
  assert.deepEqual(rows[0], { transactionDate: new Date('2026-11-02T00:00:00.000Z'), description: 'Monthly Salary', debit: 0, credit: 65000, balance: 65000, category: 'Other', transactionType: 'credit', valid: true, errors: [] });
  assert.equal(rows[1].debit, 18000); assert.equal(rows[1].credit, 0); assert.equal(rows[1].description, 'Rent');
});

test('parses Indian-grouped amounts in PDF-style rows', () => {
  const rows = parsePdfText([
    '02/11/2026 Cash deposit 1,23,456.78 Cr',
    '03/11/2026 Rent payment 12,345.00 Dr',
  ].join('\n'));

  assert.equal(rows[0].credit, 123456.78);
  assert.equal(rows[0].debit, 0);
  assert.equal(rows[1].debit, 12345);
  assert.equal(rows[1].credit, 0);
});

test('maps documented CSV columns and preserves invalid-row errors', async () => {
  const csv = Buffer.from('date,description,debit,credit,balance\n2026-11-02,Monthly Salary,,65000,65000\n,Missing date,100,,100\n');
  const rows = await parseCsv(csv);
  assert.equal(rows.length, 2); assert.equal(rows[0].valid, true); assert.equal(rows[0].credit, 65000); assert.equal(rows[1].valid, false); assert.match(rows[1].errors[0], /date/i);
});

test('rejects rows with a balance but no debit or credit amount', async () => {
  const csv = Buffer.from('date,description,debit,credit,balance\n2026-11-02,Opening balance,,,65000\n');
  const [row] = await parseCsv(csv);

  assert.equal(row.valid, false);
  assert.ok(row.errors.includes('Missing debit or credit amount'));
});

test('caps the number of CSV transaction rows', async () => {
  const rows = new Array(10_001).fill('2026-11-02,Purchase,10,0').join('\n');
  const csv = Buffer.from(`date,description,debit,credit\n${rows}\n`);

  await assert.rejects(parseCsv(csv), {
    code: 'STATEMENT_TOO_MANY_ROWS',
    status: 413,
  });
});

test('caps extracted PDF text before creating rows', () => {
  assert.throws(() => parsePdfText('x'.repeat(5 * 1024 * 1024 + 1)), {
    code: 'STATEMENT_TEXT_TOO_LARGE',
    status: 413,
  });
});

test('caps the number of extracted PDF transaction rows', () => {
  const text = new Array(10_001).fill('02/11/2026 Purchase 10.00 0.00').join('\n');

  assert.throws(() => parsePdfText(text), {
    code: 'STATEMENT_TOO_MANY_ROWS',
    status: 413,
  });
});
