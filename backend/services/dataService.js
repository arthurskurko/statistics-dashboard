import { fetchBrentSeries } from './fredService.js';
import { fetchEstoniaFuelSeries as fetchFuelFromExcel } from './ecOilService.js';
import { fetchEstoniaFuelSeries as fetchFuelFromStat } from './statEstService.js';

// simple in-memory cache
let cache = null;

import { getFallbackSeries } from './sampleData.js';

async function ensureCache(options = {}) {
  const now = Date.now();
  if (options.force) cache = null;
  if (!cache || now - cache.ts > 1000 * 60 * 60) { // refresh every hour
    // track which source was last used
    let usedSource = 'unknown';
    let brent, fuel;
    const hint = options.sourceHint || 'auto';

    async function doSynthetic() {
      usedSource = 'fallback';
      const days = [];
      let brentVal = 85;
      let fuelVal = 1.55;
      const today = new Date();
      for (let i = 0; i < 365; i++) {
        brentVal += (Math.random() - 0.5) * 2;
        fuelVal += (Math.random() - 0.5) * 0.02;
        const d = new Date(today);
        d.setDate(d.getDate() - (364 - i));
        days.push({ date: d.toISOString().slice(0, 10), brent: +brentVal.toFixed(2), gasoline: +fuelVal.toFixed(3) });
      }
      cache = { merged: days, ts: now, source: usedSource };
      return cache.merged;
    }

    if (hint === 'excel') {
      try {
        console.log('ensureCache: force Excel fetch');
        brent = await fetchBrentSeries();
        fuel = await fetchFuelFromExcel();
        usedSource = 'excel';
      } catch (err) {
        console.error('ensureCache: Excel fetch failed:', err.message);
        return doSynthetic();
      }
    } else if (hint === 'stat') {
      try {
        console.log('ensureCache: force StatEE fetch');
        fuel = await fetchFuelFromStat();
        if (!fuel || fuel.length === 0) throw new Error('StatEE returned empty series');
        usedSource = 'statEE';
        brent = await fetchBrentSeries();
      } catch (err) {
        console.error('ensureCache: StatEE fetch failed:', err.message);
        try {
          console.log('ensureCache: falling back to Excel after stat failure');
          brent = await fetchBrentSeries();
          fuel = await fetchFuelFromExcel();
          usedSource = 'excel';
        } catch (inner) {
          console.error('ensureCache: Excel fetch also failed:', inner.message);
          return doSynthetic();
        }
      }
    } else {
      // auto mode: try stat first then excel
      try {
        console.log('ensureCache: fetching fuel series from StatEE');
        fuel = await fetchFuelFromStat();
        if (!fuel || fuel.length === 0) throw new Error('StatEE returned empty series');
        usedSource = 'statEE';
        console.log('ensureCache: fetched fuel from StatEE, now fetching Brent');
        brent = await fetchBrentSeries();
      } catch (err) {
        console.error('ensureCache: StatEE/Brent fetch failed:', err.message);
        try {
          console.log('ensureCache: falling back to Excel feed');
          [brent, fuel] = await Promise.all([
            fetchBrentSeries(),
            fetchFuelFromExcel()
          ]);
          usedSource = 'excel';
        } catch (inner) {
          console.error('ensureCache: Excel fetch also failed:', inner.message);
          return doSynthetic();
        }
      }
    }

    // merge by date
    const merged = [];
    const fuelMap = new Map(fuel.map(r => [r.date, r.estoniaEuroSuper95]));
    for (const b of brent) {
      const f = fuelMap.get(b.date);
      if (f != null) {
        merged.push({ date: b.date, brent: b.brentUsdPerBarrel, gasoline: f });
      }
    }
    cache = { merged, ts: now, source: usedSource };
  }
  return cache.merged;
}

function isoWeekLabel(dateStr) {
  // returns YYYY-Www
  const d = new Date(dateStr + 'T00:00:00Z');
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const dayDiff = Math.floor((d - jan4) / 86400000);
  const week = Math.ceil((dayDiff + ((jan4.getUTCDay() + 6) % 7) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

function aggregate(series, period) {
  if (period === 'day' || period === 'hour') {
    return series.map(r => ({ label: r.date, brent: r.brent, gasoline: r.gasoline }));
  }
  const map = new Map();
  for (const r of series) {
    let lab;
    if (period === 'week') lab = isoWeekLabel(r.date);
    else if (period === 'month') lab = r.date.slice(0, 7);
    else lab = r.date;
    const entry = map.get(lab);
    if (entry) {
      entry.brent += r.brent;
      entry.gasoline += r.gasoline;
      entry.count += 1;
    } else {
      map.set(lab, { label: lab, brent: r.brent, gasoline: r.gasoline, count: 1 });
    }
  }
  const out = [];
  for (const e of map.values()) {
    out.push({label: e.label, brent: +(e.brent / e.count).toFixed(2), gasoline: +(e.gasoline / e.count).toFixed(3)});
  }
  out.sort((a,b) => a.label.localeCompare(b.label));
  return out;
}

export async function getSeriesForPeriod(period = 'week', options = {}) {
  const cached = await ensureCache(options);
  const data = cached.merged || cached;
  const source = cached.source || 'unknown';
  const valid = ['hour','day','week','month'];
  const p = valid.includes(period) ? period : 'week';
  const series = aggregate(data, p);
  return { series, source };
}
