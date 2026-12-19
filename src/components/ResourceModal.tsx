import { ArrowUpRight, Bookmark, CheckCircle2, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DevResource } from '../types/devvault';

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
  const isBook = resource.tags.includes('Books') || resource.tags.includes('Books & PDFs') || resource.badge === 'PDF BOOK' || resource.badge === 'BOOK';
  const canDownload = isBook ? resource.downloadable === true : resource.downloadable !== false;

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100svh] items-center justify-center bg-ink-950/45 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="modal-pop relative z-10 max-h-[92svh] w-full max-w-4xl overflow-y-auto rounded-[28px] border border-white/80 bg-white shadow-float dark:border-white/15 dark:bg-slate-900">
        {/* Pastel Header Strip */}
        <div className="hero-mesh border-b border-slate-900/[0.06] px-6 py-5 dark:border-white/10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${resource.accentBg} ${resource.accentText} dark:bg-vault-blue/25 dark:text-sky-300`}
                >
                  {resource.language}
                </span>
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-ink-700 dark:bg-slate-800 dark:text-slate-200">
                  {resource.level}
                </span>
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-ink-700 dark:bg-slate-800 dark:text-slate-200">
                  {resource.format}
                </span>
              </div>
              <h3 className="mt-3 text-balance text-xl font-extrabold text-ink-950 dark:text-white sm:text-2xl">
                {resource.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="tactile-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/90 text-ink-600 shadow-sm hover:text-ink-950 dark:bg-slate-800 dark:text-slate-200"
              aria-label="Close details"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          <p className="text-sm font-medium leading-relaxed text-ink-700 dark:text-slate-300">
            {resource.description}
          </p>

          {isPdf && (
            <section aria-label={`PDF viewer for ${resource.title}`} className="mt-5 overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-4 py-3 dark:bg-slate-800">
                <p className="text-sm font-bold text-ink-800 dark:text-slate-100">Read this PDF</p>
                <div className="flex flex-wrap items-center gap-2">
                  {canDownload && <a href={resource.url} download className="inline-flex items-center gap-2 rounded-full bg-vault-blue px-4 py-2 text-sm font-semibold text-white hover:bg-vault-indigo"><Download className="h-4 w-4" />Download PDF</a>}
                  <a href={resource.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-ink-700 hover:bg-white dark:border-white/15 dark:text-slate-200 dark:hover:bg-slate-700">
                    Open separately
                  </a>
                </div>
              </div>
              {pdfLoadError ? (
                <div className="grid min-h-64 place-items-center bg-slate-100 p-6 text-center dark:bg-slate-950">
                  <div>
                    <p className="text-sm font-semibold text-ink-800 dark:text-slate-100">This publisher does not allow embedded viewing.</p>
                    <a href={resource.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-vault-blue">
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
                  className="h-[65svh] min-h-80 w-full bg-slate-100 dark:bg-slate-950"
                />
              )}
            </section>
          )}

          <div className="mt-5 rounded-2xl border border-slate-900/[0.06] bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-800/60">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-500 dark:text-slate-400">
              Why developers love it
            </h4>
            <ul className="mt-2.5 space-y-2">
              {resource.highlights.map((hl) => (
                <li
                  key={hl}
                  className="flex items-start gap-2 text-sm font-medium text-ink-800 dark:text-slate-200"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-vault-blue dark:text-sky-400" />
                  <span>{hl}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {resource.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-ink-600 dark:bg-slate-800 dark:text-slate-300"
              >
                #{tag}
              </span>
            ))}
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => onToggleSave(resource.id)}
              className={`tactile-btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold ${
                isSaved
                  ? 'bg-vault-soft text-vault-blue ring-1 ring-vault-blue/30 dark:bg-vault-blue/25 dark:text-sky-300'
                  : 'border border-slate-200 bg-white text-ink-700 hover:border-vault-blue/40 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-vault-blue dark:fill-sky-300' : ''}`} />
              <span>{isSaved ? 'Saved in Vault' : 'Save to Favorites'}</span>
            </button>

            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onVisitResource(resource)}
              className="tactile-btn inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-vault-blue px-5 py-2.5 text-sm font-semibold text-white shadow-pill hover:bg-vault-indigo"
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
