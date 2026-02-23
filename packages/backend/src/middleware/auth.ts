import type { Request, Response, NextFunction } from 'express';
import type { Role } from '@prisma/client';

declare module 'express-session' {
  interface SessionData {
    mfaVerified?: boolean;
    mfaTempSecret?: string;
  }
}

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: Role;
      mfaEnabled: boolean;
      isActive: boolean;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  if (req.user.mfaEnabled && !req.session.mfaVerified) {
    res.status(403).json({ error: 'MFA verification required', mfaRequired: true });
    return;
  }

  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
}
