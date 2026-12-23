# 🧭 City Explorer

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Issues](https://img.shields.io/github/issues/CHAITANYA-2002/city-explorer)](https://github.com/CHAITANYA-2002/city-explorer/issues)

**City Explorer** is a mobile-first, map-based city discovery application built with **React + TypeScript**, **Leaflet**, and a lightweight **Express** backend. It helps travelers find attractions, food, and shopping, then generates **day-wise itineraries** (1–4 days) with road-accurate routes.

---

## Table of contents
- [🧭 City Explorer](#-city-explorer)
  - [Table of contents](#table-of-contents)
  - [Quick demo](#quick-demo)
  - [Features](#features)
  - [Quick start](#quick-start)
  - [Architecture \& file tree](#architecture--file-tree)
  - [Application flow](#application-flow)
  - [API endpoints](#api-endpoints)
  - [Development notes](#development-notes)
  - [Contributing](#contributing)
  - [Security](#security)
  - [License \& contact](#license--contact)

---

## Quick demo

> Use the app to pick a city (Jaipur), choose "Explore on my own" or "Create itinerary", search places, filter by categories, and press **Create My Itinerary** to generate a day-wise plan.

| Home | Map | Itinerary |
| --- | --- | --- |
| ![Home screen with Hawa Mahal](.github/screenshots/home.jpg) | ![Map of Jaipur with place markers](.github/screenshots/map.jpg) | ![Day-wise itinerary](.github/screenshots/itinerary.jpg) |

_Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors._

---

## Features
- Searchable points of interest (server locations + itinerary stops)
- Category filters (History, Food, Shopping, Nature, Culture, Events, Popular, Hidden)
- Color-coded markers and numbered itinerary pins
- Itinerary generation for **1–4 days**, with day switcher
- Road-following routes (OSRM) drawn as vibrant blue polylines
- Simple persistence via `sessionStorage` for `selectedCity`, `tripDays`, `exploreMode`

---

## Quick start

Requires **Node.js 20.12+**.

```bash
npm install
```

```bash
npm run dev
```

Open http://127.0.0.1:5000 (override with `PORT`).

```bash
npm run check
```

```bash
npm test
```

### Production

```bash
npm run build && npm start
```

`npm run build` emits the client to `dist/public` and a bundled server to
`dist/index.cjs`; `npm start` serves both from a single process.

In production the server binds `0.0.0.0` so container platforms can route to
it (override with `HOST`), trusts one proxy hop, and enables Helmet security
headers, gzip compression and a 120 req/min rate limit on `/api`.

Copy `.env.example` to `.env` for local overrides. No environment variables are
required — the app ships with in-memory seed data. `DATABASE_URL` is only
needed for `npm run db:push`.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `PORT` | server | Listen port (default `5000`) |
| `HOST` | server | Bind address (default `0.0.0.0` in prod) |
| `DATABASE_URL` | server | Postgres URL, only for Drizzle migrations |
| `VITE_CONTACT_EMAIL` | client | Contact form recipient |
| `VITE_WHATSAPP_NUMBER` | client | WhatsApp chat number, digits only. Buttons are hidden when unset |

---

## Architecture & file tree

```
.
├─ server/
│  ├─ index.ts        # Express server entry (dev + prod)
│  ├─ routes.ts       # API endpoints
│  ├─ storage.ts      # sample data / data access
│  └─ vite.ts         # Vite middleware
├─ client/
│  ├─ index.html
│  └─ src/
│     ├─ main.tsx
│     ├─ App.tsx
│     ├─ pages/
│     │  ├─ Home.tsx
│     │  ├─ MapPage.tsx
│     │  └─ ItineraryPage.tsx
│     ├─ components/
│     │  ├─ MapView.tsx
│     │  ├─ SearchBar.tsx
│     │  └─ CategoryFilters.tsx
│     ├─ data/
│     │  └─ jaipurItinerary.ts
│     └─ index.css
└─ shared/
   └─ schema.ts
```

---

## Application flow

```mermaid
flowchart LR
  W[Welcome] --> CS[City Selection]
  CS --> TP[Trip Preferences]

  subgraph Decision [User choice]
    TP -->|Explore on my own| EXP[Explore (Map)]
    TP -->|Auto-generate itinerary| ITN[Itinerary Page]
  end

  EXP --> SEARCH[Search & Category Filters]
  SEARCH --> PL[Select Place / Marker]
  PL -->|See on Itinerary| ITN

  EXP -->|Create My Itinerary| CH{Has days set?}
  CH -->|Yes| ITN
  CH -->|No| DAYCHOICE[Pick 1-4 days] --> ITN

  ITN --> DS[Day Switcher / Route on Map]
  DS --> MAPROUTE[OSRM route / Polyline]
  ITN --> CHANGE[Change my plan]
  CHANGE --> CS
  CHANGE --> DAYCHOICE

  subgraph Data [Data & Services]
    LOC[Server Locations / DB]
    ITD[Itinerary Data (jaipurItinerary.ts)]
    OSRM[OSRM Directions API]
  end

  LOC --> EXP
  ITD --> EXP
  ITD --> ITN
  OSRM --> MAPROUTE
```

---

## API endpoints
- GET `/api/cities` — list cities
- GET `/api/cities/:id` — city detail
- GET `/api/categories` — list categories
- GET `/api/locations?cityId=...&category=...` — locations list
- GET `/api/search?cityId=...&q=...` — text search
- GET `/api/health` — liveness probe for deploy platforms

Unknown `/api/*` paths return JSON `404`; every other path serves the SPA shell.

---

## Development notes
- Map routes are fetched from OSRM: `https://router.project-osrm.org/route/v1/driving/{coords}`
- Itinerary data (sample) lives in `client/src/data/jaipurItinerary.ts`
- Place search / "discover nearby" use OpenStreetMap Nominatim via
  `client/src/lib/discovery.ts` — the single place external results are fetched
  and normalised. Every request is abortable so stale responses can't overwrite
  newer ones.
- Session keys: `selectedCity`, `tripDays`, `exploreMode`, `customItinerary`,
  `dayPlan`, `tripInterests`. Reads are fault-tolerant: corrupt or unavailable
  storage falls back to an empty trip rather than crashing the app.
- Marker labels are HTML-escaped (`escapeHtml` in `client/src/lib/utils.ts`)
  because Leaflet's `divIcon` takes a raw HTML string and place names can come
  from third-party search results.

---

## Contributing
1. Fork the repo
2. Create branch `feature/your-feature`
3. Add tests / commit messages
4. Open a PR and describe the change

Helpful contributions:
- Better marker icons / legend
- Server-side itinerary optimization
- Google Maps provider fallback

---

## Security
- Never commit API keys or secrets. Use `.env` and add it to `.gitignore`.
- For public deployments, ensure API keys and billing are configured securely.

---

## License & contact
- **License:** MIT
- **Maintainers:** Chaitanya & Aryan — open to help with repo setup, Google Maps integration, and server-side itinerary

---

_Powered with ❤️ for travelers._

