"use client";

import type { BookRecord, BookStatus } from "@/lib/types";

interface BookIndexProps {
  books: BookRecord[];
  activeBookId: string | null;
  statusFilter: BookStatus | "all";
  onSelectBook: (bookId: string | null) => void;
  onStatusFilter: (status: BookStatus | "all") => void;
}

const STATUS_LABELS: Record<BookStatus | "all", string> = {
  all: "All",
  reading: "Reading",
  finished: "Finished",
  want: "Want to read",
};

export function BookIndex({
  books,
  activeBookId,
  statusFilter,
  onSelectBook,
  onStatusFilter,
}: BookIndexProps) {
  if (books.length === 0) return null;

  return (
    <section className="book-index">
      <div className="book-index-filters">
        {(["all", "reading", "finished", "want"] as const).map((status) => (
          <button
            key={status}
            type="button"
            className={`filter-btn ${statusFilter === status ? "filter-btn-active" : ""}`}
            onClick={() => onStatusFilter(status)}
          >
            {STATUS_LABELS[status]}
          </button>
        ))}
      </div>
      <ul className="book-index-list">
        {books.map((book) => (
          <li key={book.id}>
            <button
              type="button"
              className={`book-index-item ${activeBookId === book.id ? "book-index-item-active" : ""}`}
              onClick={() =>
                onSelectBook(activeBookId === book.id ? null : book.id)
              }
            >
              <span className="book-index-title">{book.bookTitle}</span>
              <span className="book-index-meta">
                {book.author} · {book.quoteCount}{" "}
                {book.quoteCount === 1 ? "quote" : "quotes"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {activeBookId && (
        <p className="tag-note">
          Showing one book.{" "}
          <button type="button" className="link-btn" onClick={() => onSelectBook(null)}>
            Show all
          </button>
        </p>
      )}
    </section>
  );
}
