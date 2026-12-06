const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const PAGE_SIZE = 20;

async function me() {
  const { OPENID } = cloud.getWXContext();
  const u = await db.collection('users').where({ _openid: OPENID }).limit(1).get();
  return u.data[0] || null;
}

exports.main = async (event) => {
  const user = await me();
  if (!user || !user.companyId) return { ok: false, code: 'NO_COMPANY', msg: '请先认领企业主页' };
  const companyId = user.companyId;
  const action = event.action || 'list';

  if (action === 'list') {
    const page = Number(event.page || 0);
    const where = { companyId: companyId };
    if (event.status && event.status !== 'all') where.status = event.status;

    try {
      const res = await db.collection('applications')
        .where(where)
        .orderBy('createdAt', 'desc')
        .skip(page * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .get();
      return { ok: true, data: res.data, hasMore: res.data.length === PAGE_SIZE };
    } catch (e) {
      return { ok: true, data: [], hasMore: false, note: e.message };
    }
  }

  // 状态流转：submitted → viewed → interview / rejected / hired
  if (action === 'mark') {
    const applyId = String(event.applyId || '');
    const status = String(event.status || '');
    const ALLOW = ['viewed', 'interview', 'rejected', 'hired'];
    if (!applyId || ALLOW.indexOf(status) < 0) return { ok: false, code: 'BAD_PARAM' };

    const doc = await db.collection('applications').doc(applyId).get().catch(() => null);
    if (!doc || doc.data.companyId !== companyId) return { ok: false, code: 'FORBIDDEN' };

    const patch = { status: status, updatedAt: new Date() };
    if (status === 'viewed' && !doc.data.viewedAt) patch.viewedAt = new Date();
    if (status === 'interview') patch.interviewAt = new Date();

    await db.collection('applications').doc(applyId).update({ data: patch });
    return { ok: true, status: status };
  }

  return { ok: false, code: 'UNKNOWN_ACTION' };
};
