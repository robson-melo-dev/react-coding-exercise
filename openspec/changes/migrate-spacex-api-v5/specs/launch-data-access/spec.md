## ADDED Requirements

### Requirement: Launch data source

The application SHALL read all launch data from the Launch Library 2 REST API. The base URL SHALL come from the `VITE_LL2_API_URL` environment variable and SHALL default to `https://ll.thespacedevs.com/2.3.0` when the variable is absent. No other launch data source SHALL be contacted at runtime, and no API key or authentication header SHALL be sent.

#### Scenario: Base URL comes from the environment

- **WHEN** `VITE_LL2_API_URL` is set to `https://lldev.thespacedevs.com/2.3.0`
- **THEN** every launch request is issued against that host

#### Scenario: Base URL falls back to the default

- **WHEN** `VITE_LL2_API_URL` is unset or empty
- **THEN** requests are issued against `https://ll.thespacedevs.com/2.3.0`

### Requirement: Launch list request

The application SHALL fetch the launches table from `GET /launches/previous/` with `mode=normal` and `lsp__name=SpaceX`, which returns only launches whose `net` is in the past. Search, ordering and pagination SHALL be expressed as query parameters on that request and SHALL NOT be performed in the browser over an unfiltered dataset.

`/launches/previous/` is used rather than `/launches/` because the latter includes upcoming launches, many carrying placeholder dates years in the future, which would occupy the top of the default most-recent-first view.

#### Scenario: Default list request

- **WHEN** the launches table loads with no search term, default ordering and the first page
- **THEN** a single `GET /launches/previous/` request is issued carrying `lsp__name=SpaceX`, `mode=normal`, `ordering=-net`, `limit` set to the page size and `offset=0`

#### Scenario: No upcoming launches are listed

- **WHEN** the launches table renders under the default ordering
- **THEN** every row's launch date is in the past

#### Scenario: Search is sent to the API

- **WHEN** the user searches for `starlink`
- **THEN** the request carries `search=starlink` and `offset=0`
- **AND** no filtering of the previous result set happens in the browser

#### Scenario: Sorting is sent to the API

- **WHEN** the user sorts a column in ascending order
- **THEN** the request carries the `ordering` parameter for that column without a leading `-`
- **AND** when the same column is sorted descending the `ordering` value is the same field prefixed with `-`

#### Scenario: Pagination is sent to the API

- **WHEN** the user requests the next page of results
- **THEN** the request carries the same `search` and `ordering` values as the current view and an `offset` advanced by the page size

### Requirement: Launch detail request

The application SHALL fetch a single launch from `GET /launches/{id}/` with `mode=normal`, where `{id}` is the Launch Library 2 UUID of that launch.

#### Scenario: Fetching a known launch

- **WHEN** a launch id of `97c6f5e1-299e-4652-b72d-9618ac047076` is requested
- **THEN** a `GET /launches/97c6f5e1-299e-4652-b72d-9618ac047076/` request is issued and the launch is returned

### Requirement: Launch model mapping

The application SHALL map each Launch Library 2 launch document onto an internal launch model with the fields `id`, `missionName`, `rocketName`, `rocketType` and `launchDate`, so that no component reads raw API field names.

The mapping SHALL be:

| Model field | Source |
| --- | --- |
| `id` | `id` |
| `missionName` | `mission.name`; when absent, the text after the first `\|` in `name`; when there is no `\|`, the whole `name` |
| `rocketName` | `rocket.configuration.name` |
| `rocketType` | `rocket.configuration.variant` |
| `launchDate` | `net` |

Any mapped field whose source is missing or null SHALL become the string `—` for display rather than `undefined`, `null` or an empty cell.

#### Scenario: Launch with a mission object

- **WHEN** the API returns a launch with `name` of `Falcon 9 Block 5 | Starlink Group 15-25`, `mission.name` of `Starlink Group 15-25`, `rocket.configuration.name` of `Falcon 9` and `rocket.configuration.variant` of `Block 5`
- **THEN** the model holds `missionName` `Starlink Group 15-25`, `rocketName` `Falcon 9` and `rocketType` `Block 5`

#### Scenario: Launch without a mission object

- **WHEN** the API returns a launch with `name` of `Falcon 1 | DemoSat` and `mission` of `null`
- **THEN** `missionName` is `DemoSat`

#### Scenario: Launch with no rocket variant

- **WHEN** the API returns a launch whose `rocket.configuration.variant` is null or empty
- **THEN** `rocketType` renders as `—` and no cell renders `undefined` or `null`

### Requirement: Request state handling

Every launch request SHALL expose a loading state, a success state and an error state, and the UI SHALL render the `Loader` component while loading and the `Error` component on failure.

#### Scenario: Request in flight

- **WHEN** a launch request has been issued and has not settled
- **THEN** the `Loader` component is rendered and no partial table or ticket is shown

#### Scenario: Request fails

- **WHEN** a launch request rejects or returns a non-`2xx` status
- **THEN** the `Error` component is rendered with a message describing the failure

### Requirement: Rate limit handling

The Launch Library 2 anonymous quota is approximately 15 requests per hour per IP and is enforced with HTTP `429`. The application SHALL treat `429` as a distinct, user-legible condition and SHALL NOT retry a throttled request automatically.

#### Scenario: Throttled response

- **WHEN** the API responds `429` with a body reporting that the request was throttled
- **THEN** the `Error` component explains that the public API rate limit was reached and that the user should wait before retrying
- **AND** no automatic retry of that request is issued

#### Scenario: Unknown launch id

- **WHEN** the API responds `404` for a launch detail request
- **THEN** the failure is reported as an unknown launch rather than as a generic network error

### Requirement: Response caching

Successful launch responses SHALL be cached and reused for identical parameter combinations for the lifetime of the page session, so that re-sorting back to an order already viewed, returning from the ticket screen, or re-running a previous search issues no new network request. The search input SHALL be debounced so that typing does not issue one request per keystroke.

#### Scenario: Returning to a previous sort order

- **WHEN** the user sorts by a column, sorts by another, then sorts by the first again with the same direction, search term and page
- **THEN** the third view is served from cache and no third network request is issued

#### Scenario: Typing a search term

- **WHEN** the user types `starlink` into the search field within the debounce interval
- **THEN** at most one search request is issued

#### Scenario: Returning from the ticket screen

- **WHEN** the user opens a launch's ticket and navigates back to the table with the same search, ordering and page
- **THEN** the table renders from cache without re-fetching
