import { isValidObjectId } from 'mongoose';
import { Router } from 'express';
import { isValidAddress, normalizeAddress } from '../common/normalize-address.js';
import Site from '../sites/site.model.js';
import User from '../users/user.model.js';
import Visit from './visit.model.js';

const router = Router();
const ALLOWED_VIA = ['typed', 'link', 'back', 'forward', 'history', 'search'];

router.post('/', async (request, response, next) => {
  const { userId, via } = request.body ?? {};
  const address = normalizeAddress(request.body?.address);

  if (!isValidObjectId(userId)) {
    return response.status(400).json({ error: 'A valid userId is required.' });
  }
  if (!isValidAddress(address)) {
    return response.status(400).json({ error: 'A valid address is required.' });
  }
  if (!ALLOWED_VIA.includes(via)) {
    return response.status(400).json({ error: 'A valid visit source is required.' });
  }

  try {
    const user = await User.findById(userId).select('_id').lean();
    if (!user) {
      return response.status(404).json({ error: 'User not found.' });
    }

    const found = Boolean(await Site.exists({ address }));
    const visit = await Visit.create({ userId, address, via, found });
    return response.status(201).json(visit);
  } catch (error) {
    return next(error);
  }
});

export default router;
