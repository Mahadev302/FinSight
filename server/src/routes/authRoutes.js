import { Router } from 'express';
import { body } from 'express-validator';
import { login, me, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();
const email = body('email').isEmail().normalizeEmail();
const password = body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters');

router.post('/register', [body('name').trim().isLength({ min: 2, max: 100 }), email, password], register);
router.post('/login', [email, body('password').isString().notEmpty()], login);
router.get('/me', requireAuth, me);

export default router;
