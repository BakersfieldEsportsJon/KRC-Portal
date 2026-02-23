import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { noteCreateSchema, noteUpdateSchema } from '../validation/schemas.js';
import { logAction } from '../services/audit.service.js';
import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';

const router = Router();

router.use(requireAuth);

const noteQuerySchema = z.object({
  clientId: z.string().uuid(),
});

// GET / — list notes for a client
router.get(
  '/',
  validate({ query: noteQuerySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { clientId } = req.query as any;

      const where: any = {
        clientId,
        isDeleted: false,
      };

      // Non-admin users cannot see confidential notes
      if (req.user!.role !== 'ADMIN') {
        where.isConfidential = false;
      }

      const notes = await prisma.clientNote.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
        },
      });

      return res.json({ data: notes });
    } catch (err) {
      next(err);
    }
  },
);

// POST / — create note
router.post(
  '/',
  validate({ body: noteCreateSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { clientId, content, isConfidential } = req.body;

      const client = await prisma.client.findUnique({
        where: { id: clientId },
      });

      if (!client) {
        return res.status(404).json({ error: 'Client not found' });
      }

      const note = await prisma.clientNote.create({
        data: {
          clientId,
          userId: req.user!.id,
          content,
          isConfidential: isConfidential ?? false,
        },
      });

      logAction({
        userId: req.user!.id,
        action: 'NOTE_CREATE',
        resource: 'ClientNote',
        resourceId: note.id,
        details: { clientId },
        ipAddress: req.ip,
      });

      return res.status(201).json({ data: note });
    } catch (err) {
      next(err);
    }
  },
);

// PUT /:id — update note (author or admin)
router.put(
  '/:id',
  validate({ body: noteUpdateSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const note = await prisma.clientNote.findUnique({
        where: { id: req.params.id as string },
      });

      if (!note || note.isDeleted) {
        return res.status(404).json({ error: 'Note not found' });
      }

      if (note.userId !== req.user!.id && req.user!.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      const updated = await prisma.clientNote.update({
        where: { id: req.params.id as string },
        data: { content: req.body.content },
      });

      logAction({
        userId: req.user!.id,
        action: 'NOTE_UPDATE',
        resource: 'ClientNote',
        resourceId: updated.id,
        ipAddress: req.ip,
      });

      return res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  },
);

// DELETE /:id — soft delete (admin only)
router.delete(
  '/:id',
  requireRole('ADMIN'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const note = await prisma.clientNote.findUnique({
        where: { id: req.params.id as string },
      });

      if (!note || note.isDeleted) {
        return res.status(404).json({ error: 'Note not found' });
      }

      await prisma.clientNote.update({
        where: { id: req.params.id as string },
        data: { isDeleted: true },
      });

      logAction({
        userId: req.user!.id,
        action: 'NOTE_DELETE',
        resource: 'ClientNote',
        resourceId: req.params.id as string,
        ipAddress: req.ip,
      });

      return res.json({ message: 'Note deleted' });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
