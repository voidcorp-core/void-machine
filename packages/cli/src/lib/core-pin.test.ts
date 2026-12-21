import { describe, expect, it } from 'vitest';
import { computePinBumps } from './core-pin.js';

describe('computePinBumps', () => {
  it('bumps a lagging core pin and reports the change', () => {
    const { changes, next } = computePinBumps({ core: '^0.16.0' }, '0.17.0');
    expect(next.core).toBe('^0.17.0');
    expect(changes).toEqual([{ name: 'harness', from: '0.16.0', to: '0.17.0' }]);
  });

  it('reports no changes when core is already at head', () => {
    expect(computePinBumps({ core: '^0.17.0' }, '0.17.0').changes).toEqual([]);
  });

  it('handles a config with no core', () => {
    const { changes, next } = computePinBumps({}, '0.17.0');
    expect(changes).toEqual([]);
    expect(next.core).toBeUndefined();
  });
});

it('preserves opaque authority exactly when bumping the pin', () => {
  const autopilot = { schemaVersion: 2, enabled: true, protectedPaths: ['private/**'], unknownFutureRestriction: 'keep' };
  expect(computePinBumps({ core: '^1.0.0', autopilot }, '3.0.0').next.autopilot).toBe(autopilot);
});
