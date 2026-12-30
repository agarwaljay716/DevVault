import { useState } from 'react';
import { ArrowUpRight, Bookmark, Check, Copy, Download, Trash2, X } from 'lucide-react';
import { DevResource } from '@/types/devvault';

interface SavedDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  savedResources: DevResource[];
  onRemoveSaved: (id: string) => void;
  onClearAll: () => void;
  onSelectResource: (resource: DevResource) => void;
  onNotify: (title: string, subtitle?: string) => void;
}

export function SavedDrawer({
  isOpen,
  onClose,
  savedResources,
  onRemoveSaved,
  onClearAll,
  onSelectResource,
  onNotify,
}: SavedDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [collapsingId, setCollapsingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDeleteWithCollapse = (id: string) => {
    setCollapsingId(id);
    setTimeout(() => {
      onRemoveSaved(id);
      setCollapsingId(null);
    }, 200);
  };

  const handleCopyMarkdown = async () => {
    const md = [
      '# My DevVault Bookmarks',
      '',
      ...savedResources.map((r) => `- [${r.title}](${r.url}) — *${r.language}* (${r.subtitle})`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      onNotify('Copied as Markdown', `${savedResources.length} links copied to clipboard.`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Copy unavailable', 'Browser clipboard permission was blocked.');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(savedResources, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'devvault-favorites.json';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported JSON', 'Downloaded devvault-favorites.json.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100svh] justify-end bg-[var(--overlay)] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Saved resources vault"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-float">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Bookmark className="h-4 w-4 fill-current" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">Saved Vault</h2>
              <p className="text-xs tabular-nums text-[var(--text-muted)]">
                {savedResources.length} {savedResources.length === 1 ? 'bookmark' : 'bookmarks'} stored
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="tactile-btn inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            aria-label="Close saved drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {savedResources.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg-secondary)] px-5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Copied MD</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Markdown</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClearAll}
              className="whitespace-nowrap text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400"
            >
              Clear all
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          {savedResources.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]">
                <Bookmark className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-base font-bold text-[var(--text)]">Your vault is empty</h3>
              <p className="mt-1.5 max-w-xs text-sm text-[var(--text-muted)]">
                Bookmark any roadmap, handbook, GitHub repo, or dev tool to save it here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {savedResources.map((item) => {
                const isCollapsing = collapsingId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] transition-all duration-200 ${
                      isCollapsing
                        ? 'max-h-0 scale-95 border-transparent p-0 opacity-0'
                        : 'max-h-48 p-4 opacity-100 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectResource(item);
                          onClose();
                        }}
                        className="text-left text-sm font-semibold text-[var(--text)] hover:text-[var(--accent)]"
                      >
                        {String(item.title ?? '').trim() || 'Untitled resource'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWithCollapse(item.id)}
                        className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">{item.subtitle}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        {item.language}
                      </span>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        <span>Open link</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
