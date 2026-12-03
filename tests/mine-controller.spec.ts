import { beforeEach, describe, expect, it } from 'vitest';
import { MineController } from '../miniprogram/controller/mine-controller';
import { mockProfile, mockSummary, resetAllCertificationOverrides } from '../miniprogram/mock/mine-data';
import { approveCertification, submitCertification } from '../miniprogram/services/certification';
import { GuestError, MockMineTransport } from '../miniprogram/services/mine';
import { sessionStore } from '../miniprogram/store/session';
import { TabBarStore } from '../miniprogram/store/tabbar';
import type { MineProfile, MineScenario, ResourceSummary } from '../miniprogram/types/mine';
import { MINE_TAB_INDEX } from '../miniprogram/utils/tabbar-badge';

/**
 * AC2: after the certification was approved the state on the My page has to become
 * "certified" on the next onShow refresh.
 *
 * The controller is exactly what onShow triggers, so driving it in the unit test
 * proves the page behaviour.
 */
describe('AC2 onShow refresh picks up the certification state', () => {
  beforeEach(() => {
    resetAllCertificationOverrides();
    sessionStore.setScenario('unverified');
    sessionStore.setUserId('');
  });

  it('shows the reviewing state after the certification request was submitted', async () => {
    const profile = mockProfile('unverified') as MineProfile;
    sessionStore.setUserId(profile.userId);
    submitCertification();

    const controller = new MineController({ transport: new MockMineTransport() });
    const data = await controller.refresh();
    expect(data.certificationLabel).toBe('审核中');
    expect(data.showCertifyButton).toBe(false);
  });

  it('shows the certified state after the approval, on the next refresh', async () => {
    const profile = mockProfile('unverified') as MineProfile;
    sessionStore.setUserId(profile.userId);
    submitCertification();
    approveCertification();

    const controller = new MineController({ transport: new MockMineTransport() });
    const data = await controller.refresh();
    expect(data.certificationLabel).toBe('已认证');
    expect(data.showEnterpriseCard).toBe(true);
    expect(data.enterpriseRoleLabel).toBe('企业管理员');
    expect(data.showCertifyButton).toBe(false);
  });

  it('the state changes between two refreshes of the same controller', async () => {
    const profile = mockProfile('unverified') as MineProfile;
    sessionStore.setUserId(profile.userId);
    const controller = new MineController({ transport: new MockMineTransport() });

    const before = await controller.refresh();
    expect(before.certificationLabel).toBe('未认证');
    expect(before.showCertifyButton).toBe(true);

    submitCertification();
    approveCertification();

    const after = await controller.refresh();
    expect(after.certificationLabel).toBe('已认证');
    expect(after.showCertifyButton).toBe(false);
    expect(controller.refreshCount).toBe(2);
  });

  it('every refresh reloads the data, so the pending count stays in sync', async () => {
    sessionStore.setScenario('verified_admin');
    const controller = new MineController({ transport: new MockMineTransport() });
    const first = await controller.refresh();
    expect(first.publishBadgeCount).toBe(3);
    const second = await controller.refresh();
    expect(second.publishBadgeCount).toBe(3);
    expect(controller.refreshCount).toBe(2);
  });
});

/**
 * AC3: the pending count of my publishing is written into the tab bar badge.
 */
describe('AC3 the badge of the my tab is written on every refresh', () => {
  it('writes the pending count of the my publishing entry into the tab badge', async () => {
    sessionStore.setScenario('verified_admin');
    const badgeStore = new TabBarStore();
    const controller = new MineController({ transport: new MockMineTransport(), badgeStore });
    const data = await controller.refresh();
    expect(data.publishBadgeCount).toBe(3);
    expect(badgeStore.getBadge(MINE_TAB_INDEX)).toBe('3');
    expect(data.tabBarBadgeText).toBe(data.entries.find((e) => e.key === 'posts')?.note);
  });

  it('removes the badge when nothing is pending', async () => {
    sessionStore.setScenario('unverified');
    const badgeStore = new TabBarStore();
    const controller = new MineController({ transport: new MockMineTransport(), badgeStore });
    await controller.refresh();
    expect(badgeStore.getBadge(MINE_TAB_INDEX)).toBe('');
  });
});

/**
 * The guest state (login failed).
 */
describe('guest state', () => {
  it('shows the hint and clears the badge', async () => {
    const badgeStore = new TabBarStore();
    badgeStore.setBadge(MINE_TAB_INDEX, '3');
    const controller = new MineController({
      transport: new MockMineTransport(),
      badgeStore,
      scenario: () => 'guest',
    });
    const data = await controller.refresh();
    expect(data.guest).toBe(true);
    expect(data.guestMessage.length).toBeGreaterThan(0);
    expect(data.entries).toEqual([]);
    expect(badgeStore.getBadge(MINE_TAB_INDEX)).toBe('');
  });

  it('keeps the guest state when the transport keeps failing', async () => {
    const failing = {
      fetchProfile: async (): Promise<MineProfile | null> => {
        throw new GuestError('未登录，请先登录后再查看「我的」');
      },
      fetchSummary: async (): Promise<ResourceSummary> => {
        throw new GuestError('未登录，请先登录后再查看「我的」');
      },
    };
    const controller = new MineController({ transport: failing, scenario: () => 'guest' });
    const data = await controller.refresh();
    expect(data.guest).toBe(true);
    expect(data.guestMessage).toBe('未登录，请先登录后再查看「我的」');
  });
});

/**
 * The mock transport honours the demo scenarios.
 */
describe('mock transport', () => {
  it('returns the profile of every demo scenario', async () => {
    const transport = new MockMineTransport();
    const scenarios: MineScenario[] = ['unverified', 'pending', 'verified_admin', 'verified_member'];
    for (const scenario of scenarios) {
      const profile = await transport.fetchProfile(scenario);
      expect(profile).not.toBeNull();
      const summary = await transport.fetchSummary(scenario);
      expect(summary.pendingPublishCount).toBeGreaterThanOrEqual(0);
    }
  });

  it('throws a guest error in the guest scenario', async () => {
    const transport = new MockMineTransport();
    await expect(transport.fetchProfile('guest')).rejects.toBeInstanceOf(GuestError);
  });

  it('serves the scenario of the mock summary', () => {
    expect(mockSummary('verified_admin')).toEqual({
      pendingPublishCount: 2,
      rejectedPublishCount: 1,
      connectionCount: 5,
    });
  });
});

