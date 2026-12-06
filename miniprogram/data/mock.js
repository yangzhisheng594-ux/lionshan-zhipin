// 演示数据（MVP 阶段走本地 mock，接入后替换为 API 层）
const companies = [
  {
    id: 'c1',
    name: '牧原食品股份有限公司',
    short: '牧原',
    industry: '农牧食品',
    nature: '民企',
    scale: '10000人以上',
    city: '河南南阳',
    verified: true,
    intro: '国内生猪养殖规模第一，全产业链自养自宰。2026 届校招在华农计划招 260 人，覆盖动科、动医、食科、经管四个学院。',
    jobsCount: 6,
    event: '11-08 狮子山广场 双选会 A12 展位'
  },
  {
    id: 'c2',
    name: '温氏食品集团股份有限公司',
    short: '温氏',
    industry: '农牧食品',
    nature: '民企',
    scale: '10000人以上',
    city: '广东云浮',
    verified: true,
    intro: '以“公司+农户”模式起家的农牧龙头，近年重点扩张预制菜与生鲜渠道。',
    jobsCount: 4,
    event: '11-08 狮子山广场 双选会 A03 展位'
  },
  {
    id: 'c3',
    name: '先正达集团中国',
    short: '先正达',
    industry: '农业科技',
    nature: '外企',
    scale: '5000-10000人',
    city: '上海',
    verified: true,
    intro: '全球种业与植保头部企业，中国区研发中心每年从华农植科、园林、资环招实习生转正。',
    jobsCount: 3,
    event: '11-06 三教 S101 宣讲会'
  },
  {
    id: 'c4',
    name: '武汉禾元生物科技股份有限公司',
    short: '禾元',
    industry: '生物医药',
    nature: '民企',
    scale: '500-1000人',
    city: '湖北武汉',
    verified: true,
    intro: '光谷植物源重组蛋白企业，稻米造血技术全球领先，华农生科、食科毕业生主要去向之一。',
    jobsCount: 5,
    event: '11-12 一教 105 宣讲会'
  },
  {
    id: 'c5',
    name: '中粮集团（中粮家佳康）',
    short: '中粮',
    industry: '农牧食品',
    nature: '国企',
    scale: '10000人以上',
    city: '北京',
    verified: true,
    intro: '央企平台，肉类与粮油全产业链，校招管培生项目含轮岗与落户支持。',
    jobsCount: 3,
    event: '11-15 大学生活动中心'
  },
  {
    id: 'c6',
    name: '湖北良品铺子股份有限公司',
    short: '良品',
    industry: '食品零售',
    nature: '民企',
    scale: '5000-10000人',
    city: '湖北武汉',
    verified: true,
    intro: '总部在武汉的休闲食品龙头，供应链与产品研发岗位常年从华农食科招聘。',
    jobsCount: 4,
    event: '11-20 线上宣讲'
  },
  {
    id: 'c7',
    name: '美团（到店事业群）',
    short: '美团',
    industry: '互联网',
    nature: '民企',
    scale: '10000人以上',
    city: '北京/武汉',
    verified: true,
    intro: '到店业务在华中设区域运营中心，接受非技术背景同学做商户运营与数据分析。',
    jobsCount: 2,
    event: '11-22 线上笔试'
  }
];

const interviewers = [
  {
    id: 'i1',
    name: '李振华',
    avatar: '李',
    companyId: 'c1',
    title: '养殖事业部 人力资源总监',
    school: '华中农业大学 2011 届 动物科学',
    years: 13,
    city: '河南南阳',
    bio: '在牧原做了 13 年校招，带过 400 多个应届生。我面人不看绩点排名，看你在猪场待过几天、能不能把一件事讲清楚。',
    prefer: '愿意下场、能吃苦、专业不限；动科动医优先，但跨专业的同学我也会认真看简历。',
    tags: ['面试 2000+ 人', '不卡第一学历', '接受跨专业'],
    views: 2860,
    jobs: ['j1', 'j2'],
    slots: ['11-08 上午 双选会现场', '11-09 下午 线上 30 分钟']
  },
  {
    id: 'i2',
    name: '周敏',
    avatar: '周',
    companyId: 'c2',
    title: '校招负责人 / 高级 HRBP',
    school: '华中农业大学 2015 届 工商管理',
    years: 9,
    city: '广东云浮',
    bio: '华农毕业，回校招人第八年。温氏的管培生项目我自己带，最想找的是愿意在县城待三年的人。',
    prefer: '沟通表达清晰、能接受外派；食品、动科、市场营销方向。',
    tags: ['华农校友', '管培生直招'],
    views: 1740,
    jobs: ['j3'],
    slots: ['11-08 全天 双选会现场']
  },
  {
    id: 'i3',
    name: '陈立',
    avatar: '陈',
    companyId: 'c3',
    title: '中国区育种研发经理',
    school: '中国农业大学 博士',
    years: 11,
    city: '上海',
    bio: '做玉米抗逆育种，团队 20 人。我不考你背书，会问你做过的一次失败实验，以及你怎么定位问题。',
    prefer: '植科、农学、生物技术背景，有田间或温室实操经验，能读英文文献。',
    tags: ['研发岗', '看实验经历', '可转正实习'],
    views: 1120,
    jobs: ['j4', 'j5'],
    slots: ['11-06 宣讲会后 现场面聊']
  },
  {
    id: 'i4',
    name: '王思远',
    avatar: '王',
    companyId: 'c4',
    title: '蛋白纯化平台 负责人',
    school: '华中农业大学 2013 届 生物工程',
    years: 12,
    city: '湖北武汉',
    bio: '光谷做重组蛋白十二年，团队里一半是华农的。带教很细，但也要求你能接受反复失败的实验节奏。',
    prefer: '生科、生工、食科；有 AKTA 或发酵罐操作经验加分，没有也教。',
    tags: ['华农校友', '光谷', '带教细'],
    views: 1980,
    jobs: ['j6'],
    slots: ['11-12 宣讲会后 现场面聊', '11-13 上午 线上面聊']
  },
  {
    id: 'i5',
    name: '张倩',
    avatar: '张',
    companyId: 'c5',
    title: '集团校招经理',
    school: '武汉大学 2016 届',
    years: 8,
    city: '北京',
    bio: '负责中粮家佳康管培生项目，每年在华农招 30 人左右。央企流程慢，但给的东西实。',
    prefer: '学生干部、有组织活动经验；专业不限，食品与动科优先。',
    tags: ['央企', '可落户', '管培生'],
    views: 2310,
    jobs: ['j7'],
    slots: ['11-15 活动中心 现场']
  },
  {
    id: 'i6',
    name: '刘洋',
    avatar: '刘',
    companyId: 'c7',
    title: '到店事业群 区域运营负责人',
    school: '华中科技大学 2017 届',
    years: 7,
    city: '湖北武汉',
    bio: '带武汉区域商户运营团队 60 人。不要求会写代码，但要求你能用数据说明白一个门店为什么掉单。',
    prefer: '逻辑清楚、会用 Excel 做归因；专业不限，经管、信管优先。',
    tags: ['不限专业', '武汉办公', '看数据分析'],
    views: 3120,
    jobs: ['j8'],
    slots: ['11-22 线上']
  }
];

const jobs = [
  {
    id: 'j1',
    title: '养殖生产管理培训生',
    companyId: 'c1',
    salary: '9-13K · 14薪',
    city: '河南南阳',
    degree: '本科',
    gradYear: '2028届',
    category: '生产/养殖',
    type: '校招正式',
    headcount: 60,
    publishAt: '11-01',
    hot: true,
    duty: [
      '负责场区生产计划执行，包括配怀、产房、保育、育肥全流程轮岗；',
      '记录并分析生产数据（成活率、料肉比、日增重），输出改进建议；',
      '带 3-5 人一线班组，负责生物安全制度落地。'
    ],
    req: [
      '动物科学、动物医学、畜牧兽医等相关专业，本科及以上；',
      '能接受场区驻场（提供单人间宿舍、三餐），每两月集中休假 8 天；',
      '接受跨专业投递，入职后统一 3 个月带教。'
    ],
    perks: ['提供住宿', '五险一金全额', '带教导师制', '年终 14 薪'],
    stats: { expo: 96, view: 18, apply: 9 }
  },
  {
    id: 'j2',
    title: '兽医师（储备）',
    companyId: 'c1',
    salary: '10-15K',
    city: '河南南阳',
    degree: '硕士',
    gradYear: '2028届',
    category: '兽医/防疫',
    type: '校招正式',
    headcount: 15,
    publishAt: '10-30',
    hot: false,
    duty: [
      '负责场区疫病监测、采样送检与免疫程序执行；',
      '参与区域性疫病防控方案制定，处理突发疫情；',
      '对接外部检测机构，完成检测报告判读。'
    ],
    req: [
      '预防兽医学、临床兽医学、基础兽医学硕士；',
      '有规模化猪场实习或课题经验优先；',
      '能独立完成剖检与常见病判读。'
    ],
    perks: ['科研津贴', '提供住宿', '执业兽医考试支持'],
    stats: { expo: 34, view: 11, apply: 4 }
  },
  {
    id: 'j3',
    title: '食品研发管培生',
    companyId: 'c2',
    salary: '8-11K · 13薪',
    city: '广东云浮',
    degree: '本科',
    gradYear: '2028届',
    category: '研发/食品',
    type: '管培生',
    headcount: 20,
    publishAt: '10-29',
    hot: true,
    duty: [
      '参与预制菜新品从概念到中试的全流程；',
      '做竞品拆解与感官评价，输出配方调整建议；',
      '轮岗 6 个月（研发-品控-生产），定岗双向选择。'
    ],
    req: [
      '食品科学与工程、食品质量与安全、生物工程；',
      '有实验室动手经验，能独立完成基础理化检测；',
      '对吃有要求，愿意长期做产品而不是做检测。'
    ],
    perks: ['管培生序列', '包吃住', '年度调薪'],
    stats: { expo: 88, view: 16, apply: 7 }
  },
  {
    id: 'j4',
    title: '玉米育种研究员（实习转正）',
    companyId: 'c3',
    salary: '200/天 + 转正 14-18K',
    city: '上海',
    degree: '硕士',
    gradYear: '2028届',
    category: '研发/农业',
    type: '暑期实习',
    headcount: 8,
    publishAt: '11-01',
    hot: false,
    duty: [
      '参与玉米抗逆性状田间表型采集与数据分析；',
      '协助分子标记辅助选择实验；',
      '整理试验数据并参与季度汇报。'
    ],
    req: [
      '作物遗传育种、农学、植物科学与技术相关专业；',
      '能接受 7-8 月田间工作（有高温补贴）；',
      '英语可读文献，会 R 或 Python 处理数据加分。'
    ],
    perks: ['转正率 60%', '提供住宿', '往返路费报销'],
    stats: { expo: 40, view: 8, apply: 3 }
  },
  {
    id: 'j5',
    title: '植保技术推广工程师',
    companyId: 'c3',
    salary: '7-10K',
    city: '湖北武汉',
    degree: '本科',
    gradYear: '2028届',
    category: '技术/推广',
    type: '校招正式',
    headcount: 12,
    publishAt: '10-27',
    hot: false,
    duty: [
      '负责区域内作物病虫害解决方案的田间验证；',
      '组织农户与经销商技术培训会；',
      '收集一线用药反馈，反向推动产品迭代。'
    ],
    req: [
      '植物保护、农学、园艺；',
      '能接受区域内出差（每月 10 天左右）；',
      '有驾照优先。'
    ],
    perks: ['差旅补贴', '油补', '技术序列晋升'],
    stats: { expo: 28, view: 6, apply: 2 }
  },
  {
    id: 'j6',
    title: '蛋白纯化工艺工程师',
    companyId: 'c4',
    salary: '9-14K · 13薪',
    city: '湖北武汉',
    degree: '本科',
    gradYear: '2028届',
    category: '研发/生物',
    type: '校招正式',
    headcount: 10,
    publishAt: '10-31',
    hot: true,
    duty: [
      '负责重组蛋白的层析纯化工艺开发与放大；',
      '操作 AKTA 系统，完成工艺参数摸索与记录；',
      '撰写工艺规程与批记录，配合 GMP 现场核查。'
    ],
    req: [
      '生物工程、生物技术、食品科学与工程；',
      '有蛋白纯化、发酵或细胞培养实验经历；',
      '能接受偶尔的夜班（放大生产阶段）。'
    ],
    perks: ['光谷通勤班车', '项目奖金', '华农校友带教'],
    stats: { expo: 74, view: 14, apply: 6 }
  },
  {
    id: 'j7',
    title: '管培生（供应链方向）',
    companyId: 'c5',
    salary: '8-12K · 六险二金',
    city: '北京',
    degree: '本科',
    gradYear: '2028届',
    category: '供应链',
    type: '管培生',
    headcount: 30,
    publishAt: '10-25',
    hot: false,
    duty: [
      '轮岗采购、仓储、冷链物流三个模块各 4 个月；',
      '参与区域供应链成本优化项目；',
      '定岗后负责单品类供应链计划。'
    ],
    req: [
      '物流管理、食品科学、工商管理、动物科学；',
      '英语四级以上，能接受轮岗外派；',
      '有学生组织或竞赛组织经验优先。'
    ],
    perks: ['央企编制', '可落户', '六险二金'],
    stats: { expo: 110, view: 19, apply: 11 }
  },
  {
    id: 'j8',
    title: '商户运营（到店业务）',
    companyId: 'c7',
    salary: '7-10K · 15薪',
    city: '湖北武汉',
    degree: '本科',
    gradYear: '2028届',
    category: '运营',
    type: '校招正式',
    headcount: 25,
    publishAt: '11-01',
    hot: true,
    duty: [
      '负责区域内餐饮商户的线上经营诊断与方案落地；',
      '用数据定位商户掉单原因，输出可执行动作；',
      '协同bd与产品团队推动区域策略迭代。'
    ],
    req: [
      '专业不限，经管、信管、统计优先；',
      'Excel 熟练，能写清一份归因分析；',
      '沟通密度高，接受外勤。'
    ],
    perks: ['不限专业', '武汉办公', '双休'],
    stats: { expo: 120, view: 17, apply: 12 }
  }
];

const events = [
  {
    id: 'e1',
    type: '双选会',
    title: '2027 届秋季双选会 · 农牧食品与生物医药专场',
    date: '11-08',
    week: '周六',
    time: '09:00 - 15:00',
    place: '狮子山广场',
    organizer: '华中农业大学就业指导中心',
    companies: 86,
    seats: 86,
    joined: 412,
    hot: true,
    desc: '86 家企业现场设展，含牧原、温氏、中粮、禾元生物等。建议携带 10 份纸质简历，A 区为农牧食品，B 区为生物医药。'
  },
  {
    id: 'e2',
    type: '宣讲会',
    title: '先正达集团中国 2027 校招宣讲 + 现场面聊',
    date: '11-06',
    week: '周四',
    time: '19:00 - 21:00',
    place: '三教 S101',
    organizer: '先正达集团中国',
    companies: 1,
    seats: 180,
    joined: 156,
    hot: true,
    desc: '研发经理陈立现场讲育种团队，宣讲后直接面聊，可当天进初面。'
  },
  {
    id: 'e3',
    type: '宣讲会',
    title: '禾元生物 光谷生物城专场',
    date: '11-12',
    week: '周三',
    time: '14:30 - 16:30',
    place: '一教 105',
    organizer: '武汉禾元生物',
    companies: 1,
    seats: 120,
    joined: 98,
    hot: false,
    desc: '蛋白纯化平台负责人王思远（华农 2013 届）主讲，现场收简历并安排线下面聊。'
  },
  {
    id: 'e4',
    type: '双选会',
    title: '校友企业专场 · 华农校友返校招聘',
    date: '11-15',
    week: '周六',
    time: '09:30 - 12:00',
    place: '大学生活动中心',
    organizer: '华中农业大学校友会',
    companies: 42,
    seats: 42,
    joined: 236,
    hot: false,
    desc: '42 家校友创办或任职高管的企业，创始人现场坐镇，适合想找“能带人”的团队。'
  }
];

const messages = [
  {
    id: 'm1',
    type: 'progress',
    title: '牧原食品 · 李振华 查看了你的简历',
    desc: '养殖生产管理培训生 · 11-01 15:22',
    time: '2 小时前',
    unread: true
  },
  {
    id: 'm2',
    type: 'invite',
    title: '禾元生物 邀请你 11-13 上午线上面聊',
    desc: '蛋白纯化工艺工程师 · 请确认时间',
    time: '5 小时前',
    unread: true
  },
  {
    id: 'm3',
    type: 'notice',
    title: '11-08 双选会展位图已更新',
    desc: '新增 12 家企业，A 区展位调整',
    time: '昨天',
    unread: false
  },
  {
    id: 'm4',
    type: 'notice',
    title: '你收藏的“食品研发管培生”即将截止',
    desc: '温氏食品 · 剩余 3 天',
    time: '昨天',
    unread: false
  }
];

// 演示口径：真实在校生规模就是个位/十几量级，不放大
const stats = {
  authed: 38,
  seeking: 24,
  weekNew: 6,
  jobs: 12,
  companies: 7,
  colleges: [
    { name: '动物科学技术学院', pct: 24 },
    { name: '食品科学技术学院', pct: 19 },
    { name: '生命科学技术学院', pct: 15 },
    { name: '植物科学技术学院', pct: 12 },
    { name: '经济管理学院', pct: 11 }
  ]
};

module.exports = {
  companies: companies,
  interviewers: interviewers,
  jobs: jobs,
  events: events,
  messages: messages,
  stats: stats
};
