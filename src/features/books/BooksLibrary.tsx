import { useEffect, useMemo, useState } from 'react';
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
import { Fragment } from 'react';
import { BookReadingStatus, DevResource } from '@/types/devvault';
import { rankResource } from '@/data/resources';
import { TiltCard } from '@/components/motion/TiltCard';
import { Reveal } from '@/components/motion/Reveal';

const BOOK_CATEGORIES = [
  'All Categories', 'C Programming', 'C++', 'Java', 'Python', 'JavaScript',
  'Web Development', 'Data Structures & Algorithms', 'Database Management Systems',
  'Operating Systems', 'Computer Networks', 'Artificial Intelligence', 'Machine Learning',
  'Data Science', 'Mathematics', 'Engineering Physics', 'Digital Electronics',
  'Discrete Mathematics', 'IoT & Embedded Systems', 'Cybersecurity', 'Software Engineering',
  'Cloud Computing', 'DevOps', 'Android Development', 'Computer Science Fundamentals',
  'Interview Preparation',
] as const;
type BookCategory = typeof BOOK_CATEGORIES[number];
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
  'from-[#2A2F36] via-[#4B5563] to-slate-950',
  'from-[#4B5563] via-[#2A2F36] to-[#0F1115]',
  'from-[#4B5563] via-[#2A2F36] to-slate-950',
  'from-[#4B5563] via-[#2A2F36] to-slate-950',
  'from-[#9CA3AF] via-[#4B5563] to-slate-950',
  'from-[#4B5563] via-[#2A2F36] to-[#0F1115]',
];

interface BooksLibraryProps {
  books: DevResource[];
  onVisit: (book: DevResource) => void;
  savedIds?: string[];
  onToggleBookmark?: (id: string) => void;
  readingStatus?: Record<string, BookReadingStatus>;
  onReadingStatusChange?: (id: string, status: BookReadingStatus) => void;
}

export function BooksLibrary({ books, onVisit, savedIds = [], onToggleBookmark, readingStatus = {}, onReadingStatusChange }: BooksLibraryProps) {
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
    () => ['All Formats', ...Array.from(new Set(rankedBooks.map((book) => book.format.split(' Â· ')[0])))],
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
    return order[a.level] - order[b.level]
      || Number(Boolean(b.featured)) - Number(Boolean(a.featured))
      || a.title.localeCompare(b.title);
  });

  const selectClass =
    'rounded-xl border border-slate-900/10 bg-white px-3 py-2.5 text-sm font-medium text-ink-700 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-[#9CA3AF]';

  return (
    <section
      id="books"
      className="relative border-y border-slate-900/[0.06] bg-white/50 px-4 py-16 dark:border-white/[0.08] dark:bg-[#191D23] sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <Reveal className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#89919B]">DEVVAULT BOOKS LIBRARY</p>
            <h2 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-[-0.04em] text-[#11151B] dark:text-[#F3F4F6] sm:text-5xl">
              Read. Learn. Build.
              <span className="mt-1 block text-[#555D67] dark:text-[#B3BAC4]">A Brighter Tomorrow.</span>
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#555D67] dark:text-[#B3BAC4]">Discover programming books, technical references, and learning material curated for developers. Search by title, author, or topic and open trusted sources directly.</p>
            <div className="mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-[#D5DAE0] bg-white px-4 py-2.5 text-sm font-semibold text-[#555D67] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#B3BAC4]">
              <BookOpen className="h-4 w-4" />
              <span className="tabular-nums">{books.length} books and PDFs</span>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-[28px] border border-[#D5DAE0] bg-[linear-gradient(180deg,#F8FAFC_0%,#E7EBF0_100%)] p-6 dark:border-[#343B45] dark:bg-[linear-gradient(180deg,#20252D_0%,#141920_100%)]">
            <div className="pointer-events-none absolute inset-0 opacity-70 [background-image:linear-gradient(rgba(17,21,27,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(17,21,27,0.05)_1px,transparent_1px)] [background-size:36px_36px] dark:[background-image:linear-gradient(rgba(243,244,246,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(243,244,246,0.05)_1px,transparent_1px)]" />
            <div className="relative mx-auto flex min-h-[220px] max-w-[420px] items-center justify-center">
              <div className="absolute left-[10%] top-[18%] h-10 w-10 rounded-full bg-[radial-gradient(circle_at_30%_30%,#FFFFFF,#C5CDD7)] shadow-md dark:bg-[radial-gradient(circle_at_30%_30%,#D1D5DB,#4B5563)]" />
              <div className="absolute right-[12%] top-[16%] h-14 w-14 rotate-12 rounded-2xl border border-white/70 bg-white/40 dark:border-white/10 dark:bg-white/5" />
              <div className="absolute bottom-[14%] right-[16%] h-12 w-12 rounded-full bg-[radial-gradient(circle_at_30%_30%,#FFFFFF,#C5CDD7)] shadow-md dark:bg-[radial-gradient(circle_at_30%_30%,#D1D5DB,#4B5563)]" />
              <div className="relative h-28 w-72">
                <div className="absolute left-1/2 top-4 h-24 w-32 -translate-x-[92%] -skew-y-6 rounded-l-xl rounded-r-sm border border-[#BFC8D2] bg-[linear-gradient(145deg,#F7F8FA,#C9D1DA)] shadow-xl dark:border-[#4F5865] dark:bg-[linear-gradient(145deg,#5A6370,#232830)]" />
                <div className="absolute left-1/2 top-4 h-24 w-32 -translate-x-[8%] skew-y-6 rounded-l-sm rounded-r-xl border border-[#BFC8D2] bg-[linear-gradient(145deg,#F7F8FA,#C9D1DA)] shadow-xl dark:border-[#4F5865] dark:bg-[linear-gradient(145deg,#5A6370,#232830)]" />
                <div className="absolute left-1/2 top-3 h-28 w-3 -translate-x-1/2 rounded-full bg-[#9AA4B2] dark:bg-[#89919B]" />
              </div>
            </div>
          </div>        </Reveal>

        <div className="mt-7 grid gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-3 shadow-sm backdrop-blur-md dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-[#0F1115]/[0.03] dark:bg-white/[0.04] sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.5fr)_repeat(3,minmax(0,1fr))]">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-slate-900/60">
            <Search className="h-4 w-4 shrink-0 text-ink-400 dark:text-[#2A2F36] dark:text-[#D1D5DB]/70" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search books by title, author, or topic..."
              aria-label="Search books"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-[#11151B] outline-none placeholder:text-[#89919B] dark:text-[#F3F4F6]"
            />
          </label>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as BookCategory)}
            className={selectClass}
            aria-label="Filter books by category"
          >
            {BOOK_CATEGORIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            value={level}
            onChange={(event) => setLevel(event.target.value as typeof level)}
            className={selectClass}
            aria-label="Filter books by difficulty"
          >
            {BOOK_LEVELS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            value={format}
            onChange={(event) => setFormat(event.target.value)}
            className={selectClass}
            aria-label="Filter books by file format"
          >
            {formats.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm font-semibold text-ink-600 dark:text-slate-300 sm:col-span-2 lg:col-span-1">
            <Filter className="h-4 w-4" />
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as typeof sort)}
              className="min-w-0 flex-1 bg-transparent py-2.5 outline-none dark:text-white"
              aria-label="Sort books"
            >
              <option value="featured">Featured first</option>
              <option value="recent">Recently added</option>
              <option value="az">Alphabetical</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Book filters">
          <span className="px-1 text-[11px] font-bold uppercase tracking-wide text-ink-400">Level</span>
          {BOOK_LEVELS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={level === item}
              onClick={() => setLevel(item)}
              className={`tactile-btn rounded-full px-3 py-1.5 text-xs font-semibold ${
                level === item
                  ? 'bg-ink-950 text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                  : 'border border-slate-900/10 bg-white text-ink-600 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08]'
              }`}
            >
              {item}
            </button>
          ))}
          <button type="button" aria-pressed={bookmarkedOnly} onClick={() => setBookmarkedOnly((value) => !value)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${bookmarkedOnly ? 'bg-ink-950 text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]' : 'border border-slate-900/10 bg-white text-ink-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'}`}>
            <Bookmark className="h-3.5 w-3.5" /> Bookmarked
          </button>
        </div>

        {visible.length ? (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {sectionedBooks.map((book, index) => {
              const downloadable = book.downloadable === true;
              const cover = COVER_GRADIENTS[index % COVER_GRADIENTS.length];
              const showLevelHeading = sectionedBooks[index - 1]?.level !== book.level;
              return (
                <Fragment key={book.id}>
                  {showLevelHeading && (
                    <div className="col-span-full flex items-end justify-between border-b border-slate-900/[0.08] pb-2 pt-3 dark:border-white/10">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-500 dark:text-slate-400">Learning level</p>
                        <h3 className="mt-1 text-xl font-extrabold text-ink-950 dark:text-white">
                          {book.level === 'All Levels' ? 'All-level books' : `${book.level} books`}
                        </h3>
                      </div>
                      <span className="text-xs font-semibold text-ink-500 dark:text-slate-400">
                        {sectionedBooks.filter((item) => item.level === book.level).length} items
                      </span>
                    </div>
                  )}
                  <TiltCard
                  intensity={4}
                  className="glass-card min-h-[330px] flex-col overflow-hidden rounded-2xl"
                >
                  <div className="flex flex-1 flex-col text-left">
                    <button
                      type="button"
                      onClick={() => setSelected(book)}
                      className="flex flex-1 flex-col text-left"
                    >
                      <div
                        className={`relative flex h-36 w-full items-end overflow-hidden bg-gradient-to-br ${cover} p-4 text-white`}
                      >
                        {book.coverImageUrl ? (
                          <Image
                            src={book.coverImageUrl}
                            alt={String(book.title ?? '').trim() || 'Book cover'}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                            unoptimized
                            className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <span className="relative max-w-[90%] font-display text-xl font-bold leading-tight">
                            {String(book.title ?? '').trim().slice(0, 54) || 'Untitled book'}
                          </span>
                        )}
                        <span className="absolute right-3 top-3 rounded-full border border-[#0F1115]/15 dark:border-white/20 bg-slate-950/40 px-2 py-1 text-[10px] font-bold uppercase tracking-wide backdrop-blur">
                          Free access
                        </span>
                      </div>
                      <div className="p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#2A2F36] dark:text-[#D1D5DB]">
                          {categoryFor(book)}
                        </p>
                        <h3 className="mt-1 line-clamp-2 text-base font-bold text-ink-950 dark:text-white">
                          {String(book.title ?? '').trim() || 'Untitled book'}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-600 dark:text-slate-300">
                          Author: {book.author ?? 'See official source'} | {book.subtitle}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-ink-500 dark:text-slate-400">
                          <span className="rounded-full border border-slate-900/10 bg-slate-100 px-2 py-1 font-bold text-ink-700 dark:border-white/10 dark:bg-white/[0.08] dark:text-slate-200">
                            {book.level}
                          </span>
                          <span>|</span>
                          <span>{book.language}</span>
                          <span>|</span>
                          <span>{book.format}</span>
                        </div>
                      </div>
                    </button>
                    <div className="mt-auto flex items-center gap-2 px-4 pb-2">
                      <label className="sr-only" htmlFor={`book-status-${book.id}`}>Reading status for {book.title}</label>
                      <select id={`book-status-${book.id}`} value={readingStatus[book.id] ?? 'NOT_STARTED'} onChange={(event) => onReadingStatusChange?.(book.id, event.target.value as BookReadingStatus)} className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-ink-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200">
                        <option value="NOT_STARTED">Not started</option>
                        <option value="CURRENTLY_READING">Currently reading</option>
                        <option value="COMPLETED">Completed</option>
                      </select>
                      {onToggleBookmark && <button type="button" aria-label={`${savedIds.includes(book.id) ? 'Remove' : 'Add'} bookmark for ${book.title}`} onClick={(event) => { event.stopPropagation(); onToggleBookmark(book.id); }} className={`rounded-lg border p-1.5 ${savedIds.includes(book.id) ? 'border-[#0F1115] bg-[#0F1115] text-white dark:border-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]' : 'border-slate-200 text-ink-500 dark:border-white/10 dark:text-slate-300'}`}><Bookmark className="h-3.5 w-3.5" /></button>}
                    </div>
                  </div>
                                    <div className="mt-auto flex gap-2 px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => onVisit(book)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F1115] dark:bg-[#F3F4F6] px-3 py-2 text-xs font-bold text-white hover:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-[#D1D5DB]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Read online
                    </button>
                    {downloadable && (
                      <a
                        href={book.url}
                        download
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-ink-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-[#0F1115]/[0.05] dark:bg-white/[0.06]"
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
          <div className="mt-7 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-ink-500 dark:border-white/15 dark:bg-[#0F1115]/[0.02] dark:bg-white/[0.03] dark:text-slate-400">
            No books match these filters.
          </div>
        )}

        {visible.length < filtered.length && (
          <div className="mt-7 text-center">
            <p className="mb-2 text-xs text-ink-500 dark:text-slate-400">
              Showing {visible.length} of {filtered.length}
            </p>
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + 12)}
              className="tactile-btn rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-[#2A2F36] dark:border-[#0F1115]/10 dark:border-white/10 dark:bg-[#0F1115]/[0.03] dark:bg-white/[0.04] dark:text-[#F3F4F6]"
            >
              Show more books
            </button>
          </div>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/60 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
        >
          <div className="absolute inset-0" onClick={() => setSelected(null)} />
          <div className="modal-pop relative z-10 max-h-[92svh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-[#D5DAE0] bg-[#FAFBFC] shadow-[0_30px_100px_-35px_rgba(17,21,27,.3)] dark:border-[#343B45] dark:bg-[#171A1F] dark:shadow-[0_30px_100px_-35px_rgba(0,0,0,.9)]">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-ink-700 shadow dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#F3F4F6]"
              aria-label="Close book details"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#2A2F36] dark:text-[#2A2F36] dark:text-[#D1D5DB]">
                Book details
              </p>
              <h3 className="mt-2 max-w-3xl font-display text-2xl font-bold text-ink-950 dark:text-white">
                {selected.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-700 dark:text-slate-300">
                {selected.description}
              </p>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <p><strong>Author:</strong> {selected.author ?? 'See official source'}</p>
                <p><strong>Category:</strong> {categoryFor(selected)}</p>
                <p><strong>Difficulty:</strong> {selected.level}</p>
                <p><strong>Language:</strong> {selected.language}</p>
                <p><strong>Format:</strong> {selected.format}</p>
                <p>
                  <strong>Publisher/source:</strong>{' '}
                  {selected.publisher ??
                    selected.tags.find((tag) =>
                      ['GoalKicker', 'Free Programming Books', 'Open Textbook Library', 'OpenStax'].includes(tag)
                    ) ??
                    'Official source'}
                </p>
                <p><strong>Licence:</strong> {selected.license ?? 'See official source'}</p>
                <p><strong>File size:</strong> {selected.fileSize ?? 'See official source'}</p>
              </div>
              {selected.tableOfContents?.length ? (
                <div className="mt-5">
                  <h4 className="font-bold dark:text-white">Table of contents</h4>
                  <ul className="mt-2 grid gap-1 text-sm text-ink-600 dark:text-slate-300 sm:grid-cols-2">
                    {selected.tableOfContents.map((item) => (
                      <li key={item}>â€¢ {item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onVisit(selected)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0F1115] dark:bg-[#F3F4F6] px-5 py-2.5 text-sm font-bold text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]"
                >
                  <ExternalLink className="h-4 w-4" />
                  Read online
                </button>
                {selected.downloadable === true && (
                  <a
                    href={selected.url}
                    download
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-5 py-2.5 text-sm font-bold text-ink-700 dark:border-white/15 dark:text-slate-200"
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






