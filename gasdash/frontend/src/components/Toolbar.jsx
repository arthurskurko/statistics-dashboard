export default function Toolbar({ weeks, setWeeks, lagWeeks, setLagWeeks, mode, setMode, onExport }) {
  return (
    <div className="toolbar card">
      <label>
        Weeks
        <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
          <option value={52}>52</option>
          <option value={104}>104</option>
          <option value={156}>156</option>
        </select>
      </label>
      <label>
        Brent lag (weeks)
        <input type="range" min="0" max="12" value={lagWeeks} onChange={(e) => setLagWeeks(Number(e.target.value))} />
        <span>{lagWeeks}</span>
      </label>
      <label>
        Data mode
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="auto">Auto</option>
          <option value="live">Live only</option>
          <option value="fallback">Fallback only</option>
        </select>
      </label>
      <button onClick={onExport}>Export CSV</button>
    </div>
  );
}
