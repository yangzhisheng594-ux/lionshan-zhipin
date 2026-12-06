const api = require('../../data/api.js');

const STATUS_TEXT = {
  submitted: '待查看',
  viewed: '已查看',
  interview: '已邀面试',
  rejected: '不合适',
  hired: '已录用'
};

// 快照字段白名单：云函数写入的是 submitApply 时提交的 resume 对象
const SNAP_FIELDS = [
  ['name', '姓名'],
  ['college', '学院'],
  ['major', '专业'],
  ['degree', '学历'],
  ['gradYear', '届别'],
  ['phone', '手机号'],
  ['email', '邮箱'],
  ['intention', '求职意向'],
  ['education', '教育经历'],
  ['internship', '实习经历'],
  ['project', '项目经历'],
  ['skills', '技能标签'],
  ['completeness', '简历完整度']
];

function fmt(v) {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = ('0' + d.getHours()).slice(-2);
  const mm = ('0' + d.getMinutes()).slice(-2);
  return m + '-' + day + ' ' + hh + ':' + mm;
}

function statusClass(s) {
  if (s === 'interview' || s === 'hired') return 'st-on';
  if (s === 'rejected') return 'st-off';
  return '';
}

Page({
  data: {
    applyId: '',
    loading: true,
    error: '',
    marking: false,
    cand: null,
    time: '',
    statusText: '',
    statusKey: '',
    snap: []
  },

  onLoad(query) {
    this.setData({ applyId: query.applyId || '' });
    this.load();
  },

  load() {
    const self = this;
    this.setData({ loading: true, error: '' });
    // 复用企业端候选人列表，不新增云函数：取回来在前端筛出这一条
    api.bizCandidates({ action: 'list' }).then(function (r) {
      if (!r || !r.ok) {
        self.setData({ loading: false, error: (r && r.msg) || '候选人加载失败' });
        return;
      }
      const one = (r.data || []).filter(function (a) { return a._id === self.data.applyId; })[0];
      if (!one) {
        self.setData({ loading: false, error: '找不到这条投递记录' });
        return;
      }
      self.render(one);
    }).catch(function () {
      self.setData({ loading: false, error: '未配置云开发环境，候选人详情需连接云数据库' });
    });
  },

  render(one) {
    const snapshot = one.resumeSnapshot || {};
    const snap = [];
    SNAP_FIELDS.forEach(function (pair) {
      const key = pair[0];
      const v = snapshot[key];
      if (v === undefined || v === null || v === '') return;
      if (typeof v === 'object') return; // 复杂结构不在列表里硬塞
      let text = String(v);
      if (key === 'completeness') text = text + '%';
      snap.push({ label: pair[1], value: text });
    });

    this.setData({
      loading: false,
      error: '',
      cand: one,
      time: fmt(one.createdAt),
      statusText: STATUS_TEXT[one.status] || one.status || '待查看',
      statusKey: statusClass(one.status),
      snap: snap
    });
  },

  mark(e) {
    if (this.data.marking) return;
    const status = e.currentTarget.dataset.s;
    const self = this;
    this.setData({ marking: true });
    api.bizCandidates({ action: 'mark', applyId: this.data.applyId, status: status }).then(function (r) {
      self.setData({ marking: false });
      if (r && r.ok) {
        wx.showToast({ title: '已更新', icon: 'none' });
        self.load();
      } else {
        wx.showToast({ title: (r && r.msg) || '操作失败', icon: 'none' });
      }
    }).catch(function () {
      self.setData({ marking: false });
      wx.showToast({ title: '未连接云环境', icon: 'none' });
    });
  },

  retry() {
    this.load();
  }
});
