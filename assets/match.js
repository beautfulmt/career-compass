'use strict';
// Offline suggestions are retrieval hypotheses. Only the user can confirm a fit.
const Finder = (() => {
  const C = typeof module !== 'undefined' && module.exports ? require('../scripts/engine.js') : Compass;
  const words = s => typeof s === 'string' ? s.split(/[、\s，,]+/).filter(Boolean) : [];
  const strings = a => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && x.trim()))] : [];
  const names = j => [j.name, ...words(j.aliases)];
  const activities = {
    发现需求:['用户研究员 产品经理 用户运营 职业指导师 管理咨询顾问 招聘专员 组织发展专员 品牌策划 适老化改造设计师 旅行定制师 统计调查员 人工智能产品经理 产品助理',/需求|访谈|用户反馈|顾客需求|了解.*偏好|生活习惯|研究受众/],
    分析规律:['数据分析师 经营分析师 财务分析师 审计员 行业研究员 风险管理专员 广告投放优化师 供应链计划员 工程造价员 能源管理专员 酒店收益管理专员 运动数据分析师 科研助理 经营分析助理 遥感数据处理员',/数据分析|销售分析|统计|比较.*表现|预测|核算|分析师|测算|数据判读|偏差|实验/],
    表达创作:['内容策划 视觉设计师 编导 视频剪辑师 课程设计师 包装设计师 三维建模师 游戏设计师 陈列设计师 摄影师 摄像师 动画师 新闻编辑 编剧 主持人 图书编辑 翻译 插画师 策展人 音乐制作人 广告文案 建筑设计师 景观设计师 服装设计师 化妆师 宠物摄影师 技术写作工程师',/排版|写作|设计师|叙事|配色|色彩|讲解|手绘|创作|构图|编写|直播|摄影/],
    动手制作:['插花花艺师 木工 西式面点师 装配工 数控机床操作工 设备维修技术员 中式烹调师 咖啡师 裱花师 服装制版师 缝纫工 美发师 美甲师 宠物美容师 洗衣师 家电清洗员 陶瓷制作师 皮具制作师 电工 焊工 家电维修工 汽车维修工 自行车维修工',/手工|造型|打样|制图|实操|设备维护|剪裁|工艺|装配|调配饮品|维修/],
    帮助他人:['企业培训师 社会工作者 中学教师 小学教师 幼儿教师 职业技能培训教师 临床医师 护士 药师 养老护理员 康复治疗师 医疗导诊员 政务服务专员 社区工作者 电商客服 客户服务专员 物业管家 农业技术推广员 餐饮服务员 美容师 健身教练 团课教练 体育教师 专项运动教练 宠物行为训练师 兽医师 家政服务员 育婴员 居家养老服务员 轨道交通站务员 乘务员 列车乘务员',/带教|倾听|辅导|引导|协助|教学|指导|培训|照护|解答|教学|鼓励|示范/],
    组织推进:['项目经理 会展策划 社群运营 教务专员 公益项目专员 人力资源专员 行政专员 商务秘书 物流调度员 快递员 国际货运代理 施工项目协调员 生产计划员 固废管理专员 餐厅领班 导游 景区运营专员 体育赛事运营 体育场馆管理员 婚礼策划师 货运司机 公交调度员 民航地勤 客服组长 门店督导',/协调|统筹|组织|排期|计划员|排程|带教|排班|项目推进|管理排班/],
    经营生意:['零售店长 商品运营 电商运营 跨境电商运营 市场活动策划 采购专员 农业经理人 农产品经纪人 民宿管家 零售运营专员 餐饮店长',/经营|成交|门店|复购|销售|库存|利润|出品|收益|转化/],
    改善体验:['交互设计师 产品经理 界面设计师 产品运营 软件实施顾问 医院运营专员 工业设计师 室内设计师 整理收纳师 数字内容无障碍测试员',/流程设计|改善服务|用户|交互|可用性|优化|改造|反馈改进|产品经理|服务流程/],
    研究技术:['人工智能应用工程师 前端开发工程师 后端开发工程师 软件测试工程师 机器学习工程师 数据工程师 机械设计工程师 工艺工程师 工业机器人操作员 光伏运维技术员 风电运维技术员 环保工程师 地理信息工程师 材料测试工程师 人工智能产品经理 智能体应用配置员 数字孪生工程技术人员 工业产品数字建模师 无人机驾驶员',/编程|故障|算法|技术员|计算机|软件|人工智能|测试|工艺|工程师|机械|模型评估/],
    自然观察:['园艺师 林业调查员 环境监测员 环境教育讲师 果树栽培工 畜牧场管理员 水产养殖员 宠物饲养员 动物园饲养员',/植物|田间|生态|环境观察|自然行为|动物|花艺|林地|观测|遥感|农业|农场/],
    细致核对:['质量检验员 会计 数据标注员 病案信息技术人员 出纳 银行柜员 保险理赔员 法务专员 合规专员 律师助理 公共事务文员 档案管理员 收银员 仓库管理员 分拣员 供应商质量工程师 工程资料员 可持续发展专员 食品质量管理员 客房服务员 宠物医院前台 网约车驾驶员 公交驾驶员 测绘技术员 计量检定员 知识产权专员 客服质检员 人工智能训练师',/核对|校核|核查|复核|核验|审读|抽查|质检|校验|抽检|完整性|精度|审核/],
    说服沟通:['商务拓展经理 销售代表 导购员 客户成功经理 博物馆讲解员 电商主播 大客户经理 茶艺师 酒店前台 研学旅行指导师 服装搭配师 健身会籍顾问 宠物门店店员 售前顾问',/沟通|倾听|谈判|协商|介绍|演示|讲解|展示|汇报|议价|解释/]
  };
  const labels=Object.keys(activities);
  const core=Object.fromEntries(labels.map(k=>[k,new Set(words(activities[k][0]))]));
  const values={
    创造价值:'看一位使用者是否真的省了时间或减少了困难',
    稳定收入:'核实固定工资、浮动部分和淡旺季差别',
    自主安排:'核实哪些环节能自己决定时间和做法',
    持续成长:'了解半年后能否独立负责更复杂的任务',
    生活平衡:'核实排班、加班频率和下班后的响应要求',
    专业认可:'了解作品如何评审、个人贡献如何被看见'
  };
  // Context only affects search order. A degree or job title never implies proficiency.
  const cues=[
    ['产品经理 C端 产品设计 产品策划 产品逻辑 产品优化','产品经理 交互设计师 人工智能产品经理 用户研究员'],
    ['ai aigc 人工智能 大模型 智能体 vibecoding','人工智能产品经理 人工智能应用工程师 智能体应用配置员 人工智能训练师'],
    ['数据分析 统计学 excel 表格 sql 分析数据 数据报表','数据分析师 经营分析师 经营分析助理 财务分析师 数据工程师'],
    ['软件工程 计算机 编程 程序员 前端 后端 写代码 python 开发','前端开发工程师 后端开发工程师 软件测试工程师 人工智能应用工程师 数据工程师 机器学习工程师'],
    ['微信小程序 @vue/cli','前端开发工程师 产品经理 软件测试工程师'],
    ['微信生态 企业微信 渠道运营 私域 社群 用户增长 留存 促活 裂变','社群运营 用户运营 产品运营 客户成功经理 市场活动策划'],
    ['微信公众号 新媒体运营','内容策划 新闻编辑 社群运营'],
    ['美术 绘画 画画 平面设计 视觉 绘图 排版','插画师 视觉设计师 界面设计师 包装设计师'],
    ['审美 交互 ui ux uiux uxui 原型 像素 体验设计','交互设计师 界面设计师 视觉设计师 工业设计师'],
    ['新闻 传播 文学 写作 写文章 文案 中文 汉语言','内容策划 图书编辑 广告文案 新闻编辑 编剧 技术写作工程师'],
    ['影视 电影 视频 剪辑 影像 短片','编导 视频剪辑师 摄像师 动画师'],
    ['音乐 声音 音频 编曲','音乐制作人 视频剪辑师'],
    ['摄影 拍照','摄影师 摄像师 宠物摄影师'],
    ['自媒体 内容创作 博主 做攻略 公众号','内容策划 编导 图书编辑 广告文案 课程设计师'],
    ['游戏攻略 教别人 讲解 科普 教程 讲明白','课程设计师 技术写作工程师 企业培训师 博物馆讲解员'],
    ['教学 教育 教师 老师 教书 师范 上课 讲课 课程 直播课 教培 班主任','课程设计师 中学教师 小学教师 幼儿教师 企业培训师 职业技能培训教师 体育教师 教务专员 研学旅行指导师'],
    ['家庭教育 婚姻家庭','社会工作者 社区工作者 课程设计师'],
    ['居家养老','居家养老服务员 养老护理员 社会工作者'],
    ['法学 法律 法考 司法考试 律师 法务 合规 诉讼 合同审查','律师助理 法务专员 合规专员 知识产权专员'],
    ['考公 公务员 事业编 考编 体制内 选调 政务 行政窗口 街道','政务服务专员 公共事务文员 社区工作者 社会工作者 档案管理员'],
    ['心理学 心理咨询 情绪疏导 生涯规划 就业指导','职业指导师 社会工作者 用户研究员 组织发展专员 社区工作者'],
    ['人力资源 人事 猎头 薪酬 绩效 员工关系 组织发展 hrbp od','人力资源专员 招聘专员 组织发展专员 企业培训师 行政专员'],
    ['外贸 出海 跨境 海外运营 海外推广 英语 笔译 口译 小语种 国际贸易 跟单 报关','跨境电商运营 国际货运代理 翻译 商务拓展经理 采购专员'],
    ['门店 零售 店长 库存 进销存 补货','商品运营 经营分析助理 零售店长 零售运营专员 门店督导'],
    ['电商 网店 直播带货','电商运营 商品运营 电商主播 跨境电商运营'],
    ['机械 机电 维修 机械设计 工科 自动化','机械设计工程师 工艺工程师 设备维修技术员 工业机器人操作员'],
    ['机械制图 工程制图 零部件设计 传动设计 solidworks','机械设计工程师'],
    ['电子信息 单片机 嵌入式 硬件 电路 pcb 电气 芯片 物联网 通信工程','设备维修技术员 工业机器人操作员 机械设计工程师 工艺工程师 软件测试工程师'],
    ['土木 土木工程 建筑工程 工程管理 施工员 工程造价 工地 监理','工程造价员 施工项目协调员 工程资料员 建筑设计师 物业管家'],
    ['化工 化学工程 工艺工程 材料科学 高分子 制药 生物医药 实验室 检验检测','工艺工程师 材料测试工程师 质量检验员 科研助理 环境监测员'],
    ['食品工程 食品科学 食品安全 品控','食品质量管理员 质量检验员 西式面点师 采购专员'],
    ['园艺 种植 养花 植物 插花 花艺','插花花艺师 园艺师 景观设计师 农业技术推广员'],
    ['宠物 小动物 养猫 养狗','宠物饲养员 宠物行为训练师 宠物美容师 宠物摄影师'],
    ['烘焙 做甜品 面包 蛋糕','西式面点师 裱花师 咖啡师'],
    ['木作 手工 手作 diy','木工 陶瓷制作师 皮具制作师 插花花艺师'],
    ['财务 会计 金融','财务分析师 会计 审计员 经营分析师'],
    ['固定资产 资产盘点 资产管理 资产评估 财务尽调 核算 审计','会计 审计员 财务分析师 仓库管理员'],
    ['数据资产 数字资产','数据工程师 数据分析师 档案管理员'],
    ['市场营销 推广 营销 投放渠道','市场活动策划 品牌策划 商务拓展经理 广告投放优化师'],
    ['销售 推销 电销 卖货 跑业务 拉客户','销售代表 大客户经理 商务拓展经理 导购员 健身会籍顾问 售前顾问 电商主播'],
    ['渠道销售','销售代表 大客户经理 商务拓展经理'],
    ['电话客服 售后邮箱 工单处理','客户服务专员 客服质检员 电商客服'],
    ['客服 售后 电话沟通 客户续约','客户服务专员 客服质检员 客户成功经理 电商客服 用户研究员']
  ].map(([a,b])=>[words(a.toLowerCase()),new Set(words(b))]);
  // Synchronized with Practice card roles so bare task IDs map to the exact same occupations.
  const samples=[
    '用户研究员 产品经理 零售运营专员','插花花艺师 导购员 婚礼策划师','客户服务专员 酒店前台 民宿管家','新闻编辑 数据分析师 公共事务文员','视觉设计师 交互设计师 项目经理','用户研究员 社区工作者 统计调查员',
    '经营分析师 数据分析师 零售店长','出纳 会计 审计员','仓库管理员 零售店长 质量检验员','统计调查员 课程设计师 数据分析师','采购专员 供应链计划员 会展策划','数据标注员 数据工程师 采购专员',
    '企业培训师 技术写作工程师 职业技能培训教师','小学教师 课程设计师 中学教师','组织发展专员 项目经理 会展策划','企业培训师 客服组长 软件实施顾问','商务拓展经理 会展策划 社区工作者','社会工作者 职业指导师 专项运动教练',
    '新闻编辑 市场活动策划 数字内容无障碍测试员','摄影师 编导 视频剪辑师','视觉设计师 交互设计师 医疗导诊员','陈列设计师 商品运营 视觉设计师','博物馆讲解员 策展人 新闻编辑','音乐制作人 视频剪辑师 主持人',
    '教务专员 体育赛事运营 人力资源专员','生产计划员 工艺工程师 项目经理','物流调度员 快递员 国际货运代理','西式面点师 供应链计划员 零售店长','会展策划 社群运营 体育赛事运营','软件实施顾问 民宿管家 酒店前台',
    '质量检验员 统计调查员 工艺工程师','软件测试工程师 设备维修技术员 软件实施顾问','包装设计师 工业设计师 服装制版师','农业技术推广员 科研助理 农业经理人','环境监测员 公益项目专员 统计调查员','工业设计师 木工 包装设计师',
    '导购员 销售代表 客户服务专员','市场活动策划 品牌策划 零售运营专员','财务分析师 零售店长 经营分析师','大客户经理 视觉设计师 项目经理','客户成功经理 用户运营 用户研究员','项目经理 会展策划 商务拓展经理',
    '档案管理员 摄影师 数据工程师','交互设计师 用户研究员 产品经理','政务服务专员 产品经理 用户研究员','旅行定制师 导游 景区运营专员','企业培训师 主持人 课程设计师','数据分析师 内容策划 产品运营',
    '用户研究员 产品经理 课程设计师','视频剪辑师 课程设计师 内容策划','软件测试工程师 人工智能应用工程师 人工智能产品经理'
  ].map(words);
  const trialSignal={'想再试一次':9,'感兴趣但需要帮助':6,'能做但有点累':-3,'不想再做':-10};
  const fallback=['课程设计师','插花花艺师','经营分析助理','物流调度员','环境监测员'];
  // A role's full skill list is useful in its description, but generic tasks
  // must not increase its rank or steer blind practice on their own.
  const genericSkills=new Set(words(
    '沟通 客户沟通 记录 观察 检查 服务 协调 协作 解释 倾听 引导 计划 反馈 整理 分类 工艺 '+
    '验证 核对 复核 核实 核查 核验 校验 测试 试验 检验 评估 评测 验收 实验 分析 比较 '+
    '取舍 追问 归纳 澄清 提问 汇报 表达 鼓励 耐心 专注 细节 研究 识别 判断 优先级 '+
    '流程 经营 操作 执行 复盘 跟进 组织 安排 协同 维护 指导 展示 统筹 考核 结构 模型 '+
    '跨部门协调 团队协作 项目协同 项目推进 现场协调 数据整理 数据核对 数据检查 数据记录 问题分析'
  ));
  const specificSkill=term=>typeof term==='string'&&term.length>=2&&!genericSkills.has(term);
  const strictLicensed=new Set(['临床医师','护士','药师','兽医师']);
  const medicalContext=/医疗|医学|医生|医师|从医|临床|护理|护士|药学|药师|制药|生物医药|医院|诊所|康复|康养/;
  const veterinaryContext=/兽医(?:师)?|动物医学|宠物医(?:疗|院|生)|畜牧/g;
  function medicalEvidence(name,positive){
    return positive.split('，').some(part=>{
      if(/(?:没有|缺乏|没学过|没做过|没接触过|非|无)(?:任何|相关)?(?:医疗|医学|医护|临床|护理|药学|兽医|动物医学)/.test(part))return false;
      const human=part.replace(veterinaryContext,'');
      return name==='兽医师'?human!==part:medicalContext.test(human);
    });
  }
  const medicalIndustry=/(?:医疗(?:卫生|健康|与康养)?|医护|医学|医药卫生)(?:行业|领域|方向|相关|这行|类|工作|岗位|职业|方面|了?$)/;
  // Remove complete identifiers first, before “用户” or another metric can claim their digits.
  const email=/(?<![\w.+-])[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi;
  const contacts=new RegExp([
    /(?:微信号?|\bwx|\bwechat)\s*(?:号|是|为)?\s*[:：]?\s*[a-z0-9_-]{5,}/.source,
    /(?:身份证(?:号(?:码)?)?|电话|手机(?:号(?:码)?)?|固话|座机|联系方式|\bqq(?:号)?|工号|学号|证件号?|银行卡号?|卡号)\s*(?:是|为)?\s*[:：]?\s*\+?\d[\d -]{4,20}[\dxX]/.source,
    /(?<!\d)(?:\+?86[- ]?)?1[3-9]\d[- ]?\d{4}[- ]?\d{4}(?!\d)/.source,
    /(?<!\d)0\d{2,3}[- ]\d{7,8}(?!\d)/.source,
    /(?<!\d)\d{17}[\dx](?!\d)/.source
  ].join('|'),'gi');
  // Bare user and order numbers may be identifiers. Keep counts, ranges and explicit units.
  const metricName=/(?:年薪|月薪|薪资|工资|底薪|收入|营收|销售额|成交额|流水|预算|成本|利润|gmv|(?:订单|用户|阅读|播放|曝光)(?:数量?|量|(?=\s*(?:从|达|突破)))|销量|业绩|金额|估值|融资)/.source;
  const amount=/\d{1,12}(?!\d)(?:\.\d+)?/.source;
  const unit=/(?:元|块|万元?|亿元?|人次|人|户|单|件|笔|次|篇|条|%|\+)/.source;
  const growth=String.raw`(?:\s*${unit}?\s*(?:至|到|涨到|升至|增至|提高到|降到|-|~)\s*${amount})?`;
  const metric=String.raw`${metricName}\s*(?:约|超|突破|破|达到?|到|近|从)?\s*${amount}${growth}`;
  const metricsOrDigits=new RegExp(String.raw`(${metric}|(?<!\d)${amount}\s*${unit}(?![\w@.-]))|\d{7,}x?`,'gi');
  function redact(value){
    if(typeof value!=='string')return '';
    const safe=value.replace(email,' ').replace(contacts,' ');
    return safe.split(/(https?:\/\/[\w.:~%/@+-]+)/gi).map((part,i)=>{
      if(i%2)return part.replace(/\d{7,}x?/gi,t=>/^(?:19|20)\d\d(?:0[1-9]|1[012])(?:0[1-9]|[12]\d|3[01])$/.test(t)?t:' ');
      return part.replace(metricsOrDigits,(token,kept)=>kept||' ');
    }).join('');
  }
  const resources=/家庭背景|家庭条件|家境|家里有|靠家里|父母(?:安排|做|是|经营)|亲戚|关系网|人脉|家底|家产|存款|资金储备|个人资产|家庭资产|自带客户|客户资源|自带渠道|个人渠道|社会资源|个人资源|粉丝\s*\d+|\d+\s*[万wW千kK]?\s*个?粉丝|有粉丝基础/;
  // Keep the intent verb after a transition, including in “不想做销售想做教育”.
  const transition=/但(?:是)?|不过|可是|只是|而(?:是)?|只(?=想)|(?<!不|不太|不再|不想|不太想)(?=转向|改做|想做|想转|想改做)/;
  function clean(value){
    if(typeof value!=='string')return '';
    return value.split(/[,，。；;！!?？\n]+/).flatMap(part=>resources.test(part)?part.split(transition):[part])
      .filter(part=>!resources.test(part)).map(part=>redact(part).trim()).filter(Boolean).join('，');
  }
  const refusal=/不(?:太)?(?:喜欢|想|愿意?|适合)|讨厌|不考虑|拒绝|排斥|不做|不再|避开|不感兴趣|没兴趣|不希望/;
  const intent=/想|喜欢|希望|愿意|打算|考虑|计划|准备|转向|改做/;
  const lightOnly=t=>!t.replace(/这份工作|这个行业|这个岗位|这个职业|这个专业|这行|本专业|这个|那个|它|我|自己|现在|目前|以后|已经|实在|真的|还是|很|也|对|于|再|继续|从事|做|干|搞|当|碰|下去|去|了|\s/g,'');
  const active=(x,keep)=>strings(x).filter(k=>keep.includes(k));
  const scoreSet=(s,j)=>{
    const source=s.ratings&&Object.hasOwn(s.ratings,j.name)?s.ratings[j.name]:[];
    return [0,1,2].map(i=>Array.isArray(source)&&Number.isFinite(source[i])&&source[i]>=0&&source[i]<=100?source[i]:null);
  };
  const escRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const termPatternCache=new Map();
  function termRegex(raw,global=false){
    const k=String(raw||'').toLowerCase();
    const cacheKey=k+(global?'/g':'');
    if(termPatternCache.has(cacheKey))return termPatternCache.get(cacheKey);
    let body;
    if(k==='木工')body='(?<!土)木工';
    else if(k==='电工')body='(?<![机光邮]|无线)电工(?!程)';
    else if(k==='律师')body='(?<!调)律师';
    else if(k==='化工')body='(?<!自动|数字|智能|信息|优)化工(?!作|具|程|艺|时|序|单)';
    else if(k==='自动化')body='自动化(?!工作流|流程|脚本|测试|工具|办公|报表|文档)';
    else if(k==='人事')body='人事(?!业(?!务)|情|迹|宜|件)';
    else{
      body=escRegex(k);
      if(/^[a-z]/.test(k))body='(?<![a-z])'+body;
      if(/[a-z]$/.test(k))body+='(?![a-z])';
    }
    const re=new RegExp(body,global?'gi':'i');
    termPatternCache.set(cacheKey,re);
    return re;
  }
  const hasTerm=(text,term)=>typeof text==='string'&&typeof term==='string'&&term.length>=2&&termRegex(term).test(text);
  const marked=(a,text)=>a.find(v=>hasTerm(text,v));
  const matches=text=>cues.map(([keys,roles])=>[marked(keys,text),roles]).filter(([k])=>k);
  const exactStems=new Set(['审计','法务','合规','内控','风控','理赔','教务','招聘','采购','造价','测绘']);
  const jobTerms=j=>names(j).flatMap(x=>{
    const stem=x.replace(/(?:工程师|师|专员|员)$/,'');
    return (stem.length>=4||exactStems.has(stem))&&stem!==x?[x,stem]:[x];
  });
  // Match the most specific title first: “AI产品经理” and “产品经理” can be distinct choices.
  function titleHits(text,directory){
    const hits=[];
    if(!text)return hits;
    for(const j of directory){
      for(const term of jobTerms(j)){
        const key=term.toLowerCase();
        if(key.length>=2&&hasTerm(text,key))hits.push({key,name:j.name});
      }
    }
    return hits.sort((a,b)=>b.key.length-a.key.length);
  }
  function namedJobs(text,directory){
    const found=new Set();
    for(const {key,name} of titleHits(text,directory)){
      if(!hasTerm(text,key))continue;
      found.add(name);
      text=text.replace(termRegex(key,true),'，');
    }
    return found;
  }
  function usableIntent(text,directory,paused){
    if(!text||!paused.size)return text;
    // Match whole titles before extracting cues. Keep a longer, available
    // title intact even when a shorter name embedded in it is on hold.
    const hits=titleHits(text,directory);
    if(!hits.some(hit=>paused.has(hit.name)))return text;
    const titles=new Map(hits.map(({key,name})=>[key,name]));
    const pattern=Array.from(titles.keys(),key=>termRegex(key).source).join('|');
    return text.replace(new RegExp(pattern,'gi'),key=>paused.has(titles.get(key.toLowerCase()))?'，':key);
  }
  const student=s=>s.stage==='在校探索'||s.stage==='应届求职';
  const blinded=Symbol('independent search');
  const years=/(?<!\d)(?:近|超过|已有|约)?(?:\d{1,2}(?:\.\d+)?|[一二两三四五六七八九十]{1,3})\s*(?:多|余|来|[+＋])?(?:年(?!级|度)|years?\b|yrs?\b)(?:半|多|余)?(?:\s*[+＋的])?(?:\s*(?:工作|从业|任职|岗位|行业))?(?:\s*(?:经验|经历|年限|工龄|资历))?了?/gi;
  const positionPrefix=/^(?:我|本人|原来|过去|现在|目前|上份|上一份|当前|工作|职业|岗位|在职|现职|职务|有|经验|从业|工龄|资历|之前|以前|一直|曾经|曾|已经|是|现任|任职|任|一名|做|过|当|干|从事|担任|了|的|高级|资深|初级|中级|首席|[bc]端|[\s:：·、/()（）-])*$/i;
  const employer=/(?:公司|集团|团队|行业|平台|教育|教育科技|零售|电商|金融|互联网|软件|游戏|制造|医疗|传媒|酒店|门店)(?:的|做|从事|担任|当|资深|高级|[bc]端|\s)*$/i;
  const roleIndex=new WeakMap(),roleMasks=new WeakMap();
  function titles(directory){
    if(!roleIndex.has(directory)){
      const all=directory.flatMap(job=>names(job).map(alias=>({job,alias}))).sort((a,b)=>b.alias.length-a.alias.length);
      roleIndex.set(directory,all);
    }
    return roleIndex.get(directory);
  }
  const normalized=t=>t.normalize('NFKC').replace(/\b([bc]|ai)\s+(?=[\u4e00-\u9fff])/gi,'$1').trim();
  // An interviewee or teammate is not the person being assessed.
  function removeOtherTitles(phrase,directory){
    if(!/观察|协助|帮助|采访|访谈|配合|请教|教会|反映|经常|反馈|找我/.test(phrase))return phrase;
    for(const {alias} of titles(directory)){
      if(!hasTerm(phrase,alias))continue;
      phrase=phrase.replace(termRegex(alias,true),(label,pos)=>{
        const other=/(?:观察|协助|帮助|采访|访谈|配合|请教|教会)(?:了|过)?\s*$/.test(phrase.slice(0,pos))||
          /^(?:反馈|反映|找我|经常|来问我)/.test(phrase.slice(pos+label.length));
        return other?' ':label;
      });
    }
    return phrase;
  }
  function readTitle(value,directory,explicit){
    // Older v1 reports prefixed this field. A tenure separates the title
    // from any description following it, even without a comma.
    const part=normalized(value).replace(/^学习或工作背景\s*·\s*/,'').replace(years,'·').trim();
    if(!part)return;
    for(const {job,alias} of titles(directory)){
      const hit=termRegex(alias).exec(part);
      if(!hit)continue;
      const left=part.slice(0,hit.index),right=part.slice(hit.index+alias.length).trim();
      if(!positionPrefix.test(left)&&(!employer.test(left)||/专业|实习|想|喜欢|目标|招聘|计划|打算|考虑|请教|合作|对接|帮助|同事/.test(left)))continue;
      if(!positionPrefix.test(right)&&!/^(?:[（()）/·:：-]|岗位|岗$|工作|经验|从业|至今|一职|主要|负责|一直|擅长|做了|转向|想转|不想|想做|不打算|最近|平时|日常)/.test(right)&&!names(job).some(n=>n.toLowerCase()===right.toLowerCase()))continue;
      if(!explicit&&/^(?:专业|本科|实习|培训|考试|课程|证书|岗位要求|工作坊)/.test(right))continue;
      return {name:job.name,alias,job};
    }
  }
  function current(s={},directory=[]){
    if(s[blinded]||student(s))return null;
    const raw=clean(s.currentRole).split('，')[0].trim();
    const background=clean(s.background);
    let role;
    if(raw){
      role=readTitle(raw,directory,true);
      const name=normalized(raw).replace(years,'').trim().slice(0,180);
      if(!role&&name&&!/^(?:无|暂无|没有|无业|待业|未就业|不确定|学生|未填写)$/.test(name))role={name,alias:name,job:null};
    }else{
      for(const part of background.split('，')){
        const found=readTitle(part,directory,false);
        if(!found)continue;
        if(!role||/^(?:我)?(?:现任|现在|当前|目前|在职|现职)/.test(part))role=found;
      }
    }
    if(!role)return null;
    role.background=maskIdentity(background,role,directory);
    return role;
  }
  // Match a longer title first, so a stated goal like “运动数据分析师” survives
  // when the current title is “数据分析师”.
  function maskIdentity(value,role,directory=[]){
    if(typeof value!=='string')return '';
    if(!role)return redact(value);
    let mask=roleMasks.get(role);
    if(!mask){
      const own=(role.job?names(role.job):[role.name]).map(x=>x.toLowerCase());
      const related=titles(directory).filter(t=>own.some(n=>t.alias.toLowerCase().includes(n)));
      const terms=[...new Set([...related.map(t=>t.alias.toLowerCase()),...own])].sort((a,b)=>b.length-a.length);
      mask={own,re:new RegExp(terms.map(k=>termRegex(k).source).join('|'),'gi')};
      roleMasks.set(role,mask);
    }
    return redact(value).split(/([，,。；;！!?？\n])/).map(part=>{
      if(!part.trim()||/^[，,。；;！!?？]$/.test(part))return part;
      const original=normalized(part).replace(/^学习或工作背景\s*·\s*/,'');
      let out=original.replace(years,' ').replace(mask.re,key=>mask.own.includes(key.toLowerCase())?'\u0001':key);
      if(out===original)return part;
      out=out.replace(/(?:(?:高级|资深|初级|中级|首席|[bc]端)\s*)*\u0001/gi,' ').replace(/\s+/g,' ').trim();
      return positionPrefix.test(out)?'':out;
    }).join('').replace(/^[，,。；;！!?？\s]+|[，,。；;！!?？\s]+$/g,'').replace(/，+/g,'，');
  }
  function blindState(s={},directory=[]){
    const role=current(s,directory),out={...s,[blinded]:true,focus:''};
    for(const field of ['currentRole','careerIntent','currentAssessment','careerPaths','driver','pathName','imported'])delete out[field];
    if(!role)return out;
    for(const k of ['background','goal','skills','notes','evidence','tiring','limits']){
      if(typeof s[k]==='string')out[k]=maskIdentity(s[k],role);
    }
    // Explicit ratings and completed trials are independent evidence for
    // local comparison. The caller selects only disclosed fields for AI.
    return out;
  }
  function preferences(s={},directory=[],latest=latestByRole(trialFeedback(s)),role=current(s,directory)){
    const positive=[],negative=[];
    let hasAntecedent=false;
    // Keep the student's major in the profile, but only use it for retrieval by choice.
    const major=student(s)&&['很想','也看其他方向'].includes(s.intent)?s.major:'';
    [major,s.background,s.skills,s.goal,s.notes].forEach((t,i)=>{
      const add=phrase=>positive.push({phrase:i===1||i===2?removeOtherTitles(phrase,directory):phrase,asIntent:i>=3||intent.test(phrase)});
      for(const phrase of clean(t).toLowerCase().split('，').flatMap(part=>part.split(transition))){
        if(!phrase.trim()||/^(?:我|现在|目前|打算|想|计划|准备|考虑|换工作|换行|转行|转岗|跳槽|了|\s)+$/.test(phrase))continue;
        const match=refusal.exec(phrase);
        if(/想不想|喜不喜欢|适不适合/.test(phrase)||!match&&/不确定|不知道(?:自己)?是否|拿不准/.test(phrase)){
          hasAntecedent=false;
          continue;
        }
        if(!match){
          add(phrase);
          hasAntecedent=true;
          continue;
        }
        const prefix=phrase.slice(0,match.index),suffix=phrase.slice(match.index+match[0].length);
        // “想做教育不想做销售” has two objects; “会计不想做了” only one.
        const fronted=/^(?:我|本人|现在|之前|以前|曾经|一直|\s)*(?:对|做|干|搞|当|从事)/.test(prefix);
        if(!fronted&&intent.test(prefix)&&!lightOnly(suffix)){
          add(prefix);
          negative.push(suffix);
        }else if(lightOnly(prefix)&&lightOnly(suffix)&&hasAntecedent){
          negative.push(positive.pop().phrase);
        }else negative.push(phrase);
        hasAntecedent=false;
      }
    });
    const refused=negative.join('，'),reject=new Set(strings(s.reject));
    for(const [name,check] of Object.entries(s.checks||{})){
      if(check?.gate==='blocked')reject.add(name);
    }
    for(const j of directory)if(names(j).some(x=>reject.has(x)))reject.add(j.name);
    const excluded=new Set(reject);
    if(refused){
      // Experience alone must never override a refusal. An explicitly desired
      // adjacent role may override a broad association, never a direct refusal.
      const declared=positive.map(p=>p.phrase).filter(p=>intent.test(p)).map(p=>p.slice(p.search(intent))).join('，');
      const wanted=namedJobs(declared,directory);
      for(const [,roles] of matches(refused)){
        for(const name of roles)if(!wanted.has(name))excluded.add(name);
      }
      for(const name of namedJobs(refused,directory))excluded.add(name);
      if(negative.some(part=>medicalIndustry.test(part.trim()))){
        // A previously selected target must not override an explicit industry refusal.
        for(const j of directory)if(j.sector==='医疗与康养'||strictLicensed.has(j.name)){
          reject.add(j.name);excluded.add(j.name);
        }
      }
    }
    const paused=new Set(excluded);
    for(const [name,t] of latest)if(trialSignal[t.feeling]<0)paused.add(name);
    const independent=positive.filter(p=>!p.asIntent).map(p=>maskIdentity(p.phrase,role));
    const goals=positive.filter(p=>p.asIntent).map(p=>maskIdentity(p.phrase,role)).join('，');
    return {positive:[...independent,usableIntent(goals,directory,paused)].filter(Boolean).join('，'),negative:refused,excluded,reject};
  }
  function trialFeedback(s){
    return (Array.isArray(s.trials)?s.trials:[]).filter(t=>t&&Object.hasOwn(trialSignal,t.feeling)).map(t=>{
      const roles=strings(t.roles);
      // An explicit trial concerns its selected job. Blind tasks have equal associations.
      const specific=!t.blind&&clean(t.focus);
      return {...t,roles:specific?[specific]:roles.length?roles:samples[Number(/^T(\d\d)$/.exec(t.id)?.[1])-1]??[]};
    });
  }
  function questionFor(t,name){
    if(!t||trialSignal[t.feeling]>=0)return '';
    const task=clean(t.task)||'这段任务',drain=clean(t.drain).slice(0,70);
    const ask=drain?'你提到「'+drain+'」。让你累的是这件事本身，还是当时的条件？':'最消耗你的是哪一步？';
    return '体验「'+task+'」后，你选了「'+t.feeling+'」。'+ask+'换个场景再试一项「'+name+'」的日常任务，比较两次感受。';
  }
  function latestByRole(feedback){
    const latest=new Map();
    for(const t of feedback){
      for(const name of t.roles.length?t.roles:[t.task])if(name)latest.set(name,t);
    }
    return latest;
  }
  function conflict(s={},name){
    if(!name||s.checks?.[name]?.gate==='blocked'||strings(s.reject).includes(name))return '';
    return questionFor(latestByRole(trialFeedback(s)).get(name),name);
  }
  function signals(s,directory){
    const dislike=active(s.dislike,labels),like=active(s.like,labels).filter(k=>!dislike.includes(k));
    const feedback=trialFeedback(s),latest=latestByRole(feedback);
    const role=current(s,directory);
    const {positive,negative,excluded,reject}=preferences(s,directory,latest,role);
    return {like,dislike,feedback,latest,positive,negative,excluded,reject,role,
      wants:matches(positive),targets:namedJobs(clean(maskIdentity(s.goal,role)).toLowerCase(),directory),
      priorities:active(s.priority,Object.keys(values))};
  }
  function assess(j,s,info,review=false){
    const {like,dislike,positive,negative,wants,excluded,reject}=info;
    const focus=!review&&j.name!==info.role?.name&&names(j).includes(s.focus);
    if(!review&&excluded.has(j.name)&&(!focus||names(j).some(x=>reject.has(x))||marked(jobTerms(j),negative)))return;
    const direct=labels.filter(k=>core[k].has(j.name));
    const related=labels.filter(k=>!direct.includes(k)&&activities[k][1].test([j.name,j.work,j.skills].join(' ')));
    const tags=direct.concat(related);
    const wanted=tags.filter(k=>like.includes(k)),concern=tags.filter(k=>dislike.includes(k));
    const self=scoreSet(s,j);
    const termsForJob=jobTerms(j);
    const a=marked(termsForJob,positive);
    const target=info.targets.has(j.name);
    const terms=wants.filter(([,r])=>r.has(j.name)).map(([term])=>term);
    const b=terms[0];
    const skills=words(j.skills).filter(specificSkill);
    const c=marked(skills,positive);
    const latest=info.latest.get(j.name);
    const preferred=latest&&trialSignal[latest.feeling]>0?latest:null;
    const question=questionFor(latest,j.name);
    const compare=question&&(target||!latest.blind&&latest.focus===j.name);
    if(!review&&strictLicensed.has(j.name)&&!focus&&self.every(x=>x===null)&&!preferred&&!medicalEvidence(j.name,positive))return;
    const evidence=[];
    let rank=0;
    if(focus&&!question){rank+=24;evidence.push('你希望重点了解这个方向');}
    if(target&&a&&!question)rank+=12;
    if(wanted.length){
      rank+=wanted.reduce((n,k)=>n+(direct.includes(k)?7:3),0);
      evidence.push('你想尝试'+wanted.join('、'));
    }
    if(a||b||c){
      rank+=a?7:b?4:2;
      const clues=strings([a,...terms,c].map(x=>x?.toUpperCase()==='AI'?'AI':x));
      rank+=Math.min(4,Math.max(0,clues.length-1)*3);
      evidence.push('你提到了「'+clues.slice(0,2).join('」「')+'」');
    }
    if(preferred){
      // Earlier records with no mode stored the role selected through the first answer.
      const priorChoice=preferred.blind===undefined&&!preferred.work&&preferred.roles[0]===j.name;
      rank+=trialSignal[preferred.feeling]+(priorChoice?2:0);
      evidence.unshift('体验「'+(clean(preferred.task)||'相关任务')+'」时，你选了「'+preferred.feeling+'」');
    }
    if(self.some(x=>x!=null)){
      const filled=self.filter(x=>x!=null);
      rank+=filled.reduce((n,x)=>n+x,0)/filled.length/5-10;
      evidence.push('你评价过这个方向的日常工作');
    }
    const warn=[];
    if(concern.length){rank-=concern.reduce((n,k)=>n+(direct.includes(k)?14:6),0);warn.push('包含你想少做的「'+concern.join('、')+'」');}
    if(question)warn.push('这次感受只对应一个工作片段，先换个场景复验');
    if(excluded.has(j.name))warn.push('与你提到的排斥方向有交集');
    if(!review&&!focus&&!compare&&(warn.length&&rank<=0||self[0]!==null&&self[0]<=25))return;
    const reason=question?'待核实。'+question:evidence.length?evidence.slice(0,2).join('，')+'。':'跨领域对照体验，看看这件事是否吸引你。';
    const first=direct.some(k=>like.includes(k));
    const estimate=wanted.length&&!question?(warn.length?50:first?75:50):null;
    const fallbackIndex=fallback.indexOf(j.name);
    return {job:{...j,reason,activities:tags,matched:!!question||rank>0||evidence.length>0},
      evidence,warn,rank,estimate,self,question,focus,compare,fallbackIndex:fallbackIndex<0?100:fallbackIndex};
  }
  function choose(s,directory,info){
    const all=directory.map(j=>assess(j,s,info)).filter(Boolean);
    // Reserve a comparison slot for a disputed goal, without turning it into a recommendation.
    const other=row=>row.job.name!==info.role?.name;
    const pending=all.find(row=>other(row)&&row.question&&row.focus)||all.find(row=>other(row)&&row.compare);
    const pool=all.filter(row=>!row.question);
    const selected=[],covered=new Set(),sectors=new Set();
    while(selected.length<(pending?4:5)&&pool.length){
      let best=-1,value=-Infinity;
      // Diversity can reorder plausible matches, not displace them with filler.
      const hasMatch=pool.some(row=>row.rank>0);
      pool.forEach((row,i)=>{
        if(hasMatch&&row.rank<=0)return;
        const match=row.job.activities.some(k=>info.like.includes(k)&&!covered.has(k));
        const score=row.rank+(match?4:0)-(sectors.has(row.job.sector)?3:0)
          -(row.rank===0?row.fallbackIndex/100:0);
        if(score>value){best=i;value=score;}
      });
      const choice=pool.splice(best,1)[0];
      // Diversity is computed on the same neutral sequence, then the
      // current occupation moves to its own assessment and frees a slot.
      if(other(choice))selected.push(choice);
      choice.job.activities.forEach(k=>covered.add(k));
      sectors.add(choice.job.sector);
    }
    if(pending)selected.push(pending);
    return selected;
  }
  function pick(s,directory){
    return choose(s,directory,signals(s,directory)).map(x=>x.job);
  }
  function jobCard(row,info){
    const {job:j,warn,self,estimate,evidence}=row;
    const clues=evidence.map(x=>x+'。');
    const scores=[...self,...Array(9).fill(null)];
    if(self[0]===null&&estimate!==null){
      scores[0]=estimate;
      clues.push(estimate===75?'兴趣暂估 75，选中了该岗位的主要活动。可用自己对岗位的评价替换。':'兴趣暂估 50，只有部分活动重合，或存在不想做的部分。');
    }
    if(self.some(x=>x!=null))clues.push('岗位自评包含'+self.map((x,i)=>x===null?'':['兴趣','工作方式','价值观'][i]).filter(Boolean).join('、')+'。');
    const near=words(j.adjacent).filter(x=>x!==info.role?.name&&!info.excluded.has(x));
    const art=/维修|机械|设备|装配/.test(j.name)?3:['动手制作','自然观察'].includes(j.activities[0])?2:j.activities[0]==='研究技术'?3:
      ['分析规律','细致核对'].includes(j.activities[0])?0:1;
    return {name:j.name,art,gate:'unknown',trust:'初步',scores,why:j.reason+'主要工作是'+j.work+'。',
      gap:[...warn,'日常消耗可能来自'+j.drain,'实际要求需核对'].join('。')+'。',
      try:j.trial,evidence:clues.concat(['先用小样检验「'+j.skills+'」，不要把兴趣当作熟练度。']),near};
  }
  function assessCurrent(s={},directory=[],info=signals(s,directory)){
    if(!info.role)return null;
    const {name,job}=info.role;
    const row=job&&assess(job,s,info,true);
    const card=row?jobCard(row,info):{name,gate:'unknown',trust:'初步',scores:[...scoreSet(s,{name}),...Array(9).fill(null)],
      why:'还缺少这份工作的具体任务和反馈。',gap:'请记录哪一步最消耗你，以及它出现的频率。',
      try:'选一项每周都会做的任务，用一次交付和反馈核对能力，再记录是否愿意重复。',evidence:[],near:[]};
    if(row&&!row.evidence.length&&!row.question)card.why='仅凭岗位和年限无法判断适合度。请回想你是否愿意经常做这类任务。'+job.work+'。';
    const check=s.checks?.[name];
    if(check&&Object.hasOwn(C.gates,check.gate)&&clean(check.memo)&&Array.isArray(check.values)&&check.values.length===9&&
      Array.from(check.values).every(v=>v===null||Number.isFinite(v)&&v>=0&&v<=100)){
      card.gate=check.gate;
      card.scores.splice(3,9,...check.values);
      card.evidence.push('你提供的核对依据 · '+clean(check.memo));
    }
    if(info.excluded.has(name)||check?.gate==='blocked'){
      card.gate='blocked';
      card.why='你已标明这份工作或相关条件不合适。可以保留擅长的任务，比较其他做法。';
    }else if(row?.question){
      card.why=row.question;
    }
    return card;
  }
  function practice(j,priority){
    return {name:'试做 · '+j.name,trade:'只估算试做用时，不含入职准备。'+(priority?'重点'+values[priority]+'。':'记录愿意继续和最想交给别人的部分。'),
      steps:[
        {name:'了解工作日常',hours:[1,2],do:'对照两份相同职级的公开岗位说明，标出「'+j.work+'」相关任务。',pass:'能说出核心任务、反复出现的要求和需要另核的准入条件。'},
        {name:'尝试一项任务',hours:[1,3],do:'使用虚构或公开材料，纸面模拟。'+j.trial,pass:'保留第一版，标出独立完成、需要提示及只能线下验证的部分。'},
        {name:'决定是否深入',hours:[1,2],do:'按「'+j.entry+'」整理一页样稿或练习计划。',pass:'愿意重复且能解释过程，再换题复验。若「'+j.drain+'」难以接受，对比另一方向。'}
      ]};
  }
  function report(s,directory){
    const info=signals(s,directory),rows=choose(s,directory,info);
    const {like,dislike,priorities,feedback}=info;
    const grounded=rows.filter(r=>!r.question&&r.rank>0&&r.evidence.length);
    const pending=rows.find(r=>r.question);
    const lead=grounded[0]?.job;
    const stage=typeof s.stage==='string'&&Object.hasOwn(C.stages,s.stage)?s.stage:'均衡';
    const profile=[student(s)&&clean(s.major)&&'专业与年级 · '+clean(s.major),
      student(s)&&clean(s.intent)&&'本专业就业意愿 · '+clean(s.intent),
      clean(info.role?.background??s.background)&&'学习或工作背景 · '+clean(info.role?.background??s.background),
      like.length&&'想多做 · '+like.join('、'),dislike.length&&'想少做 · '+dislike.join('、'),
      priorities.length&&'在意 · '+priorities.join('、'),clean(s.goal)&&'当前目标 · '+clean(s.goal),
      clean(s.skills)&&'自述经历 · '+clean(s.skills),clean(s.notes)&&'个人补充 · '+clean(s.notes)].filter(Boolean);
    const trials=feedback.map(t=>['体验「'+(clean(t.task)||'任务')+'」后，你选了「'+t.feeling+'」',clean(t.answer)&&'当时的回答 · '+clean(t.answer),clean(t.reflection)&&'感受 · '+clean(t.reflection),t.work&&clean(t.note),t.checks?.length&&'本人自查 · '+t.checks.map(clean).join('、'),t.transfer&&'换题练习'+(t.transferHelp?'（曾咨询顾问）':'')+' · '+clean(t.transfer)].filter(Boolean).join('。'));
    const priority=priorities[0];
    const p={version:1,title:lead?'先试试'+lead.name:'先找一件想试的事',
      stage,mode:clean(s.mode)||'探索版',profile,trials,
      summary:lead?lead.reason+'可以从「'+lead.work+'」开始。先试做，再判断是否愿意把它变成日常。':'现在线索还不够。先选一个感兴趣的活动，再试一个工作片段。',
      jobs:rows.map(row=>jobCard(row,info)),routes:grounded.slice(0,2).map(r=>practice(r.job,priority)),
      questions:lead?['如果「'+lead.drain+'」每周都会出现，你还愿意继续吗？','上次做类似任务时，哪些环节是你独立完成的？']:['最近一次做什么事情时，你愿意多花十分钟？'],
      actions:lead?['7 天内 · 完成一次纸面模拟。'+lead.trial,'30 天内 · 为「'+lead.entry+'」准备一个可核对的样稿或步骤说明。','90 天内 · 核实岗位条件，结合第二次试做决定深入或换方向。']:['挑一件想尝试的任务，记录愿意再做与想跳过的部分。'],
      sources:['依据本次选择和内置工作任务档案生成。兴趣暂估仅供探索，未核实当地招聘、收入或准入资格。']};
    if(info.role){
      p.currentRole=info.role.name;
      p.currentAssessment=assessCurrent(s,directory,info);
    }
    if(pending){
      p.questions.unshift(pending.question);
      if(!lead){
        p.title='先弄清哪一步让你想停下来';
        p.summary='「'+pending.job.name+'」先留作对照。这次只试了其中一段工作。';
        p.actions=['换个场景试一次同类任务，记下愿意重复的部分和最想交给别人的部分。'];
      }
    }
    if(!lead)p.hold='暂不下结论。可更换场景或补充一段经历。';
    const hours=Number(s.hours);
    if(Number.isFinite(hours)&&hours>=.5&&hours<=112)p.hours=hours;
    return C.validate(p);
  }
  return {pick,report,redact,preferences,conflict,hasTerm,specificSkill,current,maskIdentity,blindState,assessCurrent};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Finder;
