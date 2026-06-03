"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createEntryRequest,
  deleteEntryRequest,
  fetchAuthors,
  fetchBooks,
  fetchEntries,
  fetchTags,
  updateEntryRequest,
} from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { BookStatus, EntryDraft } from "@/lib/types";

function invalidateAll(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: queryKeys.entries });
  queryClient.invalidateQueries({ queryKey: ["books"] });
  queryClient.invalidateQueries({ queryKey: queryKeys.authors });
  queryClient.invalidateQueries({ queryKey: queryKeys.tags });
}

export function useEntries() {
  return useQuery({
    queryKey: queryKeys.entries,
    queryFn: fetchEntries,
  });
}

export function useBooks(status?: BookStatus) {
  return useQuery({
    queryKey: queryKeys.booksByStatus(status),
    queryFn: () => fetchBooks(status),
  });
}

export function useAuthors() {
  return useQuery({
    queryKey: queryKeys.authors,
    queryFn: fetchAuthors,
  });
}

export function useTags() {
  return useQuery({
    queryKey: queryKeys.tags,
    queryFn: fetchTags,
  });
}

export function useCreateEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createEntryRequest,
    onSuccess: () => invalidateAll(queryClient),
  });
}

export function useUpdateEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, draft }: { id: string; draft: EntryDraft }) =>
      updateEntryRequest(id, draft),
    onSuccess: () => invalidateAll(queryClient),
  });
}

export function useDeleteEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteEntryRequest,
    onSuccess: () => invalidateAll(queryClient),
  });
}
