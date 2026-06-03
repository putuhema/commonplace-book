import { relations } from "drizzle-orm";
import {
  index,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const authors = sqliteTable(
  "authors",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [uniqueIndex("authors_normalized_name_idx").on(table.normalizedName)],
);

export const books = sqliteTable(
  "books",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    normalizedTitle: text("normalized_title").notNull(),
    authorId: text("author_id")
      .notNull()
      .references(() => authors.id, { onDelete: "restrict" }),
    status: text("status", { enum: ["reading", "finished", "want"] })
      .notNull()
      .default("reading"),
    finishedAt: text("finished_at"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("books_title_author_idx").on(
      table.normalizedTitle,
      table.authorId,
    ),
    index("books_author_id_idx").on(table.authorId),
    index("books_status_idx").on(table.status),
  ],
);

export const entries = sqliteTable(
  "entries",
  {
    id: text("id").primaryKey(),
    type: text("type", { enum: ["quote", "thought"] }).notNull(),
    content: text("content").notNull(),
    title: text("title"),
    page: text("page"),
    chapter: text("chapter"),
    bookId: text("book_id").references(() => books.id, { onDelete: "set null" }),
    relatedEntryId: text("related_entry_id"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("entries_type_idx").on(table.type),
    index("entries_book_id_idx").on(table.bookId),
    index("entries_updated_at_idx").on(table.updatedAt),
    index("entries_related_entry_id_idx").on(table.relatedEntryId),
  ],
);

export const tags = sqliteTable(
  "tags",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [uniqueIndex("tags_normalized_name_idx").on(table.normalizedName)],
);

export const entryTags = sqliteTable(
  "entry_tags",
  {
    entryId: text("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.entryId, table.tagId] })],
);

export const authorsRelations = relations(authors, ({ many }) => ({
  books: many(books),
}));

export const booksRelations = relations(books, ({ one, many }) => ({
  author: one(authors, {
    fields: [books.authorId],
    references: [authors.id],
  }),
  entries: many(entries),
}));

export const entriesRelations = relations(entries, ({ one, many }) => ({
  book: one(books, {
    fields: [entries.bookId],
    references: [books.id],
  }),
  relatedEntry: one(entries, {
    fields: [entries.relatedEntryId],
    references: [entries.id],
    relationName: "relatedEntry",
  }),
  entryTags: many(entryTags),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  entryTags: many(entryTags),
}));

export const entryTagsRelations = relations(entryTags, ({ one }) => ({
  entry: one(entries, {
    fields: [entryTags.entryId],
    references: [entries.id],
  }),
  tag: one(tags, {
    fields: [entryTags.tagId],
    references: [tags.id],
  }),
}));
