/**
 * Certification page (pkg-member/auth/index).
 *
 * The real certification submission API is not part of this ticket, so the page drives
 * the mock certification state:
 *   - "submit request" moves the member into the reviewing state;
 *   - "simulate approval" moves the member into the certified state;
 *   - "simulate rejection" moves the member into the rejected state.
 * Going back to the My page triggers its onShow refresh, which picks the new state up
 * (AC2).
 */
import {
  approveCertification,
  rejectCertification,
  submitCertification,
} from '../../services/certification';
import { mineTransport } from '../../services/mine';
import { sessionStore } from '../../store/session';
import type { CertificationStatus } from '../../types/mine';

interface AuthPageData {
  nickname: string;
  statusLabel: string;
  submitted: boolean;
}

function labelOf(status: CertificationStatus): string {
  if (status === 'verified') {
    return '已认证';
  }
  if (status === 'pending') {
    return '审核中';
  }
  if (status === 'rejected') {
    return '已驳回';
  }
  return '未认证';
}

Page<AuthPageData, WechatMiniprogram.Page.CustomOption>({
  data: {
    nickname: '',
    statusLabel: '',
    submitted: false,
  },

  onLoad() {
    this.refreshStatus();
  },

  /** Load the current certification status of the logged in member. */
  async refreshStatus() {
    const profile = await mineTransport.fetchProfile(sessionStore.getScenario());
    if (!profile) {
      return;
    }
    this.setData({ nickname: profile.nickname, statusLabel: labelOf(profile.certificationStatus) });
  },

  /** Submit a certification request (mock). */
  onSubmit() {
    const profile = submitCertification();
    if (!profile) {
      return;
    }
    this.setData({ statusLabel: '审核中', submitted: true });
    wx.showToast({ title: '已提交认证申请', icon: 'none' });
  },

  /** Mock the platform approval. */
  onApprove() {
    const profile = approveCertification();
    if (!profile) {
      return;
    }
    this.setData({ statusLabel: '已认证' });
    wx.showToast({ title: '模拟审核通过', icon: 'none' });
  },

  /** Mock the platform rejection. */
  onReject() {
    const profile = rejectCertification();
    if (!profile) {
      return;
    }
    this.setData({ statusLabel: '已驳回' });
    wx.showToast({ title: '模拟审核驳回', icon: 'none' });
  },

  /** Back to the My page; its onShow refresh picks the new state up. */
  onBack() {
    wx.navigateBack({ delta: 1 });
  },
});

