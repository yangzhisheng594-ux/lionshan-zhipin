/* 品牌图形与图标统一出口。
   图标数据来自 Lucide（https://github.com/lucide-icons/lucide，ISC License），仅提取 path，未改图形。 */
const icons = require('./icons.js');

const INDUSTRY_ICON = {
  '农牧食品': 'sprout',
  '食品': 'utensils',
  '生物医药': 'flask-conical',
  '种业': 'wheat',
  '农业': 'wheat'
};

function companyIcon(industry, color) {
  return icons.icon(INDUSTRY_ICON[industry] || 'building-2', color || '#FFFFFF', 2);
}

// 常用界面图标（颜色按 v4 色板固定，避免运行时反复生成）
const IC = {
  search: icons.icon('search', '#646B78'),
  filter: icons.icon('sliders-horizontal', '#1D4E89'),
  chevron: icons.icon('chevron-right', '#A3A8B0'),
  chevronDown: icons.icon('chevron-down', '#A3A8B0'),
  chevronLeft: icons.icon('chevron-left', '#1A1D24'),
  close: icons.icon('x', '#646B78'),
  calendar: icons.icon('calendar-days', '#C29A3C'),
  briefcase: icons.icon('briefcase', '#646B78'),
  message: icons.icon('message-circle', '#646B78'),
  user: icons.icon('user', '#646B78'),
  mapPin: icons.icon('map-pin', '#646B78'),
  graduation: icons.icon('graduation-cap', '#646B78'),
  clock: icons.icon('clock', '#646B78'),
  shield: icons.icon('shield-check', '#1D4E89'),
  send: icons.icon('send', '#FFFFFF'),
  bookmark: icons.icon('bookmark', '#646B78'),
  share: icons.icon('share-2', '#646B78'),
  check: icons.icon('check', '#1D4E89'),
  plus: icons.icon('plus', '#FFFFFF'),
  pencil: icons.icon('pencil', '#646B78'),
  trash: icons.icon('trash-2', '#B93A2A'),
  eye: icons.icon('eye', '#646B78'),
  ban: icons.icon('ban', '#646B78'),
  users: icons.icon('users', '#646B78'),
  trending: icons.icon('trending-up', '#1D4E89'),
  file: icons.icon('file-text', '#646B78'),
  bell: icons.icon('bell', '#646B78'),
  settings: icons.icon('settings', '#646B78'),
  star: icons.icon('star', '#C29A3C'),
  grip: icons.icon('grip-vertical', '#A3A8B0'),
  refresh: icons.icon('refresh-cw', '#1D4E89'),
  alert: icons.icon('circle-alert', '#B93A2A'),
  phone: icons.icon('phone', '#646B78')
};

module.exports = {
  IC: IC,
  companyIcon: companyIcon,
  icon: icons.icon
};
