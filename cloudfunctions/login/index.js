const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  const res = await db.collection('users').where({ _openid: OPENID }).limit(1).get();
  let user = res.data[0];

  if (!user) {
    const now = new Date();
    const doc = {
      _openid: OPENID,
      role: 'student',
      name: '',
      college: '',
      major: '',
      degree: '本科',
      gradYear: '2028届',
      authStatus: 'none',
      authChannel: '',
      completeness: 20,
      createdAt: now,
      updatedAt: now
    };
    const add = await db.collection('users').add({ data: doc });
    user = Object.assign({ _id: add._id }, doc);
  }

  return { ok: true, openid: OPENID, user: user };
};
