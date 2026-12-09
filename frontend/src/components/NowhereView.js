import Icon from './Icon';

export default function NowhereView({ address = 'unknown.zz' }) {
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
    </section>
  );
}
