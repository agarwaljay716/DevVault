import { ArrowUpRight, Bookmark, CheckCircle2, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DevResource } from '@/types/devvault';

interface ResourceModalProps {
  resource: DevResource | null;
  onClose: () => void;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onVisitResource: (resource: DevResource) => void;
}

export function ResourceModal({
  resource,
  onClose,
  isSaved,
  onToggleSave,
  onVisitResource,
}: ResourceModalProps) {
  const [pdfLoadError, setPdfLoadError] = useState(false);
  useEffect(() => setPdfLoadError(false), [resource?.url]);
  if (!resource) return null;

  const isPdf = /\.pdf(?:$|[?#])/i.test(resource.url) || /\bpdf\b/i.test(resource.format);
  const isBook =
    resource.tags.includes('Books') ||
    resource.tags.includes('Books & PDFs') ||
    resource.badge === 'PDF BOOK' ||
    resource.badge === 'BOOK';
  const canDownload = isBook ? resource.downloadable === true : resource.downloadable !== false;

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100svh] items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="modal-pop relative z-10 max-h-[92svh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-float">
        <div className="border-b border-[var(--border)] bg-[var(--bg-secondary)] px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                  {resource.language}
                </span>
                <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                  {resource.level}
                </span>
                <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                  {resource.format}
                </span>
              </div>
              <h3 className="mt-3 text-balance font-display text-xl font-bold text-[var(--text)] sm:text-2xl">
                {String(resource.title ?? '').trim() || 'Untitled resource'}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="tactile-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
              aria-label="Close details"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6">
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{resource.description}</p>

          {isPdf && (
            <section
              aria-label={`PDF viewer for ${resource.title}`}
              className="mt-5 overflow-hidden rounded-xl border border-[var(--border)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-secondary)] px-4 py-3">
                <p className="text-sm font-semibold text-[var(--text)]">Read this PDF</p>
                <div className="flex flex-wrap items-center gap-2">
                  {canDownload && (
                    <a
                      href={resource.url}
                      download
                      className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--primary-fg)] hover:opacity-90"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download PDF
                    </a>
                  )}
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]"
                  >
                    Open separately
                  </a>
                </div>
              </div>
              {pdfLoadError ? (
                <div className="grid min-h-64 place-items-center bg-[var(--bg-secondary)] p-6 text-center">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text)]">
                      This publisher does not allow embedded viewing.
                    </p>
                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline"
                    >
                      Open PDF in a new tab <ArrowUpRight className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              ) : (
                <iframe
                  key={resource.url}
                  src={resource.url}
                  title={`${resource.title} PDF`}
                  onError={() => setPdfLoadError(true)}
                  className="h-[65svh] min-h-80 w-full bg-[var(--bg-secondary)]"
                />
              )}
            </section>
          )}

          <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Why developers use it
            </h4>
            <ul className="mt-2.5 space-y-2">
              {resource.highlights.map((hl) => (
                <li key={hl} className="flex items-start gap-2 text-sm text-[var(--text-secondary)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span>{hl}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {resource.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => onToggleSave(resource.id)}
              className={`tactile-btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold ${
                isSaved
                  ? 'border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved in Vault' : 'Save to Favorites'}</span>
            </button>

            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onVisitResource(resource)}
              className="tactile-btn inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
            >
              <span>Visit Official Resource</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
