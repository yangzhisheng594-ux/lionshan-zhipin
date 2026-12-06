// v6 配色迁移：v5 的学院深蓝「太硬太冷」→ v6 的奶油暖底 + 珊瑚朱主色 + 暖墨深块。
// 用法：node tools/migrate-v6.js            （只报告）
//       node tools/migrate-v6.js --write    （落盘）
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// v5 → v6
const MAP = {
  '#F7F5F0': '#FBF8F3', // bg 奶油底
  '#E7E3DA': '#EFE9DF', // line 暖线（更淡）
  '#F0EDE6': '#F6F1E8', // fill
  '#1A1D24': '#201E1C', // ink 暖墨
  '#4A515E': '#57524B', // body
  '#646B78': '#7A7369', // sub
  '#A3A8B0': '#B4ADA3', // hint
  '#12264A': '#2B2724', // 深色块：深蓝 → 暖墨
  '#1B3A6B': '#B52C17', // brand-700
  '#1D4E89': '#D4381F', // brand-600 主色：学院蓝 → 珊瑚朱
  '#3E6FB0': '#FF8A6B', // brand-500 深底上的高亮
  '#C3D3E8': '#FFC9B8', // brand-200
  '#E4EBF4': '#FFE9E2', // brand-100
  '#F2F5F9': '#FFF6F2', // brand-050
  '#8A6A1F': '#9A6B14', // brass-700
  '#C29A3C': '#D9A441', // brass-500
  '#E8D7B0': '#F0DDB5', // brass-200
  '#F7EEDC': '#FBF2DF', // brass-100
  '#E8C97A': '#F2C66D', // 深底上的金
  '#B93A2A': '#C2341C', // seal 朱砂
  '#FBF0EC': '#FDF0EE', // seal-bg
  '#F0D5CC': '#F6D2CB', // seal-line
  '#E8E4DB': '#F1ECE3', // 预览画布
  'rgba(18, 38, 74': 'rgba(43, 39, 36',
  'rgba(194, 154, 60': 'rgba(217, 164, 65'
};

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
  .forEach(function (k) { console.log('  ' + k.padEnd(20) + ' → ' + MAP[k].padEnd(10) + ' ×' + hit[k]); });
