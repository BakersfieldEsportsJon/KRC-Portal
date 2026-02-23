import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import type { AuditLogEntry, PaginatedResponse } from '../types';

interface UseAuditLogsParams {
  page?: number;
  limit?: number;
  action?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
}

export function useAuditLogs(params: UseAuditLogsParams = {}) {
  const { page = 1, limit = 20, action, userId, startDate, endDate } = params;
  return useQuery<PaginatedResponse<AuditLogEntry>>({
    queryKey: ['auditLogs', { page, limit, action, userId, startDate, endDate }],
    queryFn: async () => {
      const { data } = await api.get('/audit', {
        params: { page, limit, action, userId, startDate, endDate },
      });
      return data;
    },
  });
}
