export const queryKeys = {
  entries: ["entries"] as const,
  books: ["books"] as const,
  booksByStatus: (status?: string) => ["books", status ?? "all"] as const,
  authors: ["authors"] as const,
  tags: ["tags"] as const,
};
