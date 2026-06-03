"use client";

import { useEffect, useMemo, useRef } from "react";
import type { Entry, FilterType, QuoteEntry, SortOrder } from "@/lib/types";
import { groupQuotesByBook } from "@/lib/utils";
import { BookGroupSection } from "./BookGroupSection";
import { EntryCard } from "./EntryCard";

interface EntryListProps {
  entries: Entry[];
  filter: FilterType;
  search: string;
  activeTag: string | null;
  activeBookId: string | null;
  sortOrder: SortOrder;
  highlightEntryId: string | null;
  onEdit: (entry: Entry) => void;
  onDelete: (id: string) => void;
  onTagClick: (tag: string) => void;
}

function filterEntries(
  entries: Entry[],
  filter: FilterType,
  search: string,
  activeTag: string | null,
  activeBookId: string | null,
): Entry[] {
  const query = search.trim().toLowerCase();

  return entries.filter((entry) => {
    if (filter !== "all" && entry.type !== filter) return false;
    if (activeTag && !entry.tags.includes(activeTag)) return false;
    if (
      activeBookId &&
      (entry.type !== "quote" || entry.bookId !== activeBookId)
    ) {
      return false;
    }
    if (!query) return true;

    const haystack = [
      entry.content,
      ...entry.tags,
      entry.type === "thought" ? entry.title : "",
      entry.type === "quote" ? entry.bookTitle : "",
      entry.type === "quote" ? entry.author : "",
      entry.type === "quote" ? entry.page : "",
      entry.type === "quote" ? entry.chapter : "",
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });
}

export function EntryList({
  entries,
  filter,
  search,
  activeTag,
  activeBookId,
  sortOrder,
  highlightEntryId,
  onEdit,
  onDelete,
  onTagClick,
}: EntryListProps) {
  const highlightRef = useRef<HTMLElement | null>(null);

  const filtered = useMemo(
    () => filterEntries(entries, filter, search, activeTag, activeBookId),
    [entries, filter, search, activeTag, activeBookId],
  );

  const quotes = filtered.filter((entry): entry is QuoteEntry => entry.type === "quote");
  const thoughts = filtered.filter((entry) => entry.type === "thought");
  const bookGroups = useMemo(
    () => (filter !== "thought" ? groupQuotesByBook(quotes, sortOrder) : []),
    [filter, quotes, sortOrder],
  );

  useEffect(() => {
    if (highlightEntryId && highlightRef.current) {
      highlightRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightEntryId, filtered]);

  if (entries.length === 0) {
    return <p className="empty">Nothing written yet.</p>;
  }

  if (filtered.length === 0) {
    return <p className="empty">No matches.</p>;
  }

  const cardProps = (entry: Entry, grouped?: boolean) => ({
    entry,
    grouped,
    highlighted: entry.id === highlightEntryId,
    highlightRef: entry.id === highlightEntryId ? highlightRef : undefined,
    onEdit,
    onDelete,
    onTagClick,
  });

  if (filter !== "thought" && (filter === "quote" || thoughts.length === 0)) {
    return (
      <div className="entry-list">
        {bookGroups.map((group) => (
          <BookGroupSection
            key={group.key}
            group={group}
            highlightEntryId={highlightEntryId}
            highlightRef={highlightRef}
            onEdit={onEdit}
            onDelete={onDelete}
            onTagClick={onTagClick}
          />
        ))}
      </div>
    );
  }

  if (filter === "thought") {
    return (
      <div className="entry-list">
        {thoughts.map((entry) => (
          <EntryCard key={entry.id} {...cardProps(entry)} />
        ))}
      </div>
    );
  }

  return (
    <div className="entry-list">
      {bookGroups.map((group) => (
        <BookGroupSection
          key={group.key}
          group={group}
          highlightEntryId={highlightEntryId}
          highlightRef={highlightRef}
          onEdit={onEdit}
          onDelete={onDelete}
          onTagClick={onTagClick}
        />
      ))}
      {thoughts.length > 0 && (
        <section>
          <p className="section-label">Thoughts</p>
          {thoughts.map((entry) => (
            <EntryCard key={entry.id} {...cardProps(entry)} />
          ))}
        </section>
      )}
    </div>
  );
}
