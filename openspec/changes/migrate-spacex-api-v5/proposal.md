## Why

The app is dead in the water: it queries `https://api.spacex.land/graphql/`, which no longer exists, so every screen renders the `Error` component. The build does not install either — the source imports `@apollo/client` while `package.json` pins `@apollo/react-hooks` + `apollo-boost`, and `yarn.lock` carries a floating `@apollo/client@latest` entry.

There is no drop-in replacement. `r-spacex/SpaceX-API` was archived on 2026-06-06 and `api.spacexdata.com` now returns Cloudflare `525` on every path (v4 and v5, verified 2026-09-30); the `spacex-production.up.railway.app/graphql` mirror is a proxy over that same dead origin and fails with an upstream parse error; the `gateway.pipeworx.io/spacex/v4` rebuild is live but its launch payload carries only `name`, `status`, `success` and `date_utc` — no `id` and no rocket, so neither the detail screen nor two of the four table columns can be built from it.

The one maintained source that still covers everything this exercise needs is **Launch Library 2** (The Space Devs) at `https://ll.thespacedevs.com/2.3.0`. Filtered to `lsp__name=SpaceX` it returns 865 launches with `id`, `mission.name`, `rocket.configuration.name`, `rocket.configuration.variant` and `net`, and it supports `search`, `ordering`, `limit` and `offset` as query parameters — so the original exercise requirement that sorting, search and pagination happen in the query, not in the browser, survives the transport change.

## What Changes

- **BREAKING** Replace the GraphQL data layer with the Launch Library 2 REST API. `ApolloProvider`, `ApolloClient`, `gql` and `useQuery` from `@apollo/client` are removed, and `@apollo/react-hooks`, `apollo-boost`, `apollo-client`, `apollo-cache-inmemory` and `graphql` are dropped from dependencies.
- Introduce `@tanstack/react-query` as the request/cache layer, with a `QueryClientProvider` at the app root and plain `fetch` functions per endpoint.
- The launches table reads `GET /2.3.0/launches/?lsp__name=SpaceX&mode=normal`, with `search`, `ordering`, `limit` and `offset` driving search, sorting and pagination server-side.
- **BREAKING** Field mapping changes throughout the UI:
  - `mission_name` → `mission.name` (falling back to the segment after `|` in the launch `name`, then to `name`)
  - `launch_date_utc` → `net`
  - `rocket.rocket_name` → `rocket.configuration.name`
  - `rocket.rocket_type` → `rocket.configuration.variant`
  - launch `id` changes from a numeric-ish string to a UUID
- **BREAKING** The default sort changes from `rocket_name desc` (which the current code sets while labelling it "launch year") to launch date descending, which is what the exercise actually asked for.
- The ticket screen fetches `GET /2.3.0/launches/:id/` using a route param instead of reading `location.state`, so refreshing or deep-linking `/ticket` no longer crashes on `location.state` being `null`.
- Add explicit handling for the API's anonymous rate limit: LL2 allows roughly 15 requests per hour per IP and answers `429` with a "Request was throttled" message. Responses are cached aggressively, the search input is debounced, and `429` gets its own message in the `Error` component instead of the raw upstream text.
- **BREAKING** Toolchain modernization: React 17 → React 18 (`createRoot`), Create React App / `react-scripts` 4 → Vite, `.env` variables renamed from `REACT_APP_*` to `VITE_*`, and the `gh-pages` deploy pointed at Vite's `dist/` output with the correct `base`.
- `src/App.test.js` (the CRA placeholder asserting a "learn react" link that does not exist in this app) is replaced with tests covering the new data layer.

## Capabilities

### New Capabilities

- `launch-data-access`: How the app talks to Launch Library 2 — base URL, the launches list and detail requests, the SpaceX filter, the search/ordering/pagination parameters, the mapping from the LL2 launch document to the app's launch model, and loading / error / rate-limit handling.
- `launch-list`: The launches table screen — columns, sortable columns in asc/desc with a default order, mission-name search, and Load More pagination.
- `launch-ticket`: The launch detail ("ticket") screen — how a launch is addressed by id via the route, which fields are shown, and behaviour on direct navigation or an unknown id.
- `app-shell`: Application bootstrap and build — React 18 root, the query client provider, routing, environment configuration, and the Vite build and deploy pipeline.

### Modified Capabilities

<!-- None. openspec/specs/ is empty; this is the first set of specs for the project. -->

## Impact

**Source**
- `src/App.js` — Apollo provider → `QueryClientProvider`; the `/ticket` route becomes `/ticket/:id`.
- `src/index.js` — `ReactDOM.render` → `createRoot`; drop the unused `GlobalLayout` import.
- `src/Components/GetMissions/GetMissions.js` — full rewrite of the data layer and field names; the GraphQL fragment strings held in `sort` / `find` state become structured query parameters; the `<Link>` wrapping each row gets its missing `key` fixed.
- `src/Components/GetTicket/GetTicket.js` — `useParams` + REST fetch; handles a missing or unknown launch id.
- `src/Components/Error/Error.js` — distinguishes network, `404` and `429` from generic failures.
- New: `src/api/launchLibrary.js` (fetch functions + response mapping), `src/hooks/useLaunches.js` and `src/hooks/useLaunch.js`, `src/api/queryKeys.js`.
- `src/App.test.js` — replaced.

**Config / dependencies**
- `package.json` — remove every Apollo/GraphQL package and `react-scripts`; add `@tanstack/react-query`, `vite`, `@vitejs/plugin-react`, `vitest`; bump `react` / `react-dom` to 18; rewrite `scripts`.
- `yarn.lock` — regenerated, which also removes the floating `@apollo/client@latest` entry.
- New `vite.config.js`; `index.html` moves from `public/` to the project root, loses its `%PUBLIC_URL%` placeholders and gains a `<script type="module">` entry.
- `.env` — `REACT_APP_API_URL` → `VITE_LL2_API_URL`, defaulting to `https://ll.thespacedevs.com/2.3.0`, with `https://lldev.thespacedevs.com/2.3.0` documented for local development.

**External**
- New runtime dependency on `ll.thespacedevs.com` — no auth, no API key, CORS-open, **rate limited to about 15 requests per hour per IP for anonymous callers**. This is the sharpest constraint in the change: it rules out firing a request on every column click without caching, and it is the reason the Load More page size and the cache lifetime are specified rather than left to taste.
- Launch data now covers all SpaceX launches including upcoming ones, where the old `launchesPast` query returned past launches only. The list request filters to past launches to preserve the original behaviour.
- `README.md` — the challenge instructions still point at the retired GraphQL playground and mandate Apollo; they gain a note recording which endpoints died and why the transport changed.

**Not affected**
- All CSS, the Adobe XD design, the image assets, and the `Loader`, `Arrow` and `GlobalLayout` components keep their current markup and styling.
