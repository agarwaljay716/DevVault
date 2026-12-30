import { lazy, MouseEvent, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AuthBanner } from '@/features/auth/AuthBanner';
import { HeroSection } from '@/components/layout/HeroSection';
import { MobileNav, type MobileSection } from '@/components/layout/MobileNav';
import { Navbar } from '@/components/layout/Navbar';
import { ToastStack } from '@/components/common/ToastStack';

const CategoryGrid = lazy(() => import('@/features/resources/CategoryGrid').then((m) => ({ default: m.CategoryGrid })));
const ResourceExplorer = lazy(() => import('@/features/resources/ResourceExplorer').then((m) => ({ default: m.ResourceExplorer })));
const BooksLibrary = lazy(() => import('@/features/books/BooksLibrary').then((m) => ({ default: m.BooksLibrary })));
const RoadmapSection = lazy(() => import('@/features/roadmaps/RoadmapSection').then((m) => ({ default: m.RoadmapSection })));
const ToolkitShowcase = lazy(() => import('@/features/resources/ToolkitShowcase').then((m) => ({ default: m.ToolkitShowcase })));
const Footer = lazy(() => import('@/components/layout/Footer').then((m) => ({ default: m.Footer })));
const ResourceModal = lazy(() => import('@/features/resources/ResourceModal').then((m) => ({ default: m.ResourceModal })));
const AuthModal = lazy(() => import('@/features/auth/AuthModal').then((m) => ({ default: m.AuthModal })));
const CommandSearchModal = lazy(() => import('@/components/common/CommandSearchModal').then((m) => ({ default: m.CommandSearchModal })));
const PasswordRecoveryModal = lazy(() => import('@/features/auth/PasswordRecoveryModal').then((m) => ({ default: m.PasswordRecoveryModal })));
const SavedDrawer = lazy(() => import('@/components/common/SavedDrawer').then((m) => ({ default: m.SavedDrawer })));
import { INITIAL_RESOURCES } from '@/data/resources';
import { rankResource } from '@/data/resources';
import { FREE_PDF_BOOKS } from '@/data/freePdfBooks';
import { OPEN_PDF_BOOKS } from '@/data/openPdfBooks';
import {
  checkAdminAccess,
  clearRemoteSaved,
  fetchPublishedResources,
  fetchPublishedBooks,
  getBookProgress,
  getRoadmapTopicProgress,
  toPublicUser,
  getPublicUser,
  getRemoteVault,
  updateSkillLevel,
  setRemoteSaved,
  setRemoteStage,
  setBookProgress,
  setRoadmapTopicProgress as persistRoadmapTopicProgress,
  syncRemoteVault,
} from '@/lib/backend';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { recordRecentView } from '@/lib/phase2-data';
import {
  DevResource,
  LanguageFilter,
  LevelFilter,
  SkillLevel,
  PublicUser,
  ResourceCategory,
  SortOption,
  ThemeMode,
  ResolvedTheme,
  ToastItem,
  UserVaultData,
  BookReadingStatus,
} from '@/types/devvault';
import { matchesForgivingQuery } from '@/utils/fuzzySearch';
import {
  loadRecentlyViewed,
  loadTheme,
  loadVaultData,
  loadPendingVaultSync,
  loadPendingOAuthVault,
  clearPendingOAuthVault,
  clearPendingVaultSync,
  saveRecentlyViewed,
  savePendingVaultSync,
  savePendingOAuthVault,
  saveTheme,
  loadSkillLevel,
  saveSkillLevel,
  saveVaultData,
  loadLocalBookProgress,
  saveLocalBookProgress,
} from '@/utils/storage';
import { enforceLoginCooldown } from '@/utils/security';
import { isValidNewPassword, passwordStrengthHint } from '@/utils/password';
import { canCompleteStage, mergeVaultData } from '@/utils/vault';
import {
  clearOAuthCallbackParams,
  clearOAuthIntent,
  getOAuthErrorMessage,
  getOAuthIntent,
  oauthCallbackErrorMessage,
  parseOAuthCallbackError,
  setOAuthIntent,
} from '@/utils/googleAuth';

const AdminPanel = lazy(() =>
  import('@/features/admin/AdminPanel').then((module) => ({ default: module.AdminPanel }))
);

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode !== 'system') return mode;
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(loadTheme()));
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(() => loadSkillLevel());
  const [vaultData, setVaultData] = useState<UserVaultData>(() => loadVaultData());
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    loadRecentlyViewed()
  );

  // Explorer Filters
  const [activeCategory, setActiveCategory] = useState<'all' | ResourceCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>('All');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('All Levels');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [savedOnly, setSavedOnly] = useState(false);

  // Roadmap State
  const [selectedRoadmapId, setSelectedRoadmapId] = useState('ts-react');

  // Modals, Drawers & Toasts
  const [isSavedDrawerOpen, setIsSavedDrawerOpen] = useState(false);
  const [isCommandSearchOpen, setIsCommandSearchOpen] = useState(false);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState<'request' | 'update' | null>(null);
  const [passwordRecoveryEmail, setPasswordRecoveryEmail] = useState('');
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [remoteResources, setRemoteResources] = useState<DevResource[]>([]);
  const [remoteBooks, setRemoteBooks] = useState<DevResource[]>([]);
  const [remoteBooksLoaded, setRemoteBooksLoaded] = useState(false);
  const [bookProgress, setBookProgressState] = useState<Record<string, BookReadingStatus>>(() => loadLocalBookProgress());
  const [roadmapTopicProgress, setRoadmapTopicProgress] = useState<Record<string, string[]>>({});
  const [remoteCatalogLoaded, setRemoteCatalogLoaded] = useState(false);
  const [remoteCatalogPending, setRemoteCatalogPending] = useState(() => Boolean(supabase));
  const [resourceReloadKey, setResourceReloadKey] = useState(0);
  const [authModalState, setAuthModalState] = useState<{
    isOpen: boolean;
    mode: 'signin' | 'signup';
    error?: string;
  }>({ isOpen: false, mode: 'signup' });
  const oauthCallbackHandledRef = useRef(false);
  const [selectedResource, setSelectedResource] = useState<DevResource | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeSection, setActiveSection] = useState<MobileSection>('home');

  // Apply theme class to <html>
  useEffect(() => {
    const apply = () => {
      const next = resolveTheme(theme);
      setResolvedTheme(next);
      const root = document.documentElement;
      root.classList.toggle('dark', next === 'dark');
      root.dataset.theme = next;
      root.style.colorScheme = next;
      saveTheme(theme);
    };
    apply();
    if (theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [theme]);

  // Persist current user's (or guest's) vault data
  useEffect(() => {
    if (!currentUser) saveVaultData(vaultData);
  }, [currentUser, vaultData]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let authBootstrapInProgress = true;
    const hydrate = async (session: import('@supabase/supabase-js').Session | null) => {
      if (!session) {
        if (!active) return;
        setCurrentUser(null);
        setIsAdmin(false);
        setSkillLevel(loadSkillLevel());
        setVaultData(loadVaultData());
        setBookProgressState(loadLocalBookProgress());
        setRoadmapTopicProgress({});
        return;
      }
      // Render the authenticated identity immediately after the PKCE exchange;
      // profile/vault enrichment continues without making the user wait for UI feedback.
      setCurrentUser((previous) => previous ?? toPublicUser(session.user));
      try {
        const [profile, loadedVault, admin, loadedBookProgress, loadedTopicProgress] = await Promise.all([
          getPublicUser(session),
          getRemoteVault(session.user.id),
          checkAdminAccess(),
          getBookProgress(session.user.id),
          getRoadmapTopicProgress(session.user.id),
        ]);
        let remoteVault = loadedVault;
        const oauthIntent = getOAuthIntent();
        const pendingOAuthVault =
          oauthIntent === 'signin' || oauthIntent === 'signup' ? loadPendingOAuthVault() : null;
        // Guest-vault migration is only requested for OAuth sign-up with the
        // explicit sync option. A normal OAuth sign-in should not wait for an
        // unnecessary vault merge round-trip.
        if (pendingOAuthVault) {
          try {
            remoteVault = await syncRemoteVault(
              session.user.id,
              mergeVaultData(loadedVault, loadVaultData(), pendingOAuthVault ?? {
                savedIds: [], completedStages: [], activityLog: {},
              })
            );
            clearPendingOAuthVault();
          } catch (syncError) {
            const id = `toast_${Date.now()}`;
            setToasts((previous) => [...previous, {
              id,
              title: 'Some guest data is still pending sync',
              subtitle: syncError instanceof Error ? syncError.message : 'Please retry after signing in.',
              tone: 'warning',
            }]);
          }
        }
        if (!active) return;
        setCurrentUser(profile);
        setSkillLevel(profile.skillLevel);
        setVaultData(remoteVault);
        setIsAdmin(admin);
        const mergedBookProgress = { ...loadLocalBookProgress(), ...loadedBookProgress };
        setBookProgressState(mergedBookProgress);
        saveLocalBookProgress(mergedBookProgress);
        setRoadmapTopicProgress(loadedTopicProgress);
      } catch {
        if (active) {
          const id = `toast_${Date.now()}`;
          setToasts((previous) => [...previous, {
            id,
            title: 'Could not load account data',
            subtitle: 'Check that the Supabase migration has been applied.',
            tone: 'warning',
          }]);
        }
      }
    };
    const bootstrapAuth = async () => {
      try {
        const callbackCode = new URLSearchParams(window.location.search).get('code');
        if (callbackCode) {
          const callbackIntent = getOAuthIntent() ?? 'signin';
          const { error } = await supabase!.auth.exchangeCodeForSession(callbackCode);
          if (error) {
            clearOAuthCallbackParams();
            clearOAuthIntent();
            clearPendingOAuthVault();
            setAuthModalState({
              isOpen: true,
              mode: callbackIntent === 'signup' ? 'signup' : 'signin',
              error: getOAuthErrorMessage(error),
            });
            return;
          }
          clearOAuthCallbackParams();
        }
        const { data } = await supabase!.auth.getSession();
        await hydrate(data.session);
      } catch (error) {
        clearOAuthCallbackParams();
        setAuthModalState({
          isOpen: true,
          mode: 'signin',
          error: getOAuthErrorMessage(error instanceof Error ? { message: error.message } : null),
        });
      } finally {
        authBootstrapInProgress = false;
      }
    };
    void bootstrapAuth();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setPasswordRecoveryMode('update');
      if (authBootstrapInProgress) return;
      queueMicrotask(() => void hydrate(session));
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    setRemoteCatalogPending(true);
    const timer = window.setTimeout(() => {
      void fetchPublishedResources(searchQuery)
        .then(({ resources }) => {
          if (!active) return;
          setRemoteResources(resources);
          setRemoteCatalogLoaded(true);
          setRemoteCatalogPending(false);
        })
        .catch(() => {
          if (!active) return;
          setRemoteCatalogLoaded(false);
          setRemoteResources([]);
          setRemoteCatalogPending(false);
        });
    }, searchQuery.trim() ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [resourceReloadKey, searchQuery]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void fetchPublishedBooks()
      .then((books) => {
        if (!active) return;
        setRemoteBooks(books);
        setRemoteBooksLoaded(books.length > 0);
      })
      .catch(() => {
        if (active) setRemoteBooksLoaded(false);
      });
    return () => { active = false; };
  }, [resourceReloadKey]);

  useEffect(() => {
    saveRecentlyViewed(recentlyViewedIds);
  }, [recentlyViewedIds]);

  useEffect(() => {
    const sectionIds: MobileSection[] = ['home', 'explorer', 'books', 'roadmaps'];
    const elements = sectionIds
      .map((id) => document.getElementById(id === 'home' ? 'top' : id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!elements.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const id = visible.target.id === 'top' ? 'home' : (visible.target.id as MobileSection);
        setActiveSection(id);
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const addToast = useCallback(
    (title: string, subtitle?: string, tone: ToastItem['tone'] = 'success') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, subtitle, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const handleSkillLevelChange = useCallback((nextLevel: SkillLevel) => {
    const previousLevel = skillLevel;
    setSkillLevel(nextLevel);
    saveSkillLevel(nextLevel);
    if (!currentUser) return;
    setCurrentUser((previous) => previous ? { ...previous, skillLevel: nextLevel } : previous);
    void updateSkillLevel(currentUser.id, nextLevel).catch(() => {
      setSkillLevel(previousLevel);
      setCurrentUser((previous) => previous ? { ...previous, skillLevel: previousLevel } : previous);
      saveSkillLevel(previousLevel);
      addToast('Skill level was not saved', 'Please try again.', 'warning');
    });
  }, [addToast, currentUser, skillLevel]);

  useEffect(() => {
    if (oauthCallbackHandledRef.current) return;
    oauthCallbackHandledRef.current = true;
    const callbackError = parseOAuthCallbackError(window.location.search, window.location.hash);
    if (!callbackError) return;
    const intent = getOAuthIntent() ?? 'signin';
    clearOAuthCallbackParams();
    clearOAuthIntent();
    clearPendingOAuthVault();
    setAuthModalState({
      isOpen: true,
      mode: intent === 'signup' ? 'signup' : 'signin',
      error: oauthCallbackErrorMessage(callbackError),
    });
  }, [addToast]);

  useEffect(() => {
    if (!currentUser) return;
    const intent = getOAuthIntent();
    if (!intent) return;
    clearOAuthIntent();
    addToast(`Welcome, ${currentUser.name.split(' ')[0]}`, 'Signed in with Google.');
  }, [currentUser, addToast]);

  const handleToggleTheme = (e: MouseEvent<HTMLButtonElement>) => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const nextTheme = order[(order.indexOf(theme) + 1) % order.length];
    const docWithTransition = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (!docWithTransition.startViewTransition) {
      setTheme(nextTheme);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = docWithTransition.startViewTransition(() => {
      flushSync(() => { setTheme(nextTheme); });
    });
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`] },
        { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  };

  // Global Cmd/Ctrl+K shortcut for quick search (single handler).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditableTarget =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          !!target.closest('[contenteditable="true"]'));

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        const insideCommandSearch = !!target?.closest('[data-command-search="true"]');
        if (isEditableTarget && !insideCommandSearch) return;
        e.preventDefault();
        setIsCommandSearchOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        setIsCommandSearchOpen(false);
        setSelectedResource(null);
        setIsSavedDrawerOpen(false);
        setAuthModalState((prev) => ({ ...prev, isOpen: false }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allResources = useMemo(
    () => (remoteCatalogLoaded ? remoteResources : INITIAL_RESOURCES).map(rankResource),
    [remoteCatalogLoaded, remoteResources]
  );

  const filteredResources = useMemo(() => {
    const matches = allResources.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (
        languageFilter !== 'All' &&
        item.language !== languageFilter &&
        !item.languages?.includes(languageFilter)
      ) return false;
      if (levelFilter !== 'All Levels' && item.level !== levelFilter) return false;
      if (savedOnly && !vaultData.savedIds.includes(item.id)) return false;
      return matchesForgivingQuery(item, searchQuery);
    });

    const sorted = [...matches];
    if (sortBy === 'az') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => Number(Boolean(b.isCustom)) - Number(Boolean(a.isCustom)));
    } else {
      sorted.sort((a, b) => {
        const preferred = skillLevel !== 'Not sure yet';
        const levelWeight = preferred
          ? Number(b.level === skillLevel) - Number(a.level === skillLevel)
          : 0;
        return levelWeight || Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      });
    }
    return sorted;
  }, [
    allResources,
    activeCategory,
    languageFilter,
    levelFilter,
    savedOnly,
    vaultData.savedIds,
    searchQuery,
    sortBy,
    skillLevel,
  ]);

  const savedResources = useMemo(
    () => allResources.filter((r) => vaultData.savedIds.includes(r.id)),
    [allResources, vaultData.savedIds]
  );

  const recentlyViewed = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => allResources.find((r) => r.id === id))
        .filter((item): item is DevResource => Boolean(item)),
    [allResources, recentlyViewedIds]
  );

  const featuredResources = useMemo(
    () => allResources.filter((r) => r.featured),
    [allResources]
  );

  const trackRecentView = (resource: DevResource) => {
    setRecentlyViewedIds((prev) => [
      resource.id,
      ...prev.filter((id) => id !== resource.id),
    ]);
  };

  const handleOpenResourceDetails = (resource: DevResource) => {
    trackRecentView(resource);
    setSelectedResource(resource);
    void recordRecentView(resource.category === 'handbook' ? 'BOOK' : 'RESOURCE', resource.id);
  };

  const handleVisitResource = (resource: DevResource) => {
    trackRecentView(resource);
    void recordRecentView(resource.category === 'handbook' ? 'BOOK' : 'RESOURCE', resource.id);
  };

  const handleToggleSave = (id: string) => {
    const target = allResources.find((r) => r.id === id);
    const alreadySaved = vaultData.savedIds.includes(id);

    setVaultData((prev) => ({
      ...prev,
      savedIds: alreadySaved
        ? prev.savedIds.filter((item) => item !== id)
        : [id, ...prev.savedIds],
    }));

    if (currentUser) {
      void setRemoteSaved(currentUser.id, id, !alreadySaved).catch((error: unknown) => {
        setVaultData((previous) => ({
          ...previous,
          savedIds: alreadySaved
            ? [...previous.savedIds, id]
            : previous.savedIds.filter((savedId) => savedId !== id),
        }));
        addToast('Could not update saved resources', error instanceof Error ? error.message : undefined, 'warning');
      });
    }

    if (target) {
      addToast(
        alreadySaved ? 'Removed from Vault' : 'Saved to Vault',
        target.title,
        alreadySaved ? 'info' : 'success'
      );
    }
  };

  const handleToggleStage = (stageId: string) => {
    const alreadyDone = vaultData.completedStages.includes(stageId);
    if (!alreadyDone && !canCompleteStage(vaultData.completedStages, stageId)) {
      addToast('Complete the previous stage first', 'Roadmaps are designed to be followed in sequence.', 'warning');
      return;
    }

    setVaultData((prev) => ({
      ...prev,
      completedStages: alreadyDone
        ? prev.completedStages.filter((s) => s !== stageId)
        : [...prev.completedStages, stageId],
    }));

    if (currentUser) {
      void setRemoteStage(stageId, !alreadyDone).catch((error: unknown) => {
        setVaultData((previous) => ({
          ...previous,
          completedStages: alreadyDone
            ? [...previous.completedStages, stageId]
            : previous.completedStages.filter((savedStage) => savedStage !== stageId),
        }));
        addToast('Could not save roadmap progress', error instanceof Error ? error.message : undefined, 'warning');
      });
    }

    if (!alreadyDone) {
      addToast('Milestone completed!', 'Your roadmap progress has been saved.');
    }
  };

  const handleBookProgress = (bookId: string, status: BookReadingStatus) => {
    const previous = bookProgress[bookId] ?? 'NOT_STARTED';
    const nextState = { ...bookProgress, [bookId]: status };
    setBookProgressState(nextState);
    saveLocalBookProgress(nextState);

    if (!currentUser) return;
    void setBookProgress(currentUser.id, bookId, status).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : undefined;
      const isMissingBookInDb = /violates foreign key constraint|Key is not present in table "resources"|23503/i.test(message ?? '');
      if (isMissingBookInDb) {
        // Local-only catalog book (not present in DB resources). Keep local status.
        addToast('Book status saved on this device', 'This book is not in the synced catalog database yet, so cloud sync is unavailable for it.', 'info');
        return;
      }
      setBookProgressState((current) => {
        const rolledBack = { ...current, [bookId]: previous };
        saveLocalBookProgress(rolledBack);
        return rolledBack;
      });
      addToast('Could not save book status', message, 'warning');
    });
  };

  const handleToggleTopic = (stageId: string, topic: string) => {
    const completed = roadmapTopicProgress[stageId]?.includes(topic) ?? false;
    const nextCompleted = !completed;
    setRoadmapTopicProgress((current) => ({
      ...current,
      [stageId]: nextCompleted
        ? [...new Set([...(current[stageId] ?? []), topic])]
        : (current[stageId] ?? []).filter((item) => item !== topic),
    }));
    if (!currentUser) return;
    void persistRoadmapTopicProgress(stageId, topic, nextCompleted).catch((error: unknown) => {
      setRoadmapTopicProgress((current) => ({
        ...current,
        [stageId]: completed
          ? [...new Set([...(current[stageId] ?? []), topic])]
          : (current[stageId] ?? []).filter((item) => item !== topic),
      }));
      if (process.env.NODE_ENV !== 'production') {
        console.error('Could not save topic progress', { stageId, topic, completed: nextCompleted, error });
      }
      const message =
        error instanceof Error
          ? error.message
          : typeof (error as { message?: unknown } | null)?.message === 'string'
            ? String((error as { message?: string }).message)
            : undefined;
      addToast('Could not save topic progress', message, 'warning');
    });
  };

  const handleClearSaved = () => {
    setVaultData((prev) => ({ ...prev, savedIds: [] }));
    if (currentUser) {
      void clearRemoteSaved(currentUser.id).catch((error: unknown) => {
        addToast('Could not clear saved resources', error instanceof Error ? error.message : undefined, 'warning');
      });
    }
    addToast('Vault cleared', 'All saved bookmarks were removed.', 'info');
  };

  const handleSignIn = async (email: string, password: string) => {
    if (!supabase || !isSupabaseConfigured) {
      return { ok: false as const, error: 'Supabase is not configured. Add the project URL and publishable key.' };
    }
    const cooldown = enforceLoginCooldown();
    if (cooldown) return { ok: false as const, error: `Please wait ${cooldown} seconds before trying again.` };
    const normalizedEmail = email.trim().toLowerCase();
    const pendingVault = loadPendingVaultSync(normalizedEmail);
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      const raw = (error.message ?? '').toLowerCase();
      const safe = raw.includes('invalid login credentials') || raw.includes('invalid email or password')
        ? 'Invalid email or password.'
        : raw.includes('email not confirmed')
          ? 'Please confirm your email address before signing in.'
          : raw.includes('too many requests') || raw.includes('rate limit')
            ? 'Too many attempts. Please wait a moment and try again.'
            : 'Sign-in could not be completed. Please try again.';
      return { ok: false as const, error: safe };
    }
    if (!data.session) return { ok: false as const, error: 'Sign in did not return a session.' };
    const [user, loadedVault] = await Promise.all([
      getPublicUser(data.session),
      getRemoteVault(data.session.user.id),
    ]);
    let remoteVault = loadedVault;
    if (pendingVault) {
      try {
        remoteVault = await syncRemoteVault(user.id, mergeVaultData(loadedVault, vaultData, pendingVault));
        clearPendingVaultSync(normalizedEmail);
      } catch (syncError) {
        return { ok: false as const, error: syncError instanceof Error ? syncError.message : 'Signed in, but pending vault data could not be synced.' };
      }
    }
    setCurrentUser(user);
    setVaultData(remoteVault);
    setIsAdmin(await checkAdminAccess());
    addToast(`Welcome back, ${user.name.split(' ')[0]}`, 'Your DevVault data is synced.');
    return { ok: true as const };
  };

  const handleGoogleAuth = async (mode: 'signin' | 'signup', syncGuest: boolean) => {
    return handleOAuthAuth('google', mode, syncGuest);
  };

  const handleGitHubAuth = async (mode: 'signin' | 'signup', syncGuest: boolean) => {
    return handleOAuthAuth('github', mode, syncGuest);
  };

  const handleOAuthAuth = async (
    provider: 'google' | 'github',
    mode: 'signin' | 'signup',
    syncGuest: boolean
  ) => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        ok: false as const,
        error: 'Supabase is not configured. Add the project URL and publishable key.',
      };
    }
    const cooldown = enforceLoginCooldown();
    if (cooldown) {
      return { ok: false as const, error: `Please wait ${cooldown} seconds before trying again.` };
    }
    setOAuthIntent(mode);
    if (mode === 'signup' && syncGuest) savePendingOAuthVault(vaultData);
    else clearPendingOAuthVault();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin,
        ...(provider === 'google' ? { queryParams: { prompt: 'select_account' } } : {}),
      },
    });
    if (error) {
      clearOAuthIntent();
      clearPendingOAuthVault();
      return { ok: false as const, error: getOAuthErrorMessage(error) };
    }
    return { ok: true as const };
  };

  const handleSignUp = async (params: {
    name: string;
    email: string;
    password: string;
    focusRole: string;
    syncGuest: boolean;
  }) => {
    if (!supabase || !isSupabaseConfigured) {
      return { ok: false as const, error: 'Supabase is not configured. Add the project URL and publishable key.' };
    }
    if (!isValidNewPassword(params.password)) {
      return { ok: false as const, error: passwordStrengthHint() };
    }
    const cooldown = enforceLoginCooldown();
    if (cooldown) return { ok: false as const, error: `Please wait ${cooldown} seconds before trying again.` };
    const normalizedEmail = params.email.trim().toLowerCase();
    if (params.syncGuest) savePendingVaultSync(normalizedEmail, vaultData);
    else clearPendingVaultSync(normalizedEmail);
    const { data, error } = await supabase.auth.signUp({
      email: params.email.trim(),
      password: params.password,
      options: {
        data: { name: params.name.trim(), focus_role: params.focusRole },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) {
      const raw = (error.message ?? '').toLowerCase();
      if (raw.includes('already registered') || raw.includes('already exists') || raw.includes('user_already_exists')) {
        return { ok: false as const, error: 'An account could not be created with these details. Try signing in or resetting your password.' };
      }
      if (raw.includes('too many requests') || raw.includes('rate limit')) {
        return { ok: false as const, error: 'Too many attempts. Please wait a moment and try again.' };
      }
      return { ok: false as const, error: 'Sign-up could not be completed. Please try again.' };
    }
    if (!data.session) {
      return { ok: true as const, needsConfirmation: true };
    }
    try {
      const [user, loadedVault] = await Promise.all([
        getPublicUser(data.session),
        getRemoteVault(data.session.user.id),
      ]);
      const remoteVault = params.syncGuest
        ? await syncRemoteVault(user.id, mergeVaultData(loadedVault, vaultData))
        : loadedVault;
      clearPendingVaultSync(normalizedEmail);
      setCurrentUser(user);
      setVaultData(remoteVault);
      setIsAdmin(await checkAdminAccess());
      addToast('Account created!', 'Your bookmarks and roadmap progress are now synced.');
    } catch (signupError) {
      return { ok: false as const, error: signupError instanceof Error ? signupError.message : 'Account created, but account data could not be loaded.' };
    }
    return { ok: true as const };
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    clearOAuthIntent();
    clearPendingOAuthVault();
    setCurrentUser(null);
    setIsAdmin(false);
    setVaultData(loadVaultData());
    setBookProgressState(loadLocalBookProgress());
    setRoadmapTopicProgress({});
    addToast('Signed out', 'Switched back to local guest vault.', 'info');
  };

  const handleRequestPasswordReset = async (email: string) => {
    if (!supabase) return { ok: false as const, error: 'Supabase is not configured.' };
    const cooldown = enforceLoginCooldown();
    if (cooldown) return { ok: false as const, error: `Please wait ${cooldown} seconds before trying again.` };
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: window.location.origin,
    });
    if (error) {
      const raw = (error.message ?? '').toLowerCase();
      if (raw.includes('too many requests') || raw.includes('rate limit')) {
        return { ok: false as const, error: 'Too many attempts. Please wait a moment and try again.' };
      }
      // Avoid account enumeration; do not reveal whether the email exists.
      return { ok: true as const };
    }
    return { ok: true as const };
  };

  const handleUpdatePassword = async (password: string) => {
    if (!supabase) return { ok: false as const, error: 'Supabase is not configured.' };
    if (!isValidNewPassword(password)) {
      return { ok: false as const, error: passwordStrengthHint() };
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { ok: false as const, error: error.message };
    setPasswordRecoveryMode(null);
    addToast('Password updated', 'Your new password is ready to use.');
    return { ok: true as const };
  };

  const handleResetFilters = () => {
    setActiveCategory('all');
    setSearchQuery('');
    setLanguageFilter('All');
    setLevelFilter('All Levels');
    setSavedOnly(false);
    setSortBy('popular');
  };

  const jumpToExplorerCategory = (cat: ResourceCategory) => {
    setActiveCategory(cat);
    const el = document.getElementById('explorer');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const jumpToRoadmap = (roadmapId: string) => {
    setSelectedRoadmapId(roadmapId);
    const el = document.getElementById('roadmaps');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openBooks = () => {
    const el = document.getElementById('books');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToTop = () => {
    const el = document.getElementById('top');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-[100svh] bg-[#FFFFFF] text-[#000000] transition-colors dark:bg-[#000000] dark:text-[#FFFFFF]">
      <Navbar
        user={currentUser}
        theme={theme}
        resolvedTheme={resolvedTheme}
        activeSection={activeSection}
        onToggleTheme={handleToggleTheme}
        savedCount={vaultData.savedIds.length}
        onOpenSaved={() => setIsSavedDrawerOpen(true)}
        onOpenSearch={() => setIsCommandSearchOpen(true)}
        isAdmin={isAdmin}
        onOpenAdmin={() => setIsAdminPanelOpen(true)}
        onOpenAuth={(mode) => setAuthModalState({ isOpen: true, mode, error: undefined })}
        onSignOut={handleSignOut}
        onNavigate={(section) => {
          if (section === 'home') return scrollToTop();
          if (section === 'explorer') return jumpToExplorerCategory('course-docs');
          if (section === 'categories') {
            const el = document.getElementById('categories');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
          }
          const el = document.getElementById('showcase');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      <main className="pb-24 md:pb-0">
        <HeroSection
          totalResources={allResources.length}
          featuredResources={featuredResources}
          onExplore={() => {
            const el = document.getElementById('explorer');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onDiscoverCollections={() => {
            const el = document.getElementById('showcase');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onSelectCategory={jumpToExplorerCategory}
        />

        <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"><div className="h-40 animate-pulse rounded-3xl bg-[#E9EDF1] dark:bg-[#191D23]" /></div>}>
          <CategoryGrid onSelect={jumpToExplorerCategory} />
        </Suspense>

        <AuthBanner
          user={currentUser}
          savedCount={vaultData.savedIds.length}
          completedStagesCount={vaultData.completedStages.length}
          onOpenAuth={(mode) => setAuthModalState({ isOpen: true, mode, error: undefined })}
          onSignOut={handleSignOut}
          skillLevel={skillLevel}
          onSkillLevelChange={handleSkillLevelChange}
        />

        <ResourceExplorer
          isLoading={remoteCatalogPending && remoteResources.length === 0}
          resources={filteredResources}
          recentlyViewed={recentlyViewed}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          languageFilter={languageFilter}
          onLanguageChange={setLanguageFilter}
          levelFilter={levelFilter}
          onLevelChange={setLevelFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
          savedOnly={savedOnly}
          onSavedOnlyChange={setSavedOnly}
          savedIds={vaultData.savedIds}
          onToggleSave={handleToggleSave}
          onSelectResource={handleOpenResourceDetails}
          onVisitResource={handleVisitResource}
          onOpenSavedDrawer={() => setIsSavedDrawerOpen(true)}
          onResetFilters={handleResetFilters}
        />

        <BooksLibrary
          books={remoteBooksLoaded ? remoteBooks : [...FREE_PDF_BOOKS, ...OPEN_PDF_BOOKS]}
          onVisit={handleOpenResourceDetails}
          savedIds={vaultData.savedIds}
          onToggleBookmark={handleToggleSave}
          readingStatus={bookProgress}
          onReadingStatusChange={handleBookProgress}
        />

        <RoadmapSection
          selectedRoadmapId={selectedRoadmapId}
          onSelectRoadmap={setSelectedRoadmapId}
          completedStages={vaultData.completedStages}
          onToggleStage={handleToggleStage}
          topicProgress={roadmapTopicProgress}
          onToggleTopic={handleToggleTopic}
        />

        <ToolkitShowcase
          onJumpToCategory={jumpToExplorerCategory}
          onJumpToRoadmaps={() => jumpToRoadmap(selectedRoadmapId)}
        />
      </main>

      <Footer
        savedCount={vaultData.savedIds.length}
        onJumpCategory={jumpToExplorerCategory}
        onOpenSaved={() => setIsSavedDrawerOpen(true)}
      />

      <MobileNav
        active={activeSection}
        savedCount={vaultData.savedIds.length}
        onHome={scrollToTop}
        onExplore={() => {
          const el = document.getElementById('explorer');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onBooks={openBooks}
        onRoadmaps={() => jumpToRoadmap(selectedRoadmapId)}
        onSaved={() => setIsSavedDrawerOpen(true)}
      />

      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        initialError={authModalState.error}
        onClose={() => setAuthModalState((prev) => ({ ...prev, isOpen: false }))}
        onSignIn={handleSignIn}
        onSignUp={handleSignUp}
        onGoogleAuth={handleGoogleAuth}
        onGitHubAuth={handleGitHubAuth}
        onForgotPassword={(email) => {
          setPasswordRecoveryEmail(email);
          setAuthModalState((previous) => ({ ...previous, isOpen: false }));
          setPasswordRecoveryMode('request');
        }}
      />

      {passwordRecoveryMode && (
        <PasswordRecoveryModal
          mode={passwordRecoveryMode}
          initialEmail={passwordRecoveryEmail}
          onClose={() => setPasswordRecoveryMode(null)}
          onRequest={handleRequestPasswordReset}
          onUpdate={handleUpdatePassword}
        />
      )}

      <SavedDrawer
        isOpen={isSavedDrawerOpen}
        onClose={() => setIsSavedDrawerOpen(false)}
        savedResources={savedResources}
        onRemoveSaved={handleToggleSave}
        onClearAll={handleClearSaved}
        onSelectResource={handleOpenResourceDetails}
        onNotify={(title, sub) => addToast(title, sub)}
      />

      <ResourceModal
        resource={selectedResource}
        onClose={() => setSelectedResource(null)}
        isSaved={
          selectedResource ? vaultData.savedIds.includes(selectedResource.id) : false
        }
        onToggleSave={handleToggleSave}
        onVisitResource={handleVisitResource}
      />

      <CommandSearchModal
        isOpen={isCommandSearchOpen}
        onClose={() => setIsCommandSearchOpen(false)}
        resources={allResources}
        savedIds={vaultData.savedIds}
        onToggleSave={handleToggleSave}
        onSelectResource={handleOpenResourceDetails}
        onVisitResource={handleVisitResource}
        onSelectRoadmap={jumpToRoadmap}
      />

      {isAdminPanelOpen && isAdmin && (
        <Suspense fallback={<div className="fixed inset-0 z-[60] grid place-items-center bg-ink-950/40 text-sm font-semibold text-white">Loading resource admin...</div>}>
          <AdminPanel
            onClose={() => setIsAdminPanelOpen(false)}
            onChanged={() => setResourceReloadKey((key) => key + 1)}
          />
        </Suspense>
      )}

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default App;




