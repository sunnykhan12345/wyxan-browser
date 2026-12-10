import { Router } from 'express';
import Site from '../sites/site.model.js';

const router = Router();
const SNIPPET_LENGTH = 180;

function createSnippet(text, query) {
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  let matchIndex = lowerText.indexOf(lowerQuery);

  if (matchIndex === -1) {
    const tokens = lowerQuery.split(/\s+/).filter(Boolean);
    for (const token of tokens) {
      const idx = lowerText.indexOf(token);
      if (idx !== -1 && (matchIndex === -1 || idx < matchIndex)) {
        matchIndex = idx;
      }
    }
  }

  const anchor = matchIndex === -1 ? 0 : matchIndex;
  const start = Math.max(0, anchor - Math.floor(SNIPPET_LENGTH / 3));
  const end = Math.min(text.length, start + SNIPPET_LENGTH);
  const snippet = text.slice(start, end);

  return `${start > 0 ? '…' : ''}${snippet}${end < text.length ? '…' : ''}`;
}

router.get('/', async (request, response, next) => {
  const query = typeof request.query.q === 'string' ? request.query.q.trim() : '';
  if (!query) {
    return response.status(400).json({ error: 'A search query is required.' });
  }

  try {
    const sites = await Site.find(
      { $text: { $search: query } },
      {
        address: 1,
        title: 1,
        author: 1,
        strippedText: 1,
        score: { $meta: 'textScore' },
      },
    )
      .sort({ score: { $meta: 'textScore' } })
      .lean();

    return response.json(
      sites.map((site) => ({
        address: site.address,
        title: site.title,
        author: site.author,
        score: site.score,
        snippet: createSnippet(site.strippedText, query),
      })),
    );
  } catch (error) {
    return next(error);
  }
});

export default router;
