"use client";

import { useState } from "react";
import type { Entry, QuoteEntry } from "@/lib/types";
import { copyText, formatQuoteForCopy, formatRelativeDate } from "@/lib/utils";

interface EntryCardProps {
  entry: Entry;
  onEdit: (entry: Entry) => void;
  onDelete: (id: string) => void;
  onTagClick: (tag: string) => void;
  grouped?: boolean;
  highlighted?: boolean;
  highlightRef?: React.RefObject<HTMLElement | null>;
}

export function EntryCard({
  entry,
  onEdit,
  onDelete,
  onTagClick,
  grouped = false,
  highlighted = false,
  highlightRef,
}: EntryCardProps) {
  const isQuote = entry.type === "quote";
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!isQuote) return;
    const ok = await copyText(formatQuoteForCopy(entry as QuoteEntry));
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <article
      ref={highlightRef as React.RefObject<HTMLElement>}
      className={`entry ${highlighted ? "entry-highlight" : ""}`}
    >
      {entry.type === "thought" && entry.title && (
        <h3 className="entry-thought-title">{entry.title}</h3>
      )}

      {entry.type === "thought" && entry.relatedQuote && (
        <blockquote className="entry-linked-quote">
          <p className="entry-text">&ldquo;{entry.relatedQuote.content}&rdquo;</p>
          <p className="entry-source">
            <span className="italic">{entry.relatedQuote.bookTitle}</span>,{" "}
            {entry.relatedQuote.author}
          </p>
        </blockquote>
      )}

      {isQuote ? (
        <>
          <p className="entry-text">&ldquo;{entry.content}&rdquo;</p>
          {(entry.page || entry.chapter) && (
            <p className="entry-source">
              {entry.page && `p. ${entry.page}`}
              {entry.page && entry.chapter && ", "}
              {entry.chapter && `ch. ${entry.chapter}`}
            </p>
          )}
        </>
      ) : (
        <p className="entry-text">{entry.content}</p>
      )}

      {isQuote && !grouped && (
        <p className="entry-source">
          <span className="italic">{entry.bookTitle}</span>, {entry.author}
        </p>
      )}

      {entry.tags.length > 0 && (
        <p className="entry-tags">
          {entry.tags.map((tag, i) => (
            <span key={tag}>
              {i > 0 && " · "}
              <button type="button" onClick={() => onTagClick(tag)}>
                {tag}
              </button>
            </span>
          ))}
        </p>
      )}

      <p className="entry-meta">
        {formatRelativeDate(entry.updatedAt)}
        {" · "}
        {isQuote && (
          <>
            <button type="button" onClick={handleCopy}>
              {copied ? "copied" : "copy"}
            </button>
            {" · "}
          </>
        )}
        <button type="button" onClick={() => onEdit(entry)}>
          edit
        </button>
        {" · "}
        <button type="button" onClick={() => onDelete(entry.id)}>
          delete
        </button>
      </p>
    </article>
  );
}
