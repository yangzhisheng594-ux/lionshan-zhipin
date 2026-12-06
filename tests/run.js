// 本地逻辑验证：用内存数据库桩真实执行 11 个云函数的 exports.main
// 运行：node tests/run.js
const path = require('path');
const Module = require('module');
const stub = require('./stub/wx-server-sdk.js');

const CLOUD = path.join(__dirname, '..', 'cloudfunctions');
const fn = (name) => require(path.join(CLOUD, name, 'index.js'));

const origLoad = Module._load;
Module._load = function (request) {
  if (request === 'wx-server-sdk') return stub;
  return origLoad.apply(this, arguments);
};

const now = new Date();
const store = {
  collections: {
    users: [
      { _id: 'u1', _openid: 'student-1', role: 'student', name: '杨同学', college: '动物科学技术学院', major: '动物科学', degree: '本科', gradYear: '2028届', authStatus: 'passed', completeness: 72, createdAt: now },
      { _id: 'u2', _openid: 'student-2', role: 'student', name: '李同学', college: '食品科学技术学院', major: '食品科学与工程', degree: '本科', gradYear: '2028届', authStatus: 'none', completeness: 20, createdAt: now },
      { _id: 'u3', _openid: 'owner-1', role: 'company', companyId: 'c1', name: '李振华', authStatus: 'none', completeness: 20, createdAt: now }
    ],
    companies: [
      { _id: 'c1', name: '牧原食品股份有限公司', short: '牧原', verified: true, industry: '农牧食品', nature: '民企', scale: '10000人以上', city: '河南南阳', claimStatus: 'unclaimed', plan: 'free_season', creditCode: '91440300MA5EXK7T1A', contactPhone: '13800138000' }
    ],
    jobs: [
      { _id: 'j1', companyId: 'c1', companyName: '牧原食品股份有限公司', companyShort: '牧原', companyVerified: true, title: '养殖生产管理培训生', salary: '9-13K', city: '河南南阳', degree: '本科', gradYear: '2028届', category: '生产/养殖', type: '校招正式', headcount: 20, status: 'online', publishAt: '11-01', duty: ['a'], req: ['b'], perks: ['c'], applyCount: 0, stats: { expo: 100, view: 60, apply: 0 } }
    ],
    applications: [],
    audit_records: [],
    view_events: [],
    interviewers: [],
    events: []
  }
};

stub.__useDatabase(store);
const db = stub.database();

const results = [];
async function run(name, openid, fnName, event, check) {
  stub.__setContext(openid);
  let res, err = null;
  try {
    res = await fn(fnName).main(event || {});
  } catch (e) {
    err = e;
  }
  let ok = false;
  let detail = '';
  try {
    if (err) throw err;
    ok = check(res) === true;
    detail = ok ? '' : '返回 ' + JSON.stringify(res).slice(0, 120);
  } catch (e) {
    detail = '异常: ' + (e && e.message);
  }
  results.push({ name, fnName, ok, detail });
  return res;
}

(async function main() {
  // 1 学生登录
  await run('学生登录返回档案', 'student-1', 'login', {}, (r) => r.ok && r.user.name === '杨同学');

  // 2 新用户自动建档
  await run('新用户自动建档', 'student-9', 'login', {}, (r) => r.ok && r.user.authStatus === 'none');

  // 3 岗位列表
  await run('岗位列表分页', 'student-1', 'getJobs', { page: 0 }, (r) => r.ok && r.data.length >= 1);

  // 4 岗位详情
  await run('岗位详情按 id 取', 'student-1', 'getJobs', { jobId: 'j1' }, (r) => r.ok && r.data.title.indexOf('养殖') >= 0);

  // 5 平台大盘
  await run('平台大盘聚合', 'student-1', 'getStats', {}, (r) => r.ok && r.stats.authed >= 1 && r.stats.jobs >= 1);

  // 6 认证提交（合法）
  await run('认证提交进入待审', 'student-2', 'submitAuth', {
    channel: 'xuexin', realName: '李同学', studentNo: '2024308210718',
    college: '食品科学技术学院', degree: '本科', gradYear: '2028届', verifyCode: 'ABCD1234EF56'
  }, (r) => r.ok && r.status === 'pending');

  // 7 认证提交（学号非法）
  await run('学号非法被拒', 'student-2', 'submitAuth', {
    channel: 'xuexin', realName: '李同学', studentNo: 'abc', verifyCode: 'ABCD1234EF56'
  }, (r) => !r.ok && r.code === 'BAD_STUDENT_NO');

  // 8 已认证学生投递
  await run('已认证学生投递成功', 'student-1', 'apply', { jobId: 'j1', resume: { name: '杨同学' } }, (r) => r.ok && !!r.applyId);

  // 9 重复投递去重
  await run('重复投递去重', 'student-1', 'apply', { jobId: 'j1' }, (r) => r.ok && r.code === 'DUP');

  // 10 未认证学生投递被拦
  await run('未认证投递被拦', 'student-2', 'apply', { jobId: 'j1' }, (r) => !r.ok && r.code === 'NOT_AUTHED');

  // 11 学生投递进展
  await run('投递进展按 openid 隔离', 'student-1', 'myApplications', {}, (r) => r.ok && r.summary.total === 1 && r.data.length === 1);

  // 12 企业认领（手机号错）
  await run('认领双因子不匹配被拒', 'owner-1', 'claimCompany', { creditCode: '91440300MA5EXK7T1A', phone: '13900000000' }, (r) => !r.ok && r.code === 'NOT_MATCH');

  // 13 企业认领（正确）
  await run('认领双因子通过', 'owner-1', 'claimCompany', { creditCode: '91440300MA5EXK7T1A', phone: '13800138000' }, (r) => r.ok && r.companyId === 'c1');

  // 14 非企业用户访问企业端
  await run('非企业用户被拦', 'student-1', 'bizJobs', { action: 'list' }, (r) => !r.ok && r.code === 'NO_COMPANY');

  // 15 企业岗位列表
  await run('企业岗位列表', 'owner-1', 'bizJobs', { action: 'list' }, (r) => r.ok && r.data.length >= 1 && r.quota > 0);

  // 16 企业发布岗位
  await run('企业发布岗位', 'owner-1', 'bizJobs', {
    action: 'save',
    job: { title: '食品研发管培生', salary: '8-11K', city: '广东云浮', duty: 'a\nb', req: 'c', perks: '包吃住,年终', hrEmail: 'hr@demo.com' }
  }, (r) => r.ok && !!r.jobId && r.mode === 'create');

  // 17 企业上下架
  await run('岗位下架', 'owner-1', 'bizJobs', { action: 'toggle', jobId: 'j1', status: 'offline' }, (r) => r.ok && r.status === 'offline');

  // 18 企业候选人列表
  await run('企业候选人列表', 'owner-1', 'bizCandidates', { action: 'list' }, (r) => r.ok && r.data.length >= 1);

  // 19 标记邀面试
  const app = store.collections.applications[0];
  await run('候选人标记邀面试', 'owner-1', 'bizCandidates', { action: 'mark', applyId: app._id, status: 'interview' }, (r) => r.ok && r.status === 'interview');

  // 20 企业数据看板（此时 j1 已下架，按全量岗位口径校验）
  await run('企业数据看板', 'owner-1', 'bizStats', {}, (r) => r.ok && r.stats.apply === 1 && r.stats.view === 60 && r.stats.jobCount >= 2);

  // 21 状态回传到学生端
  await run('企业标记后学生可见', 'student-1', 'myApplications', {}, (r) => r.ok && r.summary.interview === 1);

  // 22 种子导入（密钥错）
  await run('种子导入拒绝错误密钥', 'owner-1', 'seedData', { secret: 'WRONG' }, (r) => !r.ok && r.code === 'FORBIDDEN');

  // 23 种子导入（正确）
  await run('种子导入幂等写入', 'owner-1', 'seedData', {
    secret: 'SEED2026',
    companies: [{ id: 'c2', name: '温氏食品集团', short: '温氏' }],
    jobs: [{ id: 'j9', companyId: 'c2', title: '食品研发管培生', status: 'online' }],
    interviewers: [],
    events: []
  }, (r) => r.ok && r.result.companies === 1 && r.result.jobs === 1);

  // 输出
  const w1 = 26, w2 = 16;
  console.log('\n' + '用例'.padEnd(w1) + '函数'.padEnd(w2) + '结果');
  console.log('-'.repeat(58));
  results.forEach((r) => {
    console.log(String(r.name).padEnd(w1) + String(r.fnName).padEnd(w2) + (r.ok ? 'PASS' : 'FAIL ' + r.detail));
  });
  const pass = results.filter((r) => r.ok).length;
  console.log('-'.repeat(58));
  console.log('通过 ' + pass + ' / ' + results.length);
  process.exit(pass === results.length ? 0 : 1);
})();
