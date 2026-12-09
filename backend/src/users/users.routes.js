import { Router } from 'express';
import User from './user.model.js';

const router = Router();

router.get('/', async (_request, response, next) => {
  try {
    const users = await User.find().select('_id name').sort({ name: 1 }).lean();
    response.json(users);
  } catch (error) {
    next(error);
  }
});

export default router;
