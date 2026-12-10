'use client';

import { useState } from 'react';
import { isValidAddress, normalizeAddress, publishSite } from '../lib/api';
import Icon from './Icon';

export default function PublishModal({
  isOpen,
  author,
  initialAddress = '',
  onClose,
  onVisitSite,
}) {
  const [address, setAddress] = useState(initialAddress || '');
  const [title, setTitle] = useState('');
  const [html, setHtml] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [publishedSite, setPublishedSite] = useState(null);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const normalized = normalizeAddress(address);
    if (!isValidAddress(normalized)) {
      setError('Enter a valid address like harbor.zz (no paths or spaces).');
      return;
    }
    if (!author) {
      setError('Pick a person in "Browsing as" before publishing.');
      return;
    }
    if (!title.trim() || !html.trim()) {
      setError('Page title and HTML content are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await publishSite({
        address: normalized,
        title: title.trim(),
        author,
        html,
      });
      setPublishedSite(created);
      setAddress('');
      setTitle('');
      setHtml('');
    } catch (submitError) {
      setError(submitError.message || 'Could not publish site.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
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
              {publishedSite ? 'Site Published' : 'Publish a Site'}
            </h2>
            <p className="mt-1 text-sm text-[#5C5F60]">
              {publishedSite
                ? 'Your independent HTML page is now live on the small web.'
                : 'Add an independent HTML page to the small web.'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close publish dialog"
            className="cursor-pointer rounded-md p-1.5 text-[#5C5F60] transition hover:bg-[#F2F4F7]"
            onClick={onClose}
          >
            <Icon name="x" />
          </button>
        </header>

        {publishedSite ? (
          <div className="flex flex-col items-center gap-5 p-6 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1E40AF]">
              <Icon name="check" className="h-6 w-6" />
            </span>

            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-semibold text-[#191C1E]">
                {publishedSite.title} is live.
              </h3>
              <p className="text-sm text-[#5C5F60]">
                Published by{' '}
                <span className="font-medium text-[#191C1E]">
                  {publishedSite.author}
                </span>{' '}
                and reachable at{' '}
                <span className="font-mono text-[#2563EB]">
                  {publishedSite.address}
                </span>
                .
              </p>
            </div>

            <div className="flex w-full items-center justify-between rounded-lg border border-[#E7E9ED] bg-[#F7F8FA] px-4 py-3 text-left">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#191C1E]">
                  {publishedSite.title}
                </p>
                <p className="truncate font-mono text-xs text-[#2563EB]">
                  {publishedSite.address}
                </p>
              </div>
              <span className="shrink-0 rounded bg-white px-2 py-1 text-xs font-medium text-[#475467] border border-[#E7E9ED]">
                Live
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = publishedSite.address;
                  onClose();
                  onVisitSite?.(target);
                }}
                className="cursor-pointer rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1D4ED8]"
              >
                Visit {publishedSite.address}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPublishedSite(null);
                  setError('');
                }}
                className="cursor-pointer rounded-lg border border-[#E7E9ED] px-4 py-2 text-sm font-medium text-[#475467] transition hover:bg-[#F2F4F7]"
              >
                Publish another site
              </button>
            </div>
          </div>
        ) : (
          <form className="flex flex-col gap-4 p-5" onSubmit={handleSubmit}>
            <p className="text-sm text-[#475467]">
              Publishing as{' '}
              <span className="font-medium text-[#191C1E]">
                {author || 'No person selected'}
              </span>
            </p>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              >
                {error}
              </p>
            )}

            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#191C1E]">
              Site address
              <input
                type="text"
                placeholder="e.g. harbor.zz"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className="rounded-lg border border-[#D0D5DD] px-3 py-2 font-mono text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#191C1E]">
              Page title
              <input
                type="text"
                placeholder="A title for your page"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="rounded-lg border border-[#D0D5DD] px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#191C1E]">
              HTML
              <textarea
                rows="8"
                placeholder='<main><h1>Hello, small web</h1><p>Write your page here.</p><p><a href="tidepool.zz">Visit tidepool</a></p></main>'
                value={html}
                onChange={(event) => setHtml(event.target.value)}
                className="resize-y rounded-lg border border-[#D0D5DD] px-3 py-2 font-mono text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>
            <p className="text-xs leading-5 text-[#5C5F60]">
              Scripts, forms, inline styles, and outside resources are stripped
              and blocked. Standard HTML tags and links to small-web addresses
              (such as <span className="font-mono">&lt;a href=&quot;tidepool.zz&quot;&gt;</span>)
              are preserved in an isolated sandboxed frame.
            </p>
            <footer className="flex justify-end gap-2 border-t border-[#E7E9ED] pt-4">
              <button
                type="button"
                className="cursor-pointer rounded-lg border border-[#E7E9ED] px-4 py-2 text-sm font-medium text-[#475467] transition hover:bg-[#F2F4F7]"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="cursor-pointer rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Publishing...' : 'Publish Site'}
              </button>
            </footer>
          </form>
        )}
      </section>
    </div>
  );
}
