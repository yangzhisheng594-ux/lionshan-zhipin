const db = require('../../data/mock.js');

Page({
  data: {
    tab: 0,
    tabs: ['全部场次', '双选会', '宣讲会'],
    list: [],
    joined: [],
    headStats: { count: 0, companies: 0, joined: 0 }
  },

  onLoad() {
    const joined = wx.getStorageSync('joined') || [];
    this.all = db.events;
    // 页头三数字：场次数 / 到校企业 / 已报名，全部由真实场次聚合
    const companies = this.all.reduce(function (s, e) { return s + (e.companies || 0); }, 0);
    const joinedSum = this.all.reduce(function (s, e) { return s + (e.joined || 0); }, 0);
    this.setData({
      joined: joined,
      list: this.all,
      headStats: { count: this.all.length, companies: companies, joined: joinedSum }
    });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
  },

  switchTab(e) {
    const tab = Number(e.currentTarget.dataset.i);
    const all = this.all;
    let list = all;
    if (tab === 1) list = all.filter(function (x) { return x.type === '双选会'; });
    if (tab === 2) list = all.filter(function (x) { return x.type === '宣讲会'; });
    this.setData({ tab: tab, list: list });
  },

  onJoin(e) {
    const id = e.currentTarget.dataset.id;
    const joined = this.data.joined.slice();
    const i = joined.indexOf(id);
    if (i >= 0) {
      joined.splice(i, 1);
      wx.showToast({ title: '已取消报名', icon: 'none' });
    } else {
      joined.push(id);
      wx.showToast({ title: '报名成功，已加入日程', icon: 'none' });
    }
    wx.setStorageSync('joined', joined);
    this.setData({ joined: joined });
  }
});
