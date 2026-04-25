# QSR Kitchen Prep Dashboard

A lightweight kitchen monitor that shows hourly prep targets pulled live from a Google Sheet. Designed to run on a screen in the kitchen — no login, no backend, just a URL.

## What it does

- Displays average units to prep per hour window (e.g. 06:00–07:00) for each menu item
- Pulls data from a published Google Sheet CSV and auto-refreshes every 60 seconds
- Day-of-week buttons (Mon–Sun) let staff switch between schedules
- A time slider (6 AM–10 AM in 30-min steps) highlights the current prep window
- Automatically selects today's day and the current time window on load

## Google Sheet format

The sheet must be published as CSV and have these columns:

| date | day | hour_window | item | units_sold |
|------|-----|-------------|------|------------|

- `day` — full name, e.g. `Monday`
- `hour_window` — e.g. `06:00-07:00`
- `item` — menu item name
- `units_sold` — integer

The dashboard averages all matching rows for each day / hour / item combination, so historical data accumulates naturally over time.

To update the data source, replace `RAW_DATA_URL` at the top of `src/App.jsx` with your own published sheet URL (File → Share → Publish to web → CSV).

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Deploy

### Vercel (recommended)

```bash
npm install -g vercel
vercel
```

### Netlify

```bash
npm run build
# drag the dist/ folder into app.netlify.com/drop
```

### Any static host

```bash
npm run build
```

Upload the contents of `dist/` to any static file host (S3, GitHub Pages, Cloudflare Pages, etc.). No server required.
