/**
 * Launch Library 2 (The Space Devs) data access.
 *
 * Everything that knows an LL2 field name lives in this file. Components see
 * only the launch model produced by `mapLaunch`, so replacing the data source
 * means rewriting this module and nothing else — which matters, since this
 * exercise has already outlived two SpaceX APIs.
 *
 * Docs: https://ll.thespacedevs.com/docs/
 */

const DEFAULT_BASE_URL = 'https://ll.thespacedevs.com/2.3.0';

export const PAGE_SIZE = 10;

/** Placeholder for a field the API left null or empty. */
export const EMPTY = '—';

/**
 * Columns the API can actually order on. LL2 accepts any `ordering` value with
 * a 200 and silently ignores the ones it does not support, so this list is the
 * verified subset: `/launches/` orders on `id`, `last_updated`, `name`, `net`.
 *
 * `name` is the composite "<rocket full name> | <mission name>", so ordering by
 * it groups rows by rocket — which is why it backs the rocket name column and
 * not the mission name column.
 */
export const ORDERING = {
  launchDate: 'net',
  rocketName: 'name',
};

export function baseUrl() {
  return import.meta.env.VITE_LL2_API_URL || DEFAULT_BASE_URL;
}

/**
 * Builds the launches list request.
 *
 * Uses `/launches/previous/` rather than `/launches/`: the latter includes
 * upcoming launches, many carrying placeholder dates years out, which would
 * take over the top of the default most-recent-first view.
 */
export function buildLaunchesUrl({
  search = '',
  ordering = `-${ORDERING.launchDate}`,
  limit = PAGE_SIZE,
  offset = 0,
} = {}) {
  const params = new URLSearchParams({
    lsp__name: 'SpaceX',
    mode: 'normal',
    ordering,
    limit: String(limit),
    offset: String(offset),
  });

  if (search) {
    params.set('search', search);
  }

  return `${baseUrl()}/launches/previous/?${params.toString()}`;
}

export function buildLaunchUrl(id) {
  return `${baseUrl()}/launches/${encodeURIComponent(id)}/?mode=normal`;
}

function orEmpty(value) {
  if (value === null || value === undefined) return EMPTY;
  const text = String(value).trim();
  return text === '' ? EMPTY : text;
}

/**
 * Mission name, in order of preference:
 *   1. `mission.name` — present on most launches
 *   2. the text after the first "|" in `name`, since LL2 formats it as
 *      "Falcon 9 Block 5 | Starlink Group 15-25"
 *   3. the whole `name`, when there is no separator
 */
function missionNameOf(doc) {
  const fromMission = doc?.mission?.name;
  if (fromMission && String(fromMission).trim() !== '') {
    return String(fromMission).trim();
  }

  const name = doc?.name;
  if (!name) return EMPTY;

  const separator = name.indexOf('|');
  if (separator === -1) return orEmpty(name);

  return orEmpty(name.slice(separator + 1));
}

/** Maps one LL2 launch document onto the model every component consumes. */
export function mapLaunch(doc) {
  if (!doc) return null;

  const configuration = doc.rocket?.configuration;

  return {
    id: doc.id,
    missionName: missionNameOf(doc),
    rocketName: orEmpty(configuration?.name),
    rocketType: orEmpty(configuration?.variant),
    launchDate: doc.net ?? null,
  };
}

/** Four-digit UTC year of a launch date, or the empty placeholder. */
export function launchYear(launchDate) {
  if (!launchDate) return EMPTY;
  const year = new Date(launchDate).getUTCFullYear();
  return Number.isNaN(year) ? EMPTY : String(year);
}

/**
 * Failure kinds the UI distinguishes. `rate-limited` is the one that matters
 * in practice: the anonymous quota is about 15 requests per hour per IP.
 */
export class LaunchApiError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = 'LaunchApiError';
    this.kind = kind;
  }
}

function errorForStatus(status) {
  if (status === 429) {
    return new LaunchApiError('rate-limited', 'Launch Library 2 rate limit reached.');
  }
  if (status === 404) {
    return new LaunchApiError('not-found', 'Launch not found.');
  }
  return new LaunchApiError('unknown', `Request failed with status ${status}.`);
}

async function getJson(url) {
  let response;

  try {
    response = await fetch(url);
  } catch (cause) {
    throw new LaunchApiError('network', 'Could not reach the launch API.');
  }

  if (!response.ok) {
    throw errorForStatus(response.status);
  }

  return response.json();
}

export async function fetchLaunches(options) {
  const payload = await getJson(buildLaunchesUrl(options));

  return {
    count: payload.count ?? 0,
    launches: (payload.results ?? []).map(mapLaunch),
  };
}

export async function fetchLaunch(id) {
  return mapLaunch(await getJson(buildLaunchUrl(id)));
}
