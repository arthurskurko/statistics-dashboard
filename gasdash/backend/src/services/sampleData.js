import dayjs from 'dayjs';

function round(n, digits = 3) {
  return Number(n.toFixed(digits));
}

const end = dayjs('2026-02-27');
const rows = [];
let brent = 83;
let fuel = 1.78;
for (let i = 0; i < 104; i += 1) {
  const t = i / 7;
  brent += Math.sin(t) * 1.2 + (i % 5 === 0 ? -1.6 : 0.45);
  brent = Math.max(58, Math.min(98, brent));
  fuel += ((brent - fuel * 40) / 900) + Math.cos(t / 1.8) * 0.008;
  fuel = Math.max(1.45, Math.min(2.05, fuel));
  const date = end.subtract(103 - i, 'week').format('YYYY-MM-DD');
  const euro95 = round(fuel, 3);
  rows.push({
    date,
    estoniaEuroSuper95: euro95,
    brentUsdPerBarrel: round(brent, 2),
    retailers: {
      alexela: round(euro95 + 0.015 + Math.sin(i / 5) * 0.006, 3),
      circleK: round(euro95 + 0.025 + Math.cos(i / 6) * 0.005, 3),
      olerex: round(euro95 + 0.01 + Math.sin(i / 8) * 0.004, 3)
    }
  });
}

export function getFallbackSeries() {
  return rows;
}
