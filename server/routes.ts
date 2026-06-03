import { Hono } from "hono";
import type { BookStatus, EntryDraft, ExportPayload, ImportMode } from "@/lib/types";
import {
  createEntry,
  deleteEntry,
  exportData,
  importData,
  listAuthors,
  listBooks,
  listEntries,
  listTags,
  updateEntry,
} from "@/lib/server/entries-service";

function isEntryDraft(value: unknown): value is EntryDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Record<string, unknown>;

  if (draft.type !== "quote" && draft.type !== "thought") return false;
  if (typeof draft.content !== "string" || !draft.content.trim()) return false;
  if (!Array.isArray(draft.tags)) return false;

  if (draft.type === "thought") {
    if (draft.title !== undefined && typeof draft.title !== "string") return false;
    if (
      draft.relatedEntryId !== undefined &&
      typeof draft.relatedEntryId !== "string"
    ) {
      return false;
    }
    return true;
  }

  if (
    draft.bookStatus !== undefined &&
    draft.bookStatus !== "reading" &&
    draft.bookStatus !== "finished" &&
    draft.bookStatus !== "want"
  ) {
    return false;
  }

  return (
    typeof draft.bookTitle === "string" &&
    draft.bookTitle.trim().length > 0 &&
    typeof draft.author === "string" &&
    draft.author.trim().length > 0
  );
}

export const entriesRoutes = new Hono()
  .get("/", async (c) => {
    const items = await listEntries();
    return c.json({ entries: items });
  })
  .post("/", async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!isEntryDraft(body)) {
      return c.json({ error: "Invalid entry payload" }, 400);
    }
    const entry = await createEntry(body);
    return c.json({ entry }, 201);
  })
  .put("/:id", async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json().catch(() => null);
    if (!isEntryDraft(body)) {
      return c.json({ error: "Invalid entry payload" }, 400);
    }
    const entry = await updateEntry(id, body);
    if (!entry) return c.json({ error: "Entry not found" }, 404);
    return c.json({ entry });
  })
  .delete("/:id", async (c) => {
    const id = c.req.param("id");
    const deleted = await deleteEntry(id);
    if (!deleted) return c.json({ error: "Entry not found" }, 404);
    return c.body(null, 204);
  });

export const booksRoutes = new Hono().get("/", async (c) => {
  const status = c.req.query("status") as BookStatus | undefined;
  if (
    status &&
    status !== "reading" &&
    status !== "finished" &&
    status !== "want"
  ) {
    return c.json({ error: "Invalid status filter" }, 400);
  }
  const books = await listBooks(status);
  return c.json({ books });
});

export const authorsRoutes = new Hono().get("/", async (c) => {
  const items = await listAuthors();
  return c.json({ authors: items });
});

export const tagsRoutes = new Hono().get("/", async (c) => {
  const items = await listTags();
  return c.json({ tags: items });
});

export const exportRoutes = new Hono().get("/", async (c) => {
  const data = await exportData();
  return c.json(data);
});

export const importRoutes = new Hono().post("/", async (c) => {
  const body = (await c.req.json().catch(() => null)) as {
    mode?: ImportMode;
    data?: ExportPayload;
  } | null;

  if (
    !body ||
    (body.mode !== "merge" && body.mode !== "replace") ||
    !body.data ||
    body.data.version !== 1
  ) {
    return c.json({ error: "Invalid import payload" }, 400);
  }

  try {
    const result = await importData(body.data, body.mode);
    return c.json(result);
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : "Import failed" },
      400,
    );
  }
});
