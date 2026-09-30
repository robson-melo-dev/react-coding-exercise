## 1. Confirm the API contract

Budget roughly six requests — the anonymous quota is about 15/hour and a `429` blocks the next hour. Capture every response body into `openspec/changes/migrate-spacex-api-v5/fixtures/` so later tasks need no network.

- [x] 1.1 Fetch one page of `GET /2.3.0/launches/?lsp__name=SpaceX&mode=normal&limit=10&ordering=-net` and save the body as `fixtures/launches-page.json` — this is the fixture every unit test uses
- [x] 1.2 Fetch one launch detail `GET /2.3.0/launches/{id}/?mode=normal` for an id from that page and save it as `fixtures/launch-detail.json`
- [x] 1.3 Determine which of `mission__name`, `rocket__configuration__name` and `rocket__configuration__variant` actually apply an order, by comparing the first rows of `ordering=<field>` against `ordering=-<field>`; identical output means the key is ignored (see design D5)
- [x] 1.4 Determine the past-launch filter: check whether `/launches/previous/` accepts `search`, `ordering`, `limit` and `offset`, and fall back to `net__lte=<now>` on `/launches/` if it does not
- [x] 1.5 Record 1.3 and 1.4 results in `design.md` under Open Questions, marking each resolved, and fix which columns will carry a sort control

## 2. Toolchain

Do this before any data work, so a broken build is never confused with a broken request.

- [x] 2.1 Remove `@apollo/react-hooks`, `apollo-boost`, `apollo-client`, `apollo-cache-inmemory`, `graphql`, `dotenv` and `react-scripts` from `package.json`
- [x] 2.2 Add `vite`, `@vitejs/plugin-react`, `vitest` and `@tanstack/react-query`; bump `react` and `react-dom` to 18 and the `@testing-library/*` packages to their React 18 versions
- [x] 2.3 Rewrite `scripts` to `dev`, `build`, `preview`, `test`, `predeploy`, `deploy` (with `gh-pages -d dist`)
- [x] 2.4 Create `vite.config.js` with the React plugin, `base` set to the repository subpath for GitHub Pages, and the Vitest config (`environment: 'jsdom'`)
- [x] 2.5 Move `public/index.html` to the project root, strip the `%PUBLIC_URL%` placeholders and add `<script type="module" src="/src/index.js">`
- [x] 2.6 Convert `src/index.js` to `createRoot`, and drop the unused `GlobalLayout` import
- [x] 2.7 Replace `.env` with `VITE_LL2_API_URL` and add a `.env.example` documenting it plus the `lldev.thespacedevs.com` development host
- [x] 2.8 Delete `yarn.lock`, reinstall, and confirm `yarn build` succeeds and `yarn dev` serves the existing screens

## 3. Data layer

- [x] 3.1 Create `src/api/launchLibrary.js` with the base URL read from `import.meta.env.VITE_LL2_API_URL`, defaulting to `https://ll.thespacedevs.com/2.3.0`
- [x] 3.2 Add `buildLaunchesUrl({ search, ordering, limit, offset })` producing the list request confirmed in 1.4, as a pure function that takes no network
- [x] 3.3 Add `mapLaunch(doc)` implementing the mapping table in `specs/launch-data-access/spec.md`, including the three-level `missionName` fallback and `—` for null or empty fields
- [x] 3.4 Add `fetchLaunches` and `fetchLaunch` wrapping `fetch`, returning mapped models, and classifying failures as `rate-limited` (`429`), `not-found` (`404`), `network` or `unknown`
- [x] 3.5 Write unit tests over `mapLaunch` and `buildLaunchesUrl` using the fixtures from 1.1 and 1.2, covering a launch with a `mission` object, one without, and one with a null `variant`
- [x] 3.6 Create `src/api/queryKeys.js` so list and detail cache keys are built in one place

## 4. Query client and hooks

- [x] 4.1 Create the `QueryClient` at module scope with `staleTime: Infinity`, `gcTime: Infinity`, `retry: false` and `refetchOnWindowFocus: false` (design D2)
- [x] 4.2 Replace `ApolloProvider` with `QueryClientProvider` in `src/App.js` and delete every Apollo import
- [x] 4.3 Change the ticket route to `/ticket/:id` and add a catch-all route redirecting to `/`
- [x] 4.4 Add `src/hooks/useLaunches.js` as an infinite query over `offset` with a page size of 10, exposing the accumulated rows, the total `count` and whether another page exists
- [x] 4.5 Add `src/hooks/useLaunch.js` for the detail request

## 5. Launches table

- [x] 5.1 Rewrite `GetMissions.js` onto `useLaunches`, deleting the `sort` / `find` GraphQL fragment strings and the unused `limit` variable
- [x] 5.2 Render the four columns from the mapped model, with `LAUNCH YEAR` as the four-digit UTC year of `launchDate`
- [x] 5.3 Implement sorting: first click ascending, second click on the same column descending, a different column resets to ascending and moves the `Arrow` indicator so only one column is ever marked active; sorting resets to the first page
- [x] 5.4 Render headers for columns whose ordering key was found not to apply in 1.3 as plain text with no sort control (design D5)
- [x] 5.5 Set the default view to launch date descending with the indicator on `LAUNCH YEAR`
- [x] 5.6 Wire the search field to the `search` parameter with a 400 ms debounce; submitting resets to the first page and preserves the sort order; clearing restores the full list
- [x] 5.7 Make `Load More` append the next page, show `<shown> of <count>` for the current search, and hide itself once every matching launch is shown
- [x] 5.8 Keep the "no results found" message for an empty result set and hide `Load More` in that case
- [x] 5.9 Link each row to `/ticket/:id` and move the `key` onto the outermost element of the row so React logs no missing-key warning

## 6. Ticket screen

- [x] 6.1 Rewrite `GetTicket.js` to read the id from `useParams()` and fetch through `useLaunch`, removing every use of `location.state`
- [x] 6.2 Render mission name, rocket name, rocket type and launch year from the mapped model, keeping the existing markup and CSS
- [x] 6.3 Render a "launch not found" message with a link back to the table when the detail request returns `404`
- [x] 6.4 Confirm reloading and deep-linking `/ticket/:id` both work, and that `Print Ticket` and the back control still behave

## 7. Error states

- [x] 7.1 Extend `Error.js` to render a message per failure kind, with the `429` case stating the public API allows about 15 requests per hour and roughly how long to wait
- [x] 7.2 Style the new messages within the existing CSS, adding no new visual language
- [x] 7.3 Verify the rate-limit path by forcing a `429` (point `VITE_LL2_API_URL` at a stub, rather than burning the real quota)

## 8. Verification and documentation

- [x] 8.1 Delete `src/App.test.js` and confirm no test references a "learn react" link
- [x] 8.2 Run `yarn test` and confirm the suite passes
- [x] 8.3 Run `yarn build` and confirm it completes with no errors and writes to `dist/`
- [x] 8.4 Grep `src/` for `@apollo`, `gql`, `ApolloProvider` and `process.env.REACT_APP_` and confirm there are no matches
- [x] 8.5 Exercise the app against the live API once: load, sort each sortable column, search, `Load More`, open a ticket, reload the ticket, go back
- [ ] 8.6 Run `yarn deploy` and confirm the published site loads its assets and renders the table at the repository subpath
- [x] 8.7 Append a note to `README.md` recording which endpoints were probed and what each returned, and why Apollo/GraphQL was replaced — keeping the original exercise text intact above it
