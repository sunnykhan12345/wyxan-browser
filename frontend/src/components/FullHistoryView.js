'use client';

import Icon from './Icon';

function groupVisitsByDate(visits) {
  const groups = [];
  const byKey = new Map();

  for (const visit of visits) {
    const date = new Date(visit.at);
    const key = Number.isNaN(date.getTime())
      ? 'Unknown date'
      : date.toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });

    if (!byKey.has(key)) {
      const group = { label: key, items: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    byKey.get(key).items.push(visit);
  }

  return groups;
}

function formatClock(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function FullHistoryView({
  selectedUser,
  visits = [],
  onSelectAddress,
  onGoHome,
}) {
  const groups = groupVisitsByDate(visits);

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#E7E9ED] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E9ED] bg-[#F7F8FA] px-5 py-3">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#475467] transition hover:text-[#2563EB]"
        >
          <Icon name="home" className="h-3.5 w-3.5" />
          Back to Small Web Home
        </button>
        <span className="font-mono text-xs text-[#5C5F60]">history.zz</span>
      </div>

      <div className="flex flex-col gap-6 p-6 md:p-8">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E7E9ED] pb-4">
          <div>
            <h1 className="text-xl font-semibold text-[#191C1E]">
              Browsing History
            </h1>
            <p className="mt-1 text-sm text-[#5C5F60]">
              Chronological visit log for{' '}
              <span className="font-medium text-[#191C1E]">
                {selectedUser?.name ?? 'Unknown person'}
              </span>{' '}
              ({visits.length} {visits.length === 1 ? 'visit' : 'visits'}).
            </p>
          </div>
        </header>

        {groups.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#5C5F60]">
            No visits recorded yet. Type an address or click a featured site to start browsing.
          </p>
        ) : (
          <div className="flex flex-col gap-6">
            {groups.map((group) => (
              <div key={group.label} className="flex flex-col gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#5C5F60]">
                  {group.label}
                </h2>
                <div className="divide-y divide-[#E7E9ED] overflow-hidden rounded-lg border border-[#E7E9ED]">
                  {group.items.map((visit, index) => (
                    <button
                      key={visit._id ?? `${visit.address}-${visit.at}-${index}`}
                      type="button"
                      onClick={() => onSelectAddress(visit.address, 'history')}
                      className="group flex w-full cursor-pointer items-center justify-between gap-4 bg-white px-4 py-3 text-left transition hover:bg-[#F7F8FA]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-xs font-semibold ${
                            visit.found
                              ? 'bg-[#EFF6FF] text-[#1E40AF]'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {visit.found
                            ? (visit.title?.charAt(0)?.toUpperCase() ?? '·')
                            : '404'}
                        </span>
                        <div className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-3">
                          <span className="truncate text-sm font-medium text-[#191C1E] group-hover:text-[#2563EB]">
                            {visit.title || visit.address}
                          </span>
                          <span className="truncate font-mono text-xs text-[#2563EB]">
                            {visit.address}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="rounded bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-medium text-[#475467]">
                          via {visit.via}
                        </span>
                        {!visit.found && (
                          <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                            Not found
                          </span>
                        )}
                        <span className="font-mono text-xs tabular-nums text-[#5C5F60]">
                          {formatClock(visit.at)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
