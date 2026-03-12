export function pearsonCorrelation(a, b) {
  const paired = [];
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    const x = Number(a[i]);
    const y = Number(b[i]);
    if (Number.isFinite(x) && Number.isFinite(y)) paired.push([x, y]);
  }
  if (paired.length < 3) return null;
  const n = paired.length;
  const meanX = paired.reduce((s, [x]) => s + x, 0) / n;
  const meanY = paired.reduce((s, [, y]) => s + y, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const [x, y] of paired) {
    const dx = x - meanX;
    const dy = y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  return denom ? num / denom : null;
}

export function shiftSeries(series, lagWeeks) {
  if (!lagWeeks) return [...series];
  const output = [];
  for (let i = 0; i < series.length; i += 1) {
    output.push(i - lagWeeks >= 0 ? series[i - lagWeeks] : null);
  }
  return output;
}
