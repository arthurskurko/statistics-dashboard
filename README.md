# Estonia Glycol Dashboard v2

This repository contains a simple dashboard comparing Estonian gasoline pump
prices with Brent crude oil.  It consists of:

* **backend/** - Express API that fetches fuel prices and crude prices,
  aggregates to requested period and serves JSON.
* **frontend/** - React/Vite app that draws two line charts and allows the
  user to select hourly/daily/weekly/monthly granularity.
* **gasdash/** - a fully-featured example project with extra charts; used here
  only as reference code.

## Data sources

The ideal configuration is to pull Estonian pump prices from a real-time
API such as the Statistics Estonia open data service.  The code in
`backend/services/statEstService.js` demonstrates how to query an arbitrary
`STAT_EE_URL` (the default value is a placeholder).  On startup the backend
attempts this first; if it fails or returns nothing, it falls back to the
European Commission Weekly Oil Bulletin Excel workbook (parsed in
`ecOilService.js`).

Brent prices are obtained from FRED using the `/graph/fredgraph.csv` endpoint.

If both live sources are unavailable the system synthesises a plausible
series so the front end still shows something.

## Running

Development uses Docker with hot reloading:

```sh
docker compose up
```

Frontend is at http://localhost:5173; backend health is
http://localhost:3001/api/health and data at `/api/data?period=week`.

To configure a real API URL, set `STAT_EE_URL` in the backend container
(e.g. via `environment:` in `docker-compose.yml`).

## Period selection

The UI has a dropdown to select `hour`, `day`, `week` or `month`.  The
backend will aggregate the merged series accordingly.

---

For full-featured example code, see the `gasdash/` subdirectory.  That
project includes lag sliders, correlation charts, retailer panels, etc.

Feel free to modify or extend this project for your own needs.