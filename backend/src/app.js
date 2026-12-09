import cors from 'cors';
import express from 'express';
import searchRoutes from './search/search.routes.js';
import siteRoutes from './sites/sites.routes.js';
import userRoutes from './users/users.routes.js';
import visitRoutes from './visits/visits.routes.js';
import historyRoutes from './visits/history.routes.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/users', userRoutes);
app.use('/sites', siteRoutes);
app.use('/search', searchRoutes);
app.use('/visits', visitRoutes);
app.use('/history', historyRoutes);

export default app;
