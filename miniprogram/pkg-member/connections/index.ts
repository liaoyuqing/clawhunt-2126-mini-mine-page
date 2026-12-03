/**
 * 我的对接
 *
 * Business connection list page. The list data belongs to the my connections ticket; this page only shows the counter that the My tab page passes on.
 */
import { mineTransport } from '../../services/mine';
import { sessionStore } from '../../store/session';

Page({
  data: {
    title: '我的对接',
    lines: [] as string[],
  },

  async onLoad() {
    const profile = await mineTransport.fetchProfile(sessionStore.getScenario());
    const summary = await mineTransport.fetchSummary(sessionStore.getScenario());
    this.setData({
      lines: [
        '会员：' + (profile ? profile.nickname : '未登录'),
        '认证状态：' + (profile ? profile.certificationStatus : '未登录'),
        '企业：' + (profile && profile.enterprise ? profile.enterprise.name : '未绑定'),
        '待处理发布：' + summary.pendingPublishCount,
        '已驳回发布：' + summary.rejectedPublishCount,
        '对接数：' + summary.connectionCount,
      ],
    });
  },
});

