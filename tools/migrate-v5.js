// v5 配色迁移：把 v4 的冷蓝灰体系整体换成「学院纸感」体系。
// 用法：node tools/migrate-v5.js            （只报告，不改）
//       node tools/migrate-v5.js --write    （落盘）
// app.wxss 不在替换范围内（v5 的 token 与字体系统手写）。
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// v4 → v5
const MAP = {
  '#111936': '#1A1D24', // ink 墨
  '#3B435C': '#4A515E', // body 正文
  '#5F6880': '#646B78', // sub 次要
  '#9AA1B5': '#A3A8B0', // hint 装饰
  '#E3E6EF': '#E7E3DA', // line 暖线
  '#EEF0F6': '#F0EDE6', // fill
  '#F2F4F9': '#F7F5F0', // bg 纸白
  '#131C40': '#12264A', // brand-900 深学院蓝
  '#1F2F73': '#1B3A6B', // brand-700
  '#2B4EE6': '#1D4E89', // brand-600 主色
  '#4C6BF5': '#3E6FB0', // brand-500
  '#C9D4FB': '#C3D3E8', // brand-200
  '#E7ECFE': '#E4EBF4', // brand-100
  '#F4F6FF': '#F2F5F9', // brand-050
  '#9A5B12': '#8A6A1F', // brass-700 徽章金（文字）
  '#E0942B': '#C29A3C', // brass-500
  '#FDF1DF': '#F7EEDC', // brass-100
  '#F0D9B5': '#E8D7B0', // brass-200
  '#F5C77E': '#E8C97A', // 深底上的金
  '#C33A2E': '#B93A2A', // 朱砂：警示 + 红榜
  '#FCF2F0': '#FBF0EC',
  '#EFD6D1': '#F0D5CC',
  '#E9ECF4': '#E8E4DB', // 预览页画布
  'rgba(17, 25, 54': 'rgba(18, 38, 74',
  'rgba(224, 148, 43': 'rgba(194, 154, 60'
};

const SKIP = new Set([path.join(ROOT, 'miniprogram', 'app.wxss')]);
const EXT = new Set(['.wxss', '.wxml', '.js', '.json', '.html']);

function walk(dir, out) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    const s = fs.statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (EXT.has(path.extname(p))) out.push(p);
  }
  return out;
}

const write = process.argv.indexOf('--write') >= 0;
const files = walk(path.join(ROOT, 'miniprogram'), []).concat(walk(path.join(ROOT, 'preview'), []));
const hit = {};
let touched = 0;

files.forEach(function (f) {
  if (SKIP.has(f)) return;
  const src = fs.readFileSync(f, 'utf8');
  let next = src;
  Object.keys(MAP).forEach(function (from) {
    const re = new RegExp(from.replace(/[()]/g, '\\$&'), 'gi');
    const n = (src.match(re) || []).length;
    if (n) {
      hit[from] = (hit[from] || 0) + n;
      next = next.replace(re, MAP[from]);
    }
  });
  if (next !== src) {
    touched++;
    if (write) fs.writeFileSync(f, next, 'utf8');
  }
});

console.log((write ? '已改写 ' : '待改写 ') + touched + ' 个文件');
Object.keys(hit)
  .sort(function (a, b) { return hit[b] - hit[a]; })
  .forEach(function (k) { console.log('  ' + k.padEnd(22) + ' → ' + MAP[k].padEnd(10) + ' ×' + hit[k]); });
