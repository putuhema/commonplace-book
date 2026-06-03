export type EntryType = "thought" | "quote";

export type BookStatus = "reading" | "finished" | "want";

export type SortOrder = "newest" | "oldest" | "az";

export type ImportMode = "merge" | "replace";

export interface RelatedQuoteSnippet {
  id: string;
  content: string;
  bookTitle: string;
  author: string;
  page?: string;
  chapter?: string;
}

export interface BaseEntry {
  id: string;
  type: EntryType;
  content: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
}

export interface ThoughtEntry extends BaseEntry {
  type: "thought";
  title?: string;
  relatedEntryId?: string;
  relatedQuote?: RelatedQuoteSnippet;
}

export interface QuoteEntry extends BaseEntry {
  type: "quote";
  bookTitle: string;
  author: string;
  bookId?: string;
  page?: string;
  chapter?: string;
  bookStatus?: BookStatus;
}

export type Entry = ThoughtEntry | QuoteEntry;

export type ThoughtDraft = Omit<
  ThoughtEntry,
  "id" | "createdAt" | "updatedAt" | "relatedQuote"
>;

export type QuoteDraft = Omit<QuoteEntry, "id" | "createdAt" | "updatedAt">;

export type EntryDraft = ThoughtDraft | QuoteDraft;

export type FilterType = "all" | EntryType;

export interface BookGroup {
  key: string;
  bookTitle: string;
  author: string;
  entries: QuoteEntry[];
}

export interface BookRecord {
  id: string;
  bookTitle: string;
  author: string;
  quoteCount: number;
  status: BookStatus;
}

/** @deprecated use BookRecord */
export type BookSuggestion = Pick<BookRecord, "bookTitle" | "author">;

export interface ExportPayload {
  version: 1;
  exportedAt: string;
  entries: Entry[];
}

export interface ImportRequest {
  mode: ImportMode;
  data: ExportPayload;
}
