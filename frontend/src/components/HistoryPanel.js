'use client';

import Icon from './Icon';

const recentSites = [
  { title: 'Tidepool', address: 'tidepool.zz', time: '2m ago', mark: '≈' },
  { title: 'Lantern by the Shore', address: 'lantern.zz', time: '18m ago', mark: '✳' },
  { title: 'Reedbank Notes', address: 'reedbank.zz', time: '1h ago', mark: '⌁' },
  { title: 'Map Room', address: 'maproom.zz', time: '3h ago', mark: '⌖' },
  { title: 'Night Garden', address: 'nightgarden.zz', time: 'Yesterday', mark: '☾' },
];

export default function HistoryPanel({ isOpen, selectedUser, onClose }) {
  return (
    <aside
      aria-label="Browsing history"
      className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col justify-between border-r border-[#E7E9ED] bg-white p-4 transition-transform duration-200 md:static md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex min-h-0 flex-col gap-5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Icon name="history" className="h-4 w-4 text-[#5C5F60]" />
            <h2 className="text-sm font-semibold text-[#191C1E]">History</h2>
          </div>
          <button
            type="button"
            aria-label="Close history"
            className="rounded p-1 text-[#5C5F60] hover:bg-[#F2F4F7] md:hidden"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </div>

        <nav
          aria-label="Recently visited websites"
          className="flex flex-col gap-1 overflow-y-auto"
        >
          {recentSites.map((site, index) => (
            <div
              key={site.address}
              className="group flex items-start gap-2 rounded-lg px-2 py-2 transition hover:bg-[#F2F4F7]"
            >
              <span
                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-sm ${
                  index === 0
                    ? 'bg-[#EFF6FF] text-[#1E40AF]'
                    : 'bg-[#F2F4F7] text-[#475467]'
                }`}
                aria-hidden="true"
              >
                {site.mark}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-[#191C1E]">
                    {site.title}
                  </span>
                  <span className="shrink-0 text-[11px] text-[#5C5F60]">
                    {site.time}
                  </span>
                </div>
                <span className="truncate font-mono text-[11px] text-[#5C5F60]">
                  {site.address}
                </span>
              </div>
            </div>
          ))}
        </nav>

        <button
          type="button"
          className="flex items-center justify-between border-t border-[#E7E9ED] px-2 py-3 text-left text-xs font-medium text-[#475467] transition hover:text-[#191C1E]"
        >
          View all history
          <Icon name="chevronRight" className="h-3.5 w-3.5 text-[#5C5F60]" />
        </button>
      </div>

      <div className="border-t border-[#E7E9ED] pt-4 sm:hidden">
        <p className="text-xs text-[#5C5F60]">Browsing as</p>
        <p className="mt-1 text-sm font-medium text-[#191C1E]">
          {selectedUser?.name ?? 'No person selected'}
        </p>
      </div>
    </aside>
  );
}
