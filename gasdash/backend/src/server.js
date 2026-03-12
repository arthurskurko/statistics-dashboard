import express from 'express';
import cors from 'cors';
import { getDashboardData } from './services/dataService.js';

const app = express();
const port = process.env.PORT || 3001;
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || '*' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'gasoline-brent-dashboard-backend' });
});

app.get('/api/data', async (req, res) => {
  try {
    const weeks = Math.max(12, Math.min(260, Number(req.query.weeks) || 52));
    const lagWeeks = Math.max(0, Math.min(12, Number(req.query.lagWeeks) || 0));
    const mode = ['auto', 'live', 'fallback'].includes(req.query.mode) ? req.query.mode : 'auto';
    const payload = await getDashboardData({ weeks, lagWeeks, mode });
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`API listening on ${port}`);
});
