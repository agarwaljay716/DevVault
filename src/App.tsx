import { lazy, MouseEvent, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AuthBanner } from './components/AuthBanner';
import { AuthModal } from './components/AuthModal';
import { CommandSearchModal } from './components/CommandSearchModal';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { PasswordRecoveryModal } from './components/PasswordRecoveryModal';
import { ResourceExplorer } from './components/ResourceExplorer';
import { ResourceModal } from './components/ResourceModal';
import { BooksLibrary } from './components/BooksLibrary';
import { RoadmapSection } from './components/RoadmapSection';
import { SavedDrawer } from './components/SavedDrawer';
import { ToastStack } from './components/ToastStack';
import { ToolkitShowcase } from './components/ToolkitShowcase';
import { INITIAL_RESOURCES } from './data/resources';
import { FREE_PDF_BOOKS } from './data/freePdfBooks';
import {
  beginGoogleLinkIntent,
  cancelGoogleLinkIntent,
  checkAdminAccess,
  clearRemoteSaved,
  fetchPublishedResources,
  fetchPublishedBooks,
  getPublicUser,
  getRemoteVault,
  setRemoteSaved,
  setRemoteStage,
  syncRemoteVault,
} from './lib/backend';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  DevResource,
  LanguageFilter,
  LevelFilter,
  PublicUser,
  ResourceCategory,
  SortOption,
  ThemeMode,
  ToastItem,
  UserVaultData,
} from './types/devvault';
import { matchesForgivingQuery } from './utils/fuzzySearch';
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
  saveVaultData,
} from './utils/storage';
import { enforceLoginCooldown } from './utils/security';
import {
  clearOAuthCallbackParams,
  clearOAuthIntent,
  getOAuthErrorMessage,
  getOAuthIntent,
  GOOGLE_OAUTH_SCOPES,
  oauthCallbackErrorMessage,
  parseOAuthCallbackError,
  setOAuthIntent,
} from './utils/googleAuth';

const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((module) => ({ default: module.AdminPanel }))
);

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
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
  const [remoteCatalogLoaded, setRemoteCatalogLoaded] = useState(false);
  const [resourceReloadKey, setResourceReloadKey] = useState(0);
  const [authModalState, setAuthModalState] = useState<{
    isOpen: boolean;
    mode: 'signin' | 'signup';
    error?: string;
  }>({ isOpen: false, mode: 'signup' });
  const oauthCallbackHandledRef = useRef(false);
  const [selectedResource, setSelectedResource] = useState<DevResource | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist current user's (or guest's) vault data
  useEffect(() => {
    if (!currentUser) saveVaultData(vaultData);
  }, [currentUser, vaultData]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const hydrate = async (session: import('@supabase/supabase-js').Session | null) => {
      if (!session) {
        if (!active) return;
        setCurrentUser(null);
        setIsAdmin(false);
        setVaultData(loadVaultData());
        return;
      }
      try {
        const [profile, loadedVault, admin] = await Promise.all([
          getPublicUser(session),
          getRemoteVault(session.user.id),
          checkAdminAccess(),
        ]);
        let remoteVault = loadedVault;
        const oauthIntent = getOAuthIntent();
        const pendingOAuthVault =
          oauthIntent === 'signin' || oauthIntent === 'signup' ? loadPendingOAuthVault() : null;
        if (pendingOAuthVault) {
          try {
            remoteVault = await syncRemoteVault(session.user.id, {
              ...loadedVault,
              savedIds: [...new Set([...loadedVault.savedIds, ...pendingOAuthVault.savedIds])],
              completedStages: [
                ...new Set([...loadedVault.completedStages, ...pendingOAuthVault.completedStages]),
              ],
            });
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
        setVaultData(remoteVault);
        setIsAdmin(admin);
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
    void supabase.auth.getSession().then(({ data }) => hydrate(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setPasswordRecoveryMode('update');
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
    const timer = window.setTimeout(() => {
      void fetchPublishedResources(searchQuery)
        .then((resources) => {
          if (!active) return;
          setRemoteResources(resources);
          setRemoteCatalogLoaded(true);
        })
        .catch(() => {
          if (!active) return;
          setRemoteCatalogLoaded(false);
          setRemoteResources([]);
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

  useEffect(() => {
    if (oauthCallbackHandledRef.current) return;
    oauthCallbackHandledRef.current = true;
    const callbackError = parseOAuthCallbackError(window.location.search, window.location.hash);
    if (!callbackError) return;
    const intent = getOAuthIntent() ?? 'signin';
    clearOAuthCallbackParams();
    clearOAuthIntent();
    if (intent === 'link') {
      void cancelGoogleLinkIntent();
      addToast(
        'Google linking failed',
        oauthCallbackErrorMessage(callbackError, 'link'),
        'warning'
      );
      return;
    }
    clearPendingOAuthVault();
    setAuthModalState({
      isOpen: true,
      mode: intent === 'signup' ? 'signup' : 'signin',
      error: oauthCallbackErrorMessage(callbackError, intent),
    });
  }, [addToast]);

  useEffect(() => {
    if (!currentUser) return;
    const intent = getOAuthIntent();
    if (!intent) return;
    if (intent === 'link') {
      if (!currentUser.googleLinked) return;
      clearOAuthIntent();
      addToast('Google linked', 'You can now sign in with Google.', 'success');
      return;
    }
    clearOAuthIntent();
    addToast(`Welcome, ${currentUser.name.split(' ')[0]}`, 'Signed in with Google.');
  }, [currentUser, addToast]);

  // Dark Mode Radial Wipe using View Transitions API when supported
  const handleToggleTheme = (e: MouseEvent<HTMLButtonElement>) => {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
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
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = docWithTransition.startViewTransition(() => {
      flushSync(() => {
        setTheme(nextTheme);
      });
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 460,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });
  };

  // Global Cmd+K / Ctrl+K shortcut for quick search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsCommandSearchOpen(false);
        setSelectedResource(null);
        setIsSavedDrawerOpen(false);
        setAuthModalState((prev) => ({ ...prev, isOpen: false }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allResources = remoteCatalogLoaded ? remoteResources : INITIAL_RESOURCES;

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
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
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
  };

  const handleVisitResource = (resource: DevResource) => {
    trackRecentView(resource);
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

    setVaultData((prev) => ({
      ...prev,
      completedStages: alreadyDone
        ? prev.completedStages.filter((s) => s !== stageId)
        : [...prev.completedStages, stageId],
    }));

    if (currentUser) {
      void setRemoteStage(currentUser.id, stageId, !alreadyDone).catch((error: unknown) => {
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
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.session) return { ok: false as const, error: 'Unable to sign in. Check your credentials and try again.' };
    try {
      const [user, loadedVault, admin] = await Promise.all([
        getPublicUser(data.session),
        getRemoteVault(data.session.user.id),
        checkAdminAccess(),
      ]);
      const pendingGuestData = loadPendingVaultSync(email);
      let remoteVault = loadedVault;
      if (pendingGuestData) {
        try {
          remoteVault = await syncRemoteVault(user.id, {
            ...loadedVault,
            savedIds: [...new Set([...loadedVault.savedIds, ...pendingGuestData.savedIds])],
            completedStages: [...new Set([...loadedVault.completedStages, ...pendingGuestData.completedStages])],
          });
          clearPendingVaultSync(email);
        } catch (syncError) {
          addToast('Some guest data is still pending sync', syncError instanceof Error ? syncError.message : 'Please retry after signing in.', 'warning');
        }
      }
      setCurrentUser(user);
      setVaultData(remoteVault);
      setIsAdmin(admin);
      addToast(`Welcome back, ${user.name.split(' ')[0]}`, 'Your saved vault is loaded.');
      return { ok: true as const };
    } catch (loadError) {
      await supabase.auth.signOut();
      return { ok: false as const, error: loadError instanceof Error ? loadError.message : 'Could not load your account data.' };
    }
  };

  const handleGoogleAuth = async (mode: 'signin' | 'signup', syncGuest: boolean) => {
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
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        scopes: GOOGLE_OAUTH_SCOPES,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) {
      clearOAuthIntent();
      clearPendingOAuthVault();
      return { ok: false as const, error: getOAuthErrorMessage(error, mode) };
    }
    return { ok: true as const };
  };

  const handleLinkGoogle = async () => {
    if (!supabase || !isSupabaseConfigured || !currentUser) {
      addToast('Could not link Google', 'Sign in first, then try linking Google again.', 'warning');
      return;
    }
    if (currentUser.googleLinked) {
      addToast('Google is already linked', 'You can sign in with Google on your next visit.', 'info');
      return;
    }
    setOAuthIntent('link');
    try {
      await beginGoogleLinkIntent();
    } catch {
      clearOAuthIntent();
      addToast(
        'Could not link Google',
        'Google linking is not available yet. Apply the latest database migration in Supabase, then try again.',
        'warning'
      );
      return;
    }
    const { error } = await supabase.auth.linkIdentity({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        scopes: GOOGLE_OAUTH_SCOPES,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) {
      clearOAuthIntent();
      void cancelGoogleLinkIntent();
      addToast('Could not link Google', getOAuthErrorMessage(error, 'link'), 'warning');
    }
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
    if (error) return { ok: false as const, error: error.message };
    if (!data.session) {
      return { ok: true as const, needsConfirmation: true };
    }
    try {
      const [user, loadedVault] = await Promise.all([
        getPublicUser(data.session),
        getRemoteVault(data.session.user.id),
      ]);
      const remoteVault = params.syncGuest
        ? await syncRemoteVault(user.id, {
            ...loadedVault,
            savedIds: [...new Set([...loadedVault.savedIds, ...vaultData.savedIds])],
            completedStages: [...new Set([...loadedVault.completedStages, ...vaultData.completedStages])],
          })
        : loadedVault;
      clearPendingVaultSync(normalizedEmail);
      if (params.syncGuest) clearPendingVaultSync(normalizedEmail);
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
      await cancelGoogleLinkIntent();
      await supabase.auth.signOut();
    }
    clearOAuthIntent();
    clearPendingOAuthVault();
    setCurrentUser(null);
    setIsAdmin(false);
    setVaultData(loadVaultData());
    addToast('Signed out', 'Switched back to local guest vault.', 'info');
  };

  const handleRequestPasswordReset = async (email: string) => {
    if (!supabase) return { ok: false as const, error: 'Supabase is not configured.' };
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) return { ok: false as const, error: error.message };
    return { ok: true as const };
  };

  const handleUpdatePassword = async (password: string) => {
    if (!supabase) return { ok: false as const, error: 'Supabase is not configured.' };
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

  return (
    <div className="min-h-[100svh] bg-white text-ink-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        user={currentUser}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        savedCount={vaultData.savedIds.length}
        onOpenSaved={() => setIsSavedDrawerOpen(true)}
        onOpenSearch={() => setIsCommandSearchOpen(true)}
        isAdmin={isAdmin}
        onOpenAdmin={() => setIsAdminPanelOpen(true)}
        onOpenAuth={(mode) => setAuthModalState({ isOpen: true, mode, error: undefined })}
        onSignOut={handleSignOut}
        onQuickCategory={jumpToExplorerCategory}
        onOpenBooks={openBooks}
      />

      <main>
        <HeroSection
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onExploreSubmit={() => {
            const el = document.getElementById('explorer');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          totalResources={allResources.length}
          featuredResources={featuredResources}
          savedIds={vaultData.savedIds}
          onToggleSave={handleToggleSave}
          onSelectRoadmap={jumpToRoadmap}
        />

        <AuthBanner
          user={currentUser}
          savedCount={vaultData.savedIds.length}
          completedStagesCount={vaultData.completedStages.length}
          onOpenAuth={(mode) => setAuthModalState({ isOpen: true, mode, error: undefined })}
          onSignOut={handleSignOut}
          onLinkGoogle={() => void handleLinkGoogle()}
        />

        <ResourceExplorer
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

        <BooksLibrary books={remoteBooksLoaded ? remoteBooks : FREE_PDF_BOOKS} onVisit={handleOpenResourceDetails} />

        <RoadmapSection
          selectedRoadmapId={selectedRoadmapId}
          onSelectRoadmap={setSelectedRoadmapId}
          completedStages={vaultData.completedStages}
          onToggleStage={handleToggleStage}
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

      {/* Overlays */}
      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        initialError={authModalState.error}
        onClose={() => setAuthModalState((prev) => ({ ...prev, isOpen: false }))}
        onSignIn={handleSignIn}
        onSignUp={handleSignUp}
        onGoogleAuth={handleGoogleAuth}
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
        <Suspense fallback={<div className="fixed inset-0 z-[60] grid place-items-center bg-ink-950/40 text-sm font-semibold text-white">Loading resource admin…</div>}>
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
