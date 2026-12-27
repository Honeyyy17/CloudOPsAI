# CloudOps AI — Frontend

React + TypeScript + Vite + Tailwind CSS + Recharts + Lucide. Dark enterprise
operations console with 11 pages: Overview, Infrastructure, Services, Metrics,
Logs, Incidents, AI Analyst, Alerts, Kubernetes, Analytics, Settings.

## Run
```bash
npm install
npm run dev      # local dev
npm test         # vitest
npm run build    # tsc + vite build -> dist/
npm run preview  # preview production build
```

## Demo mode vs live backend
- No API URL configured → **DEMO MODE**: an in-browser simulated engine mirrors
  the backend API shapes, persists mutable state in `localStorage`, and every
  screen is labelled simulated. No real requests are sent.
- Set `VITE_API_URL` at build time (see `.env.example`) **or** enter an API URL
  in Settings (stored in `localStorage`) to call the real backend.

## GitHub Pages
Vite `base: './'` + hash routing (`#/overview`, …) means the static `dist/`
works from any project subpath with no server rewrites.

## Limitations
Demo/Kubernetes data is simulated; service checks in demo mode send no real
requests; PDF export uses the browser print dialog; AI analysis in demo mode
is rule-based (Ollama runs backend-side when available). No API keys, no cost.
