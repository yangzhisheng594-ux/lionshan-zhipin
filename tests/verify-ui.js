// 界面规范验收脚本：node tests/verify-ui.js
// 只做只读检查，不改代码。退出码 0 = 全部达标。
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'miniprogram');
const ALLOWED_FS = [72, 48, 36, 30, 24];
const BANNED_COLORS = ['#C0C4C8', '#9AA0A6'];
const BANNED_HEX = ['#0E7A4B', '#128B56', '#0A5C39', '#1B6B4A', '#F7F7F8',
  // v3 旧色
  '#111315', '#3D4247', '#6B7075', '#9AA0A6', '#EBECED', '#EDEEEF', '#F2F3F5', '#F4F5F6', '#1F2226', '#2B6CE0', '#D6E2FA',
  // v4 旧色
  '#111936', '#3B435C', '#5F6880', '#9AA1B5', '#E3E6EF', '#EEF0F6', '#F2F4F9',
  '#131C40', '#1F2F73', '#2B4EE6', '#4C6BF5', '#C9D4FB', '#E7ECFE', '#F4F6FF',
  '#9A5B12', '#E0942B', '#FDF1DF', '#C33A2E',
  // v5 旧色（v6 已全部换掉）
  '#F7F5F0', '#E7E3DA', '#F0EDE6', '#1A1D24', '#4A515E', '#646B78', '#A3A8B0',
  '#12264A', '#1B3A6B', '#1D4E89', '#3E6FB0', '#C3D3E8', '#E4EBF4', '#F2F5F9',
  '#8A6A1F', '#C29A3C', '#E8D7B0', '#F7EEDC', '#B93A2A', '#FBF0EC', '#F0D5CC'];

function walk(dir, out) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    const s = fs.statSync(p);
    if (s.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(ROOT, []);
const wxss = files.filter((f) => f.endsWith('.wxss'));
const wxml = files.filter((f) => f.endsWith('.wxml'));
const js = files.filter((f) => f.endsWith('.js'));

const problems = [];
const stats = { fsCount: {}, hex9A: 0, hexC0: 0 };

// 1 字号：只允许 5 值
wxss.forEach((f) => {
  const src = fs.readFileSync(f, 'utf8');
  const re = /font-size\s*:\s*(\d+)rpx/g;
  let m;
  while ((m = re.exec(src))) {
    const v = Number(m[1]);
    stats.fsCount[v] = (stats.fsCount[v] || 0) + 1;
    if (ALLOWED_FS.indexOf(v) < 0) {
      problems.push('字号越界 ' + v + 'rpx · ' + path.relative(ROOT, f));
    }
  }
});

// 2 禁用色
wxss.concat(wxml, js).forEach((f) => {
  const src = fs.readFileSync(f, 'utf8');
  const rel = path.relative(ROOT, f);
  if (src.indexOf('#C0C4C8') >= 0) { stats.hexC0++; problems.push('禁用色 #C0C4C8 · ' + rel); }
  BANNED_HEX.forEach((hex) => {
    if (src.toUpperCase().indexOf(hex.toUpperCase()) >= 0) problems.push('旧色 ' + hex + ' · ' + rel);
  });
  if (/linear-gradient/i.test(src)) problems.push('渐变 · ' + rel);
  // v4：投影只允许浮层（app.wxss 的 .float-shadow）
  if (/box-shadow/i.test(src) && rel !== 'app.wxss') problems.push('卡片投影（仅浮层允许）· ' + rel);
  const c9 = (src.match(/#9AA0A6/gi) || []).length;
  stats.hex9A += c9;
});

// 3 wxml 标签闭合
wxml.forEach((f) => {
  const src = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  let err = null;
  const re = /<(\/?)([a-zA-Z-]+)([^>]*?)(\/?)>/g;
  let m;
  while ((m = re.exec(src))) {
    const close = m[1] === '/';
    const tag = m[2];
    const self = m[4] === '/';
    if (self) continue;
    if (!close) stack.push(tag);
    else {
      const top = stack.pop();
      if (top !== tag) { err = '闭合不匹配 ' + top + '/' + tag; break; }
    }
  }
  if (!err && stack.length) err = '未闭合 ' + stack.join(',');
  if (err) problems.push('WXML ' + path.relative(ROOT, f) + ' · ' + err);
});

// 4 空 catch（错误态缺失）—— 不只看写法，看 catch 体内是否真的置了错误态
js.forEach((f) => {
  const src = fs.readFileSync(f, 'utf8');
  const rel = path.relative(ROOT, f);
  const empty = (src.match(/\.catch\(\s*function\s*\([^)]*\)\s*\{\s*\}\s*\)/g) || []).length
    + (src.match(/\.catch\(\s*\(\s*\)\s*=>\s*\{\s*\}\s*\)/g) || []).length;
  if (empty > 0) problems.push('空 catch ×' + empty + ' · ' + rel);

  // catch 体空洞：逐个 .catch( 位置向后看 300 字符，必须出现错误处理动作
  let idx = -1;
  let hollow = 0;
  while ((idx = src.indexOf('.catch(', idx + 1)) >= 0) {
    const seg = src.slice(idx, idx + 320);
    if (!/setData|error|toast|modal|throw|console\.|return/i.test(seg)) hollow++;
  }
  if (hollow > 0) problems.push('catch 未置错误态 ×' + hollow + ' · ' + rel);
});

// 5 假成功文案
js.forEach((f) => {
  const src = fs.readFileSync(f, 'utf8');
  if (/投递成功（演示）|已标记提交|演示模式/.test(src)) {
    problems.push('假成功文案 · ' + path.relative(ROOT, f));
  }
});

// 6 首屏结构关键项（存在性）
const indexWxml = fs.readFileSync(path.join(ROOT, 'pages/index/index.wxml'), 'utf8');
if (/quick-row|quick-scroll/.test(indexWxml)) problems.push('首页仍存在快捷 chip 整行（应合并进筛选行）');
if (/每日 06:00 更新/.test(indexWxml)) problems.push('首页仍有「每日 06:00 更新」旧文案');

const indexWxss = fs.readFileSync(path.join(ROOT, 'pages/index/index.wxss'), 'utf8');
const bandBlock = (indexWxss.match(/\.band\s*\{[^}]*\}/) || [''])[0];
if (!/88rpx/.test(bandBlock)) {
  problems.push('首页数据带未压到 88rpx（当前：' + bandBlock.replace(/\s+/g, ' ').slice(0, 80) + '）');
}

// 6b 首屏预算：搜索 96、筛选行 88（+16 上边距 = 预算 104）
[['.search', 96], ['.filter-row', 88]].forEach(function (pair) {
  const block = (indexWxss.match(new RegExp(pair[0].replace('.', '\\.') + '\\s*\\{[^}]*\\}')) || [''])[0];
  if (block && block.indexOf(pair[1] + 'rpx') < 0) {
    problems.push('首屏预算 ' + pair[0] + ' 高度应为 ' + pair[1] + 'rpx（当前块：' + block.replace(/\s+/g, ' ').slice(0, 70) + '）');
  }
});

// 7 v5 结构：配色三色、字体三族、动效类、logo 不再渲染文字
const appWxss = fs.readFileSync(path.join(ROOT, 'app.wxss'), 'utf8');
['#D4381F', '#2B2724', '#C2341C', '#9A6B14', '#FBF8F3'].forEach(function (hex) {
  if (appWxss.toUpperCase().indexOf(hex) < 0) problems.push('v6 配色缺失 ' + hex + ' · app.wxss');
});
['--font-serif', '--font-sans', '--font-num', 'Songti SC', 'PingFang SC', 'DIN Alternate'].forEach(function (k) {
  if (appWxss.indexOf(k) < 0) problems.push('v5 字体族缺失 ' + k + ' · app.wxss');
});
['.kicker', '.seal', 'font-variant-numeric: tabular-nums'].forEach(function (k) {
  if (appWxss.indexOf(k) < 0) problems.push('v5 排版件缺失 ' + k + ' · app.wxss');
});
['page-enter', '.rise', '.tap', 'prefers-reduced-motion'].forEach(function (k) {
  if (appWxss.indexOf(k) < 0) problems.push('v4 动效缺失 ' + k + ' · app.wxss');
});
wxml.forEach(function (f) {
  const src = fs.readFileSync(f, 'utf8');
  if (/class="logo[^"]*">s*{{/.test(src)) problems.push('logo 仍渲染文字（应改图标砖）· ' + path.relative(ROOT, f));
});

// 报告
const seen = {};
problems.forEach((p) => {
  const key = p.replace(/·.*/, '');
  seen[key] = (seen[key] || 0) + 1;
});

console.log('\n字号分布：');
Object.keys(stats.fsCount).sort((a, b) => b - a).forEach((k) => {
  const ok = ALLOWED_FS.indexOf(Number(k)) >= 0;
  console.log('  ' + String(k).padStart(3) + 'rpx  ×' + String(stats.fsCount[k]).padStart(3) + '  ' + (ok ? 'OK' : '越界'));
});
console.log('\n#9AA0A6 出现次数：' + stats.hex9A + '（只允许箭头/禁用/装饰）');
console.log('#C0C4C8 出现次数：' + stats.hexC0 + '（必须为 0）');

if (problems.length === 0) {
  console.log('\n验收结果：全部通过');
  process.exit(0);
}

console.log('\n问题 ' + problems.length + ' 项（去重后 ' + Object.keys(seen).length + ' 类）：');
const shown = {};
problems.forEach((p) => {
  const key = p.replace(/·.*/, '');
  shown[key] = (shown[key] || 0) + 1;
  if (shown[key] <= 3) console.log('  - ' + p);
});
Object.keys(shown).forEach((k) => {
  if (shown[k] > 3) console.log('  - ' + k + '… 另有 ' + (shown[k] - 3) + ' 处');
});
process.exit(1);
