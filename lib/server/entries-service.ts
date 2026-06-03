import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  authors,
  books,
  entries,
  entryTags,
  tags,
} from "@/db/schema";
import type {
  BookRecord,
  BookStatus,
  Entry,
  EntryDraft,
  ExportPayload,
  ImportMode,
  RelatedQuoteSnippet,
} from "@/lib/types";
import { generateId } from "@/lib/utils";
import { normalizeText } from "./normalize";

type DbExecutor = Pick<typeof db, "select" | "insert" | "update" | "delete">;

type EntryRow = typeof entries.$inferSelect & {
  book:
    | (typeof books.$inferSelect & {
        author: typeof authors.$inferSelect;
      })
    | null;
  entryTags: Array<{ tag: typeof tags.$inferSelect }>;
  relatedEntry?:
    | (typeof entries.$inferSelect & {
        book:
          | (typeof books.$inferSelect & {
              author: typeof authors.$inferSelect;
            })
          | null;
      })
    | null;
};

function mapRelatedQuote(row: NonNullable<EntryRow["relatedEntry"]>): RelatedQuoteSnippet | undefined {
  if (row.type !== "quote" || !row.book) return undefined;
  return {
    id: row.id,
    content: row.content,
    bookTitle: row.book.title,
    author: row.book.author.name,
    page: row.page ?? undefined,
    chapter: row.chapter ?? undefined,
  };
}

function mapEntry(row: EntryRow): Entry {
  const tagNames = row.entryTags.map((item) => item.tag.name);

  if (row.type === "thought") {
    return {
      id: row.id,
      type: "thought",
      content: row.content,
      title: row.title ?? undefined,
      tags: tagNames,
      relatedEntryId: row.relatedEntryId ?? undefined,
      relatedQuote: row.relatedEntry ? mapRelatedQuote(row.relatedEntry) : undefined,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  if (!row.book) {
    throw new Error(`Quote entry ${row.id} is missing book data`);
  }

  return {
    id: row.id,
    type: "quote",
    content: row.content,
    bookTitle: row.book.title,
    author: row.book.author.name,
    bookId: row.book.id,
    page: row.page ?? undefined,
    chapter: row.chapter ?? undefined,
    bookStatus: row.book.status,
    tags: tagNames,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const entryWithRelations = {
  book: { with: { author: true } },
  entryTags: { with: { tag: true } },
  relatedEntry: {
    with: {
      book: { with: { author: true } },
    },
  },
} as const;

async function findOrCreateAuthor(
  executor: DbExecutor,
  name: string,
  now: string,
) {
  const normalizedName = normalizeText(name);
  const existing = await executor
    .select()
    .from(authors)
    .where(eq(authors.normalizedName, normalizedName))
    .limit(1);

  if (existing[0]) return existing[0];

  const created = {
    id: generateId(),
    name: name.trim(),
    normalizedName,
    createdAt: now,
  };
  await executor.insert(authors).values(created);
  return created;
}

async function findOrCreateBook(
  executor: DbExecutor,
  title: string,
  authorId: string,
  now: string,
  status?: BookStatus,
) {
  const normalizedTitle = normalizeText(title);
  const existing = await executor
    .select()
    .from(books)
    .where(
      and(
        eq(books.normalizedTitle, normalizedTitle),
        eq(books.authorId, authorId),
      ),
    )
    .limit(1);

  if (existing[0]) {
    if (status && status !== existing[0].status) {
      await executor
        .update(books)
        .set({
          status,
          finishedAt: status === "finished" ? now : null,
        })
        .where(eq(books.id, existing[0].id));
      return { ...existing[0], status };
    }
    return existing[0];
  }

  const bookStatus = status ?? "reading";
  const created = {
    id: generateId(),
    title: title.trim(),
    normalizedTitle,
    authorId,
    status: bookStatus,
    finishedAt: bookStatus === "finished" ? now : null,
    createdAt: now,
  };
  await executor.insert(books).values(created);
  return created;
}

async function syncEntryTags(
  executor: DbExecutor,
  entryId: string,
  tagNames: string[],
  now: string,
) {
  await executor.delete(entryTags).where(eq(entryTags.entryId, entryId));
  if (tagNames.length === 0) return;

  const tagRows = [];
  for (const name of tagNames) {
    const normalizedName = normalizeText(name);
    const existing = await executor
      .select()
      .from(tags)
      .where(eq(tags.normalizedName, normalizedName))
      .limit(1);

    const tag =
      existing[0] ??
      (
        await executor
          .insert(tags)
          .values({
            id: generateId(),
            name,
            normalizedName,
            createdAt: now,
          })
          .returning()
      )[0];
    tagRows.push(tag);
  }

  await executor.insert(entryTags).values(
    tagRows.map((tag) => ({ entryId, tagId: tag.id })),
  );
}

async function fetchEntryById(id: string): Promise<Entry | null> {
  const row = await db.query.entries.findFirst({
    where: eq(entries.id, id),
    with: entryWithRelations,
  });
  return row ? mapEntry(row as EntryRow) : null;
}

export async function listAuthors(): Promise<string[]> {
  const rows = await db.query.authors.findMany({
    orderBy: [asc(authors.name)],
  });
  return rows.map((row) => row.name);
}

export async function listTags(): Promise<string[]> {
  const rows = await db.query.tags.findMany({
    orderBy: [asc(tags.name)],
  });
  return rows.map((row) => row.name);
}

export async function listEntries(): Promise<Entry[]> {
  const rows = await db.query.entries.findMany({
    orderBy: [desc(entries.updatedAt)],
    with: entryWithRelations,
  });
  return rows.map((row) => mapEntry(row as EntryRow));
}

export async function listBooks(statusFilter?: BookStatus): Promise<BookRecord[]> {
  const rows = await db.query.books.findMany({
    where: statusFilter ? eq(books.status, statusFilter) : undefined,
    with: {
      author: true,
      entries: { where: eq(entries.type, "quote") },
    },
    orderBy: [asc(books.title)],
  });

  return rows.map((book) => ({
    id: book.id,
    bookTitle: book.title,
    author: book.author.name,
    quoteCount: book.entries.length,
    status: book.status,
  }));
}

/** @deprecated alias */
export async function listBookSuggestions(): Promise<BookRecord[]> {
  return listBooks();
}

export async function createEntry(draft: EntryDraft): Promise<Entry> {
  const now = new Date().toISOString();
  const id = generateId();
  let bookId: string | null = null;

  if (draft.type === "quote") {
    const author = await findOrCreateAuthor(db, draft.author, now);
    const book = await findOrCreateBook(
      db,
      draft.bookTitle,
      author.id,
      now,
      draft.bookStatus,
    );
    bookId = book.id;
  }

  await db.insert(entries).values({
    id,
    type: draft.type,
    content: draft.content.trim(),
    title: draft.type === "thought" ? draft.title?.trim() || null : null,
    page: draft.type === "quote" ? draft.page?.trim() || null : null,
    chapter: draft.type === "quote" ? draft.chapter?.trim() || null : null,
    bookId,
    relatedEntryId:
      draft.type === "thought" ? draft.relatedEntryId ?? null : null,
    createdAt: now,
    updatedAt: now,
  });

  await syncEntryTags(db, id, draft.tags, now);
  const created = await fetchEntryById(id);
  if (!created) throw new Error("Failed to load entry after create");
  return created;
}

export async function updateEntry(
  id: string,
  draft: EntryDraft,
): Promise<Entry | null> {
  const existing = await db.query.entries.findFirst({
    where: eq(entries.id, id),
  });
  if (!existing) return null;

  const now = new Date().toISOString();
  let bookId: string | null = null;

  if (draft.type === "quote") {
    const author = await findOrCreateAuthor(db, draft.author, now);
    const book = await findOrCreateBook(
      db,
      draft.bookTitle,
      author.id,
      now,
      draft.bookStatus,
    );
    bookId = book.id;
  }

  await db
    .update(entries)
    .set({
      type: draft.type,
      content: draft.content.trim(),
      title: draft.type === "thought" ? draft.title?.trim() || null : null,
      page: draft.type === "quote" ? draft.page?.trim() || null : null,
      chapter: draft.type === "quote" ? draft.chapter?.trim() || null : null,
      bookId,
      relatedEntryId:
        draft.type === "thought" ? draft.relatedEntryId ?? null : null,
      updatedAt: now,
    })
    .where(eq(entries.id, id));

  await syncEntryTags(db, id, draft.tags, now);
  return fetchEntryById(id);
}

export async function deleteEntry(id: string): Promise<boolean> {
  const existing = await db.query.entries.findFirst({
    where: eq(entries.id, id),
  });
  if (!existing) return false;
  await db.delete(entries).where(eq(entries.id, id));
  return true;
}

export async function exportData(): Promise<ExportPayload> {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    entries: await listEntries(),
  };
}

async function clearAllData(executor: DbExecutor) {
  await executor.delete(entryTags);
  await executor.delete(entries);
  await executor.delete(tags);
  await executor.delete(books);
  await executor.delete(authors);
}

async function upsertImportedEntry(
  executor: DbExecutor,
  entry: Entry,
  now: string,
) {
  if (entry.type === "quote") {
    const author = await findOrCreateAuthor(executor, entry.author, now);
    const book = await findOrCreateBook(
      executor,
      entry.bookTitle,
      author.id,
      entry.createdAt,
      entry.bookStatus,
    );

    const existing = await executor
      .select()
      .from(entries)
      .where(eq(entries.id, entry.id))
      .limit(1);

    if (existing[0]) {
      await executor
        .update(entries)
        .set({
          type: "quote",
          content: entry.content.trim(),
          title: null,
          page: entry.page?.trim() || null,
          chapter: entry.chapter?.trim() || null,
          bookId: book.id,
          relatedEntryId: null,
          updatedAt: now,
        })
        .where(eq(entries.id, entry.id));
    } else {
      await executor.insert(entries).values({
        id: entry.id,
        type: "quote",
        content: entry.content.trim(),
        title: null,
        page: entry.page?.trim() || null,
        chapter: entry.chapter?.trim() || null,
        bookId: book.id,
        relatedEntryId: null,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
      });
    }

    await syncEntryTags(executor, entry.id, entry.tags, now);
    return;
  }

  const existing = await executor
    .select()
    .from(entries)
    .where(eq(entries.id, entry.id))
    .limit(1);

  const values = {
    type: "thought" as const,
    content: entry.content.trim(),
    title: entry.title?.trim() || null,
    page: null,
    chapter: null,
    bookId: null,
    relatedEntryId: entry.relatedEntryId ?? null,
    updatedAt: now,
  };

  if (existing[0]) {
    await executor.update(entries).set(values).where(eq(entries.id, entry.id));
  } else {
    await executor.insert(entries).values({
      id: entry.id,
      ...values,
      createdAt: entry.createdAt,
    });
  }

  await syncEntryTags(executor, entry.id, entry.tags, now);
}

export async function importData(
  payload: ExportPayload,
  mode: ImportMode,
): Promise<{ imported: number }> {
  if (payload.version !== 1 || !Array.isArray(payload.entries)) {
    throw new Error("Invalid import file");
  }

  const now = new Date().toISOString();

  if (mode === "replace") {
    await clearAllData(db);
  }

  const quotes = payload.entries.filter((e) => e.type === "quote");
  const thoughts = payload.entries.filter((e) => e.type === "thought");

  for (const entry of quotes) {
    await upsertImportedEntry(db, entry, now);
  }
  for (const entry of thoughts) {
    await upsertImportedEntry(db, entry, now);
  }

  return { imported: payload.entries.length };
}

export async function updateBookStatus(
  bookId: string,
  status: BookStatus,
): Promise<boolean> {
  const existing = await db.query.books.findFirst({
    where: eq(books.id, bookId),
  });
  if (!existing) return false;

  const now = new Date().toISOString();
  await db
    .update(books)
    .set({
      status,
      finishedAt: status === "finished" ? now : null,
    })
    .where(eq(books.id, bookId));
  return true;
}
