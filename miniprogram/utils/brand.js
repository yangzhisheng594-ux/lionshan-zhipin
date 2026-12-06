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
  search: icons.icon('search', '#7A7369'),
  filter: icons.icon('sliders-horizontal', '#D4381F'),
  chevron: icons.icon('chevron-right', '#B4ADA3'),
  chevronDown: icons.icon('chevron-down', '#B4ADA3'),
  chevronLeft: icons.icon('chevron-left', '#201E1C'),
  close: icons.icon('x', '#7A7369'),
  calendar: icons.icon('calendar-days', '#D9A441'),
  briefcase: icons.icon('briefcase', '#7A7369'),
  message: icons.icon('message-circle', '#7A7369'),
  user: icons.icon('user', '#7A7369'),
  mapPin: icons.icon('map-pin', '#7A7369'),
  graduation: icons.icon('graduation-cap', '#7A7369'),
  clock: icons.icon('clock', '#7A7369'),
  shield: icons.icon('shield-check', '#D4381F'),
  send: icons.icon('send', '#FFFFFF'),
  bookmark: icons.icon('bookmark', '#7A7369'),
  share: icons.icon('share-2', '#7A7369'),
  check: icons.icon('check', '#D4381F'),
  plus: icons.icon('plus', '#FFFFFF'),
  pencil: icons.icon('pencil', '#7A7369'),
  trash: icons.icon('trash-2', '#C2341C'),
  eye: icons.icon('eye', '#7A7369'),
  ban: icons.icon('ban', '#7A7369'),
  users: icons.icon('users', '#7A7369'),
  trending: icons.icon('trending-up', '#D4381F'),
  file: icons.icon('file-text', '#7A7369'),
  bell: icons.icon('bell', '#7A7369'),
  settings: icons.icon('settings', '#7A7369'),
  star: icons.icon('star', '#D9A441'),
  grip: icons.icon('grip-vertical', '#B4ADA3'),
  refresh: icons.icon('refresh-cw', '#D4381F'),
  alert: icons.icon('circle-alert', '#C2341C'),
  phone: icons.icon('phone', '#7A7369')
};

module.exports = {
  IC: IC,
  companyIcon: companyIcon,
  icon: icons.icon
};
