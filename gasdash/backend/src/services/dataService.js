import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { fetchBrentSeries } from './fredService.js';
import { fetchEstoniaFuelSeries } from './ecOilService.js';
import { getFallbackSeries } from './sampleData.js';
import { pearsonCorrelation, shiftSeries } from '../utils/stats.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cacheFile = path.resolve(__dirname, '../../data/cache.json');

function mergeSeries(fuelRows, brentRows) {
  const byDate = new Map();
  for (const row of fuelRows) byDate.set(row.date, { ...byDate.get(row.date), ...row });
  for (const row of brentRows) byDate.set(row.date, { ...byDate.get(row.date), ...row });
  return Array.from(byDate.values())
    .filter((row) => row.date && Number.isFinite(row.estoniaEuroSuper95) && Number.isFinite(row.brentUsdPerBarrel))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function buildLagCorrelations(rows, maxLag = 12) {
  const fuel = rows.map((r) => r.estoniaEuroSuper95);
  const brent = rows.map((r) => r.brentUsdPerBarrel);
  const lags = [];
  for (let lag = 0; lag <= maxLag; lag += 1) {
    lags.push({ lagWeeks: lag, correlation: pearsonCorrelation(fuel, shiftSeries(brent, lag)) });
  }
  return lags;
}

function readCache() {
  if (!fs.existsSync(cacheFile)) return null;
  return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
}

function writeCache(payload) {
  fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
  fs.writeFileSync(cacheFile, JSON.stringify(payload, null, 2));
}

export async function getDashboardData({ weeks = 52, lagWeeks = 0, mode = 'auto' }) {
  let rows;
  let source = 'fallback';
  let note = 'Bundled fallback dataset';

  if (mode !== 'fallback') {
    try {
      const [fuelRows, brentRows] = await Promise.all([fetchEstoniaFuelSeries(), fetchBrentSeries()]);
      rows = mergeSeries(fuelRows, brentRows);
      if (rows.length >= 20) {
        source = 'live';
        note = 'Live data from EC Oil Bulletin + FRED';
        writeCache({ rows, cachedAt: new Date().toISOString() });
      }
    } catch (error) {
      const cached = readCache();
      if (cached?.rows?.length) {
        rows = cached.rows;
        source = 'cache';
        note = `Cached data used because live fetch failed: ${error.message}`;
      }
    }
  }

  if (!rows) rows = getFallbackSeries();
  const trimmed = rows.slice(-weeks);
  const laggedBrent = shiftSeries(trimmed.map((r) => r.brentUsdPerBarrel), lagWeeks);
  const lagCorrelation = pearsonCorrelation(trimmed.map((r) => r.estoniaEuroSuper95), laggedBrent);
  const lagCorrelations = buildLagCorrelations(trimmed, 12);

  return {
    meta: {
      source,
      note,
      weeks,
      lagWeeks,
      generatedAt: new Date().toISOString()
    },
    rows: trimmed.map((row, index) => ({ ...row, laggedBrentUsdPerBarrel: laggedBrent[index] })),
    analytics: {
      lagCorrelation,
      lagCorrelations
    }
  };
}
