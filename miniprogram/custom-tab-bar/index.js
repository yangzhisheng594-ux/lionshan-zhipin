const icons = require('../utils/icons.js');

// 图标来自 Lucide（ISC）。选中态用品牌色，未选中用辅助灰
const NAMES = ['briefcase', 'calendar-days', 'message-circle', 'user'];

function pair(name) {
  return {
    off: icons.icon(name, '#7A7369', 2),
    on: icons.icon(name, '#D4381F', 2.4)
  };
}

Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/index/index', text: '职位', ico: pair(NAMES[0]) },
      { pagePath: '/pages/events/events', text: '宣讲会', ico: pair(NAMES[1]) },
      { pagePath: '/pages/message/message', text: '消息', ico: pair(NAMES[2]) },
      { pagePath: '/pages/mine/mine', text: '我的', ico: pair(NAMES[3]) }
    ]
  },

  methods: {
    onTap(e) {
      const i = Number(e.currentTarget.dataset.i);
      if (i === this.data.selected) return;
      wx.switchTab({ url: this.data.list[i].pagePath });
    }
  }
});
