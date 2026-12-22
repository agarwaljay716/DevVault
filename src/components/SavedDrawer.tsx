import { useState } from 'react';
import { ArrowUpRight, Bookmark, Check, Copy, Download, Trash2, X } from 'lucide-react';
import { DevResource } from '../types/devvault';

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
    }, 220);
  };

  const handleCopyMarkdown = async () => {
    const md = [
      '# My DevVault Bookmarks',
      '',
      ...savedResources.map(
        (r) => `- [${r.title}](${r.url}) â€” *${r.language}* (${r.subtitle})`
      ),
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
      className="fixed inset-0 z-50 flex min-h-[100svh] justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Saved resources vault"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-[#12151A] shadow-2xl dark:border-[#D1D5DB] dark:border-[#2A2F36]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-[#0F1115]/10 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F1115] dark:bg-[#F3F4F6] text-[#2A2F36] dark:bg-[#0F1115] dark:bg-[#F3F4F6]/20 dark:text-[#2A2F36] dark:text-[#D1D5DB]">
              <Bookmark className="h-4 w-4 fill-[#0F1115] dark:fill-[#D1D5DB]" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-ink-950 dark:text-white">
                Saved Vault
              </h2>
              <p className="text-xs font-medium text-ink-500 tabular-nums dark:text-slate-400">
                {savedResources.length}{' '}
                {savedResources.length === 1 ? 'bookmark' : 'bookmarks'} stored
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="tactile-btn inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-ink-500 hover:bg-slate-50 hover:text-ink-950 dark:border-white/15 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Close saved drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Export Toolbar */}
        {savedResources.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-2.5 dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-slate-900/60">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-ink-700 hover:border-[#9CA3AF] dark:border-[#4B5563]/40 hover:text-[#2A2F36] dark:border-white/15 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2A2F36]" />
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
                className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-ink-700 hover:border-[#9CA3AF] dark:border-[#4B5563]/40 hover:text-[#2A2F36] dark:border-white/15 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]"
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

        {/* List with Delete Collapse */}
        <div className="flex-1 overflow-y-auto p-5">
          {savedResources.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F1115] dark:bg-[#F3F4F6] text-[#2A2F36] dark:bg-[#0F1115] dark:bg-[#F3F4F6]/20 dark:text-[#2A2F36] dark:text-[#D1D5DB]">
                <Bookmark className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-base font-bold text-ink-900 dark:text-white">
                Your vault is empty
              </h3>
              <p className="mt-1.5 max-w-xs text-sm font-medium text-ink-500 dark:text-slate-400">
                Click the bookmark icon on any roadmap, handbook, GitHub repo, or dev tool
                to save it here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedResources.map((item) => {
                const isCollapsing = collapsingId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`overflow-hidden rounded-2xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] shadow-sm transition-all duration-200 ${
                      isCollapsing
                        ? 'max-h-0 scale-95 border-transparent p-0 opacity-0'
                        : 'max-h-48 p-4 opacity-100 hover:border-[#9CA3AF] dark:border-[#4B5563]/35'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectResource(item);
                          onClose();
                        }}
                        className="text-left text-sm font-bold text-ink-950 hover:text-[#2A2F36] dark:text-white dark:hover:text-[#2A2F36] dark:hover:text-[#D1D5DB]"
                      >
                        {item.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWithCollapse(item.id)}
                        className="shrink-0 rounded-lg p-1 text-ink-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs font-medium text-ink-500 dark:text-slate-400">
                      {item.subtitle}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="rounded-full bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115] px-2.5 py-0.5 text-xs font-semibold text-[#2A2F36] dark:bg-[#0F1115] dark:bg-[#F3F4F6]/20 dark:text-[#2A2F36] dark:text-[#D1D5DB]">
                        {item.language}
                      </span>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#2A2F36] hover:underline dark:text-[#2A2F36] dark:text-[#D1D5DB]"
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

