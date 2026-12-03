import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MineController } from '../miniprogram/controller/mine-controller';
import { mockProfile, mockSummary } from '../miniprogram/mock/mine-data';
import type { MineProfile } from '../miniprogram/types/mine';
import {
  deriveMineView,
  emptyEnterpriseCard,
  enterpriseCardProps,
} from '../miniprogram/utils/mine-view';

const ROOT = process.cwd();
const read = (file: string): string =>
  readFileSync(join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');

/**
 * AC1: the certified state renders the enterprise-card component with size="compact"
 * and hands it the enterprise plus the role.
 */
describe('AC1 enterprise-card component props', () => {
  it('the certified enterprise admin gets a compact card with the admin role', () => {
    const profile = mockProfile('verified_admin') as MineProfile;
    const view = deriveMineView(profile, mockSummary('verified_admin'));

    expect(view.showEnterpriseCard).toBe(true);
    expect(view.enterpriseCard.size).toBe('compact');
    expect(view.enterpriseCard.enterprise.name).toBe('示例产业科技（虚构）');
    expect(view.enterpriseCard.enterprise.industry.length).toBeGreaterThan(0);
    expect(view.enterpriseCard.enterprise.memberLevel.length).toBeGreaterThan(0);
    expect(view.enterpriseCard.role).toBe('企业管理员');
  });

  it('the certified ordinary member gets a compact card with the member role', () => {
    const profile = mockProfile('verified_member') as MineProfile;
    const view = deriveMineView(profile, mockSummary('verified_member'));

    expect(view.enterpriseCard.size).toBe('compact');
    expect(view.enterpriseCard.role).toBe('成员');
    expect(view.enterpriseCard.enterprise.name.length).toBeGreaterThan(0);
  });

  it('the card props carry exactly the three fields the component declares', () => {
    const profile = mockProfile('verified_admin') as MineProfile;
    const props = enterpriseCardProps(profile.enterprise);

    expect(Object.keys(props).sort()).toEqual(['enterprise', 'role', 'size']);
    expect(Object.keys(props.enterprise).sort()).toEqual([
      'industry',
      'logoText',
      'memberLevel',
      'name',
    ]);
    expect(props.size).toBe('compact');
  });

  it('the non certified and guest states pass an empty card', () => {
    const empty = emptyEnterpriseCard();
    expect(empty.enterprise.name).toBe('');
    expect(empty.role).toBe('');
    expect(enterpriseCardProps(undefined)).toEqual(empty);

    for (const scenario of ['unverified', 'pending', 'rejected'] as const) {
      const profile = mockProfile(scenario) as MineProfile;
      const view = deriveMineView(profile, mockSummary(scenario));
      expect(view.showEnterpriseCard).toBe(false);
      expect(view.enterpriseCard).toEqual(empty);
    }
    expect(deriveMineView(null, mockSummary('guest')).enterpriseCard).toEqual(empty);
  });

  it('the controller hands the same props to the page data', () => {
    const controller = new MineController({ transport: undefined });
    controller.applyData(mockProfile('verified_admin') as MineProfile, mockSummary('verified_admin'));

    expect(controller.data.enterpriseCard.size).toBe('compact');
    expect(controller.data.enterpriseCard.role).toBe('企业管理员');
    expect(controller.data.enterpriseCard.enterprise.name).toBe('示例产业科技（虚构）');
  });
});

/**
 * AC1: the page actually registers and instantiates the component instead of inlining
 * the card markup.
 */
describe('AC1 enterprise-card wiring', () => {
  it('the page json registers the component', () => {
    const json = JSON.parse(read('miniprogram/pages/mine/index.json')) as {
      usingComponents: Record<string, string>;
    };
    expect(json.usingComponents['enterprise-card']).toBe('../../components/enterprise-card/index');
  });

  it('the page wxml uses enterprise-card with size="compact" and the card props', () => {
    const wxml = read('miniprogram/pages/mine/index.wxml');
    expect(wxml).toContain('<enterprise-card');
    expect(wxml).toContain('size="compact"');
    expect(wxml).toContain('enterprise="{{enterpriseCard.enterprise}}"');
    expect(wxml).toContain('role="{{enterpriseCard.role}}"');
    expect(wxml).toContain('wx:if="{{showEnterpriseCard}}"');
  });

  it('the inlined card markup is gone', () => {
    const wxml = read('miniprogram/pages/mine/index.wxml');
    expect(wxml).not.toContain('class="card enterprise"');
    expect(wxml).not.toContain('enterprise__logo');
  });

  it('the component declares enterprise, role and size, and is a component', () => {
    const ts = read('miniprogram/components/enterprise-card/index.ts');
    expect(ts).toContain('enterprise: {');
    expect(ts).toContain('role: {');
    expect(ts).toContain('size: {');
    expect(ts).toContain("value: 'medium'");

    const json = JSON.parse(read('miniprogram/components/enterprise-card/index.json')) as {
      component: boolean;
    };
    expect(json.component).toBe(true);
  });

  it('the compact size really shrinks the paddings and the font sizes', () => {
    const wxss = read('miniprogram/components/enterprise-card/index.wxss');
    expect(wxss).toContain('.ec--compact');
    expect(wxss).toContain('.ec--medium');
    // compact block must exist for padding and for the name font size
    expect(wxss).toMatch(/\.ec--compact \{[^}]*padding: 18rpx 24rpx;/);
    expect(wxss).toMatch(/\.ec--compact \.ec__name \{[^}]*font-size: 27rpx;/);
    expect(wxss).toMatch(/\.ec--medium \{[^}]*padding: 32rpx;/);
    expect(wxss).toMatch(/\.ec--medium \.ec__name \{[^}]*font-size: 32rpx;/);
  });
});
