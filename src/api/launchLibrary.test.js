import { describe, it, expect } from 'vitest';
import {
  EMPTY,
  ORDERING,
  PAGE_SIZE,
  buildLaunchUrl,
  buildLaunchesUrl,
  launchYear,
  mapLaunch,
} from './launchLibrary';
import launchesPage from './__fixtures__/launches-page.json';
import launchDetail from './__fixtures__/launch-detail.json';

/** Real payloads captured from ll.thespacedevs.com on 2026-09-30. */
const docs = launchesPage.results;

describe('mapLaunch', () => {
  it('maps a launch that has a mission object', () => {
    const doc = docs.find((d) => d.mission?.name);
    const launch = mapLaunch(doc);

    expect(launch.id).toBe(doc.id);
    expect(launch.missionName).toBe(doc.mission.name);
    expect(launch.rocketName).toBe(doc.rocket.configuration.name);
    expect(launch.rocketType).toBe(doc.rocket.configuration.variant);
    expect(launch.launchDate).toBe(doc.net);
  });

  it('maps the detail payload the same way as a list row', () => {
    const fromDetail = mapLaunch(launchDetail);
    const fromList = mapLaunch(docs.find((d) => d.id === launchDetail.id));

    expect(fromDetail).toEqual(fromList);
  });

  it('falls back to the text after "|" when there is no mission', () => {
    const launch = mapLaunch({
      id: 'x',
      name: 'Falcon 1 | DemoSat',
      mission: null,
      rocket: { configuration: { name: 'Falcon 1', variant: '1' } },
      net: '2007-03-21T01:10:00Z',
    });

    expect(launch.missionName).toBe('DemoSat');
  });

  it('falls back to the whole name when there is no separator', () => {
    const launch = mapLaunch({ id: 'x', name: 'Starship', mission: null });

    expect(launch.missionName).toBe('Starship');
  });

  it('prefers mission.name over the name split', () => {
    const launch = mapLaunch({
      id: 'x',
      name: 'Falcon 9 Block 5 | Something Else',
      mission: { name: 'Starlink Group 15-25' },
    });

    expect(launch.missionName).toBe('Starlink Group 15-25');
  });

  it('renders a placeholder rather than null for a missing variant', () => {
    const launch = mapLaunch({
      id: 'x',
      name: 'Falcon 9 | Mission',
      rocket: { configuration: { name: 'Falcon 9', variant: null } },
    });

    expect(launch.rocketType).toBe(EMPTY);
    expect(launch.rocketName).toBe('Falcon 9');
  });

  it('renders a placeholder for an empty variant', () => {
    const launch = mapLaunch({
      id: 'x',
      name: 'Falcon 9 | Mission',
      rocket: { configuration: { name: 'Falcon 9', variant: '  ' } },
    });

    expect(launch.rocketType).toBe(EMPTY);
  });

  it('never leaves a displayed field undefined or null', () => {
    const launch = mapLaunch({ id: 'x' });

    expect(launch.missionName).toBe(EMPTY);
    expect(launch.rocketName).toBe(EMPTY);
    expect(launch.rocketType).toBe(EMPTY);
  });

  it('maps every row of a real page without producing a nullish display field', () => {
    for (const launch of docs.map(mapLaunch)) {
      expect(launch.id).toBeTruthy();
      expect(launch.missionName).toBeTruthy();
      expect(launch.rocketName).toBeTruthy();
      expect(launch.rocketType).toBeTruthy();
    }
  });
});

describe('launchYear', () => {
  it('takes the UTC year', () => {
    expect(launchYear('2025-01-01T00:30:00Z')).toBe('2025');
  });

  it('placeholders a missing date', () => {
    expect(launchYear(null)).toBe(EMPTY);
  });
});

describe('buildLaunchesUrl', () => {
  const paramsOf = (url) => new URL(url).searchParams;

  it('requests past launches only', () => {
    expect(buildLaunchesUrl()).toContain('/launches/previous/');
  });

  it('defaults to SpaceX, most recent first, first page', () => {
    const params = paramsOf(buildLaunchesUrl());

    expect(params.get('lsp__name')).toBe('SpaceX');
    expect(params.get('mode')).toBe('normal');
    expect(params.get('ordering')).toBe('-net');
    expect(params.get('limit')).toBe(String(PAGE_SIZE));
    expect(params.get('offset')).toBe('0');
  });

  it('omits search when there is no term', () => {
    expect(paramsOf(buildLaunchesUrl()).has('search')).toBe(false);
  });

  it('sends the search term to the API', () => {
    expect(paramsOf(buildLaunchesUrl({ search: 'starlink' })).get('search')).toBe('starlink');
  });

  it('encodes a search term with spaces', () => {
    const url = buildLaunchesUrl({ search: 'crew dragon' });

    expect(url).toContain('search=crew+dragon');
    expect(paramsOf(url).get('search')).toBe('crew dragon');
  });

  it('sends ascending and descending ordering', () => {
    expect(paramsOf(buildLaunchesUrl({ ordering: ORDERING.rocketName })).get('ordering')).toBe('name');
    expect(paramsOf(buildLaunchesUrl({ ordering: `-${ORDERING.rocketName}` })).get('ordering')).toBe('-name');
  });

  it('paginates by offset', () => {
    expect(paramsOf(buildLaunchesUrl({ offset: 20 })).get('offset')).toBe('20');
  });

  it('only exposes ordering keys the API honours', () => {
    expect(Object.values(ORDERING)).toEqual(['net', 'name']);
  });
});

describe('buildLaunchUrl', () => {
  it('addresses a launch by id', () => {
    const url = buildLaunchUrl('97c6f5e1-299e-4652-b72d-9618ac047076');

    expect(url).toContain('/launches/97c6f5e1-299e-4652-b72d-9618ac047076/');
    expect(new URL(url).searchParams.get('mode')).toBe('normal');
  });
});
