const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const PAGE_SIZE = 10;

exports.main = async (event) => {
  // 详情：按 _id 取单条
  if (event.jobId) {
    try {
      const one = await db.collection('jobs').doc(String(event.jobId)).get();
      return { ok: true, data: one.data };
    } catch (e) {
      return { ok: false, code: 'NO_JOB' };
    }
  }

  const page = Number(event.page || 0);
  const where = { status: 'online' };

  if (event.city && event.city !== '不限') where.city = event.city;
  if (event.category && event.category !== '不限') where.category = event.category;
  if (event.degree && event.degree !== '不限') where.degree = event.degree;
  if (event.keyword) {
    const re = db.RegExp({ regexp: event.keyword, options: 'i' });
    where.title = re;
  }

  try {
    const res = await db.collection('jobs')
      .where(where)
      .orderBy('publishAt', 'desc')
      .skip(page * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .get();

    return { ok: true, data: res.data, hasMore: res.data.length === PAGE_SIZE };
  } catch (e) {
    return { ok: true, data: [], hasMore: false, error: e.message };
  }
};
