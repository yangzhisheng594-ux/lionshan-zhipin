const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 投递闭环（决策 J 段）：
// 1) 认证闸门：authStatus 必须为 passed
// 2) 去重：同一学生对同一岗位只算 1 次
// 3) 写 applications + 通知管理员；邮件通道由 sendMail 云函数异步补发，失败不阻塞
exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const jobId = event.jobId;
  if (!jobId) return { ok: false, code: 'BAD_PARAM' };

  const uRes = await db.collection('users').where({ _openid: OPENID }).limit(1).get();
  const user = uRes.data[0];
  if (!user) return { ok: false, code: 'NO_USER' };
  if (user.authStatus !== 'passed') {
    return { ok: false, code: 'NOT_AUTHED', msg: '完成学籍认证后才能投递' };
  }

  const dup = await db.collection('applications').where({ _openid: OPENID, jobId: jobId }).count();
  if (dup.total > 0) return { ok: true, code: 'DUP', msg: '你已经投过这个岗位' };

  let job = null;
  try {
    job = (await db.collection('jobs').doc(jobId).get()).data;
  } catch (e) {
    return { ok: false, code: 'NO_JOB' };
  }

  const now = new Date();
  const add = await db.collection('applications').add({
    data: {
      _openid: OPENID,
      jobId: jobId,
      companyId: job.companyId,
      companyName: job.companyName || '',
      jobTitle: job.title || '',
      status: 'submitted',
      channel: 'miniprogram',
      resumeSnapshot: event.resume || {},
      studentName: user.name,
      college: user.college,
      major: user.major,
      gradYear: user.gradYear,
      createdAt: now,
      viewedAt: null
    }
  });

  // 同步岗位投递计数，避免前端再扫表
  try {
    await db.collection('jobs').doc(jobId).update({ data: { applyCount: _.inc(1) } });
  } catch (e) {}

  return { ok: true, applyId: add._id, status: 'submitted' };
};
