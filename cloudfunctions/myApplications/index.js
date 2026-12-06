const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const $ = db.command.aggregate;

const PAGE_SIZE = 20;

// 学生端投递进展：只返回本人数据；按状态给汇总，供「我的」角标和「消息」页使用
exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const page = Number(event.page || 0);

  const [listRes, sumAgg] = await Promise.all([
    db.collection('applications')
      .where({ _openid: OPENID })
      .orderBy('createdAt', 'desc')
      .skip(page * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .get()
      .catch(() => ({ data: [] })),
    db.collection('applications')
      .aggregate()
      .match({ _openid: OPENID })
      .group({ _id: '$status', n: $.sum(1) })
      .end()
      .catch(() => ({ list: [] }))
  ]);

  const summary = { total: 0, submitted: 0, viewed: 0, interview: 0, rejected: 0, hired: 0 };
  (sumAgg.list || []).forEach(function (x) {
    if (x && x._id) summary[x._id] = x.n;
    summary.total += x.n || 0;
  });

  const data = (listRes.data || []).map(function (a) {
    return {
      id: a._id,
      jobId: a.jobId,
      jobTitle: a.jobTitle || '',
      companyId: a.companyId,
      companyName: a.companyName || '',
      status: a.status || 'submitted',
      createdAt: a.createdAt || null,
      viewedAt: a.viewedAt || null,
      interviewAt: a.interviewAt || null
    };
  });

  return { ok: true, data: data, summary: summary, hasMore: data.length === PAGE_SIZE };
};
