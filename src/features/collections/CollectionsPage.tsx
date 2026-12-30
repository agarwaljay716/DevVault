'use client';

import { FormEvent, ReactNode, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  FolderHeart,
  FolderPlus,
  Layers,
  LockKeyhole,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Phase2Shell, usePhase2 } from '@/components/layout/Phase2Shell';
import {
  addCollectionItem,
  createCollection,
  deleteCollection,
  getCollectionDetail,
  listCollections,
  removeCollectionItem,
  searchCatalogForCollection,
  updateCollection,
  type CollectionSort,
} from '@/lib/collections';
import { catalogEntryHref, phase2ErrorMessage, recordRecentView } from '@/lib/phase2-data';
import { CatalogEntry, CollectionDetail, CollectionSummary } from '@/types/phase2';

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

function Dialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal-pop max-h-[88vh] w-full overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-float sm:p-7 ${
          wide ? 'max-w-3xl' : 'max-w-lg'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--text)]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

function CollectionFormDialog({
  initial,
  onClose,
  onSubmit,
}: {
  initial?: CollectionSummary | null;
  onClose: () => void;
  onSubmit: (name: string, description: string) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit(name, description);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the collection.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog title={initial ? 'Edit collection' : 'Create collection'} onClose={onClose}>
      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <div>
          <label htmlFor="collection-name" className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            Name
          </label>
          <input
            id="collection-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
            autoFocus
            placeholder="e.g. Backend deep dive"
            className="input-shell mt-1.5"
          />
        </div>
        <div>
          <label htmlFor="collection-description" className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            Description <span className="font-normal normal-case">(optional)</span>
          </label>
          <textarea
            id="collection-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="What is this collection for?"
            className="input-shell mt-1.5"
          />
          <p className="mt-1 text-right text-[11px] text-[var(--text-muted)]">{description.length}/500</p>
        </div>
        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-[var(--border)] px-4 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Saving…' : initial ? 'Save changes' : 'Create collection'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function AddItemDialog({
  collection,
  onClose,
  onAdded,
}: {
  collection: CollectionDetail;
  onClose: () => void;
  onAdded: (detail: CollectionDetail) => void;
}) {
  const [itemType, setItemType] = useState<'RESOURCE' | 'BOOK'>('RESOURCE');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CatalogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const existingKeys = new Set(collection.items.map((item) => `${item.item_type}:${item.item_id}`));

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(() => {
      void searchCatalogForCollection(query, itemType)
        .then((entries) => {
          if (active) setResults(entries);
        })
        .catch((err) => {
          if (active) setError(phase2ErrorMessage(err));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, itemType]);

  const handleAdd = async (entry: CatalogEntry) => {
    setAddingId(entry.id);
    setError(null);
    try {
      await addCollectionItem(collection.id, itemType, entry.id);
      onAdded(await getCollectionDetail(collection.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add item.');
    } finally {
      setAddingId(null);
    }
  };

  return (
    <Dialog title="Add to collection" onClose={onClose} wide>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-1">
          {(['RESOURCE', 'BOOK'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setItemType(type)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                itemType === type
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {type === 'BOOK' ? 'Books' : 'Resources'}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${itemType === 'BOOK' ? 'books' : 'resources'} by title…`}
            aria-label="Search catalog items"
            className="input-shell pl-9"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="mt-4 max-h-[45vh] space-y-2 overflow-y-auto pr-1">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => <div key={index} className="skeleton h-14 rounded-xl" />)
        ) : results.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-5 text-center text-xs text-[var(--text-muted)]">
            No matching published {itemType === 'BOOK' ? 'books' : 'resources'} found.
          </p>
        ) : (
          results.map((entry) => {
            const alreadyAdded = existingKeys.has(`${itemType}:${entry.id}`);
            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text)]">{entry.title}</p>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{entry.subtitle || entry.metric}</p>
                </div>
                <button
                  type="button"
                  disabled={alreadyAdded || addingId === entry.id}
                  onClick={() => void handleAdd(entry)}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--surface-2)] disabled:opacity-45"
                >
                  {alreadyAdded ? (
                    'Added'
                  ) : addingId === entry.id ? (
                    'Adding…'
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" /> Add
                    </>
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>
    </Dialog>
  );
}

function CollectionsContent() {
  const { session, sessionLoading, openAuth, notify } = usePhase2();
  const searchParams = useSearchParams();
  const requestedId = searchParams.get('collection');

  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<CollectionSort>('updated');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formState, setFormState] = useState<{ open: boolean; initial: CollectionSummary | null }>({ open: false, initial: null });
  const [detail, setDetail] = useState<CollectionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CollectionSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async () => {
    if (!session) {
      setCollections([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setCollections(await listCollections(session.user.id, { query, sort }));
    } catch (err) {
      setError(phase2ErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [session, query, sort]);

  useEffect(() => {
    if (!sessionLoading) void loadList();
  }, [loadList, sessionLoading, reloadKey]);

  useEffect(() => {
    if (!session || !requestedId || error) return;
    let active = true;
    setDetailLoading(true);
    void getCollectionDetail(requestedId)
      .then((result) => {
        if (active) setDetail(result);
      })
      .catch((err) => {
        if (active) notify('Could not open collection', phase2ErrorMessage(err), 'warning');
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session, requestedId, error, notify, reloadKey]);

  const handleSubmitForm = async (name: string, description: string) => {
    if (!session) return;
    if (formState.initial) {
      await updateCollection(formState.initial.id, name, description);
      notify('Collection updated', name);
    } else {
      const created = await createCollection(session.user.id, name, description);
      notify('Collection created', name);
      setDetail({ ...created, item_count: 0, items: [] });
    }
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCollection(deleteTarget.id);
      if (detail?.id === deleteTarget.id) setDetail(null);
      notify('Collection deleted', deleteTarget.name, 'info');
      setDeleteTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      notify('Delete failed', phase2ErrorMessage(err), 'warning');
    } finally {
      setDeleting(false);
    }
  };

  const handleRemoveItem = async (itemType: 'RESOURCE' | 'BOOK', itemId: string) => {
    if (!detail) return;
    try {
      await removeCollectionItem(detail.id, itemType, itemId);
      setDetail(await getCollectionDetail(detail.id));
      setReloadKey((k) => k + 1);
      notify('Item removed', undefined, 'info');
    } catch (err) {
      notify('Could not remove item', phase2ErrorMessage(err), 'warning');
    }
  };

  if (sessionLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading collections">
        <div className="skeleton h-32 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton h-52 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center shadow-card sm:px-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]">
          <LockKeyhole className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-[var(--text)]">Your collections</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
          Sign in to create private collections of DEVVAULT resources and books. Only you can view and edit your collections.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuth('signin')}
            className="tactile-btn inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)]"
          >
            Sign in <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => openAuth('signup')}
            className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]"
          >
            Create account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card sm:p-8 lg:flex-row lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
            <FolderHeart className="h-3.5 w-3.5" /> Personal workspace
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-4xl">
            Collections
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--text-muted)]">
            Organize saved resources and books into focused, private groups protected by owner-only access rules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormState({ open: true, initial: null })}
          className="tactile-btn inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
        >
          <FolderPlus className="h-4 w-4" /> New collection
        </button>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search collections by name or description…"
            aria-label="Search collections"
            className="input-shell pl-10"
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
          Sort
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as CollectionSort)}
            className="input-shell w-auto font-medium"
          >
            <option value="updated">Recently updated</option>
            <option value="created">Newest created</option>
            <option value="name">Name A–Z</option>
            <option value="items">Most items</option>
          </select>
        </label>
      </div>

      {error ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="font-display text-lg font-semibold text-[var(--text)]">Could not load collections</p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)]"
          >
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="skeleton h-52 rounded-2xl" />
          ))}
        </div>
      ) : collections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center">
          <FolderHeart className="mx-auto h-8 w-8 text-[var(--accent)]" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[var(--text)]">
            {query ? 'No matching collections' : 'No collections yet'}
          </h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {query ? 'Try a different search term.' : 'Create your first collection, then add resources and books from the DEVVAULT catalog.'}
          </p>
          {!query && (
            <button
              type="button"
              onClick={() => setFormState({ open: true, initial: null })}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary-fg)]"
            >
              <Plus className="h-4 w-4" /> Create collection
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <article
              key={collection.id}
              className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card transition hover:border-[var(--border-strong)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg font-bold text-[var(--text)]">{collection.name}</h2>
                  <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-[var(--text-muted)]">
                    {collection.description || 'No description added yet.'}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--text)]">
                  <Layers className="h-3.5 w-3.5 text-[var(--accent)]" /> {collection.item_count}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> Created {formatDate(collection.created_at)}
                </span>
                <span>Updated {formatDate(collection.updated_at)}</span>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={async () => {
                    setDetailLoading(true);
                    try {
                      setDetail(await getCollectionDetail(collection.id));
                    } catch (err) {
                      notify('Could not open collection', phase2ErrorMessage(err), 'warning');
                    } finally {
                      setDetailLoading(false);
                    }
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3.5 text-xs font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
                >
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFormState({ open: true, initial: collection })}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(collection)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 text-xs font-medium text-[var(--text-muted)] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {(detail || detailLoading) && (
        <Dialog title={detail ? detail.name : 'Opening collection…'} onClose={() => setDetail(null)} wide>
          {detailLoading || !detail ? (
            <div className="space-y-3">
              <div className="skeleton h-10 rounded-xl" />
              <div className="skeleton h-16 rounded-xl" />
              <div className="skeleton h-16 rounded-xl" />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[var(--text-muted)]">
                  {detail.description || 'No description'} · {detail.item_count}{' '}
                  {detail.item_count === 1 ? 'item' : 'items'} · Updated {formatDate(detail.updated_at)}
                </p>
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--primary)] px-4 text-xs font-semibold text-[var(--primary-fg)]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add item
                </button>
              </div>
              {detail.items.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center text-xs text-[var(--text-muted)]">
                  This collection is empty. Use &ldquo;Add item&rdquo; to include published resources or books.
                </p>
              ) : (
                <div className="max-h-[45vh] space-y-2 overflow-y-auto pr-1">
                  {detail.items.map((item) => (
                    <div
                      key={`${item.item_type}:${item.item_id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text)]">
                          {item.entry?.title ?? item.item_id}
                        </p>
                        <p className="mt-0.5 flex items-center gap-2 truncate text-xs text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold uppercase">
                            {item.item_type === 'BOOK' ? <BookOpen className="h-3 w-3" /> : <Layers className="h-3 w-3" />}
                            {item.item_type === 'BOOK' ? 'Book' : 'Resource'}
                          </span>
                          {item.entry?.subtitle || 'Unavailable catalog item'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.entry && (
                          <Link
                            href={catalogEntryHref(item.entry)}
                            onClick={() => void recordRecentView(item.item_type === 'BOOK' ? 'BOOK' : 'RESOURCE', item.item_id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                            aria-label={`Open ${item.entry.title}`}
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleRemoveItem(item.item_type, item.item_id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-rose-300 hover:text-rose-600"
                          aria-label={`Remove ${item.entry?.title ?? item.item_id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Dialog>
      )}

      {addOpen && detail && (
        <AddItemDialog
          collection={detail}
          onClose={() => setAddOpen(false)}
          onAdded={(updated) => {
            setDetail(updated);
            setReloadKey((k) => k + 1);
            notify('Item added', undefined);
          }}
        />
      )}

      {formState.open && (
        <CollectionFormDialog
          initial={formState.initial}
          onClose={() => setFormState({ open: false, initial: null })}
          onSubmit={handleSubmitForm}
        />
      )}

      {deleteTarget && (
        <Dialog title="Delete collection" onClose={() => setDeleteTarget(null)}>
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            Delete <strong className="text-[var(--text)]">{deleteTarget.name}</strong>? Its {deleteTarget.item_count} saved item references will be removed. Your resources and books themselves are not affected.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="h-10 rounded-xl border border-[var(--border)] px-4 text-sm font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleDelete()}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" /> {deleting ? 'Deleting…' : 'Delete collection'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

export function CollectionsPage() {
  return (
    <Phase2Shell active="collections">
      <CollectionsContent />
    </Phase2Shell>
  );
}
