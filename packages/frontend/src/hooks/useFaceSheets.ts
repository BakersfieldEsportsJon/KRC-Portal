import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type { FaceSheet } from '../types';

export function useFaceSheets(clientId: string) {
  return useQuery<FaceSheet[]>({
    queryKey: ['facesheets', clientId],
    queryFn: async () => {
      const { data } = await api.get('/facesheets', { params: { clientId } });
      return data.data;
    },
    enabled: !!clientId,
  });
}

export function useUploadFaceSheet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ clientId, file }: { clientId: string; file: File }) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('clientId', clientId);
      const { data } = await api.post('/facesheets', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['facesheets', variables.clientId] });
    },
  });
}

export function useDeleteFaceSheet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, clientId }: { id: string; clientId: string }) => {
      await api.delete(`/facesheets/${id}`);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['facesheets', variables.clientId] });
    },
  });
}

export function downloadFaceSheet(id: string) {
  window.open(`/api/facesheets/${id}/download`, '_blank');
}
