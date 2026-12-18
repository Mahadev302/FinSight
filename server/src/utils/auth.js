import jwt from 'jsonwebtoken';

export function validateJwtSecret(secret = process.env.JWT_SECRET) {
  if (typeof secret !== 'string' || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be at least 32 bytes');
  }
  return secret;
}

export function createToken(userId) {
  const secret = validateJwtSecret();
  return jwt.sign({ userId }, secret, { expiresIn: '7d' });
}
