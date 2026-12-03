import { describe, expect, it } from 'vitest';
import { mockProfile, mockSummary } from '../miniprogram/mock/mine-data';
import {
  CERTIFICATION_META,
  deriveMineView,
  enterpriseRoleLabel,
  publishBadgeCount,
} from '../miniprogram/utils/mine-view';
import type { MineProfile, ResourceSummary } from '../miniprogram/types/mine';

/**
 * AC1: the four certification states produce four different header states.
 */
describe('AC1 certification badge of the four states', () => {
  it('unverified shows the certify button and no enterprise card', () => {
    const profile = mockProfile('unverified') as MineProfile;
    const view = deriveMineView(profile, mockSummary('unverified'));
    expect(view.certificationStatus).toBe('unverified');
    expect(view.certificationLabel).toBe('未认证');
    expect(view.showCertifyButton).toBe(true);
    expect(view.showEnterpriseCard).toBe(false);
  });

  it('pending shows the reviewing badge and no certify button', () => {
    const profile = mockProfile('pending') as MineProfile;
    const view = deriveMineView(profile, mockSummary('pending'));
    expect(view.certificationStatus).toBe('pending');
    expect(view.certificationLabel).toBe('审核中');
    expect(view.showCertifyButton).toBe(false);
    expect(view.showEnterpriseCard).toBe(false);
  });

  it('verified enterprise admin shows the compact enterprise card and the admin role', () => {
    const profile = mockProfile('verified_admin') as MineProfile;
    const view = deriveMineView(profile, mockSummary('verified_admin'));
    expect(view.certificationStatus).toBe('verified');
    expect(view.certificationLabel).toBe('已认证');
    expect(view.showCertifyButton).toBe(false);
    expect(view.showEnterpriseCard).toBe(true);
    expect(view.enterpriseName).toBe('示例产业科技（虚构）');
    expect(view.enterpriseRoleLabel).toBe('企业管理员');
    expect(view.isEnterpriseAdmin).toBe(true);
  });

  it('verified ordinary member shows the compact enterprise card and the member role', () => {
    const profile = mockProfile('verified_member') as MineProfile;
    const view = deriveMineView(profile, mockSummary('verified_member'));
    expect(view.certificationStatus).toBe('verified');
    expect(view.showEnterpriseCard).toBe(true);
    expect(view.enterpriseRoleLabel).toBe('成员');
    expect(view.isEnterpriseAdmin).toBe(false);
  });

  it('the four states use four different badge styles', () => {
    const styles = Object.values(CERTIFICATION_META).map((meta) => meta.theme + '|' + meta.variant);
    expect(new Set(styles).size).toBe(4);
  });

  it('the rejected state shows the certify button and the reject reason', () => {
    const rejected: MineProfile = {
      ...(mockProfile('unverified') as MineProfile),
      certificationStatus: 'rejected',
      certificationRejectReason: '示例驳回原因：资料照片不清晰。',
    };
    const view = deriveMineView(rejected, mockSummary('unverified'));
    expect(view.certificationLabel).toBe('已驳回');
    expect(view.showCertifyButton).toBe(true);
    expect(view.certificationRejectReason).toBe('示例驳回原因：资料照片不清晰。');
  });

  it('the mock rejected scenario renders the fourth badge without an enterprise card', () => {
    const profile = mockProfile('rejected') as MineProfile;
    const view = deriveMineView(profile, mockSummary('rejected'));
    expect(view.certificationStatus).toBe('rejected');
    expect(view.certificationLabel).toBe('已驳回');
    expect(view.certificationTheme).toBe('danger');
    expect(view.showCertifyButton).toBe(true);
    expect(view.showEnterpriseCard).toBe(false);
    expect(view.enterpriseName).toBe('');
    expect(view.certificationRejectReason.length).toBeGreaterThan(0);
  });

  it('the four certification statuses map to four distinct badge styles', () => {
    const statuses = ['unverified', 'pending', 'verified', 'rejected'] as const;
    const styles = statuses.map((status) => {
      const meta = CERTIFICATION_META[status];
      return meta.theme + '|' + meta.variant + '|' + meta.icon + '|' + meta.label;
    });
    expect(new Set(styles).size).toBe(4);
  });
});

/**
 * AC1: the function entry list.
 */
describe('AC1 function entries', () => {
  it('holds my publishing, my connections, personal profile and enterprise profile', () => {
    const profile = mockProfile('verified_admin') as MineProfile;
    const view = deriveMineView(profile, mockSummary('verified_admin'));
    expect(view.entries.map((entry) => entry.label)).toEqual([
      '我的发布',
      '我的对接',
      '个人资料',
      '企业资料',
    ]);
  });

  it('the enterprise admin enters the editable enterprise page', () => {
    const profile = mockProfile('verified_admin') as MineProfile;
    const view = deriveMineView(profile, mockSummary('verified_admin'));
    const enterprise = view.entries.find((entry) => entry.key === 'enterprise');
    expect(enterprise?.route).toBe('/pkg-member/enterprise/index?mode=edit');
  });

  it('an ordinary member enters the read-only enterprise page', () => {
    const profile = mockProfile('verified_member') as MineProfile;
    const view = deriveMineView(profile, mockSummary('verified_member'));
    const enterprise = view.entries.find((entry) => entry.key === 'enterprise');
    expect(enterprise?.route).toBe('/pkg-member/enterprise/index?mode=readonly');
  });

  it('the enterprise role labels are 企业管理员 and 成员', () => {
    expect(enterpriseRoleLabel('admin')).toBe('企业管理员');
    expect(enterpriseRoleLabel('member')).toBe('成员');
  });
});

/**
 * The guest state.
 */
describe('guest state', () => {
  it('has no entries and no enterprise card', () => {
    const view = deriveMineView(null, mockSummary('guest'));
    expect(view.guest).toBe(true);
    expect(view.entries).toEqual([]);
    expect(view.showEnterpriseCard).toBe(false);
    expect(view.showCertifyButton).toBe(false);
  });
});

/**
 * The badge count of my publishing.
 */
describe('publish badge count', () => {
  it('is the sum of the reviewing count and the rejected count', () => {
    const summary: ResourceSummary = { pendingPublishCount: 2, rejectedPublishCount: 1, connectionCount: 5 };
    expect(publishBadgeCount(summary)).toBe(3);
  });

  it('is zero when nothing is pending', () => {
    const summary: ResourceSummary = { pendingPublishCount: 0, rejectedPublishCount: 0, connectionCount: 0 };
    expect(publishBadgeCount(summary)).toBe(0);
  });

  it('is written onto the my publishing entry', () => {
    const profile = mockProfile('verified_admin') as MineProfile;
    const view = deriveMineView(profile, mockSummary('verified_admin'));
    const posts = view.entries.find((entry) => entry.key === 'posts');
    expect(posts?.badgeCount).toBe(3);
    expect(posts?.note).toBe('3');
  });
});

