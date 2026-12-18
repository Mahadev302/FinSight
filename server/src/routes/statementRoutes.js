import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { statementUpload } from '../middleware/uploadMiddleware.js';
import { uploadStatement } from '../controllers/statementController.js';
const router = Router(); router.post('/upload', requireAuth, statementUpload.single('statement'), uploadStatement); export default router;
