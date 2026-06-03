import type { BookGroup, BookSuggestion, Entry, QuoteEntry, SortOrder } from "./types";

export function generateId(): string {
  return crypto.randomUUID();
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return formatDate(iso);
}

export function parseTags(input: string): string[] {
  return input
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
}

export function formatTags(tags: string[]): string {
  return tags.join(", ");
}

export function bookKey(bookTitle: string, author: string): string {
  return `${bookTitle.trim().toLowerCase()}::${author.trim().toLowerCase()}`;
}

export function compareByDate(
  a: { updatedAt: string },
  b: { updatedAt: string },
  order: "newest" | "oldest",
): number {
  const diff =
    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  return order === "oldest" ? -diff : diff;
}

export function groupQuotesByBook(
  quotes: QuoteEntry[],
  sort: SortOrder,
): BookGroup[] {
  const map = new Map<string, BookGroup>();

  for (const quote of quotes) {
    const key = bookKey(quote.bookTitle, quote.author);
    const existing = map.get(key);
    if (existing) {
      existing.entries.push(quote);
    } else {
      map.set(key, {
        key,
        bookTitle: quote.bookTitle,
        author: quote.author,
        entries: [quote],
      });
    }
  }

  const groups = Array.from(map.values());

  for (const group of groups) {
    group.entries.sort((a, b) => compareByDate(a, b, sort === "oldest" ? "oldest" : "newest"));
  }

  groups.sort((a, b) => {
    if (sort === "az") {
      return a.bookTitle.localeCompare(b.bookTitle, undefined, {
        sensitivity: "base",
      });
    }

    const aLatest = Math.max(
      ...a.entries.map((entry) => new Date(entry.updatedAt).getTime()),
    );
    const bLatest = Math.max(
      ...b.entries.map((entry) => new Date(entry.updatedAt).getTime()),
    );
    return sort === "oldest" ? aLatest - bLatest : bLatest - aLatest;
  });

  return groups;
}

export function getBookSuggestions(entries: Entry[]): BookSuggestion[] {
  const seen = new Map<string, BookSuggestion>();

  for (const entry of entries) {
    if (entry.type !== "quote") continue;
    const key = bookKey(entry.bookTitle, entry.author);
    if (!seen.has(key)) {
      seen.set(key, { bookTitle: entry.bookTitle, author: entry.author });
    }
  }

  return Array.from(seen.values()).sort((a, b) =>
    a.bookTitle.localeCompare(b.bookTitle, undefined, { sensitivity: "base" }),
  );
}

export function formatQuoteForCopy(entry: QuoteEntry): string {
  const location = [
    entry.chapter ? `Ch. ${entry.chapter}` : "",
    entry.page ? `p. ${entry.page}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const lines = [`"${entry.content}"`, `— ${entry.author}, ${entry.bookTitle}`];
  if (location) lines.push(location);
  return lines.join("\n");
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function dateSeed(): number {
  const now = new Date();
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
}

export function pickDailyQuote(allEntries: Entry[]): QuoteEntry | null {
  const quotes = allEntries.filter((e): e is QuoteEntry => e.type === "quote");
  if (quotes.length === 0) return null;
  const seed = dateSeed();
  return quotes[seed % quotes.length] ?? null;
}
