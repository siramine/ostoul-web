import { describe, expect, it } from 'vitest';
import { buildPath, parseLocation } from './routing';

describe('parseLocation', () => {
  it('maps / and /overview to overview', () => {
    expect(parseLocation('/', '')).toEqual({ view: 'overview' });
    expect(parseLocation('/overview', '')).toEqual({ view: 'overview' });
  });

  it('parses map with vehicle query', () => {
    expect(parseLocation('/map', '?vehicle=veh_1')).toEqual({
      view: 'map',
      vehicleId: 'veh_1',
    });
    expect(parseLocation('/map', '')).toEqual({ view: 'map' });
  });

  it('parses vehicles list and vehicle detail', () => {
    expect(parseLocation('/vehicles', '')).toEqual({ view: 'vehicles' });
    expect(parseLocation('/vehicles/veh_42', '')).toEqual({
      view: 'vehicle',
      detailId: 'veh_42',
    });
  });

  it('parses assets list and asset detail', () => {
    expect(parseLocation('/assets', '')).toEqual({ view: 'assets' });
    expect(parseLocation('/assets/ast_7', '')).toEqual({
      view: 'asset',
      detailId: 'ast_7',
    });
  });

  it('parses trips list and trip detail', () => {
    expect(parseLocation('/trips', '')).toEqual({ view: 'trips' });
    expect(parseLocation('/trips/trip_9', '')).toEqual({
      view: 'trip',
      detailId: 'trip_9',
    });
  });

  it('parses jobs list and job detail', () => {
    expect(parseLocation('/jobs', '')).toEqual({ view: 'jobs' });
    expect(parseLocation('/jobs/new', '')).toEqual({ view: 'jobEditor' });
    expect(parseLocation('/jobs/job_9/edit', '')).toEqual({
      view: 'jobEditor',
      detailId: 'job_9',
    });
    expect(parseLocation('/jobs/job_9', '')).toEqual({
      view: 'job',
      detailId: 'job_9',
    });
  });

  it('parses job template editor routes', () => {
    expect(parseLocation('/jobTemplates/new', '')).toEqual({
      view: 'jobTemplateEditor',
    });
    expect(parseLocation('/jobTemplates/tpl_1/edit', '')).toEqual({
      view: 'jobTemplateEditor',
      detailId: 'tpl_1',
    });
  });

  it('parses alerts with tab and alert id', () => {
    expect(
      parseLocation('/alerts', '?tab=acknowledged&alert=al_1'),
    ).toEqual({
      view: 'alerts',
      alertId: 'al_1',
      alertTab: 'acknowledged',
    });
    expect(parseLocation('/alerts', '')).toEqual({ view: 'alerts' });
  });

  it('parses other built views', () => {
    expect(parseLocation('/devices', '')).toEqual({ view: 'devices' });
    expect(parseLocation('/geofences', '')).toEqual({ view: 'geofences' });
  });
});

describe('buildPath', () => {
  it('builds overview, map vehicle, and entity deep links', () => {
    expect(buildPath({ view: 'overview' })).toBe('/');
    expect(buildPath({ view: 'map', vehicleId: 'veh_1' })).toBe(
      '/map?vehicle=veh_1',
    );
    expect(buildPath({ view: 'vehicle', detailId: 'veh_42' })).toBe(
      '/vehicles/veh_42',
    );
    expect(buildPath({ view: 'asset', detailId: 'ast_7' })).toBe(
      '/assets/ast_7',
    );
    expect(buildPath({ view: 'trip', detailId: 'trip_9' })).toBe(
      '/trips/trip_9',
    );
    expect(buildPath({ view: 'job', detailId: 'job_9' })).toBe('/jobs/job_9');
    expect(buildPath({ view: 'jobEditor' })).toBe('/jobs/new');
    expect(buildPath({ view: 'jobEditor', detailId: 'job_9' })).toBe(
      '/jobs/job_9/edit',
    );
    expect(buildPath({ view: 'jobTemplateEditor' })).toBe('/jobTemplates/new');
    expect(buildPath({ view: 'jobTemplateEditor', detailId: 'tpl_1' })).toBe(
      '/jobTemplates/tpl_1/edit',
    );
  });

  it('builds alert query strings', () => {
    expect(
      buildPath({
        view: 'alerts',
        alertTab: 'resolved',
        alertId: 'al_1',
      }),
    ).toBe('/alerts?tab=resolved&alert=al_1');
    expect(buildPath({ view: 'alerts' })).toBe('/alerts');
  });

  it('round-trips vehicle, asset and map routes', () => {
    const vehicle = { view: 'vehicle' as const, detailId: 'abc' };
    expect(parseLocation(buildPath(vehicle), '')).toEqual(vehicle);

    const asset = { view: 'asset' as const, detailId: 'ast_1' };
    expect(parseLocation(buildPath(asset), '')).toEqual(asset);

    const mapPath = buildPath({ view: 'map', vehicleId: 'v1' });
    const [path, search = ''] = mapPath.split('?');
    expect(parseLocation(path!, search ? `?${search}` : '')).toEqual({
      view: 'map',
      vehicleId: 'v1',
    });
  });
});
