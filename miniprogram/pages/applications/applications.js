const api = require('../../data/api.js');

const STATUS_TEXT = {
  submitted: '待查看',
  viewed: '已查看',
  interview: '邀面试',
  rejected: '不合适',
  hired: '已录用'
};

function fmt(v) {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  return (d.getMonth() + 1) + '-' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
}

Page({
  data: {
    tab: 0,
    tabs: ['全部', '待查看', '已查看', '邀面试', '已结束'],
    all: [],
    list: [],
    summary: { total: 0, submitted: 0, viewed: 0, interview: 0, rejected: 0, hired: 0 },
    loading: true,
    error: '',
    swipeActions: [
      { key: 'job', text: '查看岗位', type: 'primary' }
    ]
  },

  onShow() {
    this.load();
  },

  load() {
    const self = this;
    this.setData({ loading: true, error: '' });
    api.myApplications(0).then(function (r) {
      if (!r || !r.ok) {
        self.setData({ loading: false, error: '加载失败' });
        return;
      }
      const all = (r.data || []).map(function (a) {
        return {
          id: a.id,
          jobId: a.jobId,
          companyName: a.companyName || '企业',
          jobTitle: a.jobTitle || '岗位',
          status: a.status,
          statusText: STATUS_TEXT[a.status] || a.status,
          time: fmt(a.createdAt),
          step: a.status === 'interview' || a.status === 'hired' ? 3 : (a.status === 'viewed' ? 2 : 1),
          ended: a.status === 'rejected' || a.status === 'hired'
        };
      });
      self.setData({ all: all, summary: r.summary || self.data.summary, loading: false });
      self.applyTab();
    }).catch(function () {
      self.setData({
        loading: false,
        error: '未配置云开发环境，投递进展需连接云数据库'
      });
    });
  },

  switchTab(e) {
    this.setData({ tab: Number(e.currentTarget.dataset.i) }, this.applyTab);
  },

  applyTab() {
    const t = this.data.tab;
    const all = this.data.all;
    let list = all;
    if (t === 1) list = all.filter(function (x) { return x.status === 'submitted'; });
    if (t === 2) list = all.filter(function (x) { return x.status === 'viewed'; });
    if (t === 3) list = all.filter(function (x) { return x.status === 'interview'; });
    if (t === 4) list = all.filter(function (x) { return x.ended; });
    this.setData({ list: list });
  },

  goJob(e) {
    wx.navigateTo({ url: '/pages/job/job?id=' + e.currentTarget.dataset.id });
  },

  // 左滑操作：查看岗位
  onSwipe(e) {
    const jobId = e.currentTarget.dataset.job;
    if (jobId) wx.navigateTo({ url: '/pages/job/job?id=' + jobId });
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
