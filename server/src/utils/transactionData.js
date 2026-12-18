import { transactionFingerprint } from './transactionFingerprint.js';

function finiteNumber(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function normalizeTransaction(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || input.valid === false) {
    return null;
  }

  if (!input.transactionDate || typeof input.description !== 'string') return null;

  const transactionDate = new Date(input.transactionDate);
  const description = input.description.trim();
  const debit = finiteNumber(input.debit, 0);
  const credit = finiteNumber(input.credit, 0);
  const hasBalance = input.balance !== undefined && input.balance !== null && input.balance !== '';
  const balance = finiteNumber(input.balance, null);

  if (
    Number.isNaN(transactionDate.getTime()) ||
    !description ||
    debit === null ||
    credit === null ||
    (hasBalance && balance === null) ||
    debit < 0 ||
    credit < 0 ||
    (debit > 0) === (credit > 0)
  ) {
    return null;
  }

  const category =
    typeof input.category === 'string' && input.category.trim()
      ? input.category.trim()
      : 'Other';
  const transactionType = credit > 0 ? 'credit' : 'debit';

  return {
    transactionDate,
    description,
    debit,
    credit,
    balance,
    category,
    transactionType,
    fingerprint: transactionFingerprint({ transactionDate, description, debit, credit }),
  };
}
