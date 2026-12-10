'use client';

import { useState } from 'react';
import Icon from './Icon';

export default function SearchResults({
  query = '',
  results = [],
  onSelectAddress,
  onSearch,
  onGoHome,
}) {
  const [draftQuery, setDraftQuery] = useState(query);

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#475467] transition hover:text-[#2563EB]"
        >
          <Icon name="home" className="h-3.5 w-3.5" />
          Back to Small Web Home
        </button>
      </div>

      <form
        role="search"
        className="flex items-center gap-3 rounded-xl border border-[#E7E9ED] bg-white px-4 py-3 shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch?.(draftQuery);
        }}
      >
        <span className="text-[#5C5F60]" aria-hidden="true">
          <Icon name="search" className="h-4 w-4" />
        </span>
        <input
          type="search"
          aria-label="Search across websites by content"
          placeholder="Search across websites by content..."
          value={draftQuery}
          onChange={(event) => setDraftQuery(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#8A8D90]"
        />
        <button
          type="submit"
          className="cursor-pointer rounded-md bg-[#F2F4F7] px-3 py-2 text-xs font-semibold text-[#475467] transition hover:bg-[#E7E9ED]"
        >
          Search
        </button>
      </form>

      <div className="flex items-baseline justify-between border-b border-[#E7E9ED] pb-2">
        <h1 className="text-xl font-semibold text-[#191C1E]">
          Search Results for “{query}”
        </h1>
        <span className="text-xs tabular-nums text-[#5C5F60]">
          {results.length} matching {results.length === 1 ? 'site' : 'sites'}
        </span>
      </div>

      {results.length === 0 ? (
        <div className="rounded-xl border border-[#E7E9ED] bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-[#191C1E]">
            No pages matched “{query}”.
          </p>
          <p className="mt-1 text-xs text-[#5C5F60]">
            Try another keyword written in the sites, like “tide”, “lantern”, “quiet”, or “garden”.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {results.map((result) => (
            <button
              key={result.address}
              type="button"
              onClick={() => onSelectAddress(result.address, 'search')}
              className="flex w-full cursor-pointer flex-col gap-3 rounded-xl border border-[#E7E9ED] bg-white p-5 text-left shadow-sm transition hover:border-[#D0D5DD] hover:shadow-md"
            >
              <header>
                <h2 className="font-semibold text-[#191C1E]">{result.title}</h2>
                <p className="font-mono text-xs text-[#2563EB]">
                  {result.address}
                </p>
              </header>
              <p className="text-sm leading-5 text-[#475467]">{result.snippet}</p>
              <footer className="flex w-full items-center justify-between border-t border-[#E7E9ED] pt-3 text-xs text-[#5C5F60]">
                <span>by {result.author}</span>
                <span className="font-medium text-[#2563EB]">Open page →</span>
              </footer>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
