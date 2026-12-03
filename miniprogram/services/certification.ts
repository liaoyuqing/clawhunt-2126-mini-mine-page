/**
 * Mock certification submission.
 *
 * The real backend call is not part of this ticket; the mock lets the demo switch the
 * certification state of a member so that the "come back to the My page and see the
 * badge change" flow (AC2) can be exercised inside the simulator.
 */
import {
  clearCertificationOverride,
  effectiveStatus,
  mockProfile,
  mockProfileByUserId,
  mockSummary,
  overrideCertificationStatus,
} from '../mock/mine-data';
import { sessionStore } from '../store/session';
import type { CertificationStatus, MineProfile, MineScenario, ResourceSummary } from '../types/mine';

/** Current certification status of a member inside the mock certification state. */
export function currentStatus(profile: MineProfile): CertificationStatus {
  return effectiveStatus(profile);
}

/** Member the mock certification acts on: the logged in one, or a fallback. */
function currentMember(): MineProfile | null {
  const userId = sessionStore.getUserId();
  if (userId) {
    const found = mockProfileByUserId(userId);
    if (found) {
      return found;
    }
  }
  return mockProfile(sessionStore.getScenario());
}

/** Submit a certification request: the mock moves the member into the reviewing state. */
export function submitCertification(): MineProfile | null {
  const profile = currentMember();
  if (!profile) {
    return null;
  }
  overrideCertificationStatus(profile.userId, 'pending');
  return profile;
}

/**
 * Mock approval hook.
 *
 * After the review is approved the member becomes certified; the My page picks the new
 * state up on the next onShow refresh.
 */
export function approveCertification(): MineProfile | null {
  const profile = currentMember();
  if (!profile) {
    return null;
  }
  overrideCertificationStatus(profile.userId, 'verified');
  return profile;
}

/** Mock rejection hook. */
export function rejectCertification(): MineProfile | null {
  const profile = currentMember();
  if (!profile) {
    return null;
  }
  overrideCertificationStatus(profile.userId, 'rejected');
  return profile;
}

/** Reset the mock certification state of a member (used by the demo reset button). */
export function resetCertification(): void {
  const profile = currentMember();
  if (profile) {
    clearCertificationOverride(profile.userId);
  }
}

/** Profile of the current mock certification state. */
export function profileOfScenario(scenario: MineScenario): MineProfile | null {
  return mockProfile(scenario);
}

/** Resource summary of the current mock certification state. */
export function summaryOfScenario(scenario: MineScenario): ResourceSummary {
  return mockSummary(scenario);
}

