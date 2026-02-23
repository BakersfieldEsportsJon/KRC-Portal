import { Router } from 'express';
import passport from 'passport';
import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, mfaVerifySchema, changePasswordSchema } from '../validation/schemas.js';
import { logAction } from '../services/audit.service.js';
import { generateSecret, generateQRCode, verifyToken } from '../services/mfa.service.js';
import type { Request, Response, NextFunction } from 'express';

const router = Router();

// POST /login
router.post(
  '/login',
  authLimiter,
  validate({ body: loginSchema }),
  (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate('local', (err: any, user: Express.User | false, info: any) => {
      if (err) return next(err);
      if (!user) {
        logAction({
          action: 'LOGIN_FAILED',
          details: { email: req.body.email },
          ipAddress: req.ip,
        });
        return res.status(401).json({ error: info?.message || 'Invalid credentials' });
      }

      req.logIn(user, (loginErr) => {
        if (loginErr) return next(loginErr);

        logAction({
          userId: user.id,
          action: 'LOGIN',
          ipAddress: req.ip,
        });

        if (user.mfaEnabled) {
          return res.json({ mfaRequired: true });
        }

        return res.json({ user });
      });
    })(req, res, next);
  },
);

// POST /mfa/verify
router.post(
  '/mfa/verify',
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    next();
  },
  validate({ body: mfaVerifySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { mfaSecret: true },
      });

      if (!user?.mfaSecret) {
        return res.status(400).json({ error: 'MFA not configured' });
      }

      const isValid = verifyToken(user.mfaSecret, req.body.token);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid MFA token' });
      }

      req.session.mfaVerified = true;

      logAction({
        userId: req.user!.id,
        action: 'MFA_VERIFY',
        ipAddress: req.ip,
      });

      return res.json({ user: req.user });
    } catch (err) {
      next(err);
    }
  },
);

// POST /mfa/setup
router.post(
  '/mfa/setup',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { secret, otpauthUrl } = generateSecret(req.user!.email);
      const qrCode = await generateQRCode(otpauthUrl);

      req.session.mfaTempSecret = secret;

      return res.json({ qrCode, secret });
    } catch (err) {
      next(err);
    }
  },
);

// POST /mfa/confirm-setup
router.post(
  '/mfa/confirm-setup',
  requireAuth,
  validate({ body: mfaVerifySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tempSecret = req.session.mfaTempSecret;
      if (!tempSecret) {
        return res.status(400).json({ error: 'No MFA setup in progress' });
      }

      const isValid = verifyToken(tempSecret, req.body.token);
      if (!isValid) {
        return res.status(400).json({ error: 'Invalid verification token' });
      }

      await prisma.user.update({
        where: { id: req.user!.id },
        data: { mfaSecret: tempSecret, mfaEnabled: true },
      });

      delete req.session.mfaTempSecret;
      req.session.mfaVerified = true;

      logAction({
        userId: req.user!.id,
        action: 'MFA_SETUP',
        ipAddress: req.ip,
      });

      return res.json({ message: 'MFA enabled successfully' });
    } catch (err) {
      next(err);
    }
  },
);

// POST /logout
router.post('/logout', (req: Request, res: Response) => {
  const userId = req.user?.id;

  if (userId) {
    logAction({
      userId,
      action: 'LOGOUT',
      ipAddress: req.ip,
    });
  }

  req.logout(() => {
    req.session.destroy(() => {
      res.json({ message: 'Logged out' });
    });
  });
});

// GET /me
router.get('/me', requireAuth, (req: Request, res: Response) => {
  res.json({ user: req.user });
});

// POST /change-password
router.post(
  '/change-password',
  requireAuth,
  validate({ body: changePasswordSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { passwordHash: true },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const isValid = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }

      const newHash = await bcrypt.hash(req.body.newPassword, 12);
      await prisma.user.update({
        where: { id: req.user!.id },
        data: { passwordHash: newHash },
      });

      logAction({
        userId: req.user!.id,
        action: 'PASSWORD_CHANGE',
        ipAddress: req.ip,
      });

      return res.json({ message: 'Password changed successfully' });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
