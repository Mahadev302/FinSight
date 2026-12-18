import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import statementRoutes from './routes/statementRoutes.js';

const app = express();
app.use(cors({ origin: env.clientOrigin }));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/statements', statementRoutes);

app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'finsight-api', message: 'FinSight API is running', health: '/api/health' });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'finsight-api', environment: env.nodeEnv });
});

app.use((err, req, res, _next) => {
  let status = Number(err.statusCode || err.status);
  let code = typeof err.code === 'string' ? err.code : undefined;
  let message = err.message;

  if (err.code === 'LIMIT_FILE_SIZE') {
    status = 413;
    code = 'UPLOAD_TOO_LARGE';
  } else if (err.name === 'MulterError') {
    status = 400;
    code = 'INVALID_UPLOAD';
  } else if (err.code === 11000 || err.writeErrors?.some((item) => item.code === 11000)) {
    status = 409;
    if (req.path === '/api/auth/register' || err.keyPattern?.email) {
      code = 'ACCOUNT_EXISTS';
      message = 'An account with that email already exists.';
    } else {
      code = 'DUPLICATE_TRANSACTION';
      message = 'This transaction already exists.';
    }
  } else if (err.name === 'ValidationError' || err.name === 'CastError' || err.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_REQUEST';
  } else if (err.name === 'MongooseServerSelectionError') {
    status = 503;
    code = 'DATABASE_UNAVAILABLE';
  }

  if (!Number.isInteger(status) || status < 400 || status > 599) status = 500;
  if (status >= 500) console.error(err);

  if (status >= 500) message = 'Internal server error';
  return res.status(status).json({
    ok: false,
    message,
    code: code || (status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
  });
});

export default app;
