import app from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { validateJwtSecret } from './utils/auth.js';

let authConfigValid = true;
try {
  validateJwtSecret();
} catch (error) {
  console.error(`Server startup failed: ${error.message}.`);
  authConfigValid = false;
  process.exitCode = 1;
}

if (authConfigValid) {
  connectDatabase()
    .then(() => app.listen(env.port, () => console.log(`FinSight API listening on http://localhost:${env.port}`)))
    .catch((error) => { console.error('Database connection failed:', error.message); process.exitCode = 1; });
}
