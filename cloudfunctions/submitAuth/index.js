const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const OK_CODE = /^[A-Za-z0-9]{8,20}$/;

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const e = event || {};

  if (!e.realName || !e.studentNo) return { ok: false, code: 'BAD_PARAM', msg: '姓名与学号必填' };
  if (!/^\d{8,14}$/.test(String(e.studentNo))) return { ok: false, code: 'BAD_STUDENT_NO', msg: '学号格式不对' };

  const channel = e.channel === 'campus' ? 'campus' : 'xuexin';
  if (channel === 'xuexin' && !OK_CODE.test(String(e.verifyCode || '').trim())) {
    return { ok: false, code: 'BAD_CODE', msg: '请填写学信网 12 位在线验证码' };
  }
  if (channel === 'campus' && !e.proofFileID) {
    return { ok: false, code: 'BAD_PROOF', msg: '请上传校园卡或学生证照片' };
  }

  const now = new Date();
  const doc = {
    name: e.realName,
    studentNo: String(e.studentNo),
    college: e.college || '',
    major: e.major || '',
    degree: e.degree || '本科',
    gradYear: e.gradYear || '2028届',
    authStatus: 'pending',
    authChannel: channel,
    authCode: channel === 'xuexin' ? String(e.verifyCode).trim() : '',
    authProof: channel === 'campus' ? e.proofFileID : '',
    submittedAt: now,
    updatedAt: now
  };

  const res = await db.collection('users').where({ _openid: OPENID }).limit(1).get();
  if (res.data[0]) {
    await db.collection('users').doc(res.data[0]._id).update({ data: doc });
  } else {
    await db.collection('users').add({ data: Object.assign({ _openid: OPENID, role: 'student', completeness: 20, createdAt: now }, doc) });
  }

  await db.collection('audit_records').add({
    data: {
      type: 'student_auth',
      targetOpenid: OPENID,
      targetName: doc.name,
      channel: channel,
      result: 'pending',
      createdAt: now
    }
  });

  return { ok: true, status: 'pending', msg: '已提交，通常 1 个工作日内完成核验' };
};
