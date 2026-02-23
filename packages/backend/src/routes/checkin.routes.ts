import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { checkInCreateSchema, checkInCheckoutSchema, paginationSchema } from '../validation/schemas.js';
import { logAction } from '../services/audit.service.js';
import { decrypt } from '../services/encryption.service.js';
import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';

const router = Router();

router.use(requireAuth);

const checkinQuerySchema = paginationSchema.extend({
  clientId: z.string().uuid().optional(),
  status: z.enum(['CHECKED_IN', 'CHECKED_OUT', 'NO_SHOW']).optional(),
  date: z.coerce.date().optional(),
});

function decryptClientName(client: any): any {
  if (!client) return client;
  const result = { ...client };
  try {
    if (result.firstName) result.firstName = decrypt(result.firstName);
  } catch { /* may not be encrypted */ }
  try {
    if (result.lastName) result.lastName = decrypt(result.lastName);
  } catch { /* may not be encrypted */ }
  return result;
}

// POST / — create check-in
router.post(
  '/',
  validate({ body: checkInCreateSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { clientId, type, notes } = req.body;

      const client = await prisma.client.findUnique({
        where: { id: clientId },
      });

      if (!client || !client.isActive) {
        return res.status(404).json({ error: 'Client not found or inactive' });
      }

      const checkIn = await prisma.checkIn.create({
        data: {
          clientId,
          userId: req.user!.id,
          type: type || 'DAILY',
          notes,
        },
      });

      await prisma.client.update({
        where: { id: clientId },
        data: { lastCheckIn: new Date() },
      });

      logAction({
        userId: req.user!.id,
        action: 'CHECKIN_CREATE',
        resource: 'CheckIn',
        resourceId: checkIn.id,
        details: { clientId },
        ipAddress: req.ip,
      });

      return res.status(201).json({ data: checkIn });
    } catch (err) {
      next(err);
    }
  },
);

// PUT /:id/checkout
router.put(
  '/:id/checkout',
  validate({ body: checkInCheckoutSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const checkIn = await prisma.checkIn.findUnique({
        where: { id: req.params.id as string },
      });

      if (!checkIn) {
        return res.status(404).json({ error: 'Check-in not found' });
      }

      if (checkIn.status !== 'CHECKED_IN') {
        return res.status(400).json({ error: 'Check-in is not in CHECKED_IN status' });
      }

      const updated = await prisma.checkIn.update({
        where: { id: req.params.id as string },
        data: {
          status: 'CHECKED_OUT',
          checkOutTime: new Date(),
          notes: req.body.notes ?? checkIn.notes,
        },
      });

      logAction({
        userId: req.user!.id,
        action: 'CHECKIN_CHECKOUT',
        resource: 'CheckIn',
        resourceId: updated.id,
        details: { clientId: updated.clientId },
        ipAddress: req.ip,
      });

      return res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  },
);

// GET / — paginated list with filters
router.get(
  '/',
  validate({ query: checkinQuerySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit, clientId, status, date } = req.query as any;
      const skip = (page - 1) * limit;

      const where: any = {};
      if (clientId) where.clientId = clientId;
      if (status) where.status = status;
      if (date) {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);
        where.checkInTime = { gte: start, lte: end };
      }

      const [checkIns, total] = await Promise.all([
        prisma.checkIn.findMany({
          where,
          orderBy: { checkInTime: 'desc' },
          skip,
          take: limit,
          include: {
            client: { select: { id: true, firstName: true, lastName: true } },
            user: { select: { id: true, firstName: true, lastName: true } },
          },
        }),
        prisma.checkIn.count({ where }),
      ]);

      const data = checkIns.map((ci) => ({
        ...ci,
        client: decryptClientName(ci.client),
      }));

      return res.json({
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

// GET /active — currently checked in
router.get('/active', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const activeCheckIns = await prisma.checkIn.findMany({
      where: { status: 'CHECKED_IN' },
      orderBy: { checkInTime: 'desc' },
      include: {
        client: { select: { id: true, firstName: true, lastName: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    const data = activeCheckIns.map((ci) => ({
      ...ci,
      client: decryptClientName(ci.client),
    }));

    return res.json({ data });
  } catch (err) {
    next(err);
  }
});

export default router;
