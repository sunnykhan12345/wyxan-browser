import Icon from './Icon';

export default function NowhereView({
  address = 'unknown.zz',
  reason = '',
  canPublish = false,
  onGoHome,
  onPublishAddress,
}) {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center rounded-xl border border-[#E7E9ED] bg-white px-6 py-14 text-center shadow-sm">
      <span className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#F2F4F7] text-[#5C5F60]">
        <Icon name="globe" className="h-6 w-6" />
      </span>
      <h1 className="text-2xl font-semibold text-[#191C1E]">
        This site can’t be reached
      </h1>
      <p className="mt-3 text-sm text-[#475467]">
        There is no small-web site at{' '}
        <span className="font-mono text-[#191C1E]">{address}</span>.
      </p>
      {reason && (
        <p className="mt-2 max-w-md text-xs text-[#BA1A1A]">{reason}</p>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E7E9ED] bg-white px-4 py-2 text-sm font-medium text-[#475467] transition hover:bg-[#F2F4F7]"
          >
            <Icon name="home" className="h-4 w-4" />
            Back to Small Web Home
          </button>
        )}
        {canPublish && onPublishAddress && (
          <button
            type="button"
            onClick={() => onPublishAddress(address)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
          >
            <Icon name="plus" className="h-4 w-4" />
            Publish {address}
          </button>
        )}
      </div>
    </section>
  );
}
