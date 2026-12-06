const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 企业岗位管理：仅本企业可操作；免费额度在阶段2生效（阶段1 全免）
async function me() {
  const { OPENID } = cloud.getWXContext();
  const u = await db.collection('users').where({ _openid: OPENID }).limit(1).get();
  return u.data[0] || null;
}

function quotaOf(company) {
  if (company.plan === 'paid') return 999;
  if (company.plan === 'free') return 2;
  return 999; // free_season：阶段1 不限
}

exports.main = async (event) => {
  const user = await me();
  if (!user || !user.companyId) return { ok: false, code: 'NO_COMPANY', msg: '请先认领企业主页' };

  const companyId = user.companyId;
  const action = event.action || 'list';

  if (action === 'list') {
    try {
      const res = await db.collection('jobs')
        .where({ companyId: companyId })
        .orderBy('publishAt', 'desc')
        .limit(50)
        .get();
      const company = (await db.collection('companies').doc(companyId).get()).data;
      return {
        ok: true,
        data: res.data,
        quota: quotaOf(company),
        plan: company.plan || 'free_season',
        companyName: company.name
      };
    } catch (e) {
      return { ok: false, code: 'QUERY_FAIL', msg: e.message };
    }
  }

  if (action === 'toggle') {
    const jobId = String(event.jobId || '');
    const status = event.status === 'online' ? 'online' : 'offline';
    if (!jobId) return { ok: false, code: 'BAD_PARAM' };
    const job = (await db.collection('jobs').doc(jobId).get().catch(() => null));
    if (!job || job.data.companyId !== companyId) return { ok: false, code: 'FORBIDDEN' };
    await db.collection('jobs').doc(jobId).update({ data: { status: status, updatedAt: new Date() } });
    return { ok: true, status: status };
  }

  // 拖拽排序：只允许调整本企业岗位，写入 sort 字段（学生端按 sort 升序展示）
  if (action === 'sort') {
    const ids = Array.isArray(event.ids) ? event.ids.map(String) : [];
    if (!ids.length) return { ok: false, code: 'BAD_PARAM' };
    try {
      const mine = await db.collection('jobs').where({ companyId: companyId }).field({ _id: true }).limit(100).get();
      const own = new Set(mine.data.map(function (d) { return d._id; }));
      for (let i = 0; i < ids.length; i++) {
        if (!own.has(ids[i])) return { ok: false, code: 'FORBIDDEN' };
      }
      for (let i = 0; i < ids.length; i++) {
        await db.collection('jobs').doc(ids[i]).update({ data: { sort: i, updatedAt: new Date() } });
      }
      return { ok: true, count: ids.length };
    } catch (e) {
      return { ok: false, code: 'SORT_FAIL', msg: e.message };
    }
  }

  if (action === 'save') {
    const j = event.job || {};
    if (!j.title) return { ok: false, code: 'BAD_PARAM', msg: '岗位名称必填' };

    const company = (await db.collection('companies').doc(companyId).get()).data;
    const limit = quotaOf(company);

    if (!j._id) {
      const cnt = await db.collection('jobs').where({ companyId: companyId, status: 'online' }).count();
      if (cnt.total >= limit) {
        return { ok: false, code: 'QUOTA', msg: '免费版最多发布 ' + limit + ' 个在招岗位，升级后可继续新增' };
      }
    }

    const data = {
      title: j.title,
      salary: j.salary || '面议',
      city: j.city || '',
      degree: j.degree || '本科',
      gradYear: j.gradYear || '2028届',
      category: j.category || '其他',
      type: j.type || '校招正式',
      headcount: Number(j.headcount || 1),
      duty: Array.isArray(j.duty) ? j.duty : String(j.duty || '').split('\n').filter(Boolean),
      req: Array.isArray(j.req) ? j.req : String(j.req || '').split('\n').filter(Boolean),
      perks: Array.isArray(j.perks) ? j.perks : String(j.perks || '').split(/[,，\s]+/).filter(Boolean),
      hrEmail: j.hrEmail || '',
      companyId: companyId,
      companyName: company.name,
      companyShort: company.short,
      companyVerified: !!company.verified,
      status: 'online',
      publishAt: new Date().toISOString().slice(5, 10),
      updatedAt: new Date(),
      stats: { expo: 0, view: 0, apply: 0 }
    };

    try {
      if (j._id) {
        const old = await db.collection('jobs').doc(j._id).get();
        if (old.data.companyId !== companyId) return { ok: false, code: 'FORBIDDEN' };
        await db.collection('jobs').doc(j._id).update({ data: data });
        return { ok: true, jobId: j._id, mode: 'update' };
      }
      const add = await db.collection('jobs').add({ data: data });
      return { ok: true, jobId: add._id, mode: 'create' };
    } catch (e) {
      return { ok: false, code: 'SAVE_FAIL', msg: e.message };
    }
  }

  return { ok: false, code: 'UNKNOWN_ACTION' };
};
