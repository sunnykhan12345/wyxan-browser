const sampleResults = [
  {
    address: 'tidepool.zz',
    title: 'The Tidepool Notebook',
    author: 'Mara Fen',
    snippet:
      'At low tide, the pools keep small pieces of the sky. A patient visitor can watch clouds pass twice.',
  },
  {
    address: 'reedbank.zz',
    title: 'Notes from the Reedbank',
    author: 'Mara Fen',
    snippet:
      'A ribbon of reeds bends in the same direction as the wind, though each stem makes its own small decision.',
  },
  {
    address: 'weatherdesk.zz',
    title: 'The Weather Desk',
    author: 'Oren Bell',
    snippet:
      'This desk keeps observations, not predictions. A row of pencil marks records the morning fog.',
  },
];

export default function SearchResults({ query = 'coastal', results = sampleResults }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between border-b border-[#E7E9ED] pb-2">
        <h1 className="text-xl font-semibold text-[#191C1E]">
          Search Results for “{query}”
        </h1>
        <span className="text-xs tabular-nums text-[#5C5F60]">
          {results.length} matching sites
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {results.map((result) => (
          <article
            key={result.address}
            className="flex flex-col gap-4 rounded-xl border border-[#E7E9ED] bg-white p-5 shadow-sm transition hover:border-[#D0D5DD] hover:shadow-md"
          >
            <header>
              <h2 className="font-semibold text-[#191C1E]">{result.title}</h2>
              <p className="font-mono text-xs text-[#2563EB]">
                {result.address}
              </p>
            </header>
            <p className="text-sm leading-5 text-[#475467]">{result.snippet}</p>
            <footer className="border-t border-[#E7E9ED] pt-3 text-xs text-[#5C5F60]">
              by {result.author}
            </footer>
          </article>
        ))}
      </div>
    </section>
  );
}
