import axios from 'axios';

// Environment variables allow configuration of the exact endpoint and
// series code.  If you obtain the real URL from Statistics Estonia you
// can set STAT_EE_URL accordingly; the fallback will continue to be the
// EC workbook if this fails.

const STAT_EE_URL = process.env.STAT_EE_URL ||
  // placeholder: the user should replace this with the correct query once
  // they know the series code.  Common pattern is
  // https://andmed.stat.ee/api/v1/et/stat/?stat=KUTSP95&time=ALL&territory=EE
  'https://andmed.stat.ee/api/v1/et/stat/?stat=KUTSP95&time=ALL&territory=EE';

export async function fetchEstoniaFuelSeries() {
  const resp = await axios.get(STAT_EE_URL, { timeout: 30000 });
  const data = resp.data;
  let rows = [];
  // some endpoints return { data: [...] } or { value: [...] }
  if (data && Array.isArray(data.data)) {
    rows = data.data;
  } else if (data && Array.isArray(data.value)) {
    rows = data.value;
  } else if (Array.isArray(data)) {
    rows = data;
  } else {
    throw new Error('unexpected StatEE response format');
  }
  // the shape of each row depends on the series; usually there will be a
  // "time" or "date" field and a "value" field.  we'll attempt to guess.
  return rows.map(r => ({
    date: r.time || r.date || r.period || Object.values(r)[0],
    estoniaEuroSuper95: Number(r.value ?? Object.values(r)[1])
  })).filter(r => r.date && Number.isFinite(r.estoniaEuroSuper95));
}
