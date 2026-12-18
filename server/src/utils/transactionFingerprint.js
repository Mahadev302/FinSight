import crypto from 'node:crypto';

export function transactionFingerprint({ transactionDate, description, debit = 0, credit = 0 }) {
  return crypto.createHash('sha256').update([new Date(transactionDate).toISOString().slice(0, 10), description.trim().toLowerCase(), Number(debit).toFixed(2), Number(credit).toFixed(2)].join('|')).digest('hex');
}
