# 狮山直聘 · 接入说明

## 一、开通云开发（约 5 分钟）

1. 微信开发者工具打开工程 → 顶部「云开发」→ 开通 → 选**按量计费**（有免费额度，一期够用）。
2. 复制环境 ID，填进 `miniprogram/config.js` 的 `cloudEnv`。
3. `cloudfunctions/` 下 11 个云函数逐个右键 → **上传并部署：云端安装依赖**
   `login` `getJobs` `getStats` `submitAuth` `apply` `myApplications` `claimCompany` `seedData` `bizJobs` `bizCandidates` `bizStats`

未填 `cloudEnv` 时，小程序自动使用 `data/mock.js` 演示数据，界面照常可点；填上后自动切真实数据。

## 二、建集合（云开发控制台 → 数据库）

| 集合 | 权限建议 | 用途 |
|---|---|---|
| `users` | 仅创建者可读写 | 学生/企业账号档案、认证状态 |
| `companies` | 所有人可读 | 企业主页（导入 → 未认领 → 认领） |
| `jobs` | 所有人可读 | 岗位 |
| `interviewers` | 所有人可读 | 面试官 |
| `events` | 所有人可读 | 宣讲会 / 双选会 |
| `applications` | 仅创建者可读写 | 投递记录 |
| `orders` | 仅创建者可读写 | 收费订单（手工开通） |
| `audit_records` | 仅管理端可读 | 认证/审核留痕 |
| `view_events` | 仅创建者可写 | 浏览埋点，供指标聚合 |
| `metrics_daily` | 仅管理端可读 | 日预聚合指标 |

> 写操作全部走云函数（云函数以管理员身份执行，不受集合权限限制），前端只读。

## 三、导入种子数据

云开发控制台 → 云函数 → `seedData` → 测试，入参：

```json
{ "secret": "SEED2026", "companies": [], "jobs": [], "interviewers": [], "events": [] }
```

数组内容直接取 `miniprogram/data/mock.js` 里的对应数组。上线前务必改掉 `seedData` 里的 `SEED_SECRET` 或直接删掉该云函数。

## 四、人工核验（一期的认证闸门）

1. 学生在小程序提交认证 → `users.authStatus = 'pending'`，同时写一条 `audit_records`。
2. 你在控制台看 `audit_records`（`channel=xuexin` 看验证码，`channel=campus` 看 `proofFileID`）。
3. 核对后把该用户的 `authStatus` 改成 `passed`，学生即可投递。

按 10% 抽检时只需核对 `pending` 里的 1/10；其余可直接批量置为 `passed`。

## 五、关键字段口径

- 认证求职者 = `authStatus='passed'` 且 `completeness >= 60`
- 在找工作 = 近 30 天 `applications` 去重人数 ∪ 近 30 天 `view_events` 有效浏览 ≥3 次的人
- 首页数字 < 200 人时自动显示「样本期」标识，不隐藏真实数字

## 六、企业端入口

- 「我的」→ 第二张卡：未认领显示「我是企业 · 认领」，认领后变「企业工作台 · 进入」。
- 认领：`pages/claim` → 18 位信用代码 + 名单预留手机号 → `claimCompany` 双因子核验 → 写 `users.role='company'` + `companyId`。
- 工作台 `pages/biz`，三个 tab：
  - **岗位**：在招/下架、浏览与投递数、上下架切换、新建/编辑（`pages/job-edit`）
  - **候选人**：按投递时间倒序，点开标记「已查看 / 邀面试 / 不合适 / 已录用」
  - **数据**：在招岗位 / 浏览 / 投递 / 近 7 天新增 + 投递转化率 + 简历查看率 + 生源学院分布

## 七、状态回传链路（企业操作 → 学生可见）

```
企业 bizCandidates.mark  →  applications.status
                              ├─ myApplications（学生端拉取，按 _openid 隔离）
                              ├─ 「投递进展」页 pages/applications：状态 + 三步进度条 + 分组筛选
                              └─ 「消息」页：viewed→查看了你的简历 / interview→邀请面试 / rejected / hired
```

按状态口径：`submitted` 不产生消息；`viewed` 用 `viewedAt`；`interview` 用 `interviewAt`；`rejected`/`hired` 用 `createdAt`。24 小时内视为未读。

## 八、本地逻辑验证

```bash
node tests/run.js
```

用内存版 `wx-server-sdk` 桩（`tests/stub/`）真实执行 11 个云函数的 `exports.main`，23 条用例覆盖正常路径与异常分支（未认证投递、重复投递、双因子不匹配、非企业用户越权、错误密钥）。

**注意**：桩只验证函数逻辑与字段契约，不模拟云端的权限规则、索引与并发；真实云端仍需按第一节部署后走一遍。

## 九、已知未做（下一批）

订单与手工开通流程、管理端 Excel 企业导入 + 认证核验界面、`metrics_daily` 定时聚合、简历编辑页、邮件通道、真实订阅消息推送。
