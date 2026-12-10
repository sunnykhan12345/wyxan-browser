'use client';

import Icon from './Icon';

function formatVisitTime(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMs >= 0 && diffMins < 1) {
    return 'Now';
  }
  if (diffMs >= 0 && diffMins < 60) {
    return `${diffMins}m ago`;
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffMs >= 0 && diffHours < 24) {
    return `${diffHours}h ago`;
  }

  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function HistoryPanel({
  isOpen,
  selectedUser,
  visits = [],
  isLoadingHistory = false,
  historyError = '',
  activeAddress = '',
  isFullHistoryActive = false,
  onSelectAddress,
  onOpenFullHistory,
  onClose,
}) {
  return (
    <aside
      aria-label="Browsing history"
      className={`fixed inset-y-0 left-0 z-40 flex h-full w-64 shrink-0 flex-col border-r border-[#E7E9ED] bg-white transition-transform duration-200 md:static md:w-64 lg:w-72 md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-[#E7E9ED] px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Icon name="history" className="h-4 w-4 text-[#5C5F60]" />
          <h2 className="text-sm font-semibold text-[#191C1E]">History</h2>
          <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] tabular-nums text-[#5C5F60]">
            {visits.length}
          </span>
        </div>
        <button
          type="button"
          aria-label="Close history"
          className="cursor-pointer rounded p-1 text-[#5C5F60] hover:bg-[#F2F4F7] md:hidden"
          onClick={onClose}
        >
          <Icon name="x" />
        </button>
      </div>

      <nav
        aria-label="Recently visited websites"
        className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-3"
      >
          {isLoadingHistory && visits.length === 0 && (
            <p className="px-2 py-3 text-xs text-[#5C5F60]">
              Loading history...
            </p>
          )}

          {historyError && (
            <p className="rounded-md bg-red-50 px-2 py-2 text-xs text-red-700">
              {historyError}
            </p>
          )}

          {!isLoadingHistory && !historyError && visits.length === 0 && (
            <p className="px-2 py-3 text-xs text-[#5C5F60]">
              No visits recorded for {selectedUser?.name ?? 'this person'} yet.
            </p>
          )}

          {visits.map((visit, index) => {
            const isCurrent =
              index === 0 &&
              activeAddress &&
              visit.address === activeAddress;

            return (
              <button
                key={visit._id ?? `${visit.address}-${visit.at}-${index}`}
                type="button"
                onClick={() => {
                  onSelectAddress(visit.address, 'history');
                  onClose?.();
                }}
                className={`group flex w-full shrink-0 cursor-pointer items-start gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                  isCurrent
                    ? 'bg-[#EFF6FF]'
                    : 'hover:bg-[#F2F4F7]'
                }`}
              >
                <span
                  className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-semibold ${
                    !visit.found
                      ? 'bg-amber-50 text-amber-700'
                      : isCurrent
                        ? 'bg-white text-[#2563EB]'
                        : 'bg-[#F2F4F7] text-[#475467] group-hover:bg-[#EFF6FF] group-hover:text-[#1E40AF]'
                  }`}
                  aria-hidden="true"
                >
                  {visit.found ? (visit.title?.charAt(0)?.toUpperCase() ?? '·') : '!'}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`truncate text-xs font-medium ${
                        isCurrent ? 'text-[#1E40AF]' : 'text-[#191C1E]'
                      }`}
                    >
                      {visit.title || visit.address}
                    </span>
                    <span className="shrink-0 text-[11px] tabular-nums text-[#5C5F60]">
                      {formatVisitTime(visit.at)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] text-[#5C5F60]">
                      {visit.address}
                    </span>
                    <span className="shrink-0 rounded bg-[#F2F4F7] px-1.5 py-0.5 text-[10px] text-[#5C5F60]">
                      {visit.found ? visit.via : '404'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

      <div className="shrink-0 border-t border-[#E7E9ED] bg-white p-3">
        <button
          type="button"
          aria-current={isFullHistoryActive ? 'page' : undefined}
          onClick={() => {
            onOpenFullHistory();
            onClose?.();
          }}
          className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-medium transition ${
            isFullHistoryActive
              ? 'bg-[#EFF6FF] text-[#1E40AF]'
              : 'text-[#475467] hover:bg-[#F2F4F7] hover:text-[#191C1E]'
          }`}
        >
          View all history
          <Icon name="chevronRight" className="h-3.5 w-3.5 text-[#5C5F60]" />
        </button>

        <div className="mt-3 border-t border-[#E7E9ED] pt-3 sm:hidden">
          <p className="text-xs text-[#5C5F60]">Browsing as</p>
          <p className="mt-1 text-sm font-medium text-[#191C1E]">
            {selectedUser?.name ?? 'No person selected'}
          </p>
        </div>
      </div>
    </aside>
  );
}
