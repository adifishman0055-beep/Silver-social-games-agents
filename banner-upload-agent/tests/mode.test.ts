import { describe, expect, it } from 'vitest';
import { assertDryRunOnly, LiveModeDisabledError, LIVE_ENABLED } from '../backend/safety/mode';

describe('LIVE mode gate', () => {
  it('LIVE_ENABLED is false in this build', () => {
    expect(LIVE_ENABLED).toBe(false);
  });

  it('allows DRY_RUN', () => {
    expect(() => assertDryRunOnly('DRY_RUN')).not.toThrow();
  });

  it('throws on LIVE while LIVE_ENABLED is false', () => {
    expect(() => assertDryRunOnly('LIVE')).toThrow(LiveModeDisabledError);
  });
});
