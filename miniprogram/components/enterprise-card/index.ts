/**
 * enterprise-card: 本企业卡片（组件桩）。
 *
 * 对外契约（与正式 enterprise-card 组件保持一致，接正式组件时页面无需改造）：
 *   - enterprise: { name, industry, memberLevel, logoText? }  企业名、行业、会员等级
 *   - role:       '企业管理员' | '成员'（也接受 'admin' / 'member' 角色码）
 *   - size:       'compact' | 'medium'，compact 为紧凑尺寸（更小的内边距与字号）
 *   - 事件:       bind:click，点击卡片时触发，detail 为 { name, role }
 *
 * 组件内部自带背景、圆角与外边距（styleIsolation: isolated），页面不需要再包 .card。
 */
interface EnterpriseCardEnterprise {
  name?: string;
  industry?: string;
  memberLevel?: string;
  logoText?: string;
}

interface EnterpriseCardDetail {
  name: string;
  role: string;
}

Component({
  options: {
    multipleSlots: false,
    styleIsolation: 'isolated',
  },
  properties: {
    /** 企业信息：name / industry / memberLevel / logoText。 */
    enterprise: {
      type: Object,
      value: {},
    },
    /** 企业角色：企业管理员 / 成员（也接受 admin / member）。 */
    role: {
      type: String,
      value: '',
    },
    /** 卡片尺寸：compact（紧凑）/ medium（默认）。 */
    size: {
      type: String,
      value: 'medium',
    },
  },
  methods: {
    onTap() {
      const enterprise = (this.data.enterprise || {}) as EnterpriseCardEnterprise;
      const detail: EnterpriseCardDetail = {
        name: enterprise.name || '',
        role: this.data.role || '',
      };
      this.triggerEvent('click', detail);
    },
  },
});
