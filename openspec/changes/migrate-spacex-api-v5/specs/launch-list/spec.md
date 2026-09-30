## ADDED Requirements

### Requirement: Launches table columns

The launches screen SHALL render a table of SpaceX launches with exactly four data columns, in this order and with these headings: `MISSION NAME`, `ROCKET NAME`, `ROCKET TYPE`, `LAUNCH YEAR`. Each row SHALL render the mapped launch model, with `LAUNCH YEAR` showing the four-digit UTC year of the launch date.

#### Scenario: Rendering a launch row

- **WHEN** the table renders a launch with mission name `Starlink Group 15-25`, rocket name `Falcon 9`, rocket type `Block 5` and launch date `2025-04-12T10:00:00Z`
- **THEN** the row shows `Starlink Group 15-25`, `Falcon 9`, `Block 5` and `2025`

#### Scenario: Each row has a stable key

- **WHEN** the table renders a list of launches
- **THEN** each row element is keyed by the launch id and React logs no missing-key warning

### Requirement: Default ordering

On first load the table SHALL be ordered by launch date, most recent first, and the launch year column SHALL be shown as the active sort column.

#### Scenario: First load

- **WHEN** the launches screen is opened with no prior interaction
- **THEN** the rows are ordered by launch date descending
- **AND** the sort indicator is visible on the `LAUNCH YEAR` column only

### Requirement: Column sorting

A column SHALL carry a sort control if and only if Launch Library 2 can order on it. Launch Library 2 orders `/launches/` on `id`, `last_updated`, `name` and `net` only, and silently ignores any other `ordering` value, so the columns divide as:

| Column | `ordering` | Sortable |
| --- | --- | --- |
| `LAUNCH YEAR` | `net` | yes |
| `ROCKET NAME` | `name` | yes |
| `MISSION NAME` | — | no |
| `ROCKET TYPE` | — | no |

Sortable columns SHALL sort in ascending and descending order. Clicking a sortable column header SHALL sort by that column ascending; clicking the same header again SHALL reverse to descending. Clicking a different sortable header SHALL sort by the new column ascending and move the sort indicator to it, leaving only one column marked as active at a time. Sorting SHALL reset the view to the first page.

Non-sortable column headers SHALL render as plain text with no sort control and no sort indicator. The application SHALL NOT substitute a browser-side sort of the rows currently loaded, because that would order only the loaded subset and would change meaning as further pages are appended.

#### Scenario: Sorting a new column

- **WHEN** the user clicks the `ROCKET NAME` header while the table is sorted by launch year
- **THEN** the table is ordered by rocket name ascending, the sort indicator appears on `ROCKET NAME` only, and the view returns to the first page

#### Scenario: Reversing the current column

- **WHEN** the user clicks the `ROCKET NAME` header again
- **THEN** the table is ordered by rocket name descending and the sort indicator points the opposite way

#### Scenario: Sorting is performed by the API

- **WHEN** any column is sorted
- **THEN** the new order comes from a request carrying the corresponding `ordering` parameter, not from re-ordering the rows already held in the browser

#### Scenario: Column the API cannot order on

- **WHEN** the `MISSION NAME` or `ROCKET TYPE` header is rendered
- **THEN** it is plain text carrying no sort control and no sort indicator
- **AND** clicking it changes neither the ordering nor the rows

#### Scenario: Rocket name ordering uses the composite name

- **WHEN** the user sorts `ROCKET NAME` ascending
- **THEN** the request carries `ordering=name`, and because Launch Library 2's `name` is `"<rocket> | <mission>"` the rows are grouped by rocket name
- **AND** sorting descending carries `ordering=-name`

### Requirement: Mission name search

The screen SHALL provide a search field that filters launches by mission name. Submitting a search SHALL reset the view to the first page and preserve the current sort order. Clearing the search field SHALL restore the unfiltered list.

#### Scenario: Searching

- **WHEN** the user enters `starlink` and submits the search
- **THEN** only launches matching `starlink` are listed, the current sort order is unchanged, and the view is on the first page

#### Scenario: Clearing the search

- **WHEN** the user empties the search field and submits
- **THEN** the full list of launches is shown again under the current sort order

#### Scenario: No matches

- **WHEN** a search returns zero launches
- **THEN** the table area shows a "no results found" message instead of an empty table body
- **AND** the Load More control is not rendered

### Requirement: Load More pagination

The table SHALL show a fixed page size of launches at a time and SHALL provide a `Load More` control that appends the next page to the rows already shown. The control SHALL display how many launches are currently shown out of the total the API reports for the current search, and SHALL be hidden once every matching launch is shown.

#### Scenario: Loading more

- **WHEN** the user clicks `Load More` while 10 of 865 launches are shown
- **THEN** the next page is appended, the rows already shown remain, and the counter reads 20 of 865

#### Scenario: Exhausting the results

- **WHEN** every launch matching the current search is shown
- **THEN** the `Load More` control is not rendered

#### Scenario: Counter reflects the filtered total

- **WHEN** a search reduces the matching launches to 24
- **THEN** the counter reads out of 24, not out of the unfiltered total

### Requirement: Navigating to a launch

Each row SHALL link to that launch's ticket screen at `/ticket/:id`, addressed by the launch's Launch Library 2 UUID.

#### Scenario: Opening a launch

- **WHEN** the user clicks the row for a launch whose id is `97c6f5e1-299e-4652-b72d-9618ac047076`
- **THEN** the application navigates to `/ticket/97c6f5e1-299e-4652-b72d-9618ac047076`

### Requirement: Loading and error states

While the first page of launches is loading the screen SHALL render the `Loader` component, and when the request fails it SHALL render the `Error` component in place of the table.

#### Scenario: Initial load

- **WHEN** the first launches request is in flight
- **THEN** the `Loader` is shown and no table body is rendered

#### Scenario: Load failure

- **WHEN** the launches request fails
- **THEN** the `Error` component is shown in place of the table
