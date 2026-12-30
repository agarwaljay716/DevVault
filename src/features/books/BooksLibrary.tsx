import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Download,
  ExternalLink,
  Filter,
  Search,
  X,
} from 'lucide-react';
import Image from 'next/image';
import { BookReadingStatus, DevResource } from '@/types/devvault';
import { rankResource } from '@/data/resources';
import { TiltCard } from '@/components/motion/TiltCard';
import { Reveal } from '@/components/motion/Reveal';

const BOOK_CATEGORIES = [
  'All Categories',
  'C Programming',
  'C++',
  'Java',
  'Python',
  'JavaScript',
  'Web Development',
  'Data Structures & Algorithms',
  'Database Management Systems',
  'Operating Systems',
  'Computer Networks',
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Mathematics',
  'Engineering Physics',
  'Digital Electronics',
  'Discrete Mathematics',
  'IoT & Embedded Systems',
  'Cybersecurity',
  'Software Engineering',
  'Cloud Computing',
  'DevOps',
  'Android Development',
  'Computer Science Fundamentals',
  'Interview Preparation',
] as const;
type BookCategory = (typeof BOOK_CATEGORIES)[number];
const BOOK_LEVELS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'] as const;

const categoryFor = (book: DevResource): BookCategory => {
  const haystack = `${book.title} ${book.subtitle} ${book.description} ${book.tags.join(' ')}`.toLowerCase();
  if (/interview|competitive|coding challenge/.test(haystack)) return 'Interview Preparation';
  if (/machine learning|deep learning|neural|tensorflow|pytorch/.test(haystack)) return 'Machine Learning';
  if (/artificial intelligence|ai |llm|language model/.test(haystack)) return 'Artificial Intelligence';
  if (/data science|statistics|pandas|numpy/.test(haystack)) return 'Data Science';
  if (/engineering physics|physics|electromagnet/.test(haystack)) return 'Engineering Physics';
  if (/digital electronics|logic gate|circuit|microprocessor/.test(haystack)) return 'Digital Electronics';
  if (/discrete mathematics|discrete math|combinatorics|graph theory/.test(haystack)) return 'Discrete Mathematics';
  if (/iot|embedded|arduino|microcontroller/.test(haystack)) return 'IoT & Embedded Systems';
  if (/database|sql|postgres|mongodb|information system/.test(haystack)) return 'Database Management Systems';
  if (/network|tcp|http|protocol/.test(haystack)) return 'Computer Networks';
  if (/operating system|linux|kernel|middleware/.test(haystack)) return 'Operating Systems';
  if (/algorithm|data structure|complexity/.test(haystack)) return 'Data Structures & Algorithms';
  if (/javascript|typescript|react|node|web|html|css/.test(haystack)) return 'Web Development';
  if (/android/.test(haystack)) return 'Android Development';
  if (/devops|docker|kubernetes|ci\/cd|terraform/.test(haystack)) return 'DevOps';
  if (/cloud|aws|azure|gcp/.test(haystack)) return 'Cloud Computing';
  if (/security|cyber|cryptography/.test(haystack)) return 'Cybersecurity';
  if (/software engineering|testing|code review/.test(haystack)) return 'Software Engineering';
  if (/python/.test(haystack)) return 'Python';
  if (/java/.test(haystack)) return 'Java';
  if (/c\+\+/.test(haystack)) return 'C++';
  if (/\bc\b/.test(haystack)) return 'C Programming';
  if (/math|algebra|calculus|discrete/.test(haystack)) return 'Mathematics';
  return 'Computer Science Fundamentals';
};

const COVER_GRADIENTS = [
  'from-zinc-800 via-zinc-900 to-zinc-950',
  'from-slate-800 via-slate-900 to-zinc-950',
  'from-blue-950 via-slate-900 to-zinc-950',
  'from-indigo-950 via-zinc-900 to-zinc-950',
];

interface BooksLibraryProps {
  books: DevResource[];
  onVisit: (book: DevResource) => void;
  savedIds?: string[];
  onToggleBookmark?: (id: string) => void;
  readingStatus?: Record<string, BookReadingStatus>;
  onReadingStatusChange?: (id: string, status: BookReadingStatus) => void;
}

export function BooksLibrary({
  books,
  onVisit,
  savedIds = [],
  onToggleBookmark,
  readingStatus = {},
  onReadingStatusChange,
}: BooksLibraryProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<BookCategory>('All Categories');
  const [level, setLevel] = useState<'All Levels' | DevResource['level']>('All Levels');
  const [format, setFormat] = useState('All Formats');
  const [sort, setSort] = useState<'recent' | 'az' | 'featured'>('featured');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [selected, setSelected] = useState<DevResource | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);
  const rankedBooks = useMemo(() => books.map(rankResource), [books]);

  const formats = useMemo(
    () => ['All Formats', ...Array.from(new Set(rankedBooks.map((book) => book.format.split(' · ')[0])))],
    [rankedBooks]
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const matching = rankedBooks.filter((book) => {
      const matchesQuery =
        !normalized ||
        `${book.title} ${book.author ?? ''} ${book.subtitle} ${book.description} ${book.tags.join(' ')}`
          .toLowerCase()
          .includes(normalized);
      const matchesCategory = category === 'All Categories' || categoryFor(book) === category;
      const matchesLevel = level === 'All Levels' || book.level === level;
      const matchesFormat = format === 'All Formats' || book.format.startsWith(format);
      const matchesBookmark = !bookmarkedOnly || savedIds.includes(book.id);
      return matchesQuery && matchesCategory && matchesLevel && matchesFormat && matchesBookmark;
    });
    return matching.sort((a, b) =>
      sort === 'az'
        ? a.title.localeCompare(b.title)
        : sort === 'featured'
          ? Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.title.localeCompare(b.title)
          : b.id.localeCompare(a.id)
    );
  }, [rankedBooks, category, format, level, query, sort, bookmarkedOnly, savedIds]);

  useEffect(() => setVisibleCount(12), [category, format, level, query, sort]);
  const visible = filtered.slice(0, visibleCount);
  const sectionedBooks = [...visible].sort((a, b) => {
    const order: Record<DevResource['level'], number> = {
      Beginner: 0,
      Intermediate: 1,
      Advanced: 2,
      'All Levels': 3,
    };
    return (
      order[a.level] - order[b.level] ||
      Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
      a.title.localeCompare(b.title)
    );
  });

  return (
    <section
      id="books"
      className="relative border-y border-[var(--border)] bg-[var(--bg-secondary)] px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <Reveal className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              DEVVAULT BOOKS LIBRARY
            </p>
            <h2 className="mt-3 max-w-3xl font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-5xl">
              Read. Learn. Build.
              <span className="mt-1 block text-[var(--text-muted)]">Open Technical Books.</span>
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
              Discover free programming books, CS textbooks, and technical references. Filter by subject, track reading status, and open trusted editions directly.
            </p>
            <div className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)]">
              <BookOpen className="h-4 w-4 text-[var(--accent)]" />
              <span className="tabular-nums">{books.length} books and PDFs</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card">
            <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(rgba(113,113,122,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(113,113,122,0.07)_1px,transparent_1px)] [background-size:32px_32px]" />
            <div className="relative mx-auto flex min-h-[180px] max-w-[380px] items-center justify-center">
              <div className="relative h-24 w-64">
                <div className="absolute left-1/2 top-3 h-20 w-28 -translate-x-[92%] -skew-y-6 rounded-l-xl rounded-r-sm border border-[var(--border-strong)] bg-[var(--surface-2)] shadow-md" />
                <div className="absolute left-1/2 top-3 h-20 w-28 -translate-x-[8%] skew-y-6 rounded-l-sm rounded-r-xl border border-[var(--border-strong)] bg-[var(--surface-2)] shadow-md" />
                <div className="absolute left-1/2 top-2 h-24 w-2 -translate-x-1/2 rounded-full bg-[var(--accent)]" />
              </div>
            </div>
          </div>
        </Reveal>

        <div className="mt-7 grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-card sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.5fr)_repeat(4,minmax(0,1fr))]">
          <label className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search books by title, author, or topic..."
              aria-label="Search books"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-[var(--input-text)] outline-none placeholder:text-[var(--placeholder)]"
            />
          </label>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as BookCategory)}
            className="input-shell font-medium"
            aria-label="Filter books by category"
          >
            {BOOK_CATEGORIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            value={level}
            onChange={(event) => setLevel(event.target.value as typeof level)}
            className="input-shell font-medium"
            aria-label="Filter books by difficulty"
          >
            {BOOK_LEVELS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            value={format}
            onChange={(event) => setFormat(event.target.value)}
            className="input-shell font-medium"
            aria-label="Filter books by file format"
          >
            {formats.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 text-sm font-medium text-[var(--text-secondary)]">
            <Filter className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as typeof sort)}
              className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
              aria-label="Sort books"
            >
              <option value="featured">Featured first</option>
              <option value="recent">Recently added</option>
              <option value="az">Alphabetical</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Book filters">
          <span className="px-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Level
          </span>
          {BOOK_LEVELS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={level === item}
              onClick={() => setLevel(item)}
              className={`tactile-btn rounded-lg px-3 py-1.5 text-xs font-medium ${
                level === item
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
              }`}
            >
              {item}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={bookmarkedOnly}
            onClick={() => setBookmarkedOnly((value) => !value)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              bookmarkedOnly
                ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" /> Bookmarked
          </button>
        </div>

        {visible.length ? (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {sectionedBooks.map((book, index) => {
              const downloadable = book.downloadable === true;
              const cover = COVER_GRADIENTS[index % COVER_GRADIENTS.length];
              const showLevelHeading = sectionedBooks[index - 1]?.level !== book.level;
              const isBookmarked = savedIds.includes(book.id);
              return (
                <Fragment key={book.id}>
                  {showLevelHeading && (
                    <div className="col-span-full flex items-end justify-between border-b border-[var(--border)] pb-2 pt-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                          Learning level
                        </p>
                        <h3 className="mt-1 font-display text-lg font-bold text-[var(--text)]">
                          {book.level === 'All Levels' ? 'All-level books' : `${book.level} books`}
                        </h3>
                      </div>
                      <span className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
                        {sectionedBooks.filter((item) => item.level === book.level).length} items
                      </span>
                    </div>
                  )}
                  <TiltCard
                    intensity={3}
                    className="group flex min-h-[340px] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-card transition hover:border-[var(--border-strong)]"
                  >
                    <div className="flex flex-1 flex-col text-left">
                      <button
                        type="button"
                        onClick={() => setSelected(book)}
                        className="flex flex-1 flex-col text-left"
                      >
                        <div className={`relative flex h-36 w-full items-end overflow-hidden bg-gradient-to-br ${cover} p-4 text-white`}>
                          {book.coverImageUrl ? (
                            <Image
                              src={book.coverImageUrl}
                              alt={String(book.title ?? '').trim() || 'Book cover'}
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                              unoptimized
                              className="absolute inset-0 h-full w-full object-cover opacity-75 transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <span className="relative max-w-[92%] font-display text-lg font-bold leading-snug text-white">
                              {String(book.title ?? '').trim().slice(0, 54) || 'Untitled book'}
                            </span>
                          )}
                          <span className="absolute right-3 top-3 rounded-md border border-white/20 bg-black/50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur">
                            Free access
                          </span>
                        </div>
                        <div className="p-4">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                            {categoryFor(book)}
                          </p>
                          <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold text-[var(--text)]">
                            {String(book.title ?? '').trim() || 'Untitled book'}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
                            {book.author ? `${book.author} · ` : ''}{book.subtitle}
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                            <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 font-semibold text-[var(--text-secondary)]">
                              {book.level}
                            </span>
                            <span>·</span>
                            <span>{book.language}</span>
                            <span>·</span>
                            <span>{book.format}</span>
                          </div>
                        </div>
                      </button>

                      <div className="mt-auto flex items-center gap-2 px-4 pb-2.5">
                        <label className="sr-only" htmlFor={`book-status-${book.id}`}>
                          Reading status for {book.title}
                        </label>
                        <select
                          id={`book-status-${book.id}`}
                          value={readingStatus[book.id] ?? 'NOT_STARTED'}
                          onChange={(event) => onReadingStatusChange?.(book.id, event.target.value as BookReadingStatus)}
                          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)]"
                        >
                          <option value="NOT_STARTED">Not started</option>
                          <option value="CURRENTLY_READING">Currently reading</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
                        {onToggleBookmark && (
                          <button
                            type="button"
                            aria-label={`${isBookmarked ? 'Remove' : 'Add'} bookmark for ${book.title}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              onToggleBookmark(book.id);
                            }}
                            className={`rounded-lg border p-1.5 transition ${
                              isBookmarked
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                            }`}
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 px-4 pb-4">
                      <button
                        type="button"
                        onClick={() => onVisit(book)}
                        className="tactile-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Read online
                      </button>
                      {downloadable && (
                        <a
                          href={book.url}
                          download
                          className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]"
                          aria-label={`Download ${book.title}`}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </TiltCard>
                </Fragment>
              );
            })}
          </div>
        ) : (
          <div className="mt-7 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--text-muted)]">
            No books match these filters.
          </div>
        )}

        {visible.length < filtered.length && (
          <div className="mt-7 text-center">
            <p className="mb-2 text-xs text-[var(--text-muted)]">
              Showing {visible.length} of {filtered.length}
            </p>
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + 12)}
              className="tactile-btn rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              Show more books
            </button>
          </div>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
        >
          <div className="absolute inset-0" onClick={() => setSelected(null)} />
          <div className="modal-pop relative z-10 max-h-[92svh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-float">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute right-4 top-4 z-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--text-muted)] hover:text-[var(--text)]"
              aria-label="Close book details"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                Book details
              </p>
              <h3 className="mt-2 max-w-2xl font-display text-2xl font-bold text-[var(--text)]">
                {selected.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {selected.description}
              </p>
              <div className="mt-5 grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4 text-sm text-[var(--text-secondary)] sm:grid-cols-2">
                <p><strong className="text-[var(--text)]">Author:</strong> {selected.author ?? 'See official source'}</p>
                <p><strong className="text-[var(--text)]">Category:</strong> {categoryFor(selected)}</p>
                <p><strong className="text-[var(--text)]">Difficulty:</strong> {selected.level}</p>
                <p><strong className="text-[var(--text)]">Language:</strong> {selected.language}</p>
                <p><strong className="text-[var(--text)]">Format:</strong> {selected.format}</p>
                <p>
                  <strong className="text-[var(--text)]">Publisher:</strong>{' '}
                  {selected.publisher ??
                    selected.tags.find((tag) =>
                      ['GoalKicker', 'Free Programming Books', 'Open Textbook Library', 'OpenStax'].includes(tag)
                    ) ??
                    'Official source'}
                </p>
                <p><strong className="text-[var(--text)]">License:</strong> {selected.license ?? 'See official source'}</p>
                <p><strong className="text-[var(--text)]">File size:</strong> {selected.fileSize ?? 'See official source'}</p>
              </div>
              {selected.tableOfContents?.length ? (
                <div className="mt-5">
                  <h4 className="font-semibold text-[var(--text)]">Table of contents</h4>
                  <ul className="mt-2 grid gap-1 text-sm text-[var(--text-muted)] sm:grid-cols-2">
                    {selected.tableOfContents.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onVisit(selected)}
                  className="tactile-btn inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-fg)] hover:opacity-90"
                >
                  <ExternalLink className="h-4 w-4" />
                  Read online
                </button>
                {selected.downloadable === true && (
                  <a
                    href={selected.url}
                    download
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]"
                  >
                    <Download className="h-4 w-4" />
                    Download PDF
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
