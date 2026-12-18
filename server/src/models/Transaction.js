import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  statementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Statement', default: null },
  transactionDate: { type: Date, required: true, index: true },
  description: { type: String, required: true, trim: true },
  debit: { type: Number, min: 0, default: 0 },
  credit: { type: Number, min: 0, default: 0 },
  balance: { type: Number, default: null },
  category: { type: String, default: 'Other', trim: true },
  transactionType: { type: String, enum: ['debit', 'credit'], required: true },
  fingerprint: { type: String, required: true },
}, { timestamps: true });

transactionSchema.index({ userId: 1, fingerprint: 1 }, { unique: true });
transactionSchema.index({ userId: 1, transactionDate: -1 });

export default mongoose.model('Transaction', transactionSchema);
