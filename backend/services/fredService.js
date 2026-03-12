import axios from 'axios';

const FRED_URL = process.env.FRED_BRENT_CSV_URL || 'https://fred.stlouisfed.org/graph/fredgraph.csv?id=WCOILBRENTEU';

export async function fetchBrentSeries() {
  const response = await axios.get(FRED_URL, { timeout: 30000, responseType: 'text' });
  const lines = response.data.trim().split(/\r?\n/);
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const [date, value] = lines[i].split(',');
    const num = Number(value);
    if (date && Number.isFinite(num)) rows.push({ date, brentUsdPerBarrel: num });
  }
  return rows;
}
