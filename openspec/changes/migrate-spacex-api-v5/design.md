## Context

This repository is a React coding exercise: a SpaceX launches table with sorting, search and pagination, plus a "ticket" detail screen, built to an Adobe XD design. The original brief mandated Apollo Client with hooks against the `api.spacex.land` GraphQL playground.

**Current state (verified 2026-09-30):**

- `src/App.js` builds an `ApolloClient` from `process.env.REACT_APP_API_URL_NEW`, a variable that does not exist — `.env` only defines `REACT_APP_API_URL`, pointing at the retired `https://api.spacex.land/graphql/`. The client is therefore constructed with the URI string `"undefined"`.
- The source imports `@apollo/client`, which is not in `package.json` (which lists `@apollo/react-hooks`, `apollo-boost`, `apollo-client`, `apollo-cache-inmemory`). `yarn.lock` contains a floating `@apollo/client@latest` entry. `node_modules` is absent, so a clean `yarn install && yarn start` does not produce a working app.
- `GetMissions.js` holds GraphQL fragment strings in `sort` and `find` state (`'sort: "rocket_name", order: "desc"'`) but the actual `useQuery` call passes no variables, so neither sorting nor search reaches the server — every `setSort` / `setFind` re-renders without changing the result. The default sort is labelled "launch year" in a comment but is actually `rocket_name desc`.
- `GetTicket.js` reads `location.state.id`, so a reload or deep link on `/ticket` throws on `null`.
- Each table row is wrapped in a `<Link>` that carries no `key`; the `key` sits on the inner `<div>`.
- `App.test.js` is the untouched CRA placeholder asserting a "learn react" link that this app never renders.

**Endpoint survey (all probed 2026-09-30):**

| Candidate | Result |
| --- | --- |
| `api.spacex.land/graphql` | gone; the exercise's original endpoint |
| `api.spacexdata.com/v4/*`, `/v5/*` | Cloudflare `525` on every path — `r-spacex/SpaceX-API` was archived 2026-06-06 and the origin is unreachable |
| `spacex-production.up.railway.app/graphql` | responds, but proxies `api.spacexdata.com/v5/launches/past`; queries fail with `invalid json response body ... Unexpected token '<'` |
| `gateway.pipeworx.io/spacex/v4` | live rebuild, but `/launches/past` returns only `name`, `status`, `success`, `date_utc` — no `id`, no rocket, no `POST /query` (`400`) |
| `ll.thespacedevs.com/2.3.0` | **live and complete** — see below |

Launch Library 2 was verified to return everything the exercise needs:

```
GET /2.3.0/launches/?lsp__name=SpaceX&mode=normal&limit=2&ordering=-net
→ 200, {"count": 865, "next": ..., "results": [...]}
     id                      "97c6f5e1-299e-4652-b72d-9618ac047076"
     name                    "Falcon 9 Block 5 | Starlink Group 15-25"
     mission.name            "Starlink Group 15-25"
     rocket.configuration.name    "Falcon 9"
     rocket.configuration.variant "Block 5"
     net                     "2025-04-12T10:00:00Z"
GET /2.3.0/launches/<uuid>/?mode=normal            → 200
GET /2.3.0/launches/00000000-...-000000000000/     → 404
?search=starlink                                    → count 424
```

The decisive constraint found during that survey: the anonymous quota is about **15 requests per hour per IP**, enforced as `429` with `{"detail": "Request was throttled. Expected available in 3266 seconds."}`. The survey itself exhausted the quota after roughly fifteen calls. Every decision below is shaped by that budget.

## Goals / Non-Goals

**Goals:**

- Restore a working app against a live, maintained data source.
- Keep search, sorting and pagination server-side, as the original brief required — only the transport changes, not the architecture of the exercise.
- Keep the visual design, CSS and assets untouched.
- Leave the repository in a state where `yarn install && yarn dev` works from a clean clone.
- Make the app behave sanely when the rate limit is hit, since any reviewer opening the demo twice in an hour will hit it.

**Non-Goals:**

- Redesigning any screen, or changing CSS beyond what the new states (rate-limit message, not-found message) require.
- TypeScript. The exercise is JavaScript and stays JavaScript.
- Adding a server, proxy or API key. The app stays a static site deployable to GitHub Pages.
- Broad accessibility or responsive rework beyond keeping the existing behaviour intact.
- Restoring parity with fields the old GraphQL API had that LL2 does not expose.

## Decisions

### D1 — Launch Library 2 as the data source

Chosen because it is the only surveyed source that carries a stable launch id, mission name, rocket name and rocket variant in one document, and supports `search`, `ordering`, `limit` and `offset` as query parameters, preserving the exercise's server-side requirement.

*Alternatives:* `gateway.pipeworx.io` — live but its payload lacks `id` and `rocket`, making the detail screen and two columns impossible. A static JSON snapshot committed to the repo — immune to outages and rate limits, but it turns sorting and search into browser-side work and stops the app being an API client, which is the point of the exercise. A snapshot remains the obvious fallback if LL2 ever goes the way of `api.spacexdata.com`; the `src/api/` seam below is where it would plug in.

### D2 — `@tanstack/react-query` over hand-rolled fetch state

Chosen for the cache, which is not a nicety here but the mechanism that keeps the app inside a 15-request-per-hour budget: re-sorting to an order already viewed, coming back from a ticket, or re-running a search all resolve from cache with no network call. It also gives loading and error states without hand-written `useEffect` plumbing, keeping the component diff close to the Apollo code it replaces.

Configuration: `staleTime: Infinity` and `gcTime: Infinity` (results are historical and do not change during a session), `retry: false` (a retry on `429` would make the throttle worse), `refetchOnWindowFocus: false`.

*Alternatives:* a custom `useFetch` hook — fewer dependencies, but the cache would have to be written by hand and it is the part that matters most. SWR — equivalent in capability; react-query is the more common choice in this stack and its devtools help when debugging the request budget.

### D3 — Rocket type comes from `rocket.configuration.variant`

The old GraphQL `rocket_type` (`"FT"`, `"v1.1"`, `"Block 5"`) has a direct LL2 equivalent in `rocket.configuration.variant`, verified returning `Block 5`, `V3` and `1`. No derivation is needed.

This supersedes an earlier plan to derive the value from `cores[].core.block` on the SpaceX API, which only existed because `api.spacexdata.com` reports `type: "rocket"` for every rocket — moot now that that API is gone.

Note that `variant` is not always meaningful: some launches return `"N/A"`. Those render as-is; only null and empty values become `—`.

### D4 — An anti-corruption layer in `src/api/`

`src/api/launchLibrary.js` owns the base URL, the query-string construction, the `fetch` call, the error classification and the mapping from an LL2 document to the app's `{ id, missionName, rocketName, rocketType, launchDate }` model. Components never see an LL2 field name.

This is what makes the spec's mapping table testable without a network call, and it is the single file that would change if the data source moves again — which, given that this exercise has now outlived two APIs, is worth the small indirection.

`missionName` falls back from `mission.name` to the text after the first `|` in `name`, because LL2's `name` is the full `"Falcon 9 Block 5 | Starlink Group 15-25"` string while the design's `MISSION NAME` column expects just the mission.

### D5 — Ordering keys, and columns that cannot be sorted

**RESOLVED (task 1.3).** LL2 accepts any `ordering` value with a `200` and silently ignores fields it does not support. Probing each candidate ascending against descending on `lldev.thespacedevs.com`:

| `ordering` | asc vs desc | Verdict |
| --- | --- | --- |
| `net` / `-net` | different | **applies** |
| `name` / `-name` | different | **applies** |
| `mission__name` | identical | ignored |
| `rocket__configuration__name` | identical | ignored |
| `rocket__configuration__variant` | identical | ignored |

A control run confirmed the probe was sound: on the same host `net`/`-net` and `name`/`-name` did change the result set, so the identical pairs are genuinely ignored rather than the host discarding `ordering` wholesale. The Launch Library 2 documentation agrees — `/launches/` lists exactly `id`, `last_updated`, `name` and `net` as orderable.

LL2's `name` is the composite `"<rocket full_name> | <mission name>"` (`"Falcon 9 Block 5 | Starlink Group 11-39"`), consistently rocket-first across the dataset. Ordering by it therefore *is* a rocket-name ordering — verified on `/launches/previous/`, where `name` starts at `Falcon 9 Block 5 | …` and `-name` at `Starship | …`. It is not a mission-name ordering.

So the columns resolve as:

| Column | `ordering` | Sortable |
| --- | --- | --- |
| `LAUNCH YEAR` | `net` / `-net` | **yes** |
| `ROCKET NAME` | `name` / `-name` | **yes** — sorts by the rocket-prefixed composite, i.e. rocket name then variant then mission |
| `MISSION NAME` | none | **no** |
| `ROCKET TYPE` | none | **no** |

Two of the four columns therefore lose their sort control. That is a real reduction against the original design, and it is recorded rather than papered over: a column whose key is ignored renders its header as plain text, not as a control that does nothing. Sorting the current page in the browser instead is explicitly rejected — it would order only the rows already loaded, so the meaning of the order would change as the user pages, which is worse than not offering the control. This goes in the README as a finding about the API.

### D6 — Page size of 10, and the `Load More` budget

The current code pages 6 at a time. With 865 launches and 15 requests per hour, a page size of 6 gives a user roughly 90 rows before they are throttled. 10 is the LL2 default, keeps the design's row rhythm, and still lets the initial load plus a few interactions fit in the budget.

`Load More` appends to the accumulated rows rather than replacing them, so it uses react-query's infinite query with `offset` as the page parameter and `count` from the response as the total.

### D7 — Ticket addressed by route param

`/ticket` becomes `/ticket/:id` and `GetTicket` reads `useParams()`. This fixes the existing crash on reload and makes a ticket URL shareable. A `404` from the detail endpoint renders a "launch not found" message with a link back, distinct from the generic error path.

### D8 — Vite, and React 18

`react-scripts` 4 is four major versions behind, pulls a deprecated dependency tree, and does not support `import.meta.env`. Vite replaces it: `index.html` moves to the project root, `%PUBLIC_URL%` placeholders go away, `base` is set to the repository subpath for GitHub Pages, and `.env` switches to `VITE_LL2_API_URL`. React moves to 18 with `createRoot`, which is a prerequisite for current `@tanstack/react-query` anyway.

Tests move from Jest/CRA to Vitest, which shares Vite's config and transform pipeline. The CRA placeholder test is deleted and replaced with unit tests over the mapping and query-string builders in `src/api/` — the two things worth testing that need no network.

*Alternative:* staying on CRA and pinning `@apollo/client` to fix only the import mismatch. Rejected: it leaves the app pointed at a dead endpoint, and the `.env` variable it reads still would not exist.

### D9 — `Error` distinguishes throttling, not-found and everything else

Today `Error.js` renders `error.message` raw, which for a throttled request would show the API's own `"Request was throttled. Expected available in 3266 seconds."`. The fetch layer classifies the failure into `rate-limited`, `not-found`, `network` and `unknown`, and `Error` renders a message per kind — the rate-limit one stating plainly that the public API allows about 15 requests per hour and roughly how long to wait.

## Risks / Trade-offs

- **The 15 requests/hour anonymous limit is easily exhausted** — hit during this very survey. → `staleTime: Infinity` and `gcTime: Infinity` so no view is fetched twice; `retry: false`; debounced search (400 ms); page size 10; a `429` message that explains what happened rather than looking like a bug. Document `https://lldev.thespacedevs.com/2.3.0` in `.env.example` for local development.
- **LL2 could be the third API this exercise outlives.** → All coupling is behind `src/api/launchLibrary.js`; swapping in another source or a committed snapshot means rewriting one file and no components.
- **LL2 silently ignores unsupported `ordering` fields**, so a column can appear to sort while doing nothing. → D5 makes verification the first implementation task and fixes the rule in advance; unsupported columns lose their sort control rather than lying about it.
- **`mission.name` is null for some launches**, and the `|` split is a heuristic over a display string whose format LL2 does not guarantee. → Three-level fallback (`mission.name` → text after `|` → whole `name`), covered by unit tests on real payload shapes.
- **Sort and search reset pagination**, discarding accumulated rows and costing a request. → Inherent to server-side paging; the cache makes returning to a previous combination free.
- **LL2 includes upcoming launches**, which `launchesPast` excluded, and the exercise's screenshots show past launches only. → **Resolved (task 1.4):** `GET /launches/previous/` accepts `lsp__name`, `mode`, `search`, `ordering`, `limit` and `offset` exactly as `/launches/` does, and returns only launches whose `net` is in the past. The app uses it, and no `net__lte` fallback is needed. This matters more than it looks: `ordering=-net` on plain `/launches/` puts placeholder-dated future launches (`2029-12-31`) at the top of the default view.
- **`yarn.lock` is regenerated**, so transitive versions shift under React 18 and Vite. → The build and the full suite are run before the change is considered done.
- **The change contradicts the README's "use Apollo Client with hooks" instruction.** → Unavoidable: no GraphQL endpoint for this data exists any more. The README gains a note recording which endpoints were probed, what they returned, and why the transport changed, so the deviation is legible to whoever reads the exercise next.

## Migration Plan

1. Confirm the LL2 ordering keys and the past-launch filter (D5), budgeting roughly six requests. Record the results in `design.md` before writing components, since they decide which headers are sortable.
2. Replace the toolchain — Vite, React 18, Vitest, dependency removals, `.env` — and confirm the app still builds and serves the existing screens before any data work.
3. Build `src/api/launchLibrary.js` and its unit tests against captured payloads, with no network in the tests.
4. Rewrite `GetMissions` and `GetTicket` onto the new hooks.
5. Run the build and the suite, exercise the app manually against the live API, and verify the GitHub Pages deploy.

**Rollback:** the change is additive to git history and touches no persistent state; reverting the branch restores the previous (already broken) app. There is no data migration and nothing deployed that a revert cannot undo.

## Open Questions

- ~~Which of `mission__name`, `rocket__configuration__name` and `rocket__configuration__variant` actually apply an order?~~ **Resolved (task 1.3):** none of them. Only `net` and `name` order, so `LAUNCH YEAR` and `ROCKET NAME` are sortable and `MISSION NAME` and `ROCKET TYPE` are not. See D5.
- ~~Is the past-launch filter best expressed as `/launches/previous/` or as a `net__lte` parameter on `/launches/`?~~ **Resolved (task 1.4):** `/launches/previous/`, which accepts every parameter the app needs. See Risks.
- Should the README keep the original exercise text verbatim with an appended note, or be rewritten around the new endpoint? Proposed: keep the original text intact and append the note, so a reviewer can still see what was originally asked.
