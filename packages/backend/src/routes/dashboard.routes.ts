import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { decrypt } from '../services/encryption.service.js';
import type { Request, Response, NextFunction } from 'express';

const router = Router();

router.use(requireAuth);

function safeDecrypt(value: string | null): string {
  if (!value) return '';
  try {
    return decrypt(value);
  } catch {
    return value;
  }
}

// GET /stats
router.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    const [todayCheckIns, activeClients, currentlyHere, recentCheckIns] = await Promise.all([
      prisma.checkIn.count({
        where: {
          checkInTime: { gte: todayStart, lt: todayEnd },
        },
      }),
      prisma.client.count({
        where: { isActive: true },
      }),
      prisma.checkIn.count({
        where: { status: 'CHECKED_IN' },
      }),
      prisma.checkIn.findMany({
        take: 10,
        orderBy: { checkInTime: 'desc' },
        include: {
          client: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
    ]);

    const recentWithNames = recentCheckIns.map((ci) => ({
      ...ci,
      client: {
        id: ci.client.id,
        firstName: safeDecrypt(ci.client.firstName),
        lastName: safeDecrypt(ci.client.lastName),
      },
    }));

    // Inactivity alerts
    const thresholdSetting = await prisma.systemSetting.findUnique({
      where: { key: 'inactivity_threshold_days' },
    });
    const defaultThreshold = thresholdSetting ? parseInt(thresholdSetting.value, 10) : 30;

    const allActiveClients = await prisma.client.findMany({
      where: { isActive: true },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        lastCheckIn: true,
        inactivityThreshold: true,
      },
    });

    const inactivityAlerts = allActiveClients
      .filter((client) => {
        const threshold = client.inactivityThreshold ?? defaultThreshold;
        if (!client.lastCheckIn) return true;
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - threshold);
        return client.lastCheckIn < cutoff;
      })
      .map((client) => ({
        id: client.id,
        firstName: safeDecrypt(client.firstName),
        lastName: safeDecrypt(client.lastName),
        lastCheckIn: client.lastCheckIn,
        daysSinceLastCheckIn: client.lastCheckIn
          ? Math.floor((now.getTime() - client.lastCheckIn.getTime()) / (1000 * 60 * 60 * 24))
          : null,
      }));

    return res.json({
      data: {
        todayCheckIns,
        activeClients,
        currentlyHere,
        recentCheckIns: recentWithNames,
        inactivityAlerts,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
