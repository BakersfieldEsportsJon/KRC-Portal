import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type { ClientNote } from '../types';

export function useNotes(clientId: string) {
  return useQuery<ClientNote[]>({
    queryKey: ['notes', clientId],
    queryFn: async () => {
      const { data } = await api.get('/notes', { params: { clientId } });
      return data.data;
    },
    enabled: !!clientId,
  });
}

export function useCreateNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      clientId,
      content,
      isConfidential,
    }: {
      clientId: string;
      content: string;
      isConfidential: boolean;
    }) => {
      const { data } = await api.post('/notes', { clientId, content, isConfidential });
      return data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['notes', variables.clientId] });
    },
  });
}

export function useUpdateNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      clientId,
      content,
    }: {
      id: string;
      clientId: string;
      content: string;
    }) => {
      const { data } = await api.put(`/notes/${id}`, { content });
      return data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['notes', variables.clientId] });
    },
  });
}

export function useDeleteNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, clientId }: { id: string; clientId: string }) => {
      await api.delete(`/notes/${id}`);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['notes', variables.clientId] });
    },
  });
}
