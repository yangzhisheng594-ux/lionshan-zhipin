const db = require('../../data/mock.js');
const brand = require('../../utils/brand.js');

Page({
  data: {
    company: null,
    ivs: [],
    jobs: [],
    ic: brand.IC
  },

  onLoad(query) {
    const id = query.id || 'c1';
    const company = db.companies.filter(function (c) { return c.id === id; })[0];
    if (!company) {
      wx.showToast({ title: '企业不存在', icon: 'none' });
      return;
    }
    company.logoIcon = brand.companyIcon(company.industry);
    this.setData({
      company: company,
      ivs: db.interviewers.filter(function (i) { return i.companyId === id; }),
      jobs: db.jobs.filter(function (j) { return j.companyId === id; })
        .map(function (j) {
          return Object.assign({}, j, {
            salaryMain: String(j.salary || '').split('·')[0].trim(),
            stats: j.stats || { expo: 0, view: 0, apply: 0 }
          });
        })
    });
  },

  goJob(e) {
    wx.navigateTo({ url: '/pages/job/job?id=' + e.currentTarget.dataset.id });
  },

  goInterviewer(e) {
    wx.navigateTo({ url: '/pages/interviewer/interviewer?id=' + e.currentTarget.dataset.id });
  }
});
