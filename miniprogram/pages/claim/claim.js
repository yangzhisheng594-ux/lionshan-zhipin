const api = require('../../data/api.js');

Page({
  data: {
    creditCode: '',
    phone: '',
    submitting: false,
    error: ''
  },

  onInput(e) {
    const patch = {};
    patch[e.currentTarget.dataset.key] = e.detail.value;
    this.setData(patch);
  },

  onSubmit() {
    const code = this.data.creditCode.trim().toUpperCase();
    const phone = this.data.phone.trim();

    if (code.length !== 18) return this.setData({ error: '统一社会信用代码应为 18 位' });
    if (!/^1\d{10}$/.test(phone)) return this.setData({ error: '手机号格式不对' });

    const self = this;
    this.setData({ submitting: true, error: '' });

    api.claimCompany({ creditCode: code, phone: phone }).then(function (r) {
      self.setData({ submitting: false });
      if (r && r.ok) {
        wx.showToast({ title: '认领成功', icon: 'success' });
        setTimeout(function () {
          wx.redirectTo({ url: '/pages/biz/biz' });
        }, 600);
      } else {
        self.setData({ error: (r && r.msg) || '认领失败' });
      }
    }).catch(function () {
      self.setData({ submitting: false, error: '还没有配置云开发环境，先在 config.js 填环境 ID' });
    });
  }
});
