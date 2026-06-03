import type {
  BookRecord,
  BookStatus,
  Entry,
  EntryDraft,
  ExportPayload,
  ImportMode,
} from "@/lib/types";

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export async function fetchEntries(): Promise<Entry[]> {
  const data = await parseJson<{ entries: Entry[] }>(
    await fetch("/api/entries", { cache: "no-store" }),
  );
  return data.entries;
}

export async function fetchBooks(status?: BookStatus): Promise<BookRecord[]> {
  const url = status ? `/api/books?status=${status}` : "/api/books";
  const data = await parseJson<{ books: BookRecord[] }>(
    await fetch(url, { cache: "no-store" }),
  );
  return data.books;
}

export async function fetchAuthors(): Promise<string[]> {
  const data = await parseJson<{ authors: string[] }>(
    await fetch("/api/authors", { cache: "no-store" }),
  );
  return data.authors;
}

export async function fetchTags(): Promise<string[]> {
  const data = await parseJson<{ tags: string[] }>(
    await fetch("/api/tags", { cache: "no-store" }),
  );
  return data.tags;
}

export async function fetchExport(): Promise<ExportPayload> {
  return parseJson<ExportPayload>(await fetch("/api/export", { cache: "no-store" }));
}

export async function importDataRequest(
  mode: ImportMode,
  data: ExportPayload,
): Promise<{ imported: number }> {
  return parseJson<{ imported: number }>(
    await fetch("/api/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, data }),
    }),
  );
}

export async function createEntryRequest(draft: EntryDraft): Promise<Entry> {
  const data = await parseJson<{ entry: Entry }>(
    await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    }),
  );
  return data.entry;
}

export async function updateEntryRequest(
  id: string,
  draft: EntryDraft,
): Promise<Entry> {
  const data = await parseJson<{ entry: Entry }>(
    await fetch(`/api/entries/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    }),
  );
  return data.entry;
}

export async function deleteEntryRequest(id: string): Promise<void> {
  const response = await fetch(`/api/entries/${id}`, { method: "DELETE" });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Request failed (${response.status})`);
  }
}
