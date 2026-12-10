import { Router } from 'express';
import Site from './site.model.js';
import { isValidAddress, normalizeAddress } from '../common/normalize-address.js';
import {
  sanitizeSiteHtml,
  stripHtmlToText,
} from '../common/sanitize-html.js';

const router = Router();

router.get('/resolve', async (request, response, next) => {
  const address = normalizeAddress(request.query.address);
  if (!isValidAddress(address)) {
    return response.status(400).json({ error: 'A valid address is required.' });
  }

  try {
    const site = await Site.findOne({ address }).lean();
    if (!site) {
      return response.status(404).json({ error: 'Site not found.', address });
    }

    return response.json(site);
  } catch (error) {
    return next(error);
  }
});

router.post('/', async (request, response, next) => {
  const address = normalizeAddress(request.body?.address);
  const title =
    typeof request.body?.title === 'string' ? request.body.title.trim() : '';
  const author =
    typeof request.body?.author === 'string' ? request.body.author.trim() : '';
  const html = request.body?.html;

  if (!isValidAddress(address)) {
    return response.status(400).json({ error: 'A valid address is required.' });
  }
  if (!title || !author || typeof html !== 'string' || !html.trim()) {
    return response
      .status(400)
      .json({ error: 'Title, author, and HTML are required.' });
  }

  try {
    const safeHtml = sanitizeSiteHtml(html);
    if (!safeHtml.trim()) {
      return response
        .status(400)
        .json({ error: 'HTML must contain safe readable content.' });
    }
    const bodyText = stripHtmlToText(safeHtml);
    const strippedText = bodyText.toLowerCase().includes(title.toLowerCase())
      ? bodyText
      : `${title} ${bodyText}`.trim();

    const site = await Site.create({
      address,
      title,
      author,
      html: safeHtml,
      strippedText,
    });
    return response.status(201).json(site);
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ error: 'That address is already in use.' });
    }
    return next(error);
  }
});

export default router;
