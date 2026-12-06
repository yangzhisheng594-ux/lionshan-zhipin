const db = require('../../data/mock.js');
const api = require('../../data/api.js');
const icons = require('../../utils/icons.js');

// 企业行业 → Lucide 图标（ISC）。真实企业 logo 受商标法保护，未获授权前用行业图标 + 品牌色砖
const INDUSTRY_ICON = {
  '农牧食品': 'sprout',
  '食品': 'utensils',
  '生物医药': 'flask-conical',
  '种业': 'wheat',
  '农业': 'wheat'
};

function industryIcon(industry, color) {
  return icons.icon(INDUSTRY_ICON[industry] || 'building-2', color || '#FFFFFF', 2);
}

const IC = {
  search: icons.icon('search', '#646B78', 2),
  filter: icons.icon('sliders-horizontal', '#1D4E89', 2),
  chevron: icons.icon('chevron-right', '#A3A8B0', 2),
  calendar: icons.icon('calendar-days', '#C29A3C', 2),
  close: icons.icon('x', '#646B78', 2)
};

const CITY_OPTS = ['不限', '湖北武汉', '河南南阳', '广东云浮', '上海', '北京'];
const DEG_OPTS = ['不限', '本科', '硕士'];
// 招聘类型候选集；实际展示只保留「本批数据里真的有」的项，杜绝 0 结果死选项
const TYPE_ALL = ['校招正式', '暑期实习', '管培生', '日常实习'];

function uniqPush(arr, v) {
  if (v && arr.indexOf(v) < 0) arr.push(v);
}

// 薪资拆两段：数字 36/700，单位（K/万）降 24
function splitSalary(raw) {
  const s = String(raw || '').split('·')[0].trim();
  const m = s.match(/^(.*?)([Kk万])$/);
  if (m) return { num: m[1], unit: m[2].toUpperCase() };
  return { num: s, unit: '' };
}

Page({
  data: {
    stats: Object.assign({}, db.stats, { demo: true }),
    shown: { authed: 0, seeking: 0, jobs: 0 },
    ic: IC,
    keyword: '',
    list: [],
    total: 0,
    sheetOpen: false,
    cityOpts: CITY_OPTS,
    catOpts: ['不限'],
    typeOpts: ['不限'],
    degOpts: DEG_OPTS,
    chips: [{ val: '不限', label: '全部岗位' }],
    city: '不限',
    cat: '不限',
    deg: '不限',
    type: '不限',
    condText: '',
    banner: db.events[0],
    error: ''
  },

  onLoad() {
    this.allJobs = this.decorate(db.jobs);
    this.rebuildOpts();
    this.applyFilter();
    this.countUp(this.data.stats);
    this.loadRemote();
  },

  // 数字滚动：320ms 内从 0 滚到目标值（requestAnimationFrame 驱动）
  countUp(stats) {
    const keys = ['authed', 'seeking', 'jobs'];
    const from = { authed: 0, seeking: 0, jobs: 0 };
    const to = {};
    keys.forEach(function (k) { to[k] = Number(stats[k] || 0); });
    const self = this;
    const start = Date.now();
    const DUR = 320;
    const raf = (typeof wx !== 'undefined' && wx.requestAnimationFrame) ? wx.requestAnimationFrame : function (fn) { return setTimeout(fn, 16); };
    const caf = (typeof wx !== 'undefined' && wx.cancelAnimationFrame) ? wx.cancelAnimationFrame : clearTimeout;
    if (this._raf) caf(this._raf);
    function step() {
      const t = Math.min(1, (Date.now() - start) / DUR);
      const e = 1 - Math.pow(1 - t, 3);
      const shown = {};
      keys.forEach(function (k) {
        shown[k] = Math.round(from[k] + (to[k] - from[k]) * e);
      });
      self.setData({ shown: shown });
      if (t < 1) self._raf = raf(step);
    }
    step();
  },

  loadRemote() {
    const self = this;
    this.setData({ error: '' });
    Promise.all([api.getJobs(), api.getStats()]).then(function (r) {
      self.allJobs = self.decorate(r[0]);
      self.setData({ stats: r[1] }, function () {
        self.countUp(r[1]);
        self.rebuildOpts();
        self.applyFilter();
      });
    }).catch(function () {
      // 回落 mock 已由 api 层完成，这里只告诉用户「不是最新」
      self.setData({ error: '数据同步失败' });
    });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
  },

  rebuildOpts() {
    const catOpts = ['不限'];
    const typeOpts = ['不限'];
    const self = this;
    this.allJobs.forEach(function (j) { uniqPush(catOpts, j.category); });
    TYPE_ALL.forEach(function (t) {
      if (self.allJobs.some(function (j) { return j.type === t; })) uniqPush(typeOpts, t);
    });
    const chips = [{ val: '不限', label: '全部岗位' }].concat(
      typeOpts.filter(function (t) { return t !== '不限'; })
        .map(function (t) { return { val: t, label: t }; })
    );
    const patch = { catOpts: catOpts, typeOpts: typeOpts, chips: chips };
    if (catOpts.indexOf(this.data.cat) < 0) patch.cat = '不限';
    if (typeOpts.indexOf(this.data.type) < 0) patch.type = '不限';
    this.setData(patch);
  },

  decorate(jobs) {
    return jobs.map(function (j) {
      const c = db.companies.filter(function (x) { return x.id === j.companyId; })[0] || {};
      const ivs = db.interviewers.filter(function (i) { return i.jobs.indexOf(j.id) >= 0; });
      const sal = splitSalary(j.salary);
      return {
        id: j.id,
        title: j.title,
        salaryNum: sal.num,
        salaryUnit: sal.unit,
        city: j.city,
        degree: j.degree,
        gradYear: j.gradYear,
        type: j.type,
        category: j.category,
        hot: j.hot,
        applyCount: (j.stats && j.stats.apply) || 0,
        companyName: j.companyName || c.name || '',
        companyShort: j.companyShort || c.short || '',
        logoIcon: industryIcon(c.industry),
        verified: j.companyVerified === undefined ? !!c.verified : j.companyVerified,
        ivCount: ivs.length
      };
    });
  },

  applyFilter() {
    const d = this.data;
    const kw = d.keyword.trim();
    const list = this.allJobs.filter(function (j) {
      if (d.city !== '不限' && j.city !== d.city) return false;
      if (d.cat !== '不限' && j.category !== d.cat) return false;
      if (d.deg !== '不限' && j.degree !== d.deg) return false;
      if (d.type !== '不限' && j.type !== d.type) return false;
      if (kw && j.title.indexOf(kw) < 0 && j.companyName.indexOf(kw) < 0 && j.category.indexOf(kw) < 0) return false;
      return true;
    });
    // B2 空态要回显条件，不另加 chip
    const cond = [];
    if (d.city !== '不限') cond.push(d.city);
    if (d.cat !== '不限') cond.push(d.cat);
    if (d.deg !== '不限') cond.push(d.deg);
    if (d.type !== '不限') cond.push(d.type);
    if (kw) cond.push('「' + kw + '」');
    this.setData({ list: list, total: list.length, condText: cond.join(' · ') || '未设置条件' });
  },

  onSearch(e) {
    const v = e.detail.value;
    this.setData({ keyword: v });
    if (this._timer) clearTimeout(this._timer);
    const self = this;
    this._timer = setTimeout(function () { self.applyFilter(); }, 160);
  },

  pickType(e) {
    const val = e.currentTarget.dataset.val;
    this.setData({ type: val }, this.applyFilter);
  },

  openSheet() { this.setData({ sheetOpen: true }); },
  closeSheet() { this.setData({ sheetOpen: false }); },

  pickOpt(e) {
    const key = e.currentTarget.dataset.key;
    const patch = {};
    patch[key] = e.currentTarget.dataset.val;
    this.setData(patch);
  },

  resetFilter() {
    this.setData({ city: '不限', cat: '不限', deg: '不限', type: '不限', keyword: '' });
  },

  clearFilter() {
    this.setData({ city: '不限', cat: '不限', deg: '不限', type: '不限', keyword: '' }, this.applyFilter);
  },

  confirmFilter() {
    this.setData({ sheetOpen: false }, this.applyFilter);
  },

  showMetric() {
    wx.showModal({
      title: '数据口径说明',
      content: '在校求职：完成学号认证的华农在校生。\n本周活跃：近 7 天有投递或 3 次以上有效浏览。\n在招岗位：本校企业当前在架的岗位数。\n数字不做任何放大，每日 06:00 更新。',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  goJob(e) {
    wx.navigateTo({ url: '/pages/job/job?id=' + e.currentTarget.dataset.id });
  },

  goBanner() {
    wx.switchTab({ url: '/pages/events/events' });
  },

  stopBubble() {}
});
