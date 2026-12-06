const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 口径见《决策清单》D 段：
// authed   = 认证通过 且 简历完整度>=60
// seeking  = 近30天 投递>=1 或 有效浏览>=3
// weekNew  = 近7天 新增认证用户
exports.main = async () => {
  const now = new Date();
  const since30 = new Date(now.getTime() - 30 * 86400000);
  const since7 = new Date(now.getTime() - 7 * 86400000);

  const [authedRes, weekRes, jobRes, compRes, applyAgg, viewAgg] = await Promise.all([
    db.collection('users').where({ authStatus: 'passed', completeness: _.gte(60) }).count(),
    db.collection('users').where({ authStatus: 'passed', createdAt: _.gte(since7) }).count(),
    db.collection('jobs').where({ status: 'online' }).count(),
    db.collection('companies').where({ verified: true }).count(),
    db.collection('applications').aggregate()
      .match({ createdAt: _.gte(since30) })
      .group({ _id: '$_openid' })
      .end(),
    db.collection('view_events').aggregate()
      .match({ ts: _.gte(since30), is_valid: true })
      .group({ _id: '$actor_id', n: db.command.aggregate.sum(1) })
      .match({ n: _.gte(3) })
      .end()
  ]);

  const actors = {};
  applyAgg.list.forEach(function (x) { if (x._id) actors[x._id] = 1; });
  viewAgg.list.forEach(function (x) { if (x._id) actors[x._id] = 1; });

  const authed = authedRes.total;
  const seeking = Object.keys(actors).length;

  return {
    ok: true,
    stats: {
      authed: authed,
      seeking: seeking,
      weekNew: weekRes.total,
      jobs: jobRes.total,
      companies: compRes.total,
      // 样本期标注：认证人数 < 200 时前端展示「样本期」标识，不掩盖真实数字
      isSample: authed < 200,
      updatedAt: now
    }
  };
};
