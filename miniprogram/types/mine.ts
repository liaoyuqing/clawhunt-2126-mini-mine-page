/**
 * Domain types for the "My" tab page.
 *
 * The two upstream contracts this ticket depends on are:
 *   GET /api/mini/me                  -> personal profile + enterprise + certification status
 *   GET /api/mini/me/resources/summary -> published resource counters
 * Both are mocked in this ticket; the shapes below are the contract that the real
 * integration must satisfy (see README, "integration points").
 */

/** Certification status of the current member. */
export type CertificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

/** Role of the current member inside the enterprise. */
export type EnterpriseRole = 'admin' | 'member';

/** Enterprise the current member belongs to. */
export interface Enterprise {
  enterpriseId: string;
  /** Enterprise display name. */
  name: string;
  role: EnterpriseRole;
  /** Short industry label shown on the compact enterprise card. */
  industry: string;
  /** Member tier label shown on the compact enterprise card. */
  memberLevel: string;
  /** Two-character monogram rendered inside the enterprise logo square. */
  logoText: string;
}

/** Response of GET /api/mini/me. */
export interface MineProfile {
  userId: string;
  nickname: string;
  /** Avatar URL; the mock uses a local asset path. */
  avatarUrl: string;
  jobTitle: string;
  certificationStatus: CertificationStatus;
  /** ISO timestamp of the last certification state change. */
  certificationUpdatedAt: string;
  /** Reject reason, only present when certificationStatus is 'rejected'. */
  certificationRejectReason?: string;
  /** Present once the member is certified. */
  enterprise?: Enterprise;
}

/** Response of GET /api/mini/me/resources/summary. */
export interface ResourceSummary {
  /** Published resources waiting for review. */
  pendingPublishCount: number;
  /** Published resources rejected by the platform. */
  rejectedPublishCount: number;
  /** Number of business connections. */
  connectionCount: number;
}

/** Demo scenarios selectable through the page query parameter. */
export type MineScenario =
  | 'unverified'
  | 'pending'
  | 'verified_admin'
  | 'verified_member'
  | 'rejected'
  | 'guest';

/** Every demo scenario supported by the mock transport. */
export const MINE_SCENARIOS: MineScenario[] = [
  'unverified',
  'pending',
  'verified_admin',
  'verified_member',
  'rejected',
  'guest',
];

