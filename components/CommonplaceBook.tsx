"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  BookStatus,
  Entry,
  EntryDraft,
  ExportPayload,
  FilterType,
  SortOrder,
} from "@/lib/types";
import {
  downloadExport,
  useAuthors,
  useBooks,
  useCreateEntry,
  useDeleteEntry,
  useEntries,
  useImportData,
  useTags,
  useUpdateEntry,
} from "@/lib/hooks/use-entries";
import { pickDailyQuote } from "@/lib/utils";
import { BookIndex } from "./BookIndex";
import { EntryForm } from "./EntryForm";
import { EntryList } from "./EntryList";

export function CommonplaceBook() {
  const { data: entries = [], isLoading, isError, error, refetch } = useEntries();
  const [bookStatusFilter, setBookStatusFilter] = useState<BookStatus | "all">("all");
  const { data: allBooks = [] } = useBooks();
  const books = useMemo(
    () =>
      bookStatusFilter === "all"
        ? allBooks
        : allBooks.filter((book) => book.status === bookStatusFilter),
    [allBooks, bookStatusFilter],
  );
  const { data: authorSuggestions = [] } = useAuthors();
  const { data: allTags = [] } = useTags();
  const createEntry = useCreateEntry();
  const updateEntry = useUpdateEntry();
  const deleteEntry = useDeleteEntry();
  const importData = useImportData();

  const [filter, setFilter] = useState<FilterType>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [highlightEntryId, setHighlightEntryId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Entry | undefined>();
  const [saveError, setSaveError] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isSaving =
    createEntry.isPending ||
    updateEntry.isPending ||
    deleteEntry.isPending ||
    importData.isPending;

  const quoteEntries = useMemo(
    () => entries.filter((e) => e.type === "quote"),
    [entries],
  );

  useEffect(() => {
    if (!panelOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [panelOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }

      if (event.key.toLowerCase() === "n" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        setEditingEntry(undefined);
        setPanelOpen(true);
      }

      if (event.key === "/" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }

      if (event.key === "Escape" && panelOpen) {
        setPanelOpen(false);
        setEditingEntry(undefined);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [panelOpen]);

  const openCreate = useCallback(() => {
    setSaveError(null);
    setEditingEntry(undefined);
    setPanelOpen(true);
  }, []);

  const openEdit = useCallback((entry: Entry) => {
    setSaveError(null);
    setEditingEntry(entry);
    setPanelOpen(true);
  }, []);

  const closePanel = useCallback(() => {
    setPanelOpen(false);
    setEditingEntry(undefined);
  }, []);

  const handleSave = useCallback(
    (draft: EntryDraft) => {
      setSaveError(null);

      if (editingEntry) {
        updateEntry.mutate(
          { id: editingEntry.id, draft },
          {
            onSuccess: closePanel,
            onError: (err) =>
              setSaveError(err instanceof Error ? err.message : "Failed to save"),
          },
        );
        return;
      }

      createEntry.mutate(draft, {
        onSuccess: closePanel,
        onError: (err) =>
          setSaveError(err instanceof Error ? err.message : "Failed to save"),
      });
    },
    [closePanel, createEntry, editingEntry, updateEntry],
  );

  const handleDelete = useCallback(
    (id: string) => {
      if (!window.confirm("Delete this entry?")) return;
      deleteEntry.mutate(id);
    },
    [deleteEntry],
  );

  const handleTagClick = useCallback((tag: string) => {
    setActiveTag((current) => (current === tag ? null : tag));
  }, []);

  const handleExport = useCallback(async () => {
    try {
      await downloadExport();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Export failed");
    }
  }, []);

  const handleImportClick = useCallback(() => {
    importInputRef.current?.click();
  }, []);

  const handleImportFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;

      try {
        const text = await file.text();
        const data = JSON.parse(text) as ExportPayload;
        const merge = window.confirm(
          "OK = merge with existing entries. Cancel = replace everything.",
        );
        await importData.mutateAsync({
          mode: merge ? "merge" : "replace",
          data,
        });
      } catch (err) {
        window.alert(err instanceof Error ? err.message : "Import failed");
      }
    },
    [importData],
  );

  const handleDailyOpen = useCallback(() => {
    const quote = pickDailyQuote(entries);
    if (!quote) return;
    setFilter("quote");
    setActiveBookId(null);
    setActiveTag(null);
    setSearch("");
    setHighlightEntryId(quote.id);
    window.setTimeout(() => setHighlightEntryId(null), 4000);
  }, [entries]);

  const handleBookStatusFilter = useCallback((status: BookStatus | "all") => {
    setBookStatusFilter(status);
    setActiveBookId(null);
  }, []);

  if (isLoading) {
    return (
      <div className="page">
        <p className="empty">Loading…</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="page">
        <p className="empty">
          {error instanceof Error ? error.message : "Could not load entries."}
        </p>
        <button type="button" onClick={() => refetch()} className="link-btn">
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="page">
        <header className="page-header">
          <h1 className="page-title">Commonplace Book</h1>
          <div className="header-actions">
            <button type="button" onClick={handleDailyOpen} className="link-btn">
              Open
            </button>
            <button type="button" onClick={handleExport} className="link-btn">
              Export
            </button>
            <button
              type="button"
              onClick={handleImportClick}
              className="link-btn"
              disabled={importData.isPending}
            >
              Import
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="link-btn"
              disabled={isSaving}
            >
              New
            </button>
          </div>
        </header>

        <input
          ref={importInputRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={handleImportFile}
        />

        <BookIndex
          books={books}
          activeBookId={activeBookId}
          statusFilter={bookStatusFilter}
          onSelectBook={setActiveBookId}
          onStatusFilter={handleBookStatusFilter}
        />

        <div className="toolbar">
          <input
            ref={searchInputRef}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            className="search-input"
          />
          <div className="filters" role="group" aria-label="Filter">
            {(
              [
                ["all", "All"],
                ["quote", "Quotes"],
                ["thought", "Thoughts"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`filter-btn ${filter === value ? "filter-btn-active" : ""}`}
              >
                {label}
              </button>
            ))}
            <span className="filter-sep">·</span>
            <button
              type="button"
              onClick={() => setSortOrder("newest")}
              className={`filter-btn ${sortOrder === "newest" ? "filter-btn-active" : ""}`}
            >
              Newest
            </button>
            <button
              type="button"
              onClick={() => setSortOrder("az")}
              className={`filter-btn ${sortOrder === "az" ? "filter-btn-active" : ""}`}
            >
              A–Z
            </button>
          </div>
          {allTags.length > 0 && (
            <p className="tag-list">
              {allTags.map((tag, i) => (
                <span key={tag}>
                  {i > 0 && " · "}
                  <button
                    type="button"
                    className={activeTag === tag ? "filter-btn-active" : ""}
                    onClick={() => handleTagClick(tag)}
                  >
                    {tag}
                  </button>
                </span>
              ))}
            </p>
          )}
          {activeTag && (
            <p className="tag-note">
              Tag: {activeTag}{" "}
              <button type="button" className="link-btn" onClick={() => setActiveTag(null)}>
                clear
              </button>
            </p>
          )}
        </div>

        <EntryList
          entries={entries}
          filter={filter}
          search={search}
          activeTag={activeTag}
          activeBookId={activeBookId}
          sortOrder={sortOrder}
          highlightEntryId={highlightEntryId}
          onEdit={openEdit}
          onDelete={handleDelete}
          onTagClick={handleTagClick}
        />
      </div>

      {panelOpen && (
        <>
          <div className="panel-bg" onClick={closePanel} />
          <div
            className="panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="panel-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="panel-head">
              <h2 id="panel-title">{editingEntry ? "Edit" : "New entry"}</h2>
              <button type="button" onClick={closePanel} className="link-btn">
                Close
              </button>
            </div>
            <EntryForm
              key={editingEntry?.id ?? "new"}
              entry={editingEntry}
              books={allBooks}
              authorSuggestions={authorSuggestions}
              quoteEntries={quoteEntries}
              onSave={handleSave}
              onCancel={closePanel}
              isSubmitting={isSaving}
            />
            {saveError && <p className="form-error">{saveError}</p>}
          </div>
        </>
      )}
    </>
  );
}
