App({
  globalData: {
    user: {
      name: '杨同学',
      college: '动物科学技术学院',
      major: '动物科学',
      degree: '本科',
      gradYear: '2028届',
      authed: true,
      completeness: 72
    },
    applied: [],
    favorites: []
  },

  onLaunch() {
    const applied = wx.getStorageSync('applied') || [];
    const favorites = wx.getStorageSync('favorites') || [];
    this.globalData.applied = applied;
    this.globalData.favorites = favorites;
  },

  addApply(jobId) {
    if (this.globalData.applied.indexOf(jobId) >= 0) return false;
    this.globalData.applied.push(jobId);
    wx.setStorageSync('applied', this.globalData.applied);
    return true;
  },

  toggleFavorite(jobId) {
    const list = this.globalData.favorites;
    const i = list.indexOf(jobId);
    if (i >= 0) {
      list.splice(i, 1);
      wx.setStorageSync('favorites', list);
      return false;
    }
    list.push(jobId);
    wx.setStorageSync('favorites', list);
    return true;
  }
});
