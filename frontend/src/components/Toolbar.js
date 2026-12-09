'use client';

import { useState } from 'react';
import Icon from './Icon';

export default function Toolbar({
  users,
  selectedUser,
  isLoadingUsers,
  onUserChange,
  onPublish,
  onToggleHistory,
}) {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E9ED] bg-white px-3 py-3 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Open history"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#475467] transition hover:bg-[#F2F4F7] md:hidden"
            onClick={onToggleHistory}
          >
            <Icon name="menu" />
          </button>
          <button
            type="button"
            aria-label="Back"
            disabled
            className="inline-flex h-9 w-9 cursor-not-allowed items-center justify-center rounded-md text-[#5C5F60] opacity-50"
          >
            <Icon name="arrowLeft" />
          </button>
          <button
            type="button"
            aria-label="Forward"
            disabled
            className="inline-flex h-9 w-9 cursor-not-allowed items-center justify-center rounded-md text-[#5C5F60] opacity-50"
          >
            <Icon name="arrowRight" />
          </button>
        </div>

        <form
          role="search"
          className="order-3 flex min-w-[240px] flex-1 items-center gap-2 sm:order-none sm:max-w-2xl"
          onSubmit={(event) => event.preventDefault()}
        >
          <label className="relative flex min-w-0 flex-1 items-center">
            <span className="pointer-events-none absolute left-3 text-[#5C5F60]">
              <Icon name="globe" />
            </span>
            <input
              type="text"
              aria-label="Browser address bar"
              placeholder="Enter an address... e.g. tidepool.zz"
              className="w-full rounded-lg border border-[#E7E9ED] bg-[#F7F8FA] py-2 pl-9 pr-3 font-mono text-xs text-[#191C1E] shadow-sm outline-none transition placeholder:font-sans placeholder:text-sm placeholder:text-[#8A8D90] focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </label>
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#1D4ED8]"
          >
            Go
          </button>
        </form>

        <div className="relative order-2 flex shrink-0 items-center gap-2 sm:order-none">
          <div className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isUserMenuOpen}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#E7E9ED] bg-[#F7F8FA] px-3 py-2 text-sm transition hover:border-[#D0D5DD] hover:bg-[#F2F4F7]"
              onClick={() => setIsUserMenuOpen((open) => !open)}
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-semibold text-[#1E40AF]">
                {selectedUser?.name?.charAt(0) ?? '?'}
              </span>
              <span className="hidden text-[#5C5F60] lg:inline">
                Browsing as
              </span>
              <span className="max-w-28 truncate font-medium text-[#191C1E]">
                {isLoadingUsers
                  ? 'Loading people...'
                  : selectedUser?.name ?? 'No people'}
              </span>
              <Icon name="chevronDown" className="h-3.5 w-3.5 text-[#5C5F60]" />
            </button>

            {isUserMenuOpen && (
              <div
                aria-label="Select browsing identity"
                className="absolute right-0 z-40 mt-2 max-h-64 w-56 overflow-y-auto rounded-xl border border-[#E7E9ED] bg-white py-1 shadow-lg"
                role="listbox"
              >
                {users.map((user) => (
                  <button
                    key={user._id}
                    type="button"
                    aria-selected={selectedUser?._id === user._id}
                    role="option"
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-[#191C1E] hover:bg-[#F2F4F7]"
                    onClick={() => {
                      onUserChange(user);
                      setIsUserMenuOpen(false);
                    }}
                  >
                    {user.name}
                    {selectedUser?._id === user._id && (
                      <span className="text-[#2563EB]" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </button>
                ))}
                {!isLoadingUsers && users.length === 0 && (
                  <p className="px-3 py-2 text-sm text-[#5C5F60]">
                    No people available
                  </p>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#1D4ED8]"
            onClick={onPublish}
          >
            <Icon name="plus" />
            <span className="hidden md:inline">Publish a Site</span>
            <span className="md:hidden">Publish</span>
          </button>
        </div>
      </div>
    </header>
  );
}
