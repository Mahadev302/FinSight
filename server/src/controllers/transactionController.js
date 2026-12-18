import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import { normalizeTransaction } from '../utils/transactionData.js';

function invalidId(id) { return !mongoose.isValidObjectId(id); }

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function duplicateKey(error) {
  return error?.code === 11000 || error?.writeErrors?.some((item) => item.code === 11000);
}

export async function listTransactions(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1); const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const query = { userId: req.user.userId };
    if (req.query.search !== undefined) {
      if (typeof req.query.search !== 'string' || req.query.search.length > 100) {
        return res.status(400).json({ ok: false, message: 'Search must be a string of 100 characters or fewer' });
      }
      const search = req.query.search.trim();
      if (search) query.description = { $regex: escapeRegExp(search), $options: 'i' };
    }
    if (req.query.category !== undefined) {
      if (typeof req.query.category !== 'string') {
        return res.status(400).json({ ok: false, message: 'Category must be a string' });
      }
      if (req.query.category) query.category = req.query.category;
    }
    if (req.query.type !== undefined) {
      if (!['debit', 'credit'].includes(req.query.type)) {
        return res.status(400).json({ ok: false, message: 'Type must be debit or credit' });
      }
      query.transactionType = req.query.type;
    }
    const [items, total] = await Promise.all([Transaction.find(query).sort({ transactionDate: -1 }).skip((page - 1) * limit).limit(limit), Transaction.countDocuments(query)]);
    return res.json({ ok: true, items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return next(error); }
}

export async function createTransaction(req, res, next) {
  try {
    const transaction = normalizeTransaction(req.body);
    if (!transaction) {
      return res.status(400).json({ ok: false, message: 'Provide a valid date, description, and exactly one positive debit or credit amount' });
    }
    const item = await Transaction.create({ ...transaction, userId: req.user.userId });
    return res.status(201).json({ ok: true, item });
  } catch (error) {
    if (duplicateKey(error)) return res.status(409).json({ ok: false, message: 'This transaction already exists' });
    return next(error);
  }
}

export async function updateTransaction(req, res, next) {
  try {
    if (invalidId(req.params.id)) return res.status(400).json({ ok: false, message: 'Invalid transaction id' });
    const item = await Transaction.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!item) return res.status(404).json({ ok: false, message: 'Transaction not found' });

    const allowed = ['transactionDate', 'description', 'debit', 'credit', 'balance', 'category'];
    const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
    const transaction = normalizeTransaction({ ...item.toObject(), ...updates });
    if (!transaction) {
      return res.status(400).json({ ok: false, message: 'Provide a valid date, description, and exactly one positive debit or credit amount' });
    }

    Object.assign(item, transaction);
    await item.save();
    return res.json({ ok: true, item });
  } catch (error) {
    if (duplicateKey(error)) return res.status(409).json({ ok: false, message: 'This transaction already exists' });
    return next(error);
  }
}

export async function deleteTransaction(req, res, next) {
  try { if (invalidId(req.params.id)) return res.status(400).json({ ok: false, message: 'Invalid transaction id' }); const result = await Transaction.deleteOne({ _id: req.params.id, userId: req.user.userId }); if (!result.deletedCount) return res.status(404).json({ ok: false, message: 'Transaction not found' }); return res.status(204).end(); } catch (error) { return next(error); }
}

export async function bulkCreateTransactions(req, res, next) {
  try {
    const rows = req.body?.rows;
    if (!Array.isArray(rows) || !rows.length) {
      return res.status(400).json({ ok: false, message: 'No transactions were submitted' });
    }

    const candidates = [];
    let skippedInvalid = 0;
    let skippedDuplicates = 0;
    const seenFingerprints = new Set();

    for (const row of rows) {
      const transaction = normalizeTransaction(row);
      if (!transaction) {
        skippedInvalid += 1;
        continue;
      }

      if (seenFingerprints.has(transaction.fingerprint)) {
        skippedDuplicates += 1;
        continue;
      }
      seenFingerprints.add(transaction.fingerprint);
      candidates.push({ ...transaction, userId: req.user.userId });
    }

    if (!candidates.length) {
      return res.status(201).json({
        ok: true,
        count: 0,
        skippedInvalid,
        skippedDuplicates,
        items: [],
      });
    }

    const result = await Transaction.bulkWrite(
      candidates.map((transaction) => ({
        updateOne: {
          filter: { userId: req.user.userId, fingerprint: transaction.fingerprint },
          update: { $setOnInsert: transaction },
          upsert: true,
        },
      })),
      { ordered: false }
    );
    const insertedIds = Object.values(result.upsertedIds || {});
    const items = insertedIds.length
      ? await Transaction.find({ _id: { $in: insertedIds }, userId: req.user.userId }).lean()
      : [];
    const count = result.upsertedCount || 0;
    skippedDuplicates += candidates.length - count;

    return res.status(201).json({
      ok: true,
      count,
      skippedInvalid,
      skippedDuplicates,
      items,
    });
  } catch (error) {
    return next(error);
  }
}
