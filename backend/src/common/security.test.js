import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidAddress, normalizeAddress } from './normalize-address.js';
import {
  sanitizeSiteHtml,
  stripHtmlToText,
} from './sanitize-html.js';

test('normalizes an address and rejects paths', () => {
  assert.equal(normalizeAddress(' HTTPS://TIDEPOOL.ZZ/// '), 'tidepool.zz');
  assert.equal(isValidAddress('tidepool.zz'), true);
  assert.equal(isValidAddress('tidepool.zz/page'), false);
});

test('sanitizes unsafe markup and routes valid links through the app', () => {
  const safeHtml = sanitizeSiteHtml(
    '<h1 onclick="alert(1)">Shore</h1>' +
      '<script>alert("bad")</script>' +
      '<a href="https://TIDEPOOL.ZZ/">Walk</a>' +
      '<a href="javascript:alert(1)">Unsafe</a>' +
      '<img src="https://example.com/image.png">' +
      '<iframe src="https://example.com"></iframe>',
  );

  assert.match(safeHtml, /<h1>Shore<\/h1>/);
  assert.match(safeHtml, /href="\/\?address=tidepool\.zz&amp;via=link"/);
  assert.match(safeHtml, /<span>Unsafe<\/span>/);
  assert.doesNotMatch(safeHtml, /onclick|<script|<img|<iframe|javascript:|example\.com/);
  assert.equal(stripHtmlToText(safeHtml), 'Shore Walk Unsafe');
});
