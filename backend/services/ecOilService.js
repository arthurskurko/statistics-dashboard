import axios from 'axios';
import * as cheerio from 'cheerio';
import XLSX from 'xlsx';

const PAGE_URL = process.env.EC_OIL_BULLETIN_PAGE || 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en';
const DIRECT_HISTORY_URL = 'https://energy.ec.europa.eu/document/download/906e60ca-8b6a-44e7-8589-652854d2fd3f_en?filename=Weekly_Oil_Bulletin_Prices_History_maticni_4web.xlsx';

function findHistoryWorkbookUrl(html) {
  const $ = cheerio.load(html);
  const links = $('a[href]').toArray().map((el) => ({
    href: $(el).attr('href'),
    text: $(el).text().trim().toLowerCase()
  }));
  const match = links.find((l) => l.text.includes('download') && (l.href || '').includes('document/download'));
  return match?.href ? new URL(match.href, PAGE_URL).toString() : DIRECT_HISTORY_URL;
}

function normalizeDate(value) {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (typeof value === 'string') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      const dt = new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
      return dt.toISOString().slice(0, 10);
    }
  }
  return null;
}

function sheetRows(sheet) {
  return XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: null });
}

function parseWorkbook(buffer) {
  // debug: log small portion in case content isn't XLSX
  try {
    const sample = buffer.slice(0, 200).toString('utf8');
    console.log('ecOilService.parseWorkbook sample:', sample);
  } catch { }
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const out = [];

  for (const name of workbook.SheetNames) {
    const rows = sheetRows(workbook.Sheets[name]);
    const loweredName = name.toLowerCase();
    const hasEstoniaHint = loweredName.includes('estonia') || rows.flat().some((v) => String(v || '').toLowerCase().includes('estonia'));
    if (!hasEstoniaHint) continue;

    for (let r = 0; r < rows.length; r += 1) {
      const row = rows[r].map((v) => (v == null ? '' : String(v).trim()));
      const rowLower = row.map((v) => v.toLowerCase());

      const estoniaMatch = rowLower.includes('estonia');
      const super95Match = rowLower.some((v) => v.includes('euro-super 95') || v.includes('eurosuper 95') || v.includes('super 95'));
      if (estoniaMatch && super95Match) {
        const maybeDate = normalizeDate(rows[r][0]) || normalizeDate(rows[r][1]) || normalizeDate(rows[r][2]);
        const nums = rows[r].map((v) => Number(v)).filter((n) => Number.isFinite(n) && n > 0.5 && n < 5);
        if (maybeDate && nums.length) out.push({ date: maybeDate, estoniaEuroSuper95: nums[nums.length - 1] });
      }
    }

    if (out.length > 20) break;

    for (let r = 0; r < rows.length; r += 1) {
      const header = rows[r].map((v) => String(v || '').trim().toLowerCase());
      const dateIdx = header.findIndex((v) => v === 'date' || v.includes('week'));
      const estIdx = header.findIndex((v) => v.includes('estonia'));
      const prodIdx = header.findIndex((v) => v.includes('product'));
      const valueIdx = header.findIndex((v) => v.includes('price') || v.includes('value') || v.includes('eur'));
      if (dateIdx >= 0 && estIdx >= 0) {
        for (let i = r + 1; i < rows.length; i += 1) {
          const date = normalizeDate(rows[i][dateIdx]);
          const isEstonia = String(rows[i][estIdx] || '').toLowerCase().includes('estonia');
          const productOk = prodIdx < 0 || String(rows[i][prodIdx] || '').toLowerCase().includes('95');
          const value = Number(rows[i][valueIdx >= 0 ? valueIdx : estIdx + 1]);
          if (date && isEstonia && productOk && Number.isFinite(value)) {
            out.push({ date, estoniaEuroSuper95: value });
          }
        }
        if (out.length > 20) break;
      }
    }
  }

  const deduped = Array.from(new Map(out.map((row) => [row.date, row])).values())
    .filter((row) => Number.isFinite(row.estoniaEuroSuper95))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (deduped.length < 20) {
    throw new Error('Could not parse enough Estonia Euro-super 95 rows from EC workbook.');
  }

  return deduped;
}

export async function fetchEstoniaFuelSeries() {
  let buffer = null;
  // try dynamic page first
  try {
    const page = await axios.get(PAGE_URL, { timeout: 30000, responseType: 'text' });
    const workbookUrl = findHistoryWorkbookUrl(page.data);
    console.log('ecOilService: workbookUrl', workbookUrl);
    const file = await axios.get(workbookUrl, { timeout: 45000, responseType: 'arraybuffer' });
    console.log('ecOilService: downloaded', file.data.byteLength, 'bytes from dynamic url');
    buffer = Buffer.from(file.data);
  } catch (err) {
    console.error('ecOilService: initial fetch failed', err.message);
  }

  // if dynamic fetch failed or returned tiny file, try direct URL
  if (!buffer || buffer.length < 10000) {
    try {
      console.log('ecOilService: trying direct history URL');
      const file2 = await axios.get(DIRECT_HISTORY_URL, { timeout: 45000, responseType: 'arraybuffer' });
      console.log('ecOilService: downloaded', file2.data.byteLength, 'bytes from direct history');
      buffer = Buffer.from(file2.data);
    } catch (err) {
      console.error('ecOilService: direct URL fetch failed', err.message);
    }
  }

  if (!buffer) {
    throw new Error('could not download any workbook');
  }

  try {
    const parsed = parseWorkbook(buffer);
    if (parsed.length < 20) {
      throw new Error('parsed series too short');
    }
    return parsed;
  } catch (err) {
    console.error('ecOilService: parse error', err.message);
    // as a last resort, return empty array so caller will fallback
    return [];
  }
}
