## ADDED Requirements

### Requirement: Ticket route addressing

The launch detail ("ticket") screen SHALL be addressed by URL at `/ticket/:id`, where `:id` is the launch's Launch Library 2 UUID, and SHALL read that id from the route parameters. It SHALL NOT depend on router navigation state being present.

#### Scenario: Opening a ticket from the table

- **WHEN** the user clicks a launch row
- **THEN** the URL becomes `/ticket/<launch id>` and the ticket for that launch is shown

#### Scenario: Reloading the ticket page

- **WHEN** the user reloads the browser on `/ticket/<launch id>`
- **THEN** the ticket for that launch is fetched and rendered
- **AND** the screen does not error on absent navigation state

#### Scenario: Deep link from outside the app

- **WHEN** a `/ticket/<launch id>` URL is opened directly in a new tab
- **THEN** the ticket for that launch is rendered

### Requirement: Ticket contents

The ticket SHALL display the launch's mission name, rocket name, rocket type and launch year, under the headings `MISSION NAME`, `ROCKET NAME`, `ROCKET TYPE` and `LAUNCH YEAR`, using the same launch model mapping as the table so the two screens never disagree about a launch.

#### Scenario: Rendering a ticket

- **WHEN** the ticket is shown for a launch with mission name `Starlink Group 15-25`, rocket name `Falcon 9`, rocket type `Block 5` and launch date `2025-04-12T10:00:00Z`
- **THEN** the ticket shows `Starlink Group 15-25`, `Falcon 9`, `Block 5` and `2025`

#### Scenario: Ticket matches the table row

- **WHEN** a launch's row shows a given mission name, rocket name and rocket type
- **THEN** that launch's ticket shows the same three values

### Requirement: Unknown launch

When the requested launch id does not exist, the screen SHALL say so and SHALL offer a way back to the launches table, rather than rendering an empty ticket or crashing.

#### Scenario: Unknown id

- **WHEN** the user opens `/ticket/00000000-0000-0000-0000-000000000000` and the API responds `404`
- **THEN** the screen reports that the launch was not found and shows a link back to the table

#### Scenario: Missing id

- **WHEN** the user opens `/ticket/` with no id
- **THEN** the application routes to the launches table rather than rendering an empty ticket

### Requirement: Ticket loading, error and print

While the launch is loading the screen SHALL render the `Loader`, on failure it SHALL render the `Error` component, and the existing `Print Ticket` control SHALL continue to open the browser print dialog for the rendered ticket.

#### Scenario: Loading

- **WHEN** the launch detail request is in flight
- **THEN** the `Loader` is shown in place of the ticket

#### Scenario: Failure

- **WHEN** the launch detail request fails for a reason other than a `404`
- **THEN** the `Error` component is shown

#### Scenario: Printing

- **WHEN** the user clicks `Print Ticket` on a loaded ticket
- **THEN** the browser print dialog opens

### Requirement: Back navigation

The ticket SHALL keep its back control returning to the launches table at `/`.

#### Scenario: Going back

- **WHEN** the user clicks the back control on the ticket
- **THEN** the launches table is shown
- **AND** if the table's search, ordering and page are unchanged, its rows come from cache without a new request
