const db = require('../../data/mock.js');
const api = require('../../data/api.js');
const brand = require('../../utils/brand.js');

Page({
  data: {
    job: null,
    company: null,
    interviewers: [],
    event: null,
    salaryMain: '',
    salaryTail: '',
    applied: false,
    favorited: false,
    showAuth: false,
    ic: brand.IC
  },

  onLoad(query) {
    const id = query.id || 'j1';
    const local = db.jobs.filter(function (j) { return j.id === id; })[0];
    const app = getApp();

    if (local) {
      this.render(local, app);
      return;
    }

    // 云端岗位（企业发布的新岗）：取回来后再渲染
    const self = this;
    api.getJob(id).then(function (remote) {
      if (!remote) return wx.showToast({ title: '岗位不存在', icon: 'none' });
      self.render(remote, app);
    }).catch(function () {
      wx.showToast({ title: '岗位不存在', icon: 'none' });
    });
  },

  render(job, app) {
    const company = db.companies.filter(function (c) { return c.id === job.companyId; })[0] || {
      id: job.companyId,
      name: job.companyName || '',
      short: job.companyShort || '',
      verified: !!job.companyVerified
    };
    company.logoIcon = brand.companyIcon(company.industry);
    const ivs = db.interviewers.filter(function (i) { return i.jobs.indexOf(job.id) >= 0; });
    // 薪资拆两段：区间 36/700，附加说明（·14薪）降到 24，避免和 48 标题抢锚点
    const sp = String(job.salary || '').split('·');
    const salaryMain = (sp[0] || '').trim();
    const salaryTail = sp.length > 1 ? '· ' + sp.slice(1).join('·').trim() : '';

    this.setData({
      job: Object.assign({}, job, {
        // 缺失统计时按 0 处理，页面侧 <5 一律显示「暂无数据」
        stats: job.stats || { expo: 0, view: 0, apply: 0 }
      }),
      company: company,
      interviewers: ivs,
      event: db.events[0],
      salaryMain: salaryMain,
      salaryTail: salaryTail,
      applied: app.globalData.applied.indexOf(job.id) >= 0,
      favorited: app.globalData.favorites.indexOf(job.id) >= 0
    });
  },

  goCompany() {
    wx.navigateTo({ url: '/pages/company/company?id=' + this.data.company.id });
  },

  goInterviewer(e) {
    wx.navigateTo({ url: '/pages/interviewer/interviewer?id=' + e.currentTarget.dataset.id });
  },

  goEvents() {
    wx.switchTab({ url: '/pages/events/events' });
  },

  toggleFav() {
    const app = getApp();
    const on = app.toggleFavorite(this.data.job.id);
    this.setData({ favorited: on });
    wx.showToast({ title: on ? '已收藏' : '已取消收藏', icon: 'none' });
  },

  onApply() {
    if (this.data.applied) {
      wx.showToast({ title: '已投递，等待企业查看', icon: 'none' });
      return;
    }
    // 投递前必须显式告知企业可见字段（合规底线）
    this.setData({ showAuth: true });
  },

  closeAuth() {
    this.setData({ showAuth: false });
  },

  confirmApply() {
    const app = getApp();
    const self = this;
    const jobId = this.data.job.id;

    api.apply(jobId, {
      name: app.globalData.user.name,
      completeness: app.globalData.user.completeness
    }).then(function (r) {
      self.setData({ showAuth: false });
      if (r && r.ok) {
        app.addApply(jobId);
        self.setData({ applied: true });
        wx.showToast({ title: r.code === 'DUP' ? '你已经投过这个岗位' : '投递成功', icon: r.code === 'DUP' ? 'none' : 'success' });
        return;
      }
      if (r && r.code === 'NOT_AUTHED') {
        wx.showModal({
          title: '还没完成学籍认证',
          content: '完成学籍认证后才能投递岗位，约 1 分钟。',
          confirmText: '去认证',
          success(res) {
            if (res.confirm) wx.navigateTo({ url: '/pages/auth/auth' });
          }
        });
        return;
      }
      wx.showToast({ title: (r && r.msg) || '投递失败', icon: 'none' });
    }).catch(function () {
      // 失败就是失败：不写本地投递记录、不弹「演示成功」，避免学生以为投上了
      self.setData({ showAuth: false });
      // 未接云环境与真实网络失败都会走到这里，文案不指向「你的网络抖动」
      wx.showToast({ title: '服务未连接，请稍后再试', icon: 'none' });
    });
  },

  noop() {},

  onShareAppMessage() {
    return {
      title: this.data.job.title + ' · ' + this.data.company.name,
      path: '/pages/job/job?id=' + this.data.job.id
    };
  }
});
