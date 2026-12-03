/**
 * "My" tab page (pages/mine/index).
 *
 * Contract of this page:
 *  - the header shows avatar, nickname, job title and the certification badge
 *    (4 states: unverified / reviewing / certified / rejected);
 *  - the "go certify" button appears in the unverified and rejected states and jumps to
 *    pkg-member/auth/index;
 *  - the certified state shows the compact enterprise card plus the enterprise role;
 *  - the entry list holds my publishing (with the reviewing + rejected badge), my
 *    connections, personal profile and enterprise profile;
 *  - the enterprise profile opens the editable page for the enterprise admin and the
 *    read-only page for ordinary members;
 *  - the data is refreshed on every onShow, so a certification that was approved in the
 *    meantime is visible immediately;
 *  - the pending count of my publishing is written into the tab bar badge;
 *  - the guest state (login failed) shows a hint and a retry button.
 *
 * The demo scenario is selected with the page query parameter, e.g.
 *   pages/mine/index?scenario=unverified
 *   pages/mine/index?scenario=pending
 *   pages/mine/index?scenario=verified_admin
 *   pages/mine/index?scenario=verified_member
 *   pages/mine/index?scenario=guest
 */
import { MineController } from '../../controller/mine-controller';
import { normalizeScenario } from '../../services/mine';
import { sessionStore } from '../../store/session';
import type { EnterpriseCardProps, MineEntry } from '../../utils/mine-view';
import { emptyEnterpriseCard } from '../../utils/mine-view';
import { ROUTES } from '../../utils/routes';

interface MinePageData {
  /** True while the first load is running. */
  loading: boolean;
  /** True when the member is not logged in. */
  guest: boolean;
  /** Hint shown in the guest state. */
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
  /** Props of the enterprise-card component (compact size, enterprise, role). */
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
  /** Badge text currently written into the tab bar. */
  tabBarBadgeText: string;
}

Page<MinePageData, WechatMiniprogram.Page.CustomOption>({
  data: {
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
  },

  onLoad(query: Record<string, string | undefined>) {
    const scenario = normalizeScenario(query && query.scenario);
    sessionStore.setScenario(scenario);
    (this as unknown as { controller: MineController }).controller = new MineController({
      apply: (data) => {
        this.setData(data as unknown as MinePageData);
      },
    });
  },

  /**
   * Refresh on every onShow: the certification state and the pending counts may have
   * changed while the page was in the background (AC2).
   */
  onShow() {
    const controller = (this as unknown as { controller: MineController }).controller;
    if (controller) {
      void controller.refresh();
    }
  },

  /** Retry button of the guest state. */
  onRetry() {
    const controller = (this as unknown as { controller: MineController }).controller;
    if (controller) {
      void controller.refresh();
    }
  },

  /** "Go certify" button: jump to the certification page. */
  onCertify() {
    wx.navigateTo({ url: ROUTES.auth });
  },

  /**
   * enterprise-card tap handler: open the enterprise profile page with the role
   * specific mode (editable for the admin, read-only for ordinary members).
   */
  onEnterpriseTap() {
    const entry = this.data.entries.find((item) => item.key === 'enterprise');
    if (entry) {
      wx.navigateTo({ url: entry.route });
    }
  },

  /** Entry list tap handler. */
  onEntryTap(event: WechatMiniprogram.BaseEvent) {
    const key = event.currentTarget.dataset.key as MineEntry['key'] | undefined;
    if (!key) {
      return;
    }
    const entry = this.data.entries.find((item) => item.key === key);
    if (!entry) {
      return;
    }
    wx.navigateTo({ url: entry.route });
  },
});

