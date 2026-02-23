import { prisma } from '../lib/prisma.js';
import type { AuditAction } from '@prisma/client';

interface LogActionParams {
  userId?: string;
  action: AuditAction;
  resource?: string;
  resourceId?: string;
  details?: unknown;
  ipAddress?: string;
}

export function logAction(params: LogActionParams): void {
  prisma.auditLog
    .create({
      data: {
        userId: params.userId,
        action: params.action,
        resource: params.resource,
        resourceId: params.resourceId,
        details: params.details as any,
        ipAddress: params.ipAddress,
      },
    })
    .catch((err) => {
      console.error('Audit log failed:', err);
    });
}

interface AuditQueryFilters {
  userId?: string;
  action?: AuditAction;
  resource?: string;
  resourceId?: string;
  startDate?: Date;
  endDate?: Date;
  page: number;
  limit: number;
}

export async function queryAuditLogs(filters: AuditQueryFilters) {
  const where: any = {};

  if (filters.userId) where.userId = filters.userId;
  if (filters.action) where.action = filters.action;
  if (filters.resource) where.resource = filters.resource;
  if (filters.resourceId) where.resourceId = filters.resourceId;
  if (filters.startDate || filters.endDate) {
    where.createdAt = {};
    if (filters.startDate) where.createdAt.gte = filters.startDate;
    if (filters.endDate) where.createdAt.lte = filters.endDate;
  }

  const skip = (filters.page - 1) * filters.limit;

  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: filters.limit,
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    data,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}
