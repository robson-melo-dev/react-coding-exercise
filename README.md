# The Graph SpaceX

This is a React app interview challenge. Please fork this repo, and push your code to a branch in your forked repo (following the instructions below).

In this exercise you will create a spacex launch table that has sorting, search and pagination. Data will be available at the endpoint provided in the .env file. _Note_: It is not required to finish implementing all the features. 

First off, look at the [protype](https://xd.adobe.com/view/ce0869f5-92d2-45f6-8ac4-774275ee78e0-9b5b/?fullscreen) to see what the end result should look like.

Designs can be found [here](https://zpl.io/VqzRXd6). An invite is need to access them. Please provide an email you would like to use for the invite. 

1. You can find the playground to see the schema and make queries [here](https://api.spacex.land/graphql/).
2. For this challenge we will query the Entity called `launchesPast`.
3. After you get all of the past launches, render them in a table with the columns as in Designs.
4. Clicking a row of the table should take you to a detail screen of that launch. 
5. All columns should be sortable in `asc/desc` order. Default order should be by Launch's `launch_year`. Make use of GraphQL queries.
6. Search should only be implemented for Launch's `mission_name`. Make sure to use a GraphQL query.

# Notes

- Make sure to implement the UI/UX according to the Designs provided. We highly value attention to detail.
- Please use Apollo client with hooks to query the data (packages should already be installed - check `package.json`).

# Setup and Development

1. Fork this repo `git@github.com:hanekedesign/react-coding-exercise.git`
2. Make sure you are inside of the repo you just cloned, by running `cd react-coding-exercise`
3. Run `yarn` to install all dependencies
4. Run `yarn start` to start the app
5. Open `http://localhost:3000` in your browser

---

# Addendum — the original API no longer exists (2026-09-30)

Everything above is the exercise as it was originally handed out. It is left
intact so the original brief stays readable, but two of its instructions can no
longer be followed: the GraphQL endpoint it names is gone, and so is every
successor to it.

## What was probed, and what it returned

| Endpoint | Result |
| --- | --- |
| `api.spacex.land/graphql` — the endpoint in the brief | gone |
| `api.spacexdata.com/v4/*`, `/v5/*` | Cloudflare `525` on every path. `r-spacex/SpaceX-API` was archived on 2026-06-06 and its origin is unreachable |
| `spacex-production.up.railway.app/graphql` — the usual community mirror | responds, but proxies the dead origin: queries fail with `invalid json response body ... Unexpected token '<'` |
| `gateway.pipeworx.io/spacex/v4` — a rebuild | live, but `/launches/past` returns only `name`, `status`, `success`, `date_utc`. No `id` and no rocket, so the detail screen and two of the four columns cannot be built from it |
| `ll.thespacedevs.com/2.3.0` — Launch Library 2 | live, maintained, and carries everything this exercise needs |

## What the app uses now

[Launch Library 2](https://ll.thespacedevs.com/docs/) by The Space Devs, via
`GET /launches/previous/?lsp__name=SpaceX&mode=normal`.

The brief's requirement that sorting, search and pagination happen *in the
query* rather than in the browser is preserved — LL2 takes `search`, `ordering`,
`limit` and `offset` as query parameters. Only the transport changed:
Apollo/GraphQL is replaced by `@tanstack/react-query` over REST, because no
GraphQL endpoint for this data exists any more.

Field mapping from the old GraphQL schema:

| Old | New |
| --- | --- |
| `mission_name` | `mission.name` (falling back to the text after `\|` in `name`) |
| `rocket.rocket_name` | `rocket.configuration.name` |
| `rocket.rocket_type` | `rocket.configuration.variant` |
| `launch_date_utc` | `net` |

## Two columns are no longer sortable

The brief asks for all four columns to sort. Launch Library 2 orders
`/launches/` on `id`, `last_updated`, `name` and `net` **only** — and it answers
`200` for any other `ordering` value while silently ignoring it, so an
unsupported sort looks like it works and does nothing.

Probing each candidate ascending against descending:

| `ordering` | asc vs desc | Verdict |
| --- | --- | --- |
| `net` | different | applies |
| `name` | different | applies |
| `mission__name` | identical | ignored |
| `rocket__configuration__name` | identical | ignored |
| `rocket__configuration__variant` | identical | ignored |

LL2's `name` is the composite `"<rocket> \| <mission>"`, so ordering by it is a
rocket-name ordering, not a mission-name one. That leaves:

- **LAUNCH YEAR** — sortable (`net`)
- **ROCKET NAME** — sortable (`name`)
- **MISSION NAME**, **ROCKET TYPE** — not sortable; their headers render as
  plain text rather than as a control that quietly does nothing

Sorting the loaded rows in the browser instead was rejected deliberately: it
would order only the rows fetched so far, so the meaning of the order would
change as further pages are appended.

## Rate limit

Anonymous callers get roughly **15 requests per hour per IP**; exceeding it
returns `429` and blocks the next hour. The app caches every result for the
session (`staleTime: Infinity`), never retries, and debounces the search field,
so no view is ever fetched twice. If you do hit it, the app says so plainly
rather than showing a raw error.

For local development, point `.env` at the development host to keep the
production quota free — see `.env.example`.

# Setup and Development (current)

1. `yarn` to install dependencies
2. `cp .env.example .env` and pick a host
3. `yarn dev` to start the Vite dev server
4. Open the URL it prints
5. `yarn test` runs the unit suite, `yarn build` produces `dist/`

The toolchain moved from Create React App to Vite and from React 17 to React 18,
so the original `yarn start` / `http://localhost:3000` steps above no longer
apply.
