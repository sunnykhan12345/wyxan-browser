import { isValidObjectId } from 'mongoose';
import { Router } from 'express';
import Site from '../sites/site.model.js';
import User from '../users/user.model.js';
import Visit from './visit.model.js';

const router = Router();

router.get('/', async (request, response, next) => {
  const userId =
    typeof request.query.userId === 'string' ? request.query.userId : '';
  if (!isValidObjectId(userId)) {
    return response.status(400).json({ error: 'A valid userId is required.' });
  }

  try {
    const user = await User.findById(userId).select('_id').lean();
    if (!user) {
      return response.status(404).json({ error: 'User not found.' });
    }

    const visits = await Visit.find({ userId }).sort({ at: -1 }).lean();
    const addresses = [...new Set(visits.map((visit) => visit.address))];
    const sites = await Site.find({ address: { $in: addresses } })
      .select('address title')
      .lean();
    const titlesByAddress = new Map(
      sites.map((site) => [site.address, site.title]),
    );

    return response.json(
      visits.map((visit) => ({
        ...visit,
        title: titlesByAddress.get(visit.address) ?? visit.address,
      })),
    );
  } catch (error) {
    return next(error);
  }
});

export default router;
