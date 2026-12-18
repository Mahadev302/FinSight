import Transaction from '../models/Transaction.js';

export async function summary(req, res, next) {
  try {
    const rows = await Transaction.find({ userId: req.user.userId }).lean();
    const totalIncome = rows.reduce((sum, row) => sum + (row.credit || 0), 0); const totalExpenses = rows.reduce((sum, row) => sum + (row.debit || 0), 0);
    const byCategory = rows.filter((row) => row.debit > 0).reduce((map, row) => { map[row.category] = (map[row.category] || 0) + row.debit; return map; }, {});
    const monthly = rows.reduce((map, row) => { const key = new Date(row.transactionDate).toISOString().slice(0, 7); map[key] ??= { month: key, income: 0, expenses: 0 }; map[key].income += row.credit || 0; map[key].expenses += row.debit || 0; return map; }, {});
    return res.json({ ok: true, summary: { totalIncome, totalExpenses, netSavings: totalIncome - totalExpenses, totalTransactions: rows.length, savingsRate: totalIncome ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0, categories: byCategory, monthly: Object.values(monthly).sort((a, b) => a.month.localeCompare(b.month)) } });
  } catch (error) { return next(error); }
}
