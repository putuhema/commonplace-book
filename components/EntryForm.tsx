"use client";

import { useId, useMemo, useState } from "react";
import type {
  BookRecord,
  BookStatus,
  Entry,
  EntryDraft,
  EntryType,
  QuoteEntry,
} from "@/lib/types";
import { formatTags, parseTags } from "@/lib/utils";

interface EntryFormProps {
  entry?: Entry;
  books?: BookRecord[];
  authorSuggestions?: string[];
  quoteEntries?: QuoteEntry[];
  onSave: (draft: EntryDraft) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function EntryForm({
  entry,
  books = [],
  authorSuggestions = [],
  quoteEntries = [],
  onSave,
  onCancel,
  isSubmitting = false,
}: EntryFormProps) {
  const formId = useId();
  const bookListId = `${formId}-books`;
  const authorListId = `${formId}-authors`;
  const [type, setType] = useState<EntryType>(entry?.type ?? "quote");
  const [title, setTitle] = useState(
    entry?.type === "thought" ? (entry.title ?? "") : "",
  );
  const [content, setContent] = useState(entry?.content ?? "");
  const [bookTitle, setBookTitle] = useState(
    entry?.type === "quote" ? entry.bookTitle : "",
  );
  const [author, setAuthor] = useState(
    entry?.type === "quote" ? entry.author : "",
  );
  const [page, setPage] = useState(
    entry?.type === "quote" ? (entry.page ?? "") : "",
  );
  const [chapter, setChapter] = useState(
    entry?.type === "quote" ? (entry.chapter ?? "") : "",
  );
  const [bookStatus, setBookStatus] = useState<BookStatus>(
    entry?.type === "quote" ? (entry.bookStatus ?? "reading") : "reading",
  );
  const [relatedEntryId, setRelatedEntryId] = useState(
    entry?.type === "thought" ? (entry.relatedEntryId ?? "") : "",
  );
  const [tagsInput, setTagsInput] = useState(formatTags(entry?.tags ?? []));

  const bookTitles = useMemo(
    () => [...new Set(books.map((item) => item.bookTitle))],
    [books],
  );
  const authors = useMemo(
    () => [
      ...new Set([
        ...authorSuggestions,
        ...books.map((item) => item.author),
      ]),
    ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
    [authorSuggestions, books],
  );

  function handleBookTitleChange(value: string) {
    setBookTitle(value);
    const match = books.find(
      (item) => item.bookTitle.toLowerCase() === value.trim().toLowerCase(),
    );
    if (match && !author.trim()) {
      setAuthor(match.author);
      setBookStatus(match.status);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const tags = parseTags(tagsInput);

    if (type === "thought") {
      onSave({
        type: "thought",
        title: title.trim() || undefined,
        content: content.trim(),
        tags,
        relatedEntryId: relatedEntryId || undefined,
      });
      return;
    }

    onSave({
      type: "quote",
      bookTitle: bookTitle.trim(),
      author: author.trim(),
      page: page.trim() || undefined,
      chapter: chapter.trim() || undefined,
      content: content.trim(),
      tags,
      bookStatus,
    });
  }

  const isValid =
    content.trim().length > 0 &&
    (type === "thought" ||
      (bookTitle.trim().length > 0 && author.trim().length > 0));

  return (
    <form onSubmit={handleSubmit} className="entry-form">
      {!entry && (
        <div className="type-toggle">
          {(["quote", "thought"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setType(option)}
              className={`type-pill ${type === option ? "type-pill-active" : ""}`}
            >
              {option === "quote" ? "Quote" : "Thought"}
            </button>
          ))}
        </div>
      )}

      {type === "thought" && (
        <>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (optional)"
            className="field-input"
          />
          {quoteEntries.length > 0 && (
            <select
              value={relatedEntryId}
              onChange={(e) => setRelatedEntryId(e.target.value)}
              className="field-input"
            >
              <option value="">Link to quote (optional)</option>
              {quoteEntries.map((quote) => (
                <option key={quote.id} value={quote.id}>
                  {quote.bookTitle}: {quote.content.slice(0, 60)}
                  {quote.content.length > 60 ? "…" : ""}
                </option>
              ))}
            </select>
          )}
        </>
      )}

      {type === "quote" && (
        <>
          <input
            type="text"
            value={bookTitle}
            onChange={(e) => handleBookTitleChange(e.target.value)}
            list={bookTitles.length > 0 ? bookListId : undefined}
            placeholder="Book"
            className="field-input"
            required
          />
          {bookTitles.length > 0 && (
            <datalist id={bookListId}>
              {bookTitles.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          )}
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            list={authors.length > 0 ? authorListId : undefined}
            placeholder="Author"
            className="field-input"
            required
          />
          {authors.length > 0 && (
            <datalist id={authorListId}>
              {authors.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          )}
          <select
            value={bookStatus}
            onChange={(e) => setBookStatus(e.target.value as BookStatus)}
            className="field-input"
          >
            <option value="reading">Currently reading</option>
            <option value="finished">Finished</option>
            <option value="want">Want to read</option>
          </select>
          <div className="location-fields">
            <input
              type="text"
              value={page}
              onChange={(e) => setPage(e.target.value)}
              placeholder="Page"
              className="field-input"
            />
            <input
              type="text"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="Chapter"
              className="field-input"
            />
          </div>
        </>
      )}

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={type === "quote" ? "Passage" : "Thought"}
        rows={5}
        className="field-input field-textarea"
        required
      />

      <input
        type="text"
        value={tagsInput}
        onChange={(e) => setTagsInput(e.target.value)}
        placeholder="Tags"
        className="field-input"
      />

      <div className="form-actions">
        <button type="button" onClick={onCancel} className="link-btn" disabled={isSubmitting}>
          Cancel
        </button>
        <button type="submit" disabled={!isValid || isSubmitting} className="link-btn">
          Save
        </button>
      </div>
    </form>
  );
}
