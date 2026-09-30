## ADDED Requirements

### Requirement: React 18 root

The application SHALL mount through the React 18 `createRoot` API into the `#root` element, under `React.StrictMode`.

#### Scenario: Application boot

- **WHEN** the application loads in the browser
- **THEN** it mounts via `createRoot` and the console reports no `ReactDOM.render is no longer supported` warning

### Requirement: Query client provider

The application SHALL wrap its routes in a single `QueryClientProvider` created once at module scope, so that the cache survives re-renders and is shared by every screen. No Apollo provider or Apollo client SHALL remain in the application.

#### Scenario: Shared cache across screens

- **WHEN** the user navigates from the launches table to a ticket and back
- **THEN** both screens read from the same query cache

#### Scenario: No Apollo remains

- **WHEN** the source tree is searched for `@apollo`, `apollo-boost`, `ApolloProvider` or `gql`
- **THEN** there are no matches in `src/` and no Apollo or GraphQL package remains in `package.json`

### Requirement: Routing

The application SHALL route with `HashRouter`, serving the launches table at `/` and the ticket screen at `/ticket/:id`, and SHALL redirect any unmatched path to `/`.

#### Scenario: Table route

- **WHEN** the application is opened at its root URL
- **THEN** the launches table is rendered

#### Scenario: Ticket route

- **WHEN** the URL hash is `/ticket/<launch id>`
- **THEN** the ticket screen is rendered for that id

#### Scenario: Unknown route

- **WHEN** the URL hash is a path that matches no route
- **THEN** the application navigates to `/`

### Requirement: Environment configuration

The API base URL SHALL be read from `VITE_LL2_API_URL` via `import.meta.env`, and the repository SHALL ship a `.env.example` documenting it together with the development host `https://lldev.thespacedevs.com/2.3.0`. No `REACT_APP_*` variable or `process.env` access SHALL remain in application source.

#### Scenario: Reading configuration

- **WHEN** the application reads the API base URL
- **THEN** it reads `import.meta.env.VITE_LL2_API_URL` and falls back to the production default when unset

#### Scenario: No CRA configuration remains

- **WHEN** `src/` is searched for `process.env.REACT_APP_`
- **THEN** there are no matches

### Requirement: Vite build

The project SHALL build and run with Vite. `yarn dev` SHALL start the development server, `yarn build` SHALL emit a production bundle to `dist/`, and `yarn preview` SHALL serve that bundle. `react-scripts` SHALL be removed from the project.

#### Scenario: Development server

- **WHEN** `yarn dev` is run
- **THEN** the Vite development server starts and the launches table loads in the browser

#### Scenario: Production build

- **WHEN** `yarn build` is run
- **THEN** it completes without errors and writes the bundle to `dist/`

#### Scenario: CRA is gone

- **WHEN** `package.json` is inspected
- **THEN** `react-scripts` is absent and no script invokes it

### Requirement: GitHub Pages deploy

The deploy pipeline SHALL publish Vite's `dist/` output to GitHub Pages under the repository's subpath, so that asset URLs and the hash routes resolve on the published site.

#### Scenario: Deploying

- **WHEN** `yarn deploy` is run
- **THEN** the project is built and `dist/` is published to the `gh-pages` branch

#### Scenario: Assets resolve on the published site

- **WHEN** the published site is opened at the repository subpath
- **THEN** the JavaScript, CSS and image assets load without `404`s and the launches table renders

### Requirement: Test suite

The project SHALL carry a runnable test suite covering the launch model mapping and the request parameter construction, and the Create React App placeholder test SHALL be removed.

#### Scenario: Running tests

- **WHEN** `yarn test` is run
- **THEN** the suite executes and passes

#### Scenario: Placeholder test removed

- **WHEN** the test sources are inspected
- **THEN** no test asserts the presence of a "learn react" link
