import { Router } from 'express';
import { summary } from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router(); router.get('/summary', requireAuth, summary); export default router;
