import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export type UserRole = 'ADMIN' | 'STOREKEEPER' | 'PURCHASE_STAFF' | 'CASHIER';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'dev-stockflow-jwt-secret-key-2026';
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '12h' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, getJwtSecret()) as JwtPayload;
}
