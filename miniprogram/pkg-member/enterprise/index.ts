/**
 * Enterprise profile page.
 *
 * The enterprise admin enters the editable page, ordinary members the read-only page.
 * The editing form itself belongs to the enterprise profile ticket; this page shows the
 * loaded enterprise and which mode it was opened in.
 */
import { mineTransport } from '../../services/mine';
import { sessionStore } from '../../store/session';
import type { EnterpriseMode } from '../../utils/routes';

Page({
  data: {
    title: '企业资料',
    mode: 'readonly' as EnterpriseMode,
    modeLabel: '',
    enterpriseName: '',
    enterpriseIndustry: '',
    enterpriseMemberLevel: '',
    enterpriseRoleLabel: '',
  },

  async onLoad(query: Record<string, string | undefined>) {
    const mode: EnterpriseMode = query && query.mode === 'edit' ? 'edit' : 'readonly';
    const profile = await mineTransport.fetchProfile(sessionStore.getScenario());
    const enterprise = profile ? profile.enterprise : undefined;
    this.setData({
      mode,
      modeLabel: mode === 'edit' ? '可编辑' : '只读',
      enterpriseName: enterprise ? enterprise.name : '',
      enterpriseIndustry: enterprise ? enterprise.industry : '',
      enterpriseMemberLevel: enterprise ? enterprise.memberLevel : '',
      enterpriseRoleLabel: enterprise ? (enterprise.role === 'admin' ? '企业管理员' : '成员') : '',
    });
  },
});

