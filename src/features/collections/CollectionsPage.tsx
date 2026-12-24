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

function Dialog({ title, onClose, children, wide = false }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F1115]/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal-pop w-full max-h-[88vh] overflow-y-auto rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-6 shadow-2xl dark:border-[#343B45] dark:bg-[#171A1F] sm:p-7 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-full p-1.5 text-[#4B5563] transition hover:bg-[#E5E7EB] hover:text-[#0F1115] dark:text-[#9CA3AF] dark:hover:bg-[#2A2F36] dark:hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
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
          <label htmlFor="collection-name" className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#4B5563] dark:text-[#9CA3AF]">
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
            className="mt-1.5 h-11 w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 text-sm text-[#0F1115] outline-none transition focus:border-[#4B5563] dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]"
          />
        </div>
        <div>
          <label htmlFor="collection-description" className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#4B5563] dark:text-[#9CA3AF]">
            Description <span className="font-normal normal-case">(optional)</span>
          </label>
          <textarea
            id="collection-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="What is this collection for?"
            className="mt-1.5 w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-sm text-[#0F1115] outline-none transition focus:border-[#4B5563] dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]"
          />
          <p className="mt-1 text-right text-[11px] text-[#9CA3AF]">{description.length}/500</p>
        </div>
        {error && <p role="alert" className="rounded-xl border border-[#D1D5DB] bg-[#F3F4F6] px-3 py-2 text-xs text-[#0F1115] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#F3F4F6]">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="h-10 rounded-full border border-[#D1D5DB] px-5 text-sm font-medium text-[#4B5563] transition hover:bg-white dark:border-[#343B45] dark:text-[#9CA3AF] dark:hover:bg-[#2A2F36]">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0F1115] px-5 text-sm font-semibold text-[#F3F4F6] transition hover:bg-[#2A2F36] disabled:opacity-50 dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-white"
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
        .then((entries) => { if (active) setResults(entries); })
        .catch((err) => { if (active) setError(phase2ErrorMessage(err)); })
        .finally(() => { if (active) setLoading(false); });
    }, 220);
    return () => { active = false; window.clearTimeout(timer); };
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
        <div className="inline-flex rounded-full border border-[#D1D5DB] bg-white p-1 dark:border-[#343B45] dark:bg-[#1F252C]">
          {(['RESOURCE', 'BOOK'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setItemType(type)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                itemType === type
                  ? 'bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                  : 'text-[#4B5563] dark:text-[#9CA3AF]'
              }`}
            >
              {type === 'BOOK' ? 'Books' : 'Resources'}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${itemType === 'BOOK' ? 'books' : 'resources'} by title…`}
            aria-label="Search catalog items"
            className="h-10 w-full rounded-xl border border-[#D1D5DB] bg-white pl-9 pr-3 text-sm text-[#0F1115] outline-none transition focus:border-[#4B5563] dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]"
          />
        </div>
      </div>

      {error && <p role="alert" className="mt-3 rounded-xl border border-[#D1D5DB] bg-[#F3F4F6] px-3 py-2 text-xs text-[#0F1115] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#F3F4F6]">{error}</p>}

      <div className="mt-4 max-h-[45vh] space-y-2 overflow-y-auto pr-1">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => <div key={index} className="skeleton h-14 rounded-xl" />)
        ) : results.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#D1D5DB] p-5 text-center text-xs text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">
            No matching published {itemType === 'BOOK' ? 'books' : 'resources'} found.
          </p>
        ) : (
          results.map((entry) => {
            const alreadyAdded = existingKeys.has(`${itemType}:${entry.id}`);
            return (
              <div key={entry.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#D5DAE0]/80 bg-white px-4 py-2.5 dark:border-[#2A2F36] dark:bg-[#1A1E24]">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{entry.title}</p>
                  <p className="mt-0.5 truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">{entry.subtitle || entry.metric}</p>
                </div>
                <button
                  type="button"
                  disabled={alreadyAdded || addingId === entry.id}
                  onClick={() => void handleAdd(entry)}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#D1D5DB] px-3 text-xs font-semibold text-[#0F1115] transition hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#343B45] dark:text-[#F3F4F6] dark:hover:bg-[#2A2F36]"
                >
                  {alreadyAdded ? 'Added' : addingId === entry.id ? 'Adding…' : <><Plus className="h-3.5 w-3.5" /> Add</>}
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
    if (!session) { setCollections([]); return; }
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
      .then((result) => { if (active) setDetail(result); })
      .catch((err) => { if (active) notify('Could not open collection', phase2ErrorMessage(err), 'warning'); })
      .finally(() => { if (active) setDetailLoading(false); });
    return () => { active = false; };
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
        <div className="skeleton h-32 rounded-[28px]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="skeleton h-52 rounded-[24px]" />)}
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-xl rounded-[28px] border border-[#D5DAE0] bg-[#FAFBFC] px-6 py-12 text-center dark:border-[#343B45] dark:bg-[#171A1F] sm:px-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D1D5DB] bg-white text-[#0F1115] dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]">
          <LockKeyhole className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-[#0F1115] dark:text-[#F3F4F6]">Your collections</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
          Sign in to create private collections of DEVVAULT resources and books. Only you can view and edit your collections.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => openAuth('signin')} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0F1115] px-6 text-sm font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]">
            Sign in <ArrowRight className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => openAuth('signup')} className="inline-flex h-11 items-center rounded-full border border-[#9CA3AF] px-6 text-sm font-semibold text-[#0F1115] dark:border-[#4B5563] dark:text-[#F3F4F6]">
            Create account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-5 rounded-[28px] border border-[#D5DAE0] bg-[#FAFBFC] p-6 dark:border-[#343B45] dark:bg-[linear-gradient(180deg,#1A1E24_0%,#12151A_100%)] sm:p-8 lg:flex-row lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#4B5563] dark:text-[#9CA3AF]">
            <FolderHeart className="h-3.5 w-3.5" /> Personal workspace
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[#0F1115] dark:text-[#F3F4F6] sm:text-4xl">Collections</h1>
          <p className="mt-2 max-w-xl text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Organize saved resources and books into focused, private groups. Every collection is protected by owner-only access rules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormState({ open: true, initial: null })}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#0F1115] px-6 text-sm font-semibold text-[#F3F4F6] transition hover:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-white"
        >
          <FolderPlus className="h-4 w-4" /> New collection
        </button>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search collections by name or description…"
            aria-label="Search collections"
            className="h-11 w-full rounded-xl border border-[#D1D5DB] bg-white pl-10 pr-3 text-sm text-[#0F1115] outline-none transition focus:border-[#4B5563] dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6]"
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
          Sort
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as CollectionSort)}
            className="h-11 rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm font-medium text-[#0F1115] outline-none dark:border-[#343B45] dark:bg-[#171A1F] dark:text-[#F3F4F6]"
          >
            <option value="updated">Recently updated</option>
            <option value="created">Newest created</option>
            <option value="name">Name A–Z</option>
            <option value="items">Most items</option>
          </select>
        </label>
      </div>

      {error ? (
        <div className="rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-8 text-center dark:border-[#343B45] dark:bg-[#171A1F]">
          <p className="font-display text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">Could not load collections</p>
          <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">{error}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-[#0F1115] px-5 text-sm font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => <div key={index} className="skeleton h-56 rounded-[24px]" />)}
        </div>
      ) : collections.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-[#D1D5DB] bg-[#FAFBFC] p-10 text-center dark:border-[#343B45] dark:bg-[#171A1F]">
          <FolderHeart className="mx-auto h-8 w-8 text-[#4B5563] dark:text-[#9CA3AF]" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[#0F1115] dark:text-[#F3F4F6]">
            {query ? 'No matching collections' : 'No collections yet'}
          </h2>
          <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            {query ? 'Try a different search term.' : 'Create your first collection, then add resources and books from the DEVVAULT catalog.'}
          </p>
          {!query && (
            <button type="button" onClick={() => setFormState({ open: true, initial: null })} className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[#0F1115] px-5 text-sm font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]">
              <Plus className="h-4 w-4" /> Create collection
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <article
              key={collection.id}
              className="flex flex-col rounded-[24px] border border-[#D5DAE0] bg-[#FAFBFC] p-5 transition hover:border-[#9CA3AF] dark:border-[#343B45] dark:bg-[#171A1F] dark:hover:border-[#4B5563]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-lg font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{collection.name}</h2>
                  <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                    {collection.description || 'No description added yet.'}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-2.5 py-1 text-xs font-semibold tabular-nums text-[#0F1115] dark:border-[#343B45] dark:bg-[#1F252C] dark:text-[#F3F4F6]">
                  <Layers className="h-3.5 w-3.5" /> {collection.item_count}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">
                <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Created {formatDate(collection.created_at)}</span>
                <span>Updated {formatDate(collection.updated_at)}</span>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#D5DAE0] pt-4 dark:border-[#343B45]">
                <button
                  type="button"
                  onClick={async () => {
                    setDetailLoading(true);
                    try { setDetail(await getCollectionDetail(collection.id)); }
                    catch (err) { notify('Could not open collection', phase2ErrorMessage(err), 'warning'); }
                    finally { setDetailLoading(false); }
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F1115] px-4 text-xs font-semibold text-[#F3F4F6] transition hover:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-white"
                >
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFormState({ open: true, initial: collection })}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D1D5DB] px-3.5 text-xs font-semibold text-[#2A2F36] transition hover:bg-white dark:border-[#343B45] dark:text-[#D1D5DB] dark:hover:bg-[#2A2F36]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(collection)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D1D5DB] px-3.5 text-xs font-semibold text-[#4B5563] transition hover:border-[#0F1115] hover:text-[#0F1115] dark:border-[#343B45] dark:text-[#9CA3AF] dark:hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Collection detail */}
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
                <div>
                  <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                    {detail.description || 'No description'} · {detail.item_count} {detail.item_count === 1 ? 'item' : 'items'} · Updated {formatDate(detail.updated_at)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F1115] px-4 text-xs font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add item
                </button>
              </div>
              {detail.items.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#D1D5DB] p-8 text-center text-xs text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">
                  This collection is empty. Use “Add item” to include published resources or books.
                </p>
              ) : (
                <div className="max-h-[45vh] space-y-2 overflow-y-auto pr-1">
                  {detail.items.map((item) => (
                    <div key={`${item.item_type}:${item.item_id}`} className="flex items-center justify-between gap-3 rounded-xl border border-[#D5DAE0]/80 bg-white px-4 py-3 dark:border-[#2A2F36] dark:bg-[#1A1E24]">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#0F1115] dark:text-[#F3F4F6]">
                          {item.entry?.title ?? item.item_id}
                        </p>
                        <p className="mt-0.5 flex items-center gap-2 truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#D1D5DB] px-2 py-0.5 text-[10px] font-bold uppercase dark:border-[#343B45]">
                            {item.item_type === 'BOOK' ? <BookOpen className="h-3 w-3" /> : <Layers className="h-3 w-3" />}
                            {item.item_type === 'BOOK' ? 'Book' : 'Resource'}
                          </span>
                          {item.entry?.subtitle || 'Unavailable catalog item'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.entry && (
                          <Link
                            href={catalogEntryHref(item.entry)}
                            onClick={() => void recordRecentView(item.item_type === 'BOOK' ? 'BOOK' : 'RESOURCE', item.item_id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D1D5DB] text-[#4B5563] transition hover:text-[#0F1115] dark:border-[#343B45] dark:text-[#9CA3AF] dark:hover:text-white"
                            aria-label={`Open ${item.entry.title}`}
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleRemoveItem(item.item_type, item.item_id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D1D5DB] text-[#4B5563] transition hover:border-[#0F1115] hover:text-[#0F1115] dark:border-[#343B45] dark:text-[#9CA3AF] dark:hover:text-white"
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
          onAdded={(updated) => { setDetail(updated); setReloadKey((k) => k + 1); notify('Item added', undefined); }}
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
          <p className="text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Delete <strong className="text-[#0F1115] dark:text-[#F3F4F6]">{deleteTarget.name}</strong>? Its {deleteTarget.item_count} saved item references will be removed. Your resources and books themselves are not affected.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setDeleteTarget(null)} className="h-10 rounded-full border border-[#D1D5DB] px-5 text-sm font-medium text-[#4B5563] dark:border-[#343B45] dark:text-[#9CA3AF]">Cancel</button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleDelete()}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0F1115] px-5 text-sm font-semibold text-[#F3F4F6] disabled:opacity-50 dark:bg-[#F3F4F6] dark:text-[#0F1115]"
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
