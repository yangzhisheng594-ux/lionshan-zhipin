const api = require('../../data/api.js');

const DEGREES = ['本科', '硕士', '博士', '不限'];
const GRADS = ['2028届', '2027届', '2026届', '不限'];
const CATS = ['生产/养殖', '研发/食品', '研发/生物', '研发/农业', '管培生', '运营', '供应链', '兽医/防疫', '职能/其他'];
const TYPES = ['校招正式', '暑期实习', '管培生', '日常实习'];
const CITIES = ['湖北武汉', '河南南阳', '广东云浮', '上海', '北京', '其他'];

Page({
  data: {
    isEdit: false,
    degrees: DEGREES,
    grads: GRADS,
    cats: CATS,
    types: TYPES,
    cities: CITIES,
    form: {
      title: '',
      salary: '',
      city: '湖北武汉',
      degree: '本科',
      gradYear: '2028届',
      category: '生产/养殖',
      type: '校招正式',
      headcount: '',
      duty: '',
      req: '',
      perks: '',
      hrEmail: ''
    },
    submitting: false
  },

  onLoad(query) {
    if (query.id) {
      this.setData({ isEdit: true });
      wx.setNavigationBarTitle({ title: '编辑岗位' });
      this.loadJob(query.id);
    }
  },

  loadJob(id) {
    const self = this;
    api.bizJobs({ action: 'list' }).then(function (r) {
      if (!r || !r.ok) return;
      const j = (r.data || []).filter(function (x) { return x._id === id; })[0];
      if (!j) return;
      self.setData({
        form: {
          _id: j._id,
          title: j.title || '',
          salary: j.salary || '',
          city: j.city || '湖北武汉',
          degree: j.degree || '本科',
          gradYear: j.gradYear || '2028届',
          category: j.category || '生产/养殖',
          type: j.type || '校招正式',
          headcount: String(j.headcount || ''),
          duty: (j.duty || []).join('\n'),
          req: (j.req || []).join('\n'),
          perks: (j.perks || []).join('，'),
          hrEmail: j.hrEmail || ''
        }
      });
    }).catch(function () {
      self.setData({ loadError: '岗位详情加载失败，请返回重进' });
    });
  },

  onInput(e) {
    const patch = {};
    patch['form.' + e.currentTarget.dataset.key] = e.detail.value;
    this.setData(patch);
  },

  onPick(e) {
    const key = e.currentTarget.dataset.key;
    const list = e.currentTarget.dataset.list;
    const arr = this.data[list];
    const patch = {};
    patch['form.' + key] = arr[Number(e.detail.value)];
    this.setData(patch);
  },

  onSave() {
    const f = this.data.form;
    if (!f.title.trim()) return wx.showToast({ title: '岗位名称必填', icon: 'none' });
    if (!f.duty.trim()) return wx.showToast({ title: '请写岗位职责', icon: 'none' });

    const self = this;
    this.setData({ submitting: true });
    api.bizJobs({
      action: 'save',
      job: {
        _id: f._id,
        title: f.title.trim(),
        salary: f.salary.trim() || '面议',
        city: f.city,
        degree: f.degree,
        gradYear: f.gradYear,
        category: f.category,
        type: f.type,
        headcount: f.headcount,
        duty: f.duty,
        req: f.req,
        perks: f.perks,
        hrEmail: f.hrEmail.trim()
      }
    }).then(function (r) {
      self.setData({ submitting: false });
      if (r && r.ok) {
        wx.showToast({ title: self.data.isEdit ? '已保存' : '已发布', icon: 'success' });
        setTimeout(function () { wx.navigateBack(); }, 600);
      } else {
        wx.showModal({
          title: '保存失败',
          content: (r && r.msg) || '请检查网络后重试',
          showCancel: false
        });
      }
    }).catch(function () {
      self.setData({ submitting: false });
      wx.showToast({ title: '未配置云环境', icon: 'none' });
    });
  }
});
