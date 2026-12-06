const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;
const $ = db.command.aggregate;

// 企业数据看板。口径与平台大盘一致：只统计本企业，不做任何放大。
exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  const u = await db.collection('users').where({ _openid: OPENID }).limit(1).get();
  const user = u.data[0];
  if (!user || !user.companyId) return { ok: false, code: 'NO_COMPANY' };

  const companyId = user.companyId;
  const now = new Date();
  const since7 = new Date(now.getTime() - 7 * 86400000);

  const [companies, jobAgg, applyTotal, viewedTotal, recent7, collegeAgg, jobList] = await Promise.all([
    db.collection('companies').doc(companyId).get().catch(() => null),
    db.collection('jobs').aggregate()
      .match({ companyId: companyId })
      .group({
        _id: null,
        jobCount: $.sum(1),
        view: $.sum('$stats.view'),
        expo: $.sum('$stats.expo'),
        apply: $.sum('$stats.apply')
      })
      .end(),
    db.collection('applications').where({ companyId: companyId }).count(),
    db.collection('applications').where({ companyId: companyId, status: _.neq('submitted') }).count(),
    db.collection('applications').where({ companyId: companyId, createdAt: _.gte(since7) }).count(),
    db.collection('applications').aggregate()
      .match({ companyId: companyId })
      .group({ _id: '$college', n: $.sum(1) })
      .sort({ n: -1 })
      .limit(6)
      .end(),
    db.collection('jobs').where({ companyId: companyId, status: 'online' }).count().catch(() => ({ total: 0 }))
  ]);

  const row = (jobAgg.list && jobAgg.list[0]) || { jobCount: 0, view: 0, expo: 0, apply: 0 };
  const apply = applyTotal.total;
  const view = row.view || 0;

  const college = (collegeAgg.list || []).map(function (x) {
    return { name: x._id || '未填写', n: x.n };
  });
  const maxN = college.length ? college[0].n : 1;

  return {
    ok: true,
    company: companies ? {
      name: companies.data.name,
      short: companies.data.short,
      plan: companies.data.plan || 'free_season',
      claimStatus: companies.data.claimStatus
    } : null,
    stats: {
      onlineJobs: jobList.total,
      jobCount: row.jobCount,
      view: view,
      expo: row.expo || 0,
      apply: apply,
      applyFromJobCounter: row.apply || 0,
      viewed: viewedTotal.total,
      recent7: recent7.total,
      cvr: view > 0 ? Math.round((apply / view) * 1000) / 10 : null,
      viewRate: apply > 0 ? Math.round((viewedTotal.total / apply) * 1000) / 10 : null,
      college: college.map(function (c) {
        return { name: c.name, n: c.n, pct: Math.round((c.n / maxN) * 100) };
      })
    }
  };
};
