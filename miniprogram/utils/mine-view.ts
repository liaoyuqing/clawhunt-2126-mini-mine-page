/**
 * Pure view derivation for the "My" tab page.
 *
 * Everything in this module is free of wx APIs so that the page behaviour can be
 * asserted by unit tests (vitest) without a simulator.
 */
import type {
  CertificationStatus,
  Enterprise,
  EnterpriseRole,
  MineProfile,
  ResourceSummary,
} from '../types/mine';
import { enterpriseRoute } from './routes';

/** Visual configuration of the certification badge, one per certification status. */
export interface CertificationMeta {
  status: CertificationStatus;
  /** Chinese label rendered in the badge. */
  label: string;
  /** TDesign tag theme. */
  theme: 'default' | 'primary' | 'warning' | 'danger' | 'success';
  /** TDesign tag variant, used to make the 4 states visually distinct. */
  variant: 'dark' | 'light' | 'outline' | 'light-outline';
  /** TDesign icon name rendered inside the badge. */
  icon: string;
}

/** Certification badge configuration for all four states. */
export const CERTIFICATION_META: Record<CertificationStatus, CertificationMeta> = {
  unverified: {
    status: 'unverified',
    label: '未认证',
    theme: 'default',
    variant: 'light-outline',
    icon: 'info-circle',
  },
  pending: {
    status: 'pending',
    label: '审核中',
    theme: 'warning',
    variant: 'light',
    icon: 'time',
  },
  verified: {
    status: 'verified',
    label: '已认证',
    theme: 'success',
    variant: 'light',
    icon: 'check-circle-filled',
  },
  rejected: {
    status: 'rejected',
    label: '已驳回',
    theme: 'danger',
    variant: 'light',
    icon: 'error-circle-filled',
  },
};

/** Chinese label of an enterprise role. */
export function enterpriseRoleLabel(role: EnterpriseRole): string {
  return role === 'admin' ? '企业管理员' : '成员';
}

/** 企业卡组件 enterprise-card 的 enterprise 入参。 */
export interface EnterpriseCardEnterprise {
  name: string;
  industry: string;
  memberLevel: string;
  logoText: string;
}

/** 传给 enterprise-card 组件的全部 props（与组件 properties 一一对应）。 */
export interface EnterpriseCardProps {
  /** 卡片尺寸；本页固定使用 compact 紧凑尺寸。 */
  size: 'compact' | 'medium';
  enterprise: EnterpriseCardEnterprise;
  /** 企业角色文案：企业管理员 / 成员。 */
  role: string;
}

/** 空的企业卡 props，用于未认证、审核中、已驳回与游客态。 */
export function emptyEnterpriseCard(): EnterpriseCardProps {
  return {
    size: 'compact',
    enterprise: { name: '', industry: '', memberLevel: '', logoText: '' },
    role: '',
  };
}

/**
 * 组装 enterprise-card 组件的 props。
 *
 * 页面以 <enterprise-card size="compact" enterprise="{{enterpriseCard.enterprise}}"
 * role="{{enterpriseCard.role}}" /> 的方式使用，因此字段名必须与组件契约一致。
 */
export function enterpriseCardProps(enterprise: Enterprise | undefined): EnterpriseCardProps {
  if (!enterprise) {
    return emptyEnterpriseCard();
  }
  return {
    size: 'compact',
    enterprise: {
      name: enterprise.name,
      industry: enterprise.industry,
      memberLevel: enterprise.memberLevel,
      logoText: enterprise.logoText,
    },
    role: enterpriseRoleLabel(enterprise.role),
  };
}

/**
 * Badge count of the "my publishing" entry.
 *
 * The entry badge is the sum of the reviewing count and the rejected count.
 */
export function publishBadgeCount(summary: ResourceSummary): number {
  return summary.pendingPublishCount + summary.rejectedPublishCount;
}

/** One entry of the function entry list. */
export interface MineEntry {
  key: 'posts' | 'connections' | 'profile' | 'enterprise';
  label: string;
  icon: string;
  route: string;
  /** Badge count rendered on the right side of the entry, 0 means no badge. */
  badgeCount: number;
  /** Secondary text rendered on the right side of the entry. */
  note: string;
}

/** View model rendered by pages/mine/index. */
export interface MineView {
  /** True when the member is not logged in (guest state). */
  guest: boolean;
  nickname: string;
  avatarUrl: string;
  jobTitle: string;
  /** Certification status; 'unverified' is used while the guest state is active. */
  certificationStatus: CertificationStatus;
  certificationLabel: string;
  certificationTheme: CertificationMeta['theme'];
  certificationVariant: CertificationMeta['variant'];
  certificationIcon: string;
  /** Reject reason, empty when there is none. */
  certificationRejectReason: string;
  /** True when the "go certify" button has to be shown. */
  showCertifyButton: boolean;
  /** True when the compact enterprise card has to be shown. */
  showEnterpriseCard: boolean;
  /** enterprise-card 组件的 props（企业名、行业、会员等级、角色、尺寸）。 */
  enterpriseCard: EnterpriseCardProps;
  /** Enterprise name shown on the compact enterprise card. */
  enterpriseName: string;
  enterpriseIndustry: string;
  enterpriseMemberLevel: string;
  enterpriseLogoText: string;
  /** Enterprise role label: 企业管理员 / 成员. */
  enterpriseRoleLabel: string;
  /** True when the current member is the enterprise admin. */
  isEnterpriseAdmin: boolean;
  /** Badge count of the "my publishing" entry. */
  publishBadgeCount: number;
  connectionCount: number;
  /** The function entry list. */
  entries: MineEntry[];
}

/**
 * Build the view model of the "My" tab page.
 *
 * @param profile personal profile, or null in the guest state
 * @param summary published resource counters
 */
export function deriveMineView(profile: MineProfile | null, summary: ResourceSummary): MineView {
  if (!profile) {
    return {
      guest: true,
      nickname: '',
      avatarUrl: '',
      jobTitle: '',
      certificationStatus: 'unverified',
      certificationLabel: CERTIFICATION_META.unverified.label,
      certificationTheme: CERTIFICATION_META.unverified.theme,
      certificationVariant: CERTIFICATION_META.unverified.variant,
      certificationIcon: CERTIFICATION_META.unverified.icon,
      certificationRejectReason: '',
      showCertifyButton: false,
      showEnterpriseCard: false,
      enterpriseCard: emptyEnterpriseCard(),
      enterpriseName: '',
      enterpriseIndustry: '',
      enterpriseMemberLevel: '',
      enterpriseLogoText: '',
      enterpriseRoleLabel: '',
      isEnterpriseAdmin: false,
      publishBadgeCount: 0,
      connectionCount: 0,
      entries: [],
    };
  }

  const meta = CERTIFICATION_META[profile.certificationStatus];
  const enterprise = profile.enterprise;
  const role: EnterpriseRole = enterprise ? enterprise.role : 'member';
  const badge = publishBadgeCount(summary);
  const isEnterpriseAdmin = role === 'admin';

  return {
    guest: false,
    nickname: profile.nickname,
    avatarUrl: profile.avatarUrl,
    jobTitle: profile.jobTitle,
    certificationStatus: profile.certificationStatus,
    certificationLabel: meta.label,
    certificationTheme: meta.theme,
    certificationVariant: meta.variant,
    certificationIcon: meta.icon,
    certificationRejectReason: profile.certificationRejectReason || '',
    showCertifyButton: profile.certificationStatus === 'unverified' || profile.certificationStatus === 'rejected',
    showEnterpriseCard: profile.certificationStatus === 'verified' && !!enterprise,
    enterpriseCard:
      profile.certificationStatus === 'verified' && enterprise
        ? enterpriseCardProps(enterprise)
        : emptyEnterpriseCard(),
    enterpriseName: enterprise ? enterprise.name : '',
    enterpriseIndustry: enterprise ? enterprise.industry : '',
    enterpriseMemberLevel: enterprise ? enterprise.memberLevel : '',
    enterpriseLogoText: enterprise ? enterprise.logoText : '',
    enterpriseRoleLabel: enterprise ? enterpriseRoleLabel(role) : '',
    isEnterpriseAdmin,
    publishBadgeCount: badge,
    connectionCount: summary.connectionCount,
    entries: [
      {
        key: 'posts',
        label: '我的发布',
        icon: 'file-copy',
        route: '/pkg-member/posts/index',
        badgeCount: badge,
        note: badge > 0 ? String(badge) : '',
      },
      {
        key: 'connections',
        label: '我的对接',
        icon: 'chat',
        route: '/pkg-member/connections/index',
        badgeCount: 0,
        note: summary.connectionCount > 0 ? String(summary.connectionCount) : '',
      },
      {
        key: 'profile',
        label: '个人资料',
        icon: 'user',
        route: '/pkg-member/profile/index',
        badgeCount: 0,
        note: '',
      },
      {
        key: 'enterprise',
        label: '企业资料',
        icon: 'shop',
        route: enterpriseRoute(role),
        badgeCount: 0,
        note: enterprise ? enterpriseRoleLabel(role) : '',
      },
    ],
  };
}

