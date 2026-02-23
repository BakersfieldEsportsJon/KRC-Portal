import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { settingUpdateSchema } from '../validation/schemas.js';
import { logAction } from '../services/audit.service.js';
import type { Request, Response, NextFunction } from 'express';

const router = Router();

router.use(requireAuth);

// GET / — list all settings
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await prisma.systemSetting.findMany({
      orderBy: { key: 'asc' },
    });

    return res.json({ data: settings });
  } catch (err) {
    next(err);
  }
});

// PUT /:key — upsert setting
router.put(
  '/:key',
  requireRole('ADMIN'),
  validate({ body: settingUpdateSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = req.params.key as string;
      const { value } = req.body;

      const setting = await prisma.systemSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });

      logAction({
        userId: req.user!.id,
        action: 'SETTINGS_UPDATE',
        resource: 'SystemSetting',
        resourceId: key,
        details: { key, value },
        ipAddress: req.ip,
      });

      return res.json({ data: setting });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
