const api = require('../../data/api.js');
const brand = require('../../utils/brand.js');

const ITEM_H = 208; // 排序模式下每张岗位卡的占位高度（rpx）

const JOB_STATUS = { online: '在招', offline: '已下架', pending: '待审核' };
const CAND_STATUS = {
  submitted: '待查看',
  viewed: '已查看',
  interview: '已邀面试',
  rejected: '不合适',
  hired: '已录用'
};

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

Page({
  data: {
    tab: 0,
    tabs: ['岗位', '候选人', '数据'],
    company: null,
    plan: '',
    quota: 0,
    jobs: [],
    cands: [],
    stats: null,
    loading: true,
    noCompany: false,
    error: '',
    statsError: '',
    candsError: '',
    ic: brand.IC,
    ITEM_H: ITEM_H,
    sorting: false,
    swipeActions: [
      { key: 'viewed', text: '已查看', type: 'default' },
      { key: 'interview', text: '邀面试', type: 'primary' }
    ]
  },

  onLoad() {
    this.loadJobs();
  },

  onShow() {
    if (this.data.tab === 1 && this.candsLoaded) this.loadCands();
    if (this.data.tab === 2) this.loadStats();
  },

  switchTab(e) {
    const tab = Number(e.currentTarget.dataset.i);
    this.setData({ tab: tab });
    if (tab === 1) this.loadCands();
    if (tab === 2) this.loadStats();
  },

  handleNoCompany(r) {
    if (r && r.code === 'NO_COMPANY') {
      this.setData({ noCompany: true, loading: false });
      return true;
    }
    return false;
  },

  loadJobs() {
    const self = this;
    this.setData({ loading: true, error: '' });
    api.bizJobs({ action: 'list' }).then(function (r) {
      if (self.handleNoCompany(r)) return;
      if (!r || !r.ok) {
        self.setData({ loading: false, error: (r && r.msg) || '加载失败' });
        return;
      }
      const jobs = (r.data || []).map(function (j) {
        return {
          id: j._id,
          title: j.title,
          salary: j.salary,
          city: j.city,
          degree: j.degree,
          status: j.status,
          statusText: JOB_STATUS[j.status] || j.status,
          online: j.status === 'online',
          applyCount: (j.stats && j.stats.apply) || 0,
          viewCount: (j.stats && j.stats.view) || 0,
          publishAt: j.publishAt || '',
          y: 0
        };
      });
      // 应用本地保存的展示顺序（云端 sort 字段未接通时的兜底）
      const saved = wx.getStorageSync('bizJobOrder') || [];
      if (saved.length) {
        jobs.sort(function (a, b) {
          const ia = saved.indexOf(a.id);
          const ib = saved.indexOf(b.id);
          return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
        });
      }
      jobs.forEach(function (j, i) { j.y = i * ITEM_H; });
      self.setData({
        jobs: jobs,
        quota: r.quota || 0,
        plan: r.plan || '',
        company: { name: r.companyName || '' },
        loading: false
      });
    }).catch(function () {
      self.setData({ loading: false, error: '未配置云开发环境，企业端需先填 config.js 的环境 ID' });
    });
  },

  loadCands() {
    const self = this;
    this.candsLoaded = true;
    this.setData({ candsError: '' });
    api.bizCandidates({ action: 'list' }).then(function (r) {
      if (self.handleNoCompany(r)) return;
      if (!r || !r.ok) {
        self.setData({ candsError: (r && r.msg) || '候选人加载失败' });
        return;
      }
      const list = (r.data || []).map(function (a) {
        return {
          id: a._id,
          name: a.studentName || '同学',
          college: a.college || '',
          major: a.major || '',
          gradYear: a.gradYear || '',
          jobTitle: a.jobTitle || '',
          status: a.status,
          statusText: CAND_STATUS[a.status] || a.status,
          time: fmt(a.createdAt)
        };
      });
      self.setData({ cands: list });
    }).catch(function () {
      self.setData({ candsError: '未配置云开发环境，候选人需连接云数据库' });
    });
  },

  loadStats() {
    const self = this;
    this.setData({ statsError: '' });
    api.bizStats().then(function (r) {
      if (self.handleNoCompany(r)) return;
      if (!r || !r.ok) {
        self.setData({ statsError: (r && r.msg) || '数据加载失败' });
        return;
      }
      self.setData({ stats: r.stats, company: r.company || self.data.company });
    }).catch(function () {
      self.setData({ statsError: '未配置云开发环境，数据看板需连接云数据库' });
    });
  },

  goCandidate(e) {
    wx.navigateTo({ url: '/pages/candidate/candidate?applyId=' + e.currentTarget.dataset.id });
  },

  onToggle(e) {
    const id = e.currentTarget.dataset.id;
    const next = e.currentTarget.dataset.online ? 'offline' : 'online';
    const self = this;
    api.bizJobs({ action: 'toggle', jobId: id, status: next }).then(function (r) {
      if (r && r.ok) {
        wx.showToast({ title: next === 'online' ? '已上架' : '已下架', icon: 'none' });
        self.loadJobs();
      } else {
        wx.showToast({ title: (r && r.msg) || '操作失败', icon: 'none' });
      }
    }).catch(function () {
      wx.showToast({ title: '未连接云环境', icon: 'none' });
    });
  },

  onNew() {
    wx.navigateTo({ url: '/pages/job-edit/job-edit' });
  },

  onEdit(e) {
    wx.navigateTo({ url: '/pages/job-edit/job-edit?id=' + e.currentTarget.dataset.id });
  },

  onMark(e) {
    const id = e.currentTarget.dataset.id;
    const self = this;
    wx.showActionSheet({
      itemList: ['标记已查看', '邀面试', '不合适', '已录用'],
      success(res) {
        const map = ['viewed', 'interview', 'rejected', 'hired'];
        const status = map[res.tapIndex];
        api.bizCandidates({ action: 'mark', applyId: id, status: status }).then(function (r) {
          if (r && r.ok) {
            wx.showToast({ title: '已更新', icon: 'none' });
            self.loadCands();
          } else {
            wx.showToast({ title: (r && r.msg) || '操作失败', icon: 'none' });
          }
        }).catch(function () {
          wx.showToast({ title: '! 网络异常，标记未生效', icon: 'none' });
        });
      }
    });
  },

  goClaim() {
    wx.navigateTo({ url: '/pages/claim/claim' });
  },

  // ---------- 拖拽排序（movable-view，交互模型参考 SortableJS） ----------
  toggleSort() {
    const sorting = !this.data.sorting;
    const jobs = this.data.jobs.map(function (j, i) {
      return Object.assign({}, j, { y: i * ITEM_H });
    });
    this.setData({ sorting: sorting, jobs: jobs });
  },

  onDrag(e) {
    if (!this.data.sorting) return;
    this._drag = { i: Number(e.currentTarget.dataset.i), y: e.detail.y };
  },

  onDragEnd() {
    if (!this.data.sorting || !this._drag) return;
    const from = this._drag.i;
    const jobs = this.data.jobs.slice();
    const max = jobs.length - 1;
    let to = Math.round(this._drag.y / ITEM_H);
    to = Math.max(0, Math.min(max, to));
    this._drag = null;
    if (to === from) {
      // 落点没变也要把 y 归位，否则卡片会停在拖动位置
      jobs.forEach(function (j, i) { j.y = i * ITEM_H; });
      this.setData({ jobs: jobs });
      return;
    }
    const moved = jobs.splice(from, 1)[0];
    jobs.splice(to, 0, moved);
    jobs.forEach(function (j, i) { j.y = i * ITEM_H; });

    const ids = jobs.map(function (j) { return j.id; });
    wx.setStorageSync('bizJobOrder', ids);
    this.setData({ jobs: jobs });
    wx.showToast({ title: '✓ 顺序已保存', icon: 'none' });

    const self = this;
    api.bizJobs({ action: 'sort', ids: ids }).then(function (r) {
      if (!r || !r.ok) wx.showToast({ title: '云端顺序未同步，已存本地', icon: 'none' });
    }).catch(function () {
      self.setData({});
    });
  },

  // ---------- 左滑快捷标记 ----------
  onSwipe(e) {
    const id = e.currentTarget.dataset.id;
    const status = e.detail.key;
    const self = this;
    api.bizCandidates({ action: 'mark', applyId: id, status: status }).then(function (r) {
      if (r && r.ok) {
        wx.showToast({ title: '✓ 已更新', icon: 'none' });
        self.loadCands();
      } else {
        wx.showToast({ title: '! ' + ((r && r.msg) || '操作失败'), icon: 'none' });
      }
    }).catch(function () {
      wx.showToast({ title: '! 服务未连接，标记未生效', icon: 'none' });
    });
  },

  goUpgrade() {
    wx.showModal({
      title: '升级',
      content: '免费季支持无限发布。第二个校招季起免费版限 2 个在招岗位，升级方式：加管理员微信转账后由后台开通。',
      showCancel: false,
      confirmText: '知道了'
    });
  }
});
