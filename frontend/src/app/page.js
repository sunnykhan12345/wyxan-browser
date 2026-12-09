'use client';

import { useEffect, useState } from 'react';
import HistoryPanel from '../components/HistoryPanel';
import PublishModal from '../components/PublishModal';
import Toolbar from '../components/Toolbar';
import { getUsers } from '../lib/api';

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

export default function Home() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [usersError, setUsersError] = useState('');
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isPublishOpen, setIsPublishOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    getUsers(controller.signal)
      .then((people) => {
        setUsers(people);
        setSelectedUser(people[0] ?? null);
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
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#191C1E]">
      <Toolbar
        users={users}
        selectedUser={selectedUser}
        isLoadingUsers={isLoadingUsers}
        onUserChange={setSelectedUser}
        onPublish={() => setIsPublishOpen(true)}
        onToggleHistory={() => setIsHistoryOpen(true)}
      />

      {usersError && (
        <p className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800" role="alert">
          Could not load the people list: {usersError}
        </p>
      )}

      <div className="relative flex min-h-0 flex-1">
        {isHistoryOpen && (
          <button
            type="button"
            aria-label="Close history panel"
            className="fixed inset-0 z-30 bg-black/20 md:hidden"
            onClick={() => setIsHistoryOpen(false)}
          />
        )}
        <HistoryPanel
          isOpen={isHistoryOpen}
          selectedUser={selectedUser}
          onClose={() => setIsHistoryOpen(false)}
        />

        <main className="min-w-0 flex-1 p-4 md:p-6">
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
                onSubmit={(event) => event.preventDefault()}
              >
                <span className="text-[#5C5F60]" aria-hidden="true">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                  </svg>
                </span>
                <input
                  type="search"
                  aria-label="Search across websites by content"
                  placeholder="Search across websites by content..."
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#8A8D90]"
                />
                <button
                  type="submit"
                  className="rounded-md bg-[#F2F4F7] px-3 py-2 text-xs font-semibold text-[#475467] transition hover:bg-[#E7E9ED]"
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
                  <article
                    key={site.address}
                    className="flex flex-col justify-between gap-5 rounded-xl border border-[#E7E9ED] bg-white p-5 shadow-sm transition hover:border-[#D0D5DD] hover:shadow-md"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex items-start gap-3">
                        <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-lg ${site.color}`}>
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
                    <footer className="flex items-center justify-between border-t border-[#E7E9ED] pt-3 text-xs text-[#5C5F60]">
                      <span>A small-web site</span>
                      <span>Featured</span>
                    </footer>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </main>
      </div>

      <PublishModal
        isOpen={isPublishOpen}
        author={selectedUser?.name ?? ''}
        onClose={() => setIsPublishOpen(false)}
      />
    </div>
  );
}
