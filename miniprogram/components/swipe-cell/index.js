/* 左滑操作单元格。
   手势阈值与回弹策略参考 youzan/vant-weapp 的 swipe-cell（MIT），实现为原生 touch + transform，无依赖。
   - 跟手阶段不做过渡，松手后用弹簧曲线回弹或展开
   - 展开阈值：滑动距离超过操作区宽度 40%
   - 纵向位移大于横向时不拦截（避免影响页面滚动） */

const ACTION_W = 160; // 单个操作按钮宽度（rpx）

Component({
  options: {
    multipleSlots: true
  },

  properties: {
    // [{ key, text, type }] type: 'default' | 'primary' | 'danger'
    actions: {
      type: Array,
      value: []
    },
    disabled: {
      type: Boolean,
      value: false
    },
    // 卡片自身的外边距与圆角（rpx），操作区据此对齐，避免从圆角缺口露出
    insetX: { type: Number, value: 32 },
    insetTop: { type: Number, value: 0 },
    insetBottom: { type: Number, value: 16 },
    radius: { type: Number, value: 16 }
  },

  data: {
    x: 0,
    anim: true,
    opened: false
  },

  lifetimes: {
    detached() {
      if (this._timer) clearTimeout(this._timer);
    }
  },

  methods: {
    onStart(e) {
      if (this.data.disabled) return;
      const t = e.touches[0];
      this._sx = t.clientX;
      this._sy = t.clientY;
      this._startX = this.data.x;
      this._lock = null;
      this.setData({ anim: false });
    },

    onMove(e) {
      if (this.data.disabled || this._sx === undefined) return;
      const t = e.touches[0];
      const dx = t.clientX - this._sx;
      const dy = t.clientY - this._sy;
      // 首次判定方向：纵向为主则放行给页面滚动
      if (this._lock === null) {
        if (Math.abs(dy) > Math.abs(dx)) {
          this._lock = 'y';
          return;
        }
        this._lock = 'x';
      }
      if (this._lock === 'y') return;

      const max = this.data.actions.length * ACTION_W;
      let next = this._startX + dx;
      // 右侧硬边界，左侧带阻尼
      if (next > 0) next = next * 0.2;
      if (next < -max) next = -max + (next + max) * 0.2;
      this.setData({ x: next });
    },

    onEnd() {
      if (this.data.disabled || this._lock !== 'x') return;
      const max = this.data.actions.length * ACTION_W;
      const open = this.data.x < -max * 0.4;
      this.setData({
        x: open ? -max : 0,
        anim: true,
        opened: open
      });
      this._sx = undefined;
      this._lock = null;
    },

    close() {
      this.setData({ x: 0, anim: true, opened: false });
    },

    onAction(e) {
      const key = e.currentTarget.dataset.key;
      this.close();
      this.triggerEvent('action', { key: key });
    }
  }
});
