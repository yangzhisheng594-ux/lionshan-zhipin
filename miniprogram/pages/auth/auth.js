const api = require('../../data/api.js');

const COLLEGES = ['动物科学技术学院', '动物医学院', '食品科学技术学院', '生命科学技术学院', '植物科学技术学院', '资源与环境学院', '园艺林学学院', '经济管理学院', '信息学院', '其他'];

Page({
  data: {
    channel: 'xuexin',
    colleges: COLLEGES,
    collegeIndex: -1,
    form: {
      realName: '',
      studentNo: '',
      degree: '本科',
      gradYear: '2028届',
      verifyCode: ''
    },
    proofFileID: '',
    proofPreview: '',
    submitting: false,
    status: 'none',
    statusText: '',
    // pending / rejected 时可点「修改资料 / 重新提交」切回表单
    editing: false,
    focusKey: '',
    errors: {}
  },

  onLoad() {
    api.getMe().then((u) => {
      if (!u) return;
      const patch = {};
      patch.status = u.authStatus || 'none';
      patch.statusText = u.authStatus === 'pending' ? '审核中' : (u.authStatus === 'passed' ? '已通过' : '');
      if (u.name) patch['form.realName'] = u.name;
      if (u.college) {
        const i = COLLEGES.indexOf(u.college);
        if (i >= 0) patch.collegeIndex = i;
      }
      this.setData(patch);
    }).catch(() => {
      // 读不到就按「未认证」处理，表单照常可填，不假装已认证
      this.setData({ status: 'none' });
    });
  },

  editAgain() {
    this.setData({ editing: true, errors: {} });
  },

  switchChannel(e) {
    this.setData({ channel: e.currentTarget.dataset.c, errors: {} });
  },

  onInput(e) {
    const key = e.currentTarget.dataset.key;
    const patch = {};
    patch['form.' + key] = e.detail.value;
    // 用户开始修正，就撤掉该字段的错误提示
    if (this.data.errors[key]) patch['errors.' + key] = '';
    this.setData(patch);
  },

  onFocus(e) {
    this.setData({ focusKey: e.currentTarget.dataset.key });
  },

  onBlur() {
    this.setData({ focusKey: '' });
  },

  onDegree(e) {
    const list = ['本科', '硕士', '博士'];
    this.setData({ 'form.degree': list[Number(e.detail.value)] });
  },

  onGradYear(e) {
    const list = ['2028届', '2027届', '2026届'];
    this.setData({ 'form.gradYear': list[Number(e.detail.value)] });
  },

  onCollege(e) {
    const i = Number(e.detail.value);
    this.setData({ collegeIndex: i, 'form.college': COLLEGES[i], 'errors.college': '' });
  },

  uploadProof() {
    const self = this;
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      success(res) {
        const path = res.tempFiles[0].tempFilePath;
        const cloudPath = 'auth/' + Date.now() + '.jpg';
        if (!api.isCloud()) {
          self.setData({ proofFileID: 'local-preview', proofPreview: path, 'errors.proof': '' });
          return;
        }
        wx.showLoading({ title: '上传中' });
        wx.cloud.uploadFile({
          cloudPath: cloudPath,
          filePath: path,
          success(r) {
            wx.hideLoading();
            self.setData({ proofFileID: r.fileID, proofPreview: path, 'errors.proof': '' });
          },
          fail() {
            wx.hideLoading();
            // 上传失败就是失败，不写本地占位，避免提交时误判「已上传」
            wx.showToast({ title: '照片上传失败，请重试', icon: 'none' });
          }
        });
      }
    });
  },

  onPreview() {
    if (!this.data.proofPreview) return;
    wx.previewImage({ urls: [this.data.proofPreview] });
  },

  // 逐字段校验，错误按字段渲染在下方，不靠 toast 一闪而过
  validate() {
    const f = this.data.form;
    const errors = {};
    if (!f.realName || !f.realName.trim()) errors.realName = '请填写真实姓名';
    if (!/^\d{8,14}$/.test(f.studentNo || '')) errors.studentNo = '学号应为 8-14 位数字';
    if (this.data.collegeIndex < 0) errors.college = '请选择所在学院';
    if (this.data.channel === 'xuexin' && !/^[A-Za-z0-9]{8,20}$/.test(f.verifyCode || '')) {
      errors.verifyCode = '请填 8-20 位学信网在线验证码';
    }
    if (this.data.channel === 'campus' && !this.data.proofFileID) {
      errors.proof = '请上传校园卡或学生证照片';
    }
    this.setData({ errors: errors });
    for (const k in errors) {
      if (errors[k]) return false;
    }
    return true;
  },

  onSubmit() {
    if (this.data.submitting) return;
    if (!this.validate()) return;

    const f = this.data.form;
    const self = this;
    this.setData({ submitting: true });

    api.submitAuth({
      channel: this.data.channel,
      realName: f.realName,
      studentNo: f.studentNo,
      college: f.college,
      major: '',
      degree: f.degree,
      gradYear: f.gradYear,
      verifyCode: f.verifyCode,
      proofFileID: this.data.proofFileID
    }).then((r) => {
      self.setData({ submitting: false });
      if (r && r.ok) {
        self.setData({ status: 'pending', statusText: '审核中', editing: false });
        wx.showToast({ title: '已提交', icon: 'success' });
      } else {
        wx.showToast({ title: (r && r.msg) || '提交失败', icon: 'none' });
      }
    }).catch(() => {
      // 失败不伪造 pending 状态；文案不甩锅给用户网络
      self.setData({ submitting: false });
      wx.showToast({ title: '服务未连接，请稍后再试', icon: 'none' });
    });
  }
});
