'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import FullHistoryView from '../components/FullHistoryView';
import HistoryPanel from '../components/HistoryPanel';
import NowhereView from '../components/NowhereView';
import PageFrame from '../components/PageFrame';
import PublishModal from '../components/PublishModal';
import SearchResults from '../components/SearchResults';
import Toolbar from '../components/Toolbar';
import {
  getHistory,
  getUsers,
  isValidAddress,
  normalizeAddress,
  recordVisit,
  resolveSite,
  searchSites,
} from '../lib/api';

const USER_STORAGE_KEY = 'wyxan_selected_user_id';
const NAV_STORAGE_PREFIX = 'wyxan_nav_state_';
const VALID_VIA = new Set(['typed', 'link', 'back', 'forward', 'history', 'search']);

const featuredSites = [
  {
    address: 'tidepool.zz',
    title: 'The Tidepool Notebook',
    description: 'Small observations from the shore, the stones, and the sky.',
    mark: '≈',
    color: 'bg-blue-50 text-blue-800',
  },
  {
    address: 'lantern.zz',
    title: 'A Lantern for the Shore',
    description: 'A little light for whoever happens to be walking nearby.',
    mark: '✳',
    color: 'bg-amber-50 text-amber-800',
  },
  {
    address: 'reedbank.zz',
    title: 'Notes from the Reedbank',
    description: 'Field notes about the wind, the reeds, and the seasons.',
    mark: '⌁',
    color: 'bg-emerald-50 text-emerald-800',
  },
  {
    address: 'maproom.zz',
    title: 'A Map with Room to Wander',
    description: 'A hand-drawn invitation to take the less hurried path.',
    mark: '⌖',
    color: 'bg-violet-50 text-violet-800',
  },
  {
    address: 'teahouse.zz',
    title: 'The Teahouse by the Path',
    description: 'A warm cup and a quiet pause between walks.',
    mark: '◌',
    color: 'bg-orange-50 text-orange-800',
  },
  {
    address: 'nightgarden.zz',
    title: 'The Night Garden',
    description: 'A short path beneath the leaves and the evening sky.',
    mark: '☾',
    color: 'bg-indigo-50 text-indigo-800',
  },
];

function createHomeEntry() {
  return {
    id: `home-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: 'home',
    addressInput: '',
    scrollY: 0,
  };
}

function createInitialNavState() {
  return { stack: [createHomeEntry()], cursor: 0 };
}

function readStoredNavState(userId) {
  if (typeof window === 'undefined' || !userId) {
    return createInitialNavState();
  }

  try {
    const raw = window.sessionStorage.getItem(`${NAV_STORAGE_PREFIX}${userId}`);
    if (!raw) {
      return createInitialNavState();
    }
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed?.stack) &&
      parsed.stack.length > 0 &&
      typeof parsed.cursor === 'number' &&
      parsed.cursor >= 0 &&
      parsed.cursor < parsed.stack.length
    ) {
      return parsed;
    }
  } catch {
    // Ignore malformed sessionStorage state.
  }
  return createInitialNavState();
}

function writeStoredNavState(userId, navState) {
  if (typeof window === 'undefined' || !userId) {
    return;
  }

  try {
    window.sessionStorage.setItem(
      `${NAV_STORAGE_PREFIX}${userId}`,
      JSON.stringify(navState),
    );
  } catch {
    // Ignore storage quota errors.
  }
}

export default function Home() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [usersError, setUsersError] = useState('');
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);

  const [navState, setNavState] = useState(createInitialNavState);
  const [addressInput, setAddressInput] = useState('');
  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const [loadingLabel, setLoadingLabel] = useState('');
  const [navError, setNavError] = useState('');

  const [visits, setVisits] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const [isPublishOpen, setIsPublishOpen] = useState(false);
  const [publishInitialAddress, setPublishInitialAddress] = useState('');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const navSeqRef = useRef(0);
  const navStateRef = useRef(navState);
  const selectedUserRef = useRef(selectedUser);
  const pendingUrlNavRef = useRef(null);
  const mainRef = useRef(null);
  // A site page scrolls inside its sandboxed frame, which we cannot read
  // directly; the frame reports its position here (see PageFrame).
  const frameScrollRef = useRef(0);

  // Scroll position of whatever is on screen now, saved onto the stack entry
  // before we leave it so Back/Forward can put the reader where they were.
  const readScrollTop = useCallback(() => {
    const { stack, cursor } = navStateRef.current;
    if (stack[cursor]?.kind === 'site') {
      return frameScrollRef.current;
    }
    return mainRef.current?.scrollTop ?? 0;
  }, []);

  const handleFrameScroll = useCallback((y) => {
    frameScrollRef.current = y;
  }, []);

  const restoreScrollTop = useCallback((scrollY) => {
    if (typeof window === 'undefined') {
      return;
    }
    window.requestAnimationFrame(() => {
      if (mainRef.current) {
        mainRef.current.scrollTop = scrollY ?? 0;
      }
    });
  }, []);

  useEffect(() => {
    navStateRef.current = navState;
    if (selectedUser?._id) {
      writeStoredNavState(selectedUser._id, navState);
    }
  }, [navState, selectedUser]);

  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  const refreshHistory = useCallback(async (userId) => {
    if (!userId) {
      setVisits([]);
      return;
    }

    setIsLoadingHistory(true);
    setHistoryError('');
    try {
      const data = await getHistory(userId);
      if (selectedUserRef.current?._id === userId) {
        setVisits(data);
      }
    } catch (error) {
      if (selectedUserRef.current?._id === userId) {
        setHistoryError(error.message || 'Could not load history.');
      }
    } finally {
      if (selectedUserRef.current?._id === userId) {
        setIsLoadingHistory(false);
      }
    }
  }, []);

  const commitNewEntry = useCallback(
    (entry, userIdOverride) => {
      const currentScrollY = readScrollTop();
      const prev = navStateRef.current;
      const updatedStack = prev.stack.slice(0, prev.cursor + 1).map((item, idx) =>
        idx === prev.cursor ? { ...item, scrollY: currentScrollY } : item,
      );
      const nextStack = [...updatedStack, entry];
      const nextState = { stack: nextStack, cursor: nextStack.length - 1 };

      frameScrollRef.current = entry.scrollY ?? 0;
      navStateRef.current = nextState;
      setNavState(nextState);
      setAddressInput(entry.addressInput ?? '');

      const targetUserId = userIdOverride ?? selectedUserRef.current?._id;
      if (targetUserId) {
        writeStoredNavState(targetUserId, nextState);
      }

      restoreScrollTop(0);
    },
    [readScrollTop, restoreScrollTop],
  );

  const navigateToAddress = useCallback(
    async (rawAddress, via = 'typed', userOverride = null) => {
      const activeUser = userOverride ?? selectedUserRef.current;
      const trimmed = typeof rawAddress === 'string' ? rawAddress.trim() : '';
      const normalized = normalizeAddress(trimmed);
      const safeVia = VALID_VIA.has(via) ? via : 'typed';

      setNavError('');

      if (!isValidAddress(normalized)) {
        const displayAddr = trimmed || 'unknown';
        commitNewEntry(
          {
            id: `nowhere-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            kind: 'nowhere',
            address: displayAddr,
            reason:
              'Enter a valid small-web address like tidepool.zz (no spaces or paths).',
            canPublish: false,
            addressInput: trimmed,
            scrollY: 0,
          },
          activeUser?._id,
        );
        return;
      }

      const seq = ++navSeqRef.current;
      setAddressInput(normalized);
      setLoadingLabel(`Loading ${normalized}...`);

      try {
        const result = await resolveSite(normalized);
        if (seq !== navSeqRef.current) {
          return;
        }

        if (activeUser?._id) {
          await recordVisit({
            userId: activeUser._id,
            address: normalized,
            via: safeVia,
          });
          refreshHistory(activeUser._id);
        }

        if (seq !== navSeqRef.current) {
          return;
        }

        if (result.status === 'found') {
          commitNewEntry(
            {
              id: `site-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              kind: 'site',
              address: result.site.address,
              site: result.site,
              addressInput: result.site.address,
              scrollY: 0,
            },
            activeUser?._id,
          );
        } else {
          commitNewEntry(
            {
              id: `nowhere-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              kind: 'nowhere',
              address: normalized,
              reason: '',
              canPublish: true,
              addressInput: normalized,
              scrollY: 0,
            },
            activeUser?._id,
          );
        }
      } catch (error) {
        if (seq === navSeqRef.current) {
          setNavError(error.message || `Could not reach ${normalized}.`);
        }
      } finally {
        if (seq === navSeqRef.current) {
          setLoadingLabel('');
        }
      }
    },
    [commitNewEntry, refreshHistory],
  );

  const runSearch = useCallback(
    async (rawQuery) => {
      const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';
      if (!query) {
        return;
      }

      const seq = ++navSeqRef.current;
      setNavError('');
      setLoadingLabel(`Searching for “${query}”...`);

      try {
        const results = await searchSites(query);
        if (seq !== navSeqRef.current) {
          return;
        }

        commitNewEntry({
          id: `search-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: 'search',
          query,
          results,
          addressInput: '',
          scrollY: 0,
        });
      } catch (error) {
        if (seq === navSeqRef.current) {
          setNavError(error.message || 'Search failed.');
        }
      } finally {
        if (seq === navSeqRef.current) {
          setLoadingLabel('');
        }
      }
    },
    [commitNewEntry],
  );

  const goHome = useCallback(() => {
    navSeqRef.current += 1;
    setLoadingLabel('');
    setNavError('');
    const current = navStateRef.current.stack[navStateRef.current.cursor];
    if (current?.kind === 'home') {
      setAddressInput('');
      if (mainRef.current) {
        mainRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    commitNewEntry(createHomeEntry());
  }, [commitNewEntry]);

  const openFullHistory = useCallback(() => {
    navSeqRef.current += 1;
    setLoadingLabel('');
    setNavError('');
    const current = navStateRef.current.stack[navStateRef.current.cursor];
    if (current?.kind === 'history') {
      return;
    }
    commitNewEntry({
      id: `history-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: 'history',
      addressInput: 'history.zz',
      scrollY: 0,
    });
  }, [commitNewEntry]);

  const stepHistory = useCallback(
    (delta) => {
      const prev = navStateRef.current;
      const nextCursor = prev.cursor + delta;
      if (nextCursor < 0 || nextCursor >= prev.stack.length) {
        return;
      }

      navSeqRef.current += 1;
      setLoadingLabel('');
      setNavError('');

      const currentScrollY = readScrollTop();
      const updatedStack = prev.stack.map((item, idx) =>
        idx === prev.cursor ? { ...item, scrollY: currentScrollY } : item,
      );
      const target = updatedStack[nextCursor];
      const nextState = { stack: updatedStack, cursor: nextCursor };

      frameScrollRef.current = target.scrollY ?? 0;
      navStateRef.current = nextState;
      setNavState(nextState);
      setAddressInput(target.addressInput ?? '');

      const activeUser = selectedUserRef.current;
      if (activeUser?._id) {
        writeStoredNavState(activeUser._id, nextState);
        if (target.kind === 'site' || target.kind === 'nowhere') {
          const via = delta < 0 ? 'back' : 'forward';
          recordVisit({
            userId: activeUser._id,
            address: target.address,
            via,
          })
            .then(() => refreshHistory(activeUser._id))
            .catch(() => {
              // Keep restored view even if visit logging fails transiently.
            });
        }
      }

      restoreScrollTop(target.scrollY ?? 0);
    },
    [readScrollTop, refreshHistory, restoreScrollTop],
  );

  const handleUserChange = useCallback(
    (user) => {
      if (!user || user._id === selectedUserRef.current?._id) {
        return;
      }

      navSeqRef.current += 1;
      setLoadingLabel('');
      setNavError('');

      const prevUser = selectedUserRef.current;
      if (prevUser?._id) {
        const currentScrollY = readScrollTop();
        const prevNav = navStateRef.current;
        const savedStack = prevNav.stack.map((item, idx) =>
          idx === prevNav.cursor ? { ...item, scrollY: currentScrollY } : item,
        );
        writeStoredNavState(prevUser._id, {
          stack: savedStack,
          cursor: prevNav.cursor,
        });
      }

      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(USER_STORAGE_KEY, user._id);
      }

      const restoredNav = readStoredNavState(user._id);
      const restoredEntry = restoredNav.stack[restoredNav.cursor];

      selectedUserRef.current = user;
      frameScrollRef.current = restoredEntry?.scrollY ?? 0;
      navStateRef.current = restoredNav;
      setSelectedUser(user);
      setNavState(restoredNav);
      setAddressInput(restoredEntry?.addressInput ?? '');
      refreshHistory(user._id);
      restoreScrollTop(restoredEntry?.scrollY ?? 0);
    },
    [readScrollTop, refreshHistory, restoreScrollTop],
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && !pendingUrlNavRef.current) {
      const params = new URLSearchParams(window.location.search);
      const urlAddress = params.get('address');
      if (urlAddress) {
        const urlVia = params.get('via') || 'link';
        pendingUrlNavRef.current = { address: urlAddress, via: urlVia };
        window.history.replaceState({}, '', '/');
      }
    }

    const controller = new AbortController();

    getUsers(controller.signal)
      .then((people) => {
        setUsers(people);

        const storedUserId =
          typeof window !== 'undefined'
            ? window.sessionStorage.getItem(USER_STORAGE_KEY)
            : null;
        const initialUser =
          people.find((person) => person._id === storedUserId) ??
          people[0] ??
          null;

        selectedUserRef.current = initialUser;
        setSelectedUser(initialUser);

        if (initialUser) {
          if (typeof window !== 'undefined') {
            window.sessionStorage.setItem(USER_STORAGE_KEY, initialUser._id);
          }

          const restoredNav = readStoredNavState(initialUser._id);
          navStateRef.current = restoredNav;
          setNavState(restoredNav);
          setAddressInput(
            restoredNav.stack[restoredNav.cursor]?.addressInput ?? '',
          );
          refreshHistory(initialUser._id);
        }

        if (pendingUrlNavRef.current) {
          const { address, via } = pendingUrlNavRef.current;
          pendingUrlNavRef.current = null;
          navigateToAddress(address, via, initialUser);
        }
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setUsersError(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingUsers(false);
        }
      });

    return () => controller.abort();
  }, [navigateToAddress, refreshHistory]);

  const activeEntry = navState.stack[navState.cursor] ?? createHomeEntry();
  const canGoBack = navState.cursor > 0;
  const canGoForward = navState.cursor < navState.stack.length - 1;
  const activeAddress =
    activeEntry.kind === 'site' || activeEntry.kind === 'nowhere'
      ? activeEntry.address
      : '';

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#F7F8FA] text-[#191C1E]">
      <Toolbar
        users={users}
        selectedUser={selectedUser}
        isLoadingUsers={isLoadingUsers}
        addressInput={addressInput}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        isHomeActive={activeEntry.kind === 'home' && !loadingLabel}
        onAddressInputChange={setAddressInput}
        onNavigateAddress={(addr) => navigateToAddress(addr, 'typed')}
        onBack={() => stepHistory(-1)}
        onForward={() => stepHistory(1)}
        onHome={goHome}
        onUserChange={handleUserChange}
        onPublish={() => {
          setPublishInitialAddress('');
          setIsPublishOpen(true);
        }}
        onToggleHistory={() => setIsHistoryOpen(true)}
      />

      {usersError && (
        <p
          className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800"
          role="alert"
        >
          Could not load the people list: {usersError}
        </p>
      )}

      {navError && (
        <p
          className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800"
          role="alert"
        >
          {navError}
        </p>
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {isHistoryOpen && (
          <button
            type="button"
            aria-label="Close history panel"
            className="fixed inset-0 z-30 cursor-pointer bg-black/20 md:hidden"
            onClick={() => setIsHistoryOpen(false)}
          />
        )}
        <HistoryPanel
          isOpen={isHistoryOpen}
          selectedUser={selectedUser}
          visits={visits}
          isLoadingHistory={isLoadingHistory}
          historyError={historyError}
          activeAddress={activeAddress}
          isFullHistoryActive={activeEntry.kind === 'history'}
          onSelectAddress={(addr, via) => navigateToAddress(addr, via)}
          onOpenFullHistory={openFullHistory}
          onClose={() => setIsHistoryOpen(false)}
        />

        <main
          ref={mainRef}
          className={`custom-scrollbar min-w-0 flex-1 overscroll-contain p-4 md:p-6 ${
            activeEntry.kind === 'site' && !loadingLabel
              ? 'flex flex-col overflow-hidden'
              : 'overflow-y-auto'
          }`}
        >
          {loadingLabel ? (
            <div
              role="status"
              aria-live="polite"
              className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-xl border border-[#E7E9ED] bg-white px-6 py-14 text-center shadow-sm"
            >
              <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
              <p className="text-sm font-medium text-[#191C1E]">
                {loadingLabel}
              </p>
              <p className="text-xs text-[#5C5F60]">
                Resolving address from the small web...
              </p>
            </div>
          ) : activeEntry.kind === 'site' ? (
            <PageFrame
              key={activeEntry.id}
              site={activeEntry.site}
              initialScrollY={activeEntry.scrollY ?? 0}
              onScrollChange={handleFrameScroll}
              onNavigate={(addr) => navigateToAddress(addr, 'link')}
              onGoHome={goHome}
            />
          ) : activeEntry.kind === 'nowhere' ? (
            <NowhereView
              address={activeEntry.address}
              reason={activeEntry.reason}
              canPublish={activeEntry.canPublish}
              onGoHome={goHome}
              onPublishAddress={(addr) => {
                setPublishInitialAddress(addr);
                setIsPublishOpen(true);
              }}
            />
          ) : activeEntry.kind === 'search' ? (
            <SearchResults
              key={activeEntry.id}
              query={activeEntry.query}
              results={activeEntry.results}
              onSelectAddress={(addr, via) => navigateToAddress(addr, via)}
              onSearch={runSearch}
              onGoHome={goHome}
            />
          ) : activeEntry.kind === 'history' ? (
            <FullHistoryView
              selectedUser={selectedUser}
              visits={visits}
              onSelectAddress={(addr, via) => navigateToAddress(addr, via)}
              onGoHome={goHome}
            />
          ) : (
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
              <section className="flex flex-col gap-5">
                <div className="flex max-w-2xl flex-col gap-2">
                  <span className="self-start rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-medium text-[#1E40AF]">
                    ◉ &nbsp;Independent Web Directory
                  </span>
                  <h1 className="font-[Arial,sans-serif] text-3xl font-bold tracking-tight text-[#191C1E] md:text-4xl">
                    Explore the Small Web.
                  </h1>
                  <p className="text-base leading-6 text-[#5C5F60]">
                    A collection of independent websites, ideas and discoveries.
                    Start exploring.
                  </p>
                </div>

                <form
                  role="search"
                  className="flex items-center gap-3 rounded-xl border border-[#E7E9ED] bg-white px-4 py-3 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
                  onSubmit={(event) => {
                    event.preventDefault();
                    runSearch(homeSearchQuery);
                  }}
                >
                  <span className="text-[#5C5F60]" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-4-4" />
                    </svg>
                  </span>
                  <input
                    type="search"
                    aria-label="Search across websites by content"
                    placeholder="Search across websites by content..."
                    value={homeSearchQuery}
                    onChange={(event) => setHomeSearchQuery(event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#8A8D90]"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded-md bg-[#F2F4F7] px-3 py-2 text-xs font-semibold text-[#475467] transition hover:bg-[#E7E9ED]"
                  >
                    Search
                  </button>
                </form>
              </section>

              <section className="flex flex-col gap-4">
                <div className="flex items-baseline justify-between border-b border-[#E7E9ED] pb-2">
                  <h2 className="text-xl font-semibold text-[#191C1E]">
                    Discover the Web
                  </h2>
                  <span className="text-xs tabular-nums text-[#5C5F60]">
                    6 featured sites
                  </span>
                </div>

                <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {featuredSites.map((site) => (
                    <button
                      key={site.address}
                      type="button"
                      onClick={() => navigateToAddress(site.address, 'link')}
                      className="flex cursor-pointer flex-col justify-between gap-5 rounded-xl border border-[#E7E9ED] bg-white p-5 text-left shadow-sm transition hover:border-[#D0D5DD] hover:shadow-md"
                    >
                      <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-3">
                          <span
                            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-lg ${site.color}`}
                          >
                            {site.mark}
                          </span>
                          <div className="min-w-0">
                            <h3 className="font-semibold text-[#191C1E]">
                              {site.title}
                            </h3>
                            <p className="font-mono text-xs text-[#2563EB]">
                              {site.address}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm leading-5 text-[#475467]">
                          {site.description}
                        </p>
                      </div>
                      <footer className="flex w-full items-center justify-between border-t border-[#E7E9ED] pt-3 text-xs text-[#5C5F60]">
                        <span>A small-web site</span>
                        <span className="font-medium text-[#2563EB]">
                          Visit →
                        </span>
                      </footer>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {isPublishOpen && (
        <PublishModal
          key={publishInitialAddress || 'new-site'}
          isOpen={isPublishOpen}
          author={selectedUser?.name ?? ''}
          initialAddress={publishInitialAddress}
          onClose={() => setIsPublishOpen(false)}
          onVisitSite={(addr) => navigateToAddress(addr, 'typed')}
        />
      )}
    </div>
  );
}
