import { Readable } from 'node:stream';
import csv from 'csv-parser';
import { PDFParse } from 'pdf-parse';
import { categorize } from './transactionCategorizer.js';

const MAX_STATEMENT_ROWS = 10_000;
const MAX_STATEMENT_TEXT_CHARS = 5 * 1024 * 1024;

const aliases = {
  date: ['date', 'transaction date', 'txn date', 'value date'],
  description: ['description', 'narration', 'details', 'particulars', 'remarks'],
  debit: ['debit', 'withdrawal', 'withdrawals', 'dr', 'debit amount'],
  credit: ['credit', 'deposit', 'deposits', 'cr', 'credit amount'],
  balance: ['balance', 'closing balance', 'available balance'],
};
const datePattern = /^(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4})\b/;
const amountPattern = /^\(?-?₹?\s*\d[\d,]*(?:\.\d{1,2})?\)?(?:\s*(?:Dr|Cr))?$/i;

function columnValue(row, key) {
  const columns = Object.keys(row);
  const column = columns.find((name) => aliases[key].includes(name.trim().toLowerCase()));
  return column ? row[column] : '';
}

export function parseDate(input) {
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  const value = String(input ?? '').trim();
  if (!value) return null;
  let match = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (match) {
    const day = Number(match[1]); const month = Number(match[2]) - 1; const year = Number(match[3]) < 100 ? 2000 + Number(match[3]) : Number(match[3]);
    const date = new Date(Date.UTC(year, month, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month && date.getUTCDate() === day ? date : null;
  }
  match = value.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (match) return parseDate(`${match[3]}/${match[2]}/${match[1]}`);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function parseAmount(input) {
  if (input === null || input === undefined || String(input).trim() === '' || String(input).trim() === '-') return null;
  const raw = String(input).trim(); const negative = /^\(.*\)$/.test(raw) || raw.includes('-');
  const number = Number(raw.replace(/[₹,\s]/g, '').replace(/[()]/g, '').replace(/[A-Za-z]/g, ''));
  return Number.isFinite(number) ? (negative ? -Math.abs(number) : Math.abs(number)) : null;
}

function normalize(row) {
  const transactionDate = parseDate(columnValue(row, 'date')); const description = String(columnValue(row, 'description') ?? '').trim();
  const debitAmount = parseAmount(columnValue(row, 'debit')); const creditAmount = parseAmount(columnValue(row, 'credit')); const balanceAmount = parseAmount(columnValue(row, 'balance'));
  const debit = debitAmount === null ? 0 : Math.abs(debitAmount); const credit = creditAmount === null ? 0 : Math.abs(creditAmount);
  const errors = []; if (!transactionDate) errors.push('Invalid or missing date'); if (!description) errors.push('Missing description'); if (debit === 0 && credit === 0) errors.push('Missing debit or credit amount');
  return { transactionDate, description, debit, credit, balance: balanceAmount, category: categorize(description), transactionType: credit > 0 ? 'credit' : 'debit', valid: errors.length === 0, errors };
}

function statementLimitError(code, message) {
  const error = new Error(message);
  error.status = 413;
  error.code = code;
  return error;
}

function amountTokens(value) { return value.match(/\(?-?₹?\s*(?:\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?\)?(?:\s*(?:Dr|Cr))?/gi) ?? []; }

export function parsePdfText(text) {
  if (text.length > MAX_STATEMENT_TEXT_CHARS) {
    throw statementLimitError('STATEMENT_TEXT_TOO_LARGE', 'Extracted statement text exceeds the supported size.');
  }

  const rows = [];
  for (const match of text.matchAll(/[^\r\n]+/g)) {
    const line = match[0].replace(/\u00a0/g, ' ').trim();
    if (!line) continue;
    const dateMatch = line.match(datePattern);
    if (!dateMatch) continue;
    if (rows.length >= MAX_STATEMENT_ROWS) {
      throw statementLimitError('STATEMENT_TOO_MANY_ROWS', 'Statements may contain at most 10,000 transaction rows.');
    }

    const dateText = dateMatch[1];
    const remainder = line.slice(dateMatch[0].length).trim();
    const amounts = amountTokens(remainder);
    if (!amounts.length) {
      rows.push(normalize({ Date: dateText, Description: remainder }));
      continue;
    }

    const firstAmountIndex = remainder.search(/\(?-?₹?\s*\d[\d,]*(?:\.\d{1,2})?\)?(?:\s*(?:Dr|Cr))?/i);
    const description = remainder.slice(0, firstAmountIndex).trim();
    const labelledDebit = amounts.findIndex((token) => /dr/i.test(token));
    const labelledCredit = amounts.findIndex((token) => /cr/i.test(token));
    let debit = '';
    let credit = '';
    let balance = '';
    if (labelledDebit >= 0) debit = amounts[labelledDebit];
    else if (labelledCredit >= 0) credit = amounts[labelledCredit];
    if (labelledDebit >= 0 || labelledCredit >= 0) {
      balance = amounts.at(-1) === amounts[labelledDebit >= 0 ? labelledDebit : labelledCredit] ? '' : amounts.at(-1);
    } else if (amounts.length >= 3) {
      debit = amounts.at(-3);
      credit = amounts.at(-2);
      balance = amounts.at(-1);
    } else if (amounts.length === 2) {
      debit = amounts[0];
      balance = amounts[1];
    } else if (amounts.length === 1) {
      debit = amounts[0];
    }
    rows.push(normalize({ Date: dateText, Description: description, Debit: debit, Credit: credit, Balance: balance }));
  }

  return rows;
}

export async function parseCsv(buffer) {
  const rows = [];
  for await (const row of Readable.from(buffer).pipe(csv({ mapHeaders: ({ header }) => header.trim().toLowerCase() }))) {
    if (rows.length >= MAX_STATEMENT_ROWS) {
      throw statementLimitError('STATEMENT_TOO_MANY_ROWS', 'Statements may contain at most 10,000 transaction rows.');
    }
    rows.push(normalize(row));
  }
  return rows;
}
export async function parsePdf(buffer) { const parser = new PDFParse({ data: buffer }); try { const result = await parser.getText(); return parsePdfText(result.text); } finally { await parser.destroy(); } }
