const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

// 企业认领（决策 I 段）：信用代码 + 法人/联系人手机号双因子，通过即把 unclaimed 主页交给企业
exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const creditCode = String(event.creditCode || '').trim().toUpperCase();
  const phone = String(event.phone || '').trim();

  if (creditCode.length < 15) return { ok: false, code: 'BAD_CREDIT', msg: '统一社会信用代码应为 18 位' };
  if (!/^1\d{10}$/.test(phone)) return { ok: false, code: 'BAD_PHONE', msg: '手机号格式不对' };

  const res = await db.collection('companies')
    .where({ creditCode: creditCode, contactPhone: phone })
    .limit(1)
    .get();

  if (!res.data[0]) return { ok: false, code: 'NOT_MATCH', msg: '信用代码与预留手机号不匹配，请联系管理员' };

  const company = res.data[0];
  if (company.claimStatus === 'claimed' && company.ownerOpenid !== OPENID) {
    return { ok: false, code: 'CLAIMED', msg: '该主页已被认领' };
  }

  const now = new Date();
  await db.collection('companies').doc(company._id).update({
    data: { claimStatus: 'claimed', ownerOpenid: OPENID, claimedAt: now }
  });
  await db.collection('users').where({ _openid: OPENID }).update({
    data: { role: 'company', companyId: company._id, updatedAt: now }
  });

  return { ok: true, companyId: company._id, name: company.name };
};
