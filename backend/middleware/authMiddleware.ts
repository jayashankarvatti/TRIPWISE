import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

const FALLBACK_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export function getJwtSecret(): string {
  return process.env.JWT_SECRET?.trim() || FALLBACK_JWT_SECRET;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  isDemo?: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export function signAuthToken(user: AuthenticatedUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      isDemo: Boolean(user.isDemo),
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim() || null;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ success: false, error: 'Authentication required. Please sign in.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload;
    if (!decoded.sub || typeof decoded.sub !== 'string') {
      res.status(401).json({ success: false, error: 'Invalid authentication token.' });
      return;
    }
    req.user = {
      id: decoded.sub,
      email: String(decoded.email || ''),
      name: String(decoded.name || 'Traveler'),
      isDemo: Boolean(decoded.isDemo),
    };
    next();
  } catch {
    res.status(401).json({ success: false, error: 'Session expired or invalid token.' });
  }
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload;
    if (decoded.sub && typeof decoded.sub === 'string') {
      req.user = {
        id: decoded.sub,
        email: String(decoded.email || ''),
        name: String(decoded.name || 'Traveler'),
        isDemo: Boolean(decoded.isDemo),
      };
    }
  } catch {
    // Ignore invalid optional token and proceed anonymously
  }
  next();
}
