import sanitizeHtml from 'sanitize-html';
import { isValidAddress, normalizeAddress } from './normalize-address.js';

const SAFE_TAGS = [
  'a',
  'blockquote',
  'br',
  'code',
  'dd',
  'div',
  'dl',
  'dt',
  'em',
  'figcaption',
  'figure',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'li',
  'main',
  'ol',
  'p',
  'pre',
  'section',
  'span',
  'strong',
  'ul',
];

export function sanitizeSiteHtml(html) {
  return sanitizeHtml(html, {
    allowedTags: SAFE_TAGS,
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel', 'data-address'],
    },
    allowedSchemes: [],
    allowProtocolRelative: false,
    transformTags: {
      a: (_tagName, attributes) => {
        const address = normalizeAddress(attributes.href);
        if (!isValidAddress(address)) {
          return { tagName: 'span', attribs: {} };
        }

        return {
          tagName: 'a',
          attribs: {
            href: `/?address=${encodeURIComponent(address)}&via=link`,
            target: '_top',
            rel: 'noopener noreferrer',
            'data-address': address,
          },
        };
      },
    },
  });
}

export function stripHtmlToText(html) {
  const spacedHtml = html
    .replace(/<\/[^>]+>/g, ' ')
    .replace(/<br\s*\/?>/gi, ' ');

  return sanitizeHtml(spacedHtml, {
    allowedTags: [],
    allowedAttributes: {},
    nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript'],
  })
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
