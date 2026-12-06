const api = require('../../data/api.js');

Page({
  data: {
    user: {},
    appliedNum: 0,
    favNum: 0,
    joinedNum: 0,
    completeness: 72,
    authStatus: 'none',
    authDesc: '未认证 · 完成认证后才能投递岗位',
    isCompany: false,
    error: '',
    menus: [
      { key: 'resume', label: '我的简历', desc: '教育经历 · 实习 · 项目 · 技能' },
      { key: 'progress', label: '投递进展', desc: '已投递 · 已查看 · 邀面试' },
      { key: 'privacy', label: '隐私与授权', desc: '谁看过我的简历 · 撤回授权' }
    ]
  },

  onShow() {
    const app = getApp();
    const joined = wx.getStorageSync('joined') || [];
    this.setData({
      user: app.globalData.user,
      completeness: app.globalData.user.completeness,
      appliedNum: app.globalData.applied.length,
      favNum: app.globalData.favorites.length,
      joinedNum: joined.length
    });
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 });
    }
    this.loadAuth();
    this.loadApps();
  },

  loadApps() {
    const self = this;
    api.myApplications(0).then(function (r) {
      if (!r || !r.ok) {
        self.setData({ error: '投递数据加载失败' });
        return;
      }
      if (r.summary) self.setData({ appliedNum: r.summary.total });
    }).catch(function () {
      self.setData({ error: '投递数据加载失败' });
    });
  },

  loadAuth() {
    const self = this;
    api.getMe().then(function (u) {
      if (!u) return;
      const map = {
        none: '未认证 · 完成认证后才能投递岗位',
        pending: '审核中 · 通常 1 个工作日内完成',
        passed: '已通过 · 可正常投递岗位',
        rejected: '未通过 · 请重新提交'
      };
      self.setData({ authStatus: u.authStatus, authDesc: map[u.authStatus] || map.none });
      if (u.role === 'company' && u.companyId) self.setData({ isCompany: true });
    }).catch(function () {
      // 认证状态读不到时不能假装已认证，只保留本地兜底文案
      self.setData({ error: '认证状态加载失败' });
    });
  },

  retryLoad() {
    this.setData({ error: '' });
    this.loadAuth();
    this.loadApps();
  },

  goAuth() {
    wx.navigateTo({ url: '/pages/auth/auth' });
  },

  goBiz() {
    wx.navigateTo({ url: this.data.isCompany ? '/pages/biz/biz' : '/pages/claim/claim' });
  },

  onMenu(e) {
    const key = e.currentTarget.dataset.key;
    if (key === 'resume') {
      wx.showToast({ title: '简历编辑页（待开发）', icon: 'none' });
      return;
    }
    if (key === 'progress') {
      wx.navigateTo({ url: '/pages/applications/applications' });
      return;
    }
    if (key === 'privacy') {
      wx.showModal({
        title: '隐私与授权',
        content: '投递后企业可见：姓名、学院、专业、届别、简历内容。手机号仅在企业发起面试邀约后可见。你可随时撤回授权。',
        showCancel: false,
        confirmText: '知道了'
      });
      return;
    }
    wx.showToast({ title: '功能待接入后端', icon: 'none' });
  },

  showMetric() {
    wx.showModal({
      title: '数据口径说明',
      content: '认证求职者：完成学号认证且简历完整度≥60% 的华农在校生。\n本周在找工作：近 30 天内投递≥1 次或有≥3 次有效浏览，且求职状态为「在找」。\n有效浏览：停留≥3 秒且滚动≥30%，同一人对同一岗位 30 分钟内去重。',
      showCancel: false,
      confirmText: '明白了'
    });
  },

  completeResume() {
    wx.showToast({ title: '待补：实习经历 + 求职意向', icon: 'none' });
  }
});
