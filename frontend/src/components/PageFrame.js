'use client';

import { useEffect, useRef } from 'react';
import { isValidAddress, normalizeAddress } from '../lib/api';
import { FRAME_SCRIPT, FRAME_SCRIPT_HASH } from '../lib/frame-script';
import Icon from './Icon';

// Containment, layer 2 (layer 1 is the server sanitizer in
// backend/src/common/sanitize-html.js):
//  - sandbox="allow-scripts" and nothing else: no allow-same-origin (opaque
//    origin, cannot touch this app, its storage or the API), no top
//    navigation, no popups, no forms.
//  - CSP inside the frame: only FRAME_SCRIPT may run (by hash), nothing may
//    load from anywhere (default-src 'none'), forms and <base> are dead.
const FRAME_SANDBOX = 'allow-scripts';
const FRAME_CSP = `default-src 'none'; script-src '${FRAME_SCRIPT_HASH}'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'`;

function escapeHtmlText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSandboxedDocument(site) {
  const safeTitle = escapeHtmlText(site?.title || site?.address || 'Small Web site');
  const bodyHtml = site?.html || '<p>This page has no content.</p>';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${safeTitle}</title>
    <style>
      :root { color-scheme: light; }
      body {
        margin: 0;
        padding: 2rem clamp(1.25rem, 4vw, 3rem);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #191C1E;
        background: #FFFFFF;
        line-height: 1.65;
        font-size: 16px;
      }
      main, article, section {
        max-width: 68ch;
        margin: 0 auto;
      }
      h1, h2, h3, h4, h5, h6 {
        color: #111827;
        line-height: 1.25;
        margin: 1.5rem 0 0.75rem;
      }
      h1 {
        margin-top: 0;
        font-size: 1.875rem;
      }
      p { margin: 0 0 1rem; color: #344054; }
      ul, ol { margin: 0.75rem 0 1.25rem; padding-left: 1.4rem; }
      li { margin: 0.45rem 0; color: #344054; }
      a {
        color: #2563EB;
        text-decoration: underline;
        text-underline-offset: 2px;
      }
      a:hover { color: #1D4ED8; }
      blockquote {
        margin: 1rem 0;
        padding: 0.5rem 1rem;
        border-left: 3px solid #D0D5DD;
        color: #475467;
        background: #F7F8FA;
      }
      pre, code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        background: #F2F4F7;
        border-radius: 4px;
      }
      code { padding: 0.15rem 0.35rem; font-size: 0.9em; }
      pre { padding: 0.9rem 1rem; overflow-x: auto; }
      hr { border: 0; border-top: 1px solid #E7E9ED; margin: 1.5rem 0; }
    </style>
  </head>
  <body>${bodyHtml}<script>${FRAME_SCRIPT}</script></body>
</html>`;
}

export default function PageFrame({
  site,
  initialScrollY = 0,
  onScrollChange,
  onNavigate,
  onGoHome,
}) {
  const frameRef = useRef(null);
  const latest = useRef({ initialScrollY, onScrollChange, onNavigate });

  useEffect(() => {
    latest.current = { initialScrollY, onScrollChange, onNavigate };
  });

  useEffect(() => {
    function handleMessage(event) {
      const frame = frameRef.current;
      // Only this page's own frame may talk to us.
      if (!frame || event.source !== frame.contentWindow) {
        return;
      }
      const data = event.data;
      if (!data || typeof data !== 'object') {
        return;
      }

      const { initialScrollY: restoreY, onScrollChange: onScroll, onNavigate: go } =
        latest.current;

      if (data.type === 'wyxan:ready') {
        onScroll?.(restoreY);
        if (restoreY > 0) {
          frame.contentWindow.postMessage({ type: 'wyxan:restore', y: restoreY }, '*');
        }
      } else if (data.type === 'wyxan:scroll') {
        const y = Number(data.y);
        if (Number.isFinite(y) && y >= 0) {
          onScroll?.(y);
        }
      } else if (data.type === 'wyxan:navigate') {
        // Treat the address as untrusted input, same as the address bar.
        const address = normalizeAddress(data.address);
        if (isValidAddress(address)) {
          go?.(address);
        }
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  if (!site) {
    return null;
  }

  return (
    <div className="mx-auto flex h-full min-h-[24rem] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#E7E9ED] bg-white shadow-sm">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E7E9ED] bg-[#F7F8FA] px-5 py-3">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#475467] transition hover:text-[#2563EB]"
        >
          <Icon name="home" className="h-3.5 w-3.5" />
          Back to Small Web Home
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-[#2563EB]">{site.address}</span>
          <span className="text-[#8A8D90]" aria-hidden="true">·</span>
          <span className="rounded bg-[#F2F4F7] px-2 py-0.5 font-medium text-[#475467]">
            by {site.author}
          </span>
          <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#1E40AF]">
            Sandboxed
          </span>
        </div>
      </div>

      <iframe
        ref={frameRef}
        title={`${site.title} (${site.address})`}
        className="min-h-0 w-full flex-1 bg-white"
        sandbox={FRAME_SANDBOX}
        srcDoc={buildSandboxedDocument(site)}
      />
    </div>
  );
}
