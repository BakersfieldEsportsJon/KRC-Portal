import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { clientCreateSchema, clientUpdateSchema, paginationSchema } from '../validation/schemas.js';
import { logAction } from '../services/audit.service.js';
import { encrypt, decrypt } from '../services/encryption.service.js';
import type { Request, Response, NextFunction } from 'express';

const router = Router();

const ENCRYPTED_FIELDS = [
  'firstName',
  'lastName',
  'phone',
  'email',
  'address',
  'emergencyContactName',
  'emergencyContactPhone',
  'guardianName',
  'guardianPhone',
] as const;

function encryptClientFields(data: Record<string, any>): Record<string, any> {
  const encrypted: Record<string, any> = { ...data };
  for (const field of ENCRYPTED_FIELDS) {
    if (encrypted[field] !== undefined && encrypted[field] !== null && encrypted[field] !== '') {
      encrypted[field] = encrypt(encrypted[field]);
    }
  }
  return encrypted;
}

function decryptClientFields(client: Record<string, any>): Record<string, any> {
  const decrypted: Record<string, any> = { ...client };
  for (const field of ENCRYPTED_FIELDS) {
    if (decrypted[field] && typeof decrypted[field] === 'string') {
      try {
        decrypted[field] = decrypt(decrypted[field]);
      } catch {
        // Field may not be encrypted (legacy data), leave as-is
      }
    }
  }
  return decrypted;
}

router.use(requireAuth);

// GET / — paginated list with search
router.get(
  '/',
  validate({ query: paginationSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit, search } = req.query as any;
      const skip = (page - 1) * limit;

      const where: any = { isActive: true };
      // Note: since names are encrypted, we can't do DB-level search on them.
      // We'll fetch all active clients and filter in-memory for search, or skip search for large datasets.

      const [clients, total] = await Promise.all([
        prisma.client.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.client.count({ where }),
      ]);

      let decryptedClients = clients.map((c) => decryptClientFields(c as any));

      if (search) {
        const lowerSearch = search.toLowerCase();
        // Re-fetch all for search since names are encrypted
        const allClients = await prisma.client.findMany({ where });
        const allDecrypted = allClients.map((c) => decryptClientFields(c as any));
        const filtered = allDecrypted.filter(
          (c) =>
            c.firstName?.toLowerCase().includes(lowerSearch) ||
            c.lastName?.toLowerCase().includes(lowerSearch),
        );
        const paginated = filtered.slice(skip, skip + limit);
        return res.json({
          data: paginated,
          pagination: {
            page,
            limit,
            total: filtered.length,
            totalPages: Math.ceil(filtered.length / limit),
          },
        });
      }

      return res.json({
        data: decryptedClients,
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

// GET /:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const client = await prisma.client.findUnique({
      where: { id: req.params.id as string },
    });

    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    logAction({
      userId: req.user!.id,
      action: 'CLIENT_VIEW',
      resource: 'Client',
      resourceId: client.id,
      ipAddress: req.ip,
    });

    return res.json({ data: decryptClientFields(client as any) });
  } catch (err) {
    next(err);
  }
});

// POST /
router.post(
  '/',
  requireRole('ADMIN'),
  validate({ body: clientCreateSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const encryptedData = encryptClientFields(req.body);

      const client = await prisma.client.create({
        data: encryptedData as any,
      });

      logAction({
        userId: req.user!.id,
        action: 'CLIENT_CREATE',
        resource: 'Client',
        resourceId: client.id,
        ipAddress: req.ip,
      });

      return res.status(201).json({ data: decryptClientFields(client as any) });
    } catch (err) {
      next(err);
    }
  },
);

// PUT /:id
router.put(
  '/:id',
  requireRole('ADMIN'),
  validate({ body: clientUpdateSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = await prisma.client.findUnique({
        where: { id: req.params.id as string },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Client not found' });
      }

      const decryptedExisting = decryptClientFields(existing as any);
      const changes: Record<string, { from: string; to: string }> = {};
      for (const key of Object.keys(req.body)) {
        if (req.body[key] !== decryptedExisting[key]) {
          changes[key] = { from: '[redacted]', to: '[redacted]' };
        }
      }

      const encryptedData = encryptClientFields(req.body);

      const updated = await prisma.client.update({
        where: { id: req.params.id as string },
        data: encryptedData as any,
      });

      logAction({
        userId: req.user!.id,
        action: 'CLIENT_UPDATE',
        resource: 'Client',
        resourceId: updated.id,
        details: { changedFields: Object.keys(changes) },
        ipAddress: req.ip,
      });

      return res.json({ data: decryptClientFields(updated as any) });
    } catch (err) {
      next(err);
    }
  },
);

// DELETE /:id — soft delete
router.delete(
  '/:id',
  requireRole('ADMIN'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const client = await prisma.client.findUnique({
        where: { id: req.params.id as string },
      });

      if (!client) {
        return res.status(404).json({ error: 'Client not found' });
      }

      await prisma.client.update({
        where: { id: req.params.id as string },
        data: { isActive: false },
      });

      logAction({
        userId: req.user!.id,
        action: 'CLIENT_DELETE',
        resource: 'Client',
        resourceId: req.params.id as string,
        ipAddress: req.ip,
      });

      return res.json({ message: 'Client deactivated' });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
