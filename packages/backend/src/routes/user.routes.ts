import { Router } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { userCreateSchema } from '../validation/schemas.js';
import { logAction } from '../services/audit.service.js';
import type { Request, Response, NextFunction } from 'express';

const router = Router();

router.use(requireAuth);
router.use(requireRole('ADMIN'));

// GET / — list all users
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        mfaEnabled: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ data: users });
  } catch (err) {
    next(err);
  }
});

// POST / — create user
router.post(
  '/',
  validate({ body: userCreateSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, firstName, lastName, role } = req.body;

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return res.status(409).json({ error: 'Email already in use' });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await prisma.user.create({
        data: { email, passwordHash, firstName, lastName, role },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          mfaEnabled: true,
          isActive: true,
          createdAt: true,
        },
      });

      logAction({
        userId: req.user!.id,
        action: 'USER_CREATE',
        resource: 'User',
        resourceId: user.id,
        details: { email, role },
        ipAddress: req.ip,
      });

      return res.status(201).json({ data: user });
    } catch (err) {
      next(err);
    }
  },
);

// PUT /:id — update user
router.put(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id as string },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const { firstName, lastName, role, email } = req.body;
      const updateData: any = {};
      if (firstName !== undefined) updateData.firstName = firstName;
      if (lastName !== undefined) updateData.lastName = lastName;
      if (role !== undefined) updateData.role = role;
      if (email !== undefined) updateData.email = email;

      const updated = await prisma.user.update({
        where: { id: req.params.id as string },
        data: updateData,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          mfaEnabled: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      logAction({
        userId: req.user!.id,
        action: 'USER_UPDATE',
        resource: 'User',
        resourceId: updated.id,
        details: { changedFields: Object.keys(updateData) },
        ipAddress: req.ip,
      });

      return res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  },
);

// DELETE /:id — deactivate
router.delete(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id as string },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      await prisma.user.update({
        where: { id: req.params.id as string },
        data: { isActive: false },
      });

      logAction({
        userId: req.user!.id,
        action: 'USER_DEACTIVATE',
        resource: 'User',
        resourceId: req.params.id as string,
        ipAddress: req.ip,
      });

      return res.json({ message: 'User deactivated' });
    } catch (err) {
      next(err);
    }
  },
);

// POST /:id/reset-mfa
router.post(
  '/:id/reset-mfa',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id as string },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      await prisma.user.update({
        where: { id: req.params.id as string },
        data: { mfaSecret: null, mfaEnabled: false },
      });

      logAction({
        userId: req.user!.id,
        action: 'USER_MFA_RESET',
        resource: 'User',
        resourceId: req.params.id as string,
        ipAddress: req.ip,
      });

      return res.json({ message: 'MFA reset successfully' });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
