const config = require('../config.js');
const mock = require('./mock.js');

let inited = false;

function ensureInit() {
  if (inited) return true;
  if (!config.cloudEnv) return false;
  wx.cloud.init({ env: config.cloudEnv, traceUser: true });
  inited = true;
  return true;
}

function call(name, data) {
  if (!ensureInit()) return Promise.reject({ code: 'NO_ENV' });
  return wx.cloud.callFunction({ name: name, data: data || {} }).then(function (res) {
    return res.result;
  });
}

// ---------- 对外接口：失败或未配置环境时回落 mock，保证 UI 永远有东西 ----------
function getJobs() {
  return call('getJobs').then(function (r) {
    if (!r || !r.ok || !r.data || r.data.length === 0) throw new Error('empty');
    return r.data;
  }).catch(function () { return mock.jobs; });
}

function getJob(jobId) {
  return call('getJobs', { jobId: jobId }).then(function (r) {
    if (!r || !r.ok || !r.data) throw new Error('empty');
    return r.data;
  }).catch(function () { return null; });
}

function getStats() {
  return call('getStats').then(function (r) {
    if (!r || !r.ok) throw new Error('bad');
    return r.stats;
  }).catch(function () {
    // 回落 mock 时必须显式标记「演示数据」，不能让页面把示例值当成真实大盘
    return Object.assign({}, mock.stats, { demo: true });
  });
}

function getMe() {
  return call('login').then(function (r) {
    if (!r || !r.ok) throw new Error('bad');
    return r.user;
  }).catch(function () { return null; });
}

function submitAuth(payload) {
  return call('submitAuth', payload);
}

function apply(jobId, resume) {
  return call('apply', { jobId: jobId, resume: resume || {} });
}

function claimCompany(payload) {
  return call('claimCompany', payload);
}

// ---------- 企业端 ----------
function bizJobs(data) {
  return call('bizJobs', data || {});
}

function bizCandidates(data) {
  return call('bizCandidates', data || {});
}

function bizStats() {
  return call('bizStats', {});
}

function myApplications(page) {
  return call('myApplications', { page: page || 0 });
}

module.exports = {
  isCloud: function () { return !!config.cloudEnv; },
  config: config,
  call: call,
  getJobs: getJobs,
  getJob: getJob,
  getStats: getStats,
  getMe: getMe,
  submitAuth: submitAuth,
  apply: apply,
  claimCompany: claimCompany,
  bizJobs: bizJobs,
  bizCandidates: bizCandidates,
  bizStats: bizStats,
  myApplications: myApplications
};
