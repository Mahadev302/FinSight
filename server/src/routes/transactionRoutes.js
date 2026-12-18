import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { bulkCreateTransactions, createTransaction, deleteTransaction, listTransactions, updateTransaction } from '../controllers/transactionController.js';

const router = Router(); router.use(requireAuth); router.get('/', listTransactions); router.post('/', createTransaction); router.post('/bulk', bulkCreateTransactions); router.put('/:id', updateTransaction); router.delete('/:id', deleteTransaction); export default router;
