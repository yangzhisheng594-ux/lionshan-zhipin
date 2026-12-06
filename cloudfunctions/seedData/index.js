const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

// 种子导入：把 mock 数据一次性写进云数据库，方便一期冷启动。
// 调用方式见 README；上线前把 SEED_SECRET 改掉或删除本云函数。
const SEED_SECRET = 'SEED2026';

async function upsert(collection, list) {
  let ok = 0;
  for (const item of list || []) {
    if (!item || !item.id) continue;
    const id = String(item.id);
    const data = Object.assign({}, item, { _id: id, updatedAt: new Date() });
    delete data.id;
    try {
      await db.collection(collection).doc(id).set({ data: data });
      ok++;
    } catch (e) {}
  }
  return ok;
}

exports.main = async (event) => {
  if (event.secret !== SEED_SECRET) return { ok: false, code: 'FORBIDDEN' };

  const result = {
    companies: await upsert('companies', event.companies),
    jobs: await upsert('jobs', event.jobs),
    interviewers: await upsert('interviewers', event.interviewers),
    events: await upsert('events', event.events)
  };

  // 企业主页默认未认领
  try {
    const comps = await db.collection('companies').get();
    for (const c of comps.data) {
      if (!c.claimStatus) {
        await db.collection('companies').doc(c._id).update({
          data: { claimStatus: 'unclaimed', creditCode: c.creditCode || '', contactPhone: c.contactPhone || '' }
        });
      }
    }
  } catch (e) {}

  return { ok: true, result: result };
};
