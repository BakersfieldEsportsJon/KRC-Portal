import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { auditFilterSchema } from '../validation/schemas.js';
import { queryAuditLogs } from '../services/audit.service.js';
import type { AuditAction } from '@prisma/client';
import type { Request, Response, NextFunction } from 'express';

const router = Router();

router.use(requireAuth);
router.use(requireRole('ADMIN'));

// GET / — paginated audit logs
router.get(
  '/',
  validate({ query: auditFilterSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit, action, userId, startDate, endDate } = req.query as any;

      const result = await queryAuditLogs({
        page,
        limit,
        action: action as AuditAction | undefined,
        userId,
        startDate,
        endDate,
      });

      return res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
