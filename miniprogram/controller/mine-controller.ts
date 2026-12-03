/**
 * Controller of the "My" tab page.
 *
 * The page itself only wires the wx lifecycle to this controller: onShow calls
 * refresh(), the controller loads the two upstream contracts, derives the view and
 * writes the pending count into the tab bar badge.
 *
 * Keeping the logic in a plain class makes the behaviour testable without a simulator,
 * which is how AC2 (the certification state has to change on the next onShow) is
 * proven by the unit tests.
 */
import { mineTransport } from '../services/mine';
import type { MineTransport } from '../services/mine';
import { sessionStore } from '../store/session';
import { TabBarStore, tabBarStore } from '../store/tabbar';
import type { MineProfile, ResourceSummary } from '../types/mine';
import type { EnterpriseCardProps, MineEntry } from '../utils/mine-view';
import { deriveMineView, emptyEnterpriseCard } from '../utils/mine-view';
import { MINE_TAB_INDEX, mineBadgeText } from '../utils/tabbar-badge';

/** View data rendered by pages/mine/index. */
export interface MineViewData {
  loading: boolean;
  guest: boolean;
  guestMessage: string;
  nickname: string;
  avatarUrl: string;
  jobTitle: string;
  certificationLabel: string;
  certificationTheme: string;
  certificationVariant: string;
  certificationIcon: string;
  certificationRejectReason: string;
  showCertifyButton: boolean;
  showEnterpriseCard: boolean;
  /** Props handed to the enterprise-card component. */
  enterpriseCard: EnterpriseCardProps;
  enterpriseName: string;
  enterpriseIndustry: string;
  enterpriseMemberLevel: string;
  enterpriseLogoText: string;
  enterpriseRoleLabel: string;
  isEnterpriseAdmin: boolean;
  publishBadgeCount: number;
  connectionCount: number;
  entries: MineEntry[];
  tabBarBadgeText: string;
}

/** Options of the controller; every dependency can be replaced in a unit test. */
export interface MineControllerOptions {
  transport?: MineTransport;
  badgeStore?: TabBarStore;
  /** Index of the "My" tab inside the tab bar. */
  tabIndex?: number;
  /** Scenario provider; defaults to the session store. */
  scenario?: () => string;
  /** Callback that receives the freshly derived view data. */
  apply?: (data: MineViewData) => void;
}

/** Empty view data, used before the first load. */
export function emptyMineViewData(): MineViewData {
  return {
    loading: true,
    guest: false,
    guestMessage: '',
    nickname: '',
    avatarUrl: '',
    jobTitle: '',
    certificationLabel: '',
    certificationTheme: 'default',
    certificationVariant: 'light-outline',
    certificationIcon: 'info-circle',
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
    tabBarBadgeText: '',
  };
}

export class MineController {
  private readonly transport: MineTransport;

  private readonly badgeStore: TabBarStore;

  private readonly tabIndex: number;

  private readonly scenarioProvider: () => string;

  private readonly applyCallback: (data: MineViewData) => void;

  /** Latest view data. */
  data: MineViewData = emptyMineViewData();

  /** Number of finished refresh runs; used by the unit tests. */
  refreshCount = 0;

  constructor(options: MineControllerOptions = {}) {
    this.transport = options.transport || mineTransport;
    this.badgeStore = options.badgeStore || tabBarStore;
    this.tabIndex = options.tabIndex === undefined ? MINE_TAB_INDEX : options.tabIndex;
    this.scenarioProvider = options.scenario || (() => sessionStore.getScenario());
    this.applyCallback = options.apply || (() => undefined);
  }

  /**
   * Reload the page data.
   *
   * This is what onShow triggers: after the certification was approved in the
   * certification page, the next refresh picks the new state up.
   */
  async refresh(): Promise<MineViewData> {
    this.data = { ...this.data, loading: true };
    this.applyCallback(this.data);

    let profile: MineProfile | null = null;
    let summary: ResourceSummary = { pendingPublishCount: 0, rejectedPublishCount: 0, connectionCount: 0 };
    try {
      profile = await this.transport.fetchProfile(this.scenarioProvider() as never);
      summary = await this.transport.fetchSummary(this.scenarioProvider() as never);
    } catch (error) {
      this.applyGuestState(error);
      return this.data;
    }

    this.applyData(profile, summary);
    return this.data;
  }

  /** Guest state: login failed, show the hint and the retry button. */
  applyGuestState(error: unknown): void {
    const message =
      error instanceof Error && error.message ? error.message : '未登录，请先登录后再查看「我的」';
    sessionStore.clear();
    this.badgeStore.removeBadge(this.tabIndex);
    this.data = {
      ...emptyMineViewData(),
      loading: false,
      guest: true,
      guestMessage: message,
    };
    this.applyCallback(this.data);
  }

  /** Apply the loaded profile and summary to the view and mirror the badge. */
  applyData(profile: MineProfile | null, summary: ResourceSummary): void {
    const view = deriveMineView(profile, summary);
    const badgeText = mineBadgeText(summary);
    this.badgeStore.setBadge(this.tabIndex, badgeText);
    this.data = {
      loading: false,
      guest: view.guest,
      guestMessage: '',
      nickname: view.nickname,
      avatarUrl: view.avatarUrl,
      jobTitle: view.jobTitle,
      certificationLabel: view.certificationLabel,
      certificationTheme: view.certificationTheme,
      certificationVariant: view.certificationVariant,
      certificationIcon: view.certificationIcon,
      certificationRejectReason: view.certificationRejectReason,
      showCertifyButton: view.showCertifyButton,
      showEnterpriseCard: view.showEnterpriseCard,
      enterpriseCard: view.enterpriseCard,
      enterpriseName: view.enterpriseName,
      enterpriseIndustry: view.enterpriseIndustry,
      enterpriseMemberLevel: view.enterpriseMemberLevel,
      enterpriseLogoText: view.enterpriseLogoText,
      enterpriseRoleLabel: view.enterpriseRoleLabel,
      isEnterpriseAdmin: view.isEnterpriseAdmin,
      publishBadgeCount: view.publishBadgeCount,
      connectionCount: view.connectionCount,
      entries: view.entries,
      tabBarBadgeText: badgeText,
    };
    this.refreshCount += 1;
    this.applyCallback(this.data);
  }
}

