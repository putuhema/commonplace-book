"use client";

import type { BookGroup, Entry } from "@/lib/types";
import { EntryCard } from "./EntryCard";

interface BookGroupSectionProps {
  group: BookGroup;
  highlightEntryId: string | null;
  highlightRef?: React.RefObject<HTMLElement | null>;
  onEdit: (entry: Entry) => void;
  onDelete: (id: string) => void;
  onTagClick: (tag: string) => void;
}

export function BookGroupSection({
  group,
  highlightEntryId,
  highlightRef,
  onEdit,
  onDelete,
  onTagClick,
}: BookGroupSectionProps) {
  return (
    <section>
      <h2 className="book-group-title">{group.bookTitle}</h2>
      <p className="book-group-author">{group.author}</p>
      <div className="book-group-entries">
        {group.entries.map((entry) => (
          <EntryCard
            key={entry.id}
            entry={entry}
            grouped
            highlighted={entry.id === highlightEntryId}
            highlightRef={
              entry.id === highlightEntryId ? highlightRef : undefined
            }
            onEdit={onEdit}
            onDelete={onDelete}
            onTagClick={onTagClick}
          />
        ))}
      </div>
    </section>
  );
}
