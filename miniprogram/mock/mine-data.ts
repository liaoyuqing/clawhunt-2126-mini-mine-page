/**
 * Mock payloads for the two upstream contracts.
 *
 * All data below is fictional demo data. No real person, enterprise or contact is used.
 *
 * The module also holds the mutable mock certification state: after the demo submits a
 * certification request the member moves into the reviewing state, and after the mock
 * approval the member becomes certified. The My page observes the new state on its next
 * onShow refresh (AC2).
 */
import type {
  CertificationStatus,
  Enterprise,
  MineProfile,
  MineScenario,
  ResourceSummary,
} from '../types/mine';

/** Avatar asset shipped with the demo. */
export const MOCK_AVATAR = '/assets/avatar.png';

interface DemoMember {
  userId: string;
  nickname: string;
  jobTitle: string;
  /** Enterprise of the member; only bound once the certification is approved. */
  enterprise?: Enterprise;
}

/** The four demo members, one per certification state. */
const MEMBERS: Record<Exclude<MineScenario, 'guest'>, DemoMember> = {
  unverified: {
    userId: 'usr-demo-0001',
    nickname: '示例会员A',
    jobTitle: '运营专员',
  },
  pending: {
    userId: 'usr-demo-0002',
    nickname: '示例会员B',
    jobTitle: '市场经理',
  },
  verified_admin: {
    userId: 'usr-demo-0003',
    nickname: '示例会员C',
    jobTitle: '企业运营负责人',
    enterprise: {
      enterpriseId: 'ent-demo-0011',
      name: '示例产业科技（虚构）',
      role: 'admin',
      industry: '智能制造',
      memberLevel: '金牌会员',
      logoText: '示产',
    },
  },
  verified_member: {
    userId: 'usr-demo-0004',
    nickname: '示例会员D',
    jobTitle: '商务经理',
    enterprise: {
      enterpriseId: 'ent-demo-0011',
      name: '示例产业科技（虚构）',
      role: 'member',
      industry: '智能制造',
      memberLevel: '金牌会员',
      logoText: '示产',
    },
  },
  rejected: {
    userId: 'usr-demo-0005',
    nickname: '示例会员E',
    jobTitle: '招商主管',
  },
};

/** Enterprise that is bound to a member once the mock certification gets approved. */
const APPROVED_ENTERPRISE: Enterprise = {
  enterpriseId: 'ent-demo-0011',
  name: '示例产业科技（虚构）',
  role: 'admin',
  industry: '智能制造',
  memberLevel: '金牌会员',
  logoText: '示产',
};

/** Base certification status of each demo member. */
const BASE_STATUS: Record<Exclude<MineScenario, 'guest'>, CertificationStatus> = {
  unverified: 'unverified',
  pending: 'pending',
  verified_admin: 'verified',
  verified_member: 'verified',
  rejected: 'rejected',
};

/** Resource summary used by the mock transport, per demo scenario. */
const SUMMARIES: Record<MineScenario, ResourceSummary> = {
  unverified: { pendingPublishCount: 0, rejectedPublishCount: 0, connectionCount: 0 },
  pending: { pendingPublishCount: 1, rejectedPublishCount: 0, connectionCount: 2 },
  verified_admin: { pendingPublishCount: 2, rejectedPublishCount: 1, connectionCount: 5 },
  verified_member: { pendingPublishCount: 1, rejectedPublishCount: 1, connectionCount: 3 },
  rejected: { pendingPublishCount: 1, rejectedPublishCount: 2, connectionCount: 1 },
  guest: { pendingPublishCount: 0, rejectedPublishCount: 0, connectionCount: 0 },
};

/**
 * Mutable certification state of the demo members.
 *
 * Keyed by the member id, value is the certification status the member moved to.
 */
const certificationOverrides = new Map<string, CertificationStatus>();

/** Effective certification status of a demo member. */
function statusOf(userId: string, base: CertificationStatus): CertificationStatus {
  return certificationOverrides.get(userId) || base;
}

/** Enterprise shown for a member in the given certification status. */
function enterpriseOf(member: DemoMember, status: CertificationStatus): Enterprise | undefined {
  if (member.enterprise) {
    return member.enterprise;
  }
  if (status === 'verified') {
    return APPROVED_ENTERPRISE;
  }
  return undefined;
}

/** Mock profile of a demo scenario; the guest scenario has no profile. */
export function mockProfile(scenario: MineScenario): MineProfile | null {
  if (scenario === 'guest') {
    return null;
  }
  const member = MEMBERS[scenario];
  const status = statusOf(member.userId, BASE_STATUS[scenario]);
  const profile: MineProfile = {
    userId: member.userId,
    nickname: member.nickname,
    avatarUrl: MOCK_AVATAR,
    jobTitle: member.jobTitle,
    certificationStatus: status,
    certificationUpdatedAt: '2026-03-06T10:05:00+08:00',
  };
  const enterprise = enterpriseOf(member, status);
  if (enterprise) {
    profile.enterprise = enterprise;
  }
  if (status === 'rejected') {
    profile.certificationRejectReason = '示例驳回原因：资料照片不清晰，请重新上传。';
  }
  return profile;
}

/** Mock profile of a demo member id; null when the id is unknown. */
export function mockProfileByUserId(userId: string): MineProfile | null {
  const keys = Object.keys(MEMBERS) as Array<Exclude<MineScenario, 'guest'>>;
  for (const key of keys) {
    if (MEMBERS[key].userId === userId) {
      return mockProfile(key);
    }
  }
  return null;
}

/** Mock resource summary of a demo scenario. */
export function mockSummary(scenario: MineScenario): ResourceSummary {
  if (scenario === 'guest') {
    return SUMMARIES.guest;
  }
  const member = MEMBERS[scenario];
  const status = statusOf(member.userId, BASE_STATUS[scenario]);
  if (status === 'verified') {
    return SUMMARIES[scenario];
  }
  if (status === 'pending') {
    return SUMMARIES.pending;
  }
  if (status === 'rejected') {
    return SUMMARIES.rejected;
  }
  return SUMMARIES.unverified;
}

/**
 * Scenario of a mock profile, used by the certification page to simulate the
 * "certification approved" transition.
 */
export function scenarioOfProfile(profile: MineProfile): Exclude<MineScenario, 'guest'> {
  const keys = Object.keys(MEMBERS) as Array<Exclude<MineScenario, 'guest'>>;
  const found = keys.find((key) => MEMBERS[key].userId === profile.userId);
  return found || 'unverified';
}

/** Override the certification status of a demo member. */
export function overrideCertificationStatus(userId: string, status: CertificationStatus): void {
  certificationOverrides.set(userId, status);
}

/** Clear the certification override of a demo member. */
export function clearCertificationOverride(userId: string): void {
  certificationOverrides.delete(userId);
}

/** Clear the certification override of every demo member (used by the unit tests). */
export function resetAllCertificationOverrides(): void {
  certificationOverrides.clear();
}

/** Current certification status of a demo member. */
export function effectiveStatus(profile: MineProfile): CertificationStatus {
  return certificationOverrides.get(profile.userId) || profile.certificationStatus;
}

