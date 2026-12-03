/**
 * Transport layer for the "My" tab page.
 *
 * The real endpoints (GET /api/mini/me and GET /api/mini/me/resources/summary) are not
 * available in this ticket, so the transport runs against the local mock by default.
 * Switching to the real backend only requires replacing the transport implementation;
 * the request paths and response shapes stay the same (see README, "integration points").
 */
import { mockProfile, mockSummary } from '../mock/mine-data';
import type { MineProfile, MineScenario, ResourceSummary } from '../types/mine';
import { MINE_SCENARIOS } from '../types/mine';

/** Endpoint paths the production transport has to call. */
export const MINE_ENDPOINTS = {
  profile: '/api/mini/me',
  summary: '/api/mini/me/resources/summary',
} as const;

/** Error thrown when the member is not logged in. */
export class GuestError extends Error {
  constructor(message = '未登录，请先登录后再查看「我的」') {
    super(message);
    this.name = 'GuestError';
  }
}

/** Transport interface; the mock transport and the real transport share it. */
export interface MineTransport {
  /** GET /api/mini/me */
  fetchProfile(scenario: MineScenario): Promise<MineProfile | null>;
  /** GET /api/mini/me/resources/summary */
  fetchSummary(scenario: MineScenario): Promise<ResourceSummary>;
}

/** Mock transport backed by the local demo data. */
export class MockMineTransport implements MineTransport {
  async fetchProfile(scenario: MineScenario): Promise<MineProfile | null> {
    await delay(120);
    if (scenario === 'guest') {
      throw new GuestError();
    }
    return mockProfile(scenario);
  }

  async fetchSummary(scenario: MineScenario): Promise<ResourceSummary> {
    await delay(90);
    if (scenario === 'guest') {
      throw new GuestError();
    }
    return mockSummary(scenario);
  }
}

/** Transport currently used by the page; replace it to talk to the real backend. */
export const mineTransport: MineTransport = new MockMineTransport();

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Normalize a scenario string coming from the page query.
 *
 * Unknown values fall back to the certified enterprise admin demo state.
 */
export function normalizeScenario(value: string | undefined): MineScenario {
  if (value && (MINE_SCENARIOS as string[]).indexOf(value) >= 0) {
    return value as MineScenario;
  }
  return 'verified_admin';
}

