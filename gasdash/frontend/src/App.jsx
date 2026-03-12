import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar
} from 'recharts';
import StatCard from './components/StatCard';
import Toolbar from './components/Toolbar';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001';

function correlationLabel(value) {
  if (value == null) return 'n/a';
  return value.toFixed(3);
}

function toCsv(rows) {
  const headers = ['date', 'estoniaEuroSuper95', 'brentUsdPerBarrel', 'laggedBrentUsdPerBarrel', 'alexela', 'circleK', 'olerex'];
  const data = rows.map((r) => [
    r.date,
    r.estoniaEuroSuper95,
    r.brentUsdPerBarrel,
    r.laggedBrentUsdPerBarrel ?? '',
    r.retailers?.alexela ?? '',
    r.retailers?.circleK ?? '',
    r.retailers?.olerex ?? ''
  ]);
  return [headers.join(','), ...data.map((row) => row.join(','))].join('\n');
}

export default function App() {
  const [weeks, setWeeks] = useState(52);
  const [lagWeeks, setLagWeeks] = useState(4);
  const [mode, setMode] = useState('auto');
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    fetch(`${API_BASE}/api/data?weeks=${weeks}&lagWeeks=${lagWeeks}&mode=${mode}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => setPayload(data))
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message);
      });
    return () => controller.abort();
  }, [weeks, lagWeeks, mode]);

  const rows = payload?.rows || [];
  const analytics = payload?.analytics;

  const bestLag = useMemo(() => {
    const items = analytics?.lagCorrelations || [];
    return items.reduce((best, item) => (best == null || (item.correlation ?? -99) > (best.correlation ?? -99) ? item : best), null);
  }, [analytics]);

  function exportCsv() {
    const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `estonia-gasoline-brent-${weeks}w.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page">
      <div className="hero">
        <div>
          <h1>Estonia Gasoline vs Brent Dashboard</h1>
          <p>
            National Estonia Euro-super 95 weekly series against Brent crude, with lag comparison, correlation-by-lag,
            CSV export, and a seeded retailer comparison panel.
          </p>
        </div>
        <div className="badge">{payload?.meta?.source || 'loading'}</div>
      </div>

      <Toolbar
        weeks={weeks}
        setWeeks={setWeeks}
        lagWeeks={lagWeeks}
        setLagWeeks={setLagWeeks}
        mode={mode}
        setMode={setMode}
        onExport={exportCsv}
      />

      {error ? <div className="error card">{error}</div> : null}
      {payload?.meta ? <div className="note card">{payload.meta.note}</div> : null}

      <div className="stats-grid">
        <StatCard label="Lag correlation" value={correlationLabel(analytics?.lagCorrelation)} subtext={`Selected lag: ${lagWeeks} weeks`} />
        <StatCard label="Best lag in view" value={bestLag ? `${bestLag.lagWeeks}w` : 'n/a'} subtext={bestLag ? `r = ${correlationLabel(bestLag.correlation)}` : ''} />
        <StatCard label="Latest Estonia 95" value={rows.length ? `€${rows[rows.length - 1].estoniaEuroSuper95.toFixed(3)}/L` : 'n/a'} />
        <StatCard label="Latest Brent" value={rows.length ? `$${rows[rows.length - 1].brentUsdPerBarrel.toFixed(2)}/bbl` : 'n/a'} />
      </div>

      <div className="card chart-card">
        <h2>Fuel vs Brent overlay</h2>
        <ResponsiveContainer width="100%" height={360}>
          <LineChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" minTickGap={30} />
            <YAxis yAxisId="left" domain={['auto', 'auto']} />
            <YAxis yAxisId="right" orientation="right" domain={['auto', 'auto']} />
            <Tooltip />
            <Legend />
            <Line yAxisId="left" type="monotone" dataKey="estoniaEuroSuper95" name="Estonia Euro-super 95 €/L" dot={false} strokeWidth={2} />
            <Line yAxisId="right" type="monotone" dataKey="brentUsdPerBarrel" name="Brent $/bbl" dot={false} strokeWidth={2} />
            <Line yAxisId="right" type="monotone" dataKey="laggedBrentUsdPerBarrel" name={`Brent shifted ${lagWeeks}w`} dot={false} strokeDasharray="8 4" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="two-col">
        <div className="card chart-card">
          <h2>Correlation by lag</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={analytics?.lagCorrelations || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="lagWeeks" />
              <YAxis domain={[-1, 1]} />
              <Tooltip />
              <Bar dataKey="correlation" name="Pearson r" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card chart-card">
          <h2>Retailer comparison</h2>
          <p className="muted">
            This panel uses bundled demo retailer series so the UI works immediately. Replace it with your own retailer history later if you get real pump data.
          </p>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" minTickGap={30} />
              <YAxis domain={['auto', 'auto']} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="retailers.alexela" name="Alexela demo" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="retailers.circleK" name="Circle K demo" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="retailers.olerex" name="Olerex demo" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
