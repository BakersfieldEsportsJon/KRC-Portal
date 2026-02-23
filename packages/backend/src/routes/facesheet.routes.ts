import { Router } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/auth.js';
import { logAction } from '../services/audit.service.js';
import { encryptFile, decryptFile } from '../services/encryption.service.js';
import { config } from '../config/index.js';
import upload from '../config/multer.js';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);

const facesheetQuerySchema = z.object({
  clientId: z.string().uuid(),
});

// Ensure storage directory exists
if (!fs.existsSync(config.facesheetStoragePath)) {
  fs.mkdirSync(config.facesheetStoragePath, { recursive: true });
}

// POST / — upload face sheet
router.post(
  '/',
  requireRole('ADMIN'),
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const clientId = req.body.clientId;
      if (!clientId) {
        // Clean up temp file
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: 'clientId is required' });
      }

      const client = await prisma.client.findUnique({ where: { id: clientId } });
      if (!client) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ error: 'Client not found' });
      }

      const encryptedFileName = `${crypto.randomUUID()}.enc`;
      const encryptedPath = path.join(config.facesheetStoragePath, encryptedFileName);

      await encryptFile(req.file.path, encryptedPath);

      // Delete temp file
      fs.unlinkSync(req.file.path);

      const faceSheet = await prisma.faceSheet.create({
        data: {
          clientId,
          fileName: req.file.originalname,
          encryptedPath,
          mimeType: req.file.mimetype,
          fileSize: req.file.size,
          uploadedById: req.user!.id,
        },
      });

      logAction({
        userId: req.user!.id,
        action: 'FACESHEET_UPLOAD',
        resource: 'FaceSheet',
        resourceId: faceSheet.id,
        details: { clientId, fileName: req.file.originalname },
        ipAddress: req.ip,
      });

      return res.status(201).json({ data: faceSheet });
    } catch (err) {
      // Clean up temp file on error
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      next(err);
    }
  },
);

// GET / — list face sheets by client
router.get(
  '/',
  validate({ query: facesheetQuerySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { clientId } = req.query as any;

      const faceSheets = await prisma.faceSheet.findMany({
        where: { clientId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          clientId: true,
          fileName: true,
          mimeType: true,
          fileSize: true,
          createdAt: true,
          uploadedBy: { select: { id: true, firstName: true, lastName: true } },
        },
      });

      return res.json({ data: faceSheets });
    } catch (err) {
      next(err);
    }
  },
);

// GET /:id/download — download face sheet
router.get(
  '/:id/download',
  async (req: Request, res: Response, next: NextFunction) => {
    let tempPath: string | null = null;
    try {
      const faceSheet = await prisma.faceSheet.findUnique({
        where: { id: req.params.id as string },
      });

      if (!faceSheet) {
        return res.status(404).json({ error: 'Face sheet not found' });
      }

      if (!fs.existsSync(faceSheet.encryptedPath)) {
        return res.status(404).json({ error: 'File not found on disk' });
      }

      tempPath = path.join(config.facesheetStoragePath, `temp-${crypto.randomUUID()}.pdf`);
      await decryptFile(faceSheet.encryptedPath, tempPath);

      logAction({
        userId: req.user!.id,
        action: 'FACESHEET_DOWNLOAD',
        resource: 'FaceSheet',
        resourceId: faceSheet.id,
        details: { clientId: faceSheet.clientId },
        ipAddress: req.ip,
      });

      res.setHeader('Content-Type', faceSheet.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${faceSheet.fileName}"`);

      const stream = fs.createReadStream(tempPath);
      stream.pipe(res);
      stream.on('end', () => {
        if (tempPath && fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      });
      stream.on('error', () => {
        if (tempPath && fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      });
    } catch (err) {
      if (tempPath && fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
      next(err);
    }
  },
);

// DELETE /:id
router.delete(
  '/:id',
  requireRole('ADMIN'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const faceSheet = await prisma.faceSheet.findUnique({
        where: { id: req.params.id as string },
      });

      if (!faceSheet) {
        return res.status(404).json({ error: 'Face sheet not found' });
      }

      // Delete encrypted file from disk
      if (fs.existsSync(faceSheet.encryptedPath)) {
        fs.unlinkSync(faceSheet.encryptedPath);
      }

      await prisma.faceSheet.delete({
        where: { id: req.params.id as string },
      });

      logAction({
        userId: req.user!.id,
        action: 'FACESHEET_DELETE',
        resource: 'FaceSheet',
        resourceId: req.params.id as string,
        details: { clientId: faceSheet.clientId },
        ipAddress: req.ip,
      });

      return res.json({ message: 'Face sheet deleted' });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
