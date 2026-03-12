# Estonia Gasoline vs Brent Dashboard

Dockerized dashboard with:
- React + Vite frontend
- Node + Express backend
- Estonia Euro-super 95 weekly history from the European Commission Weekly Oil Bulletin workbook
- Brent weekly series from FRED / EIA (`WCOILBRENTEU`)
- lag slider
- correlation-by-lag chart
- CSV export
- seeded retailer comparison panel
- bundled fallback dataset for resilience

## Run

```bash
docker compose up --build
```

Open:
- http://localhost:5173
- backend health: http://localhost:3001/api/health

## Notes

- The core national fuel series is intended to come from the European Commission Weekly Oil Bulletin historical workbook.
- Brent uses the FRED weekly Brent Europe series (`WCOILBRENTEU`).
- The backend tries live fetch first in `auto` mode, then cached data, then the bundled fallback dataset.
- The retailer panel is demo data by default because public historical retailer pump-price feeds are not readily available in a stable official format.

## API

`GET /api/data?weeks=52&lagWeeks=4&mode=auto`

Modes:
- `auto`
- `live`
- `fallback`
