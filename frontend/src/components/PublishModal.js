'use client';

import Icon from './Icon';

export default function PublishModal({ isOpen, author, onClose }) {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
    >
      <button
        type="button"
        aria-label="Close publish dialog"
        className="absolute inset-0 h-full w-full cursor-default bg-[#191C1E]/40"
        onClick={onClose}
      />
      <section
        aria-labelledby="publish-title"
        aria-modal="true"
        className="relative my-auto w-full max-w-2xl rounded-xl border border-[#E7E9ED] bg-white shadow-xl"
        role="dialog"
      >
        <header className="flex items-start justify-between border-b border-[#E7E9ED] p-5">
          <div>
            <h2 id="publish-title" className="text-xl font-semibold text-[#191C1E]">
              Publish a Site
            </h2>
            <p className="mt-1 text-sm text-[#5C5F60]">
              Add an independent HTML page to the small web.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close publish dialog"
            className="rounded-md p-1.5 text-[#5C5F60] transition hover:bg-[#F2F4F7]"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </header>

        <form
          className="flex flex-col gap-4 p-5"
          onSubmit={(event) => event.preventDefault()}
        >
          <p className="text-sm text-[#475467]">
            Publishing as <span className="font-medium text-[#191C1E]">{author || 'No person selected'}</span>
          </p>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-[#191C1E]">
            Site address
            <input
              type="text"
              placeholder="e.g. tidepool.zz"
              className="rounded-lg border border-[#D0D5DD] px-3 py-2 font-mono text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-[#191C1E]">
            Page title
            <input
              type="text"
              placeholder="A title for your page"
              className="rounded-lg border border-[#D0D5DD] px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-[#191C1E]">
            HTML
            <textarea
              rows="8"
              placeholder="<main><h1>Hello, small web</h1><p>Write your page here.</p></main>"
              className="resize-y rounded-lg border border-[#D0D5DD] px-3 py-2 font-mono text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>
          <p className="text-xs leading-5 text-[#5C5F60]">
            Scripts, forms, and outside resources are not supported. The page
            will be safely displayed in an isolated frame.
          </p>
          <footer className="flex justify-end gap-2 border-t border-[#E7E9ED] pt-4">
            <button
              type="button"
              className="rounded-lg border border-[#E7E9ED] px-4 py-2 text-sm font-medium text-[#475467] transition hover:bg-[#F2F4F7]"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
            >
              Publish Site
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
