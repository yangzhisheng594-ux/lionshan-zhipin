const db = require('../../data/mock.js');
const api = require('../../data/api.js');

const MSG = {
  viewed: { title: '查看了你的简历', desc: '对方已看过你的投递', icon: '览' },
  interview: { title: '邀请你面试', desc: '请在小程序里等待具体时间通知', icon: '面' },
  rejected: { title: '这次不太合适', desc: '别灰心，还有别的岗位在看', icon: '否' },
  hired: { title: '发来录用意向', desc: '尽快与企业确认后续流程', icon: '录' }
};

function rel(v) {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  if (diff < 3600000) return Math.max(1, Math.round(diff / 60000)) + ' 分钟前';
  if (diff < 86400000) return Math.round(diff / 3600000) + ' 小时前';
  return Math.round(diff / 86400000) + ' 天前';
}

Page({
  data: {
    tab: 0,
    tabs: ['全部', '投递进展', '系统通知'],
    list: [],
    loading: true
  },

  onShow() {
    this.load();
  },

  load() {
    const self = this;
    // 系统通知：一期仍取本地公告，二期改为 notifications 集合
    const notices = db.messages.filter(function (m) { return m.type === 'notice'; }).map(function (m) {
      return {
        id: m.id,
        type: 'notice',
        icon: '通',
        title: m.title,
        desc: m.desc,
        time: m.time,
        unread: false,
        jobId: ''
      };
    });

    api.myApplications(0).then(function (r) {
      const apps = (r && r.ok && r.data) ? r.data : [];
      const flows = [];
      apps.forEach(function (a) {
        const conf = MSG[a.status];
        if (!conf) return; // submitted 不产生消息
        const t = a.status === 'interview' ? a.interviewAt : (a.status === 'viewed' ? a.viewedAt : a.createdAt);
        flows.push({
          id: a.id,
          type: 'progress',
          icon: conf.icon,
          title: (a.companyName || '企业') + ' ' + conf.title,
          desc: (a.jobTitle || '岗位') + ' · ' + conf.desc,
          time: rel(t),
          unread: (Date.now() - new Date(t || 0).getTime()) < 86400000,
          jobId: a.jobId
        });
      });
      self.all = flows.concat(notices);
      self.setData({ loading: false });
      self.applyTab();
    }).catch(function () {
      self.all = notices;
      self.setData({ loading: false });
      self.applyTab();
    });
  },

  switchTab(e) {
    this.setData({ tab: Number(e.currentTarget.dataset.i) }, this.applyTab);
  },

  applyTab() {
    const t = this.data.tab;
    const all = this.all || [];
    let list = all;
    if (t === 1) list = all.filter(function (x) { return x.type === 'progress'; });
    if (t === 2) list = all.filter(function (x) { return x.type === 'notice'; });
    this.setData({ list: list });
  },

  onTapItem(e) {
    const jobId = e.currentTarget.dataset.job;
    const type = e.currentTarget.dataset.type;
    if (type === 'progress' && jobId) {
      wx.navigateTo({ url: '/pages/job/job?id=' + jobId });
      return;
    }
    wx.switchTab({ url: '/pages/events/events' });
  }
});
