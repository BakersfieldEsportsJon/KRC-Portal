import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type { CheckIn, PaginatedResponse } from '../types';

interface UseCheckInsParams {
  page?: number;
  limit?: number;
  clientId?: string;
  status?: string;
  date?: string;
}

export function useCheckIns(params: UseCheckInsParams = {}) {
  const { page = 1, limit = 20, clientId, status, date } = params;
  return useQuery<PaginatedResponse<CheckIn>>({
    queryKey: ['checkins', { page, limit, clientId, status, date }],
    queryFn: async () => {
      const { data } = await api.get('/checkins', {
        params: { page, limit, clientId, status, date },
      });
      return data;
    },
  });
}

export function useActiveCheckIns() {
  return useQuery<CheckIn[]>({
    queryKey: ['checkins', 'active'],
    queryFn: async () => {
      const { data } = await api.get('/checkins/active');
      return data.data;
    },
  });
}

export function useCreateCheckIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (checkin: { clientId: string; type: string; notes?: string }) => {
      const { data } = await api.post('/checkins', checkin);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checkins'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes?: string }) => {
      const { data } = await api.put(`/checkins/${id}/checkout`, { notes });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checkins'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
