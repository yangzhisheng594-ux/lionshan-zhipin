const db = require('../../data/mock.js');
const brand = require('../../utils/brand.js');

Page({
  data: {
    iv: null,
    company: null,
    jobs: [],
    booked: false,
    ic: brand.IC
  },

  onLoad(query) {
    const id = query.id || 'i1';
    const iv = db.interviewers.filter(function (i) { return i.id === id; })[0];
    if (!iv) {
      wx.showToast({ title: '面试官不存在', icon: 'none' });
      return;
    }
    const company = db.companies.filter(function (c) { return c.id === iv.companyId; })[0];
    const jobs = db.jobs.filter(function (j) { return iv.jobs.indexOf(j.id) >= 0; })
      .map(function (j) {
        return Object.assign({}, j, {
          salaryMain: String(j.salary || '').split('·')[0].trim(),
          stats: j.stats || { expo: 0, view: 0, apply: 0 }
        });
      });
    company.logoIcon = brand.companyIcon(company.industry);
    this.setData({ iv: iv, company: company, jobs: jobs });
  },

  goJob(e) {
    wx.navigateTo({ url: '/pages/job/job?id=' + e.currentTarget.dataset.id });
  },

  goCompany() {
    wx.navigateTo({ url: '/pages/company/company?id=' + this.data.company.id });
  },

  // 预约必须写库；云端未接通时如实告知失败，不做假成功
  onBook() {
    const api = require('../../data/api.js');
    const self = this;
    api.call('bookInterview', { interviewerId: this.data.iv.id }).then(function () {
      self.setData({ booked: true });
      wx.showToast({ title: '✓ 已预约，企业会联系你', icon: 'none' });
    }).catch(function () {
      wx.showToast({ title: '! 服务未连接，预约未提交', icon: 'none' });
    });
  }
});
