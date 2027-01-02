'use strict';
// Explore variations of one role. These activities never contribute to fit scores.
const CareerPaths=(()=>{
  const questions={
    deepen:'把你最拿手的一步换成陌生难题，你还愿意花时间钻研吗？',
    switch:'保留同样的工作内容，换一个行业后，你最期待再做哪一步？',
    change:'离开现在的岗位后，哪种能力你想继续用，哪件事做得再好也想放下？',
    unsure:'假如明天没有熟练度优势，你还会主动选这份工作里的哪一步？',
    explore:'最近哪件事你做得很熟，哪件事即使不熟也想再试？'
  };
  const question=intent=>Object.hasOwn(questions,intent)?questions[intent]:questions.explore;
  // Intent, preferred activity, subject, direction, recurring work, low-cost trial.
  const product=[
    ['deepen','改善体验 发现需求',/体验|交互|可用性/,'用户体验产品经理','追踪用户在哪里放弃，找出值得改的一步。','选一个常用流程，画两版改法，记录新手在哪一步犹豫。'],
    ['switch','研究技术 分析规律',/AI|人工智能|大模型/i,'AI 产品经理','判断哪些任务适合交给模型，哪些结果需要复核。','用五条虚构输入试做摘要，记录遗漏和必须人工确认的字段。'],
    ['switch','组织推进 分析规律',/企业服务|企业软件|B端/i,'企业服务产品经理','处理不同使用者的权限和交接需求。','画一张报销审批图，补上退回和代办两条分支。'],
    ['deepen','分析规律',/增长|留存/,'增长产品经理','找出用户没有继续使用的原因。','模拟两组新用户的首周记录，提出一个能验证原因的实验。'],
    ['explore','动手制作 经营生意',/独立|创业|做生意/,'独立产品开发 · 创业试验','从一个小需求做到可试用的版本，再验证谁会持续用。','用一天搭一个单功能原型，观察一名志愿者能否独立用完。'],
    ['explore','表达创作 帮助他人',/咨询|培训|带教|讲课/,'产品咨询与培训','把产品取舍讲清楚，帮助团队独立做决定。','用一个虚构案例讲五分钟，再给听众一道新题，看能否复用。']
  ];
  function suggest(s={},current,directory=[]){
    const intent=s.careerIntent;
    if(typeof current?.name!=='string'||!current.name.trim()||intent==='change')return [];
    const job=directory.find(j=>j.name===current.name)||current.job;
    const role=current.name.trim(),pm=role.includes('产品经理')||/^pm$/i.test(role);
    const denied=[...(s.reject||[]),...Object.keys(s.checks||{}).filter(k=>s.checks[k]?.gate==='blocked')];
    const key=t=>String(t).toLowerCase().replace(/\s+/g,'');
    const titles=[role,...(job?.aliases||'').split('、')].filter(Boolean).map(key);
    if(denied.some(x=>titles.includes(key(x))))return [];
    const statements=[s.goal,s.notes,s.limits,s.skills,s.evidence,s.background].filter(Boolean).join('，').split(/[,，。；;！!?？\n]|但(?:是)?|不过|只想/);
    const negative=statements.filter(x=>/不想|不做|不再|不愿|不考虑|不喜欢|拒绝|避开|排斥|讨厌|不接受|没兴趣|不感兴趣/.test(x));
    if(negative.some(t=>{
      const phrase=key(t);
      if(/这行|这份工作|本职|当前岗位/.test(phrase))return true;
      if(pm&&role==='产品经理'&&/(?:ai|大模型|人工智能|体验|增长|企业服务|企业软件|b端|独立)产品经理/.test(phrase))return false;
      return titles.some(n=>phrase.includes(n));
    }))return [];
    const [a,b]=(job?.skills||'核心任务、交接').split(/[、，]/);
    const work=job?.work||'你经常独立完成的任务';
    const transfer=[
      ['switch','发现需求',/服务对象|客户群/,'换一类服务对象','保留「'+work+'」，换一类使用者。','比较两份同岗说明，分别写出对方最关心的结果和一个验收标准。'],
      ['switch','组织推进',/组织|团队/,'换一种协作方式','对比团队分工与独立负责时的日常差别。','用虚构案例画两张分工图，标出你愿意接手和希望交接的步骤。'],
      ['switch','分析规律',/行业|赛道/,'换业务场景','找另一种业务里也需要「'+a+'」的同岗任务。','对照两份招聘说明，列出可沿用的做法、资格要求和需要重学的部分。']
    ];
    const deeper=[
      ['deepen','研究技术 动手制作 分析规律',/专项|钻研/,'专项深化 · '+a,'把「'+work+'」拆成能反复练习的一步。',job?.trial?'用虚构材料做纸面演练。'+job.trial:'为一份模拟作品列两条验收标准，换一份作品再核对一次。'],
      ['deepen','改善体验 细致核对',/流程|改进/,'流程改进','找出「'+work+'」中容易返工的一步。','给一个虚构案例补一张检查单，对照原做法统计漏项。'],
      ['deepen','帮助他人 表达创作',/带教|培训/,'带教与复盘','把「'+(b||a)+'」的判断依据讲给新手听。','写一张三步指导卡，用另一份模拟材料检验是否容易照做。']
    ];
    if(/教师|老师/.test(role))deeper.unshift(['deepen','帮助他人',/课堂|教学/,'分层教学','辨别同一类错误背后的不同原因。','给两份虚构错题各写一个追问，再出一道换情境的题。']);
    if(role==='会计')deeper.unshift(['switch','分析规律',/成本|制造/,'制造业成本核算','追踪材料和工时怎样进入产品成本。','用两张虚构工单分摊同一笔费用，解释分摊方法如何改变结果。']);
    if(/医师|护士|药师/.test(role))deeper.unshift(['deepen','帮助他人',/交接|沟通/,'交接质量','核实职责与资质边界，减少信息遗漏。','用虚构的预约变更记录写交接单，仅练沟通，不涉及诊疗。']);
    const rows=pm?[...product,...transfer,...deeper]:[...deeper,...transfer];
    const wanted=statements.filter(t=>!negative.includes(t)).join('，');
    const avoid=[...negative,...denied,s.tiring].filter(Boolean);
    return rows.flatMap(([type,tags,re,name,work,trial],i)=>{
      const matches=x=>tags.split(' ').some(k=>x?.includes(k));
      if(titles.includes(key(name))||matches(s.dislike)||avoid.some(t=>re.test(t)||key(t).includes(key(name))))return [];
      const primary=type===intent&&intent!=='explore';
      const score=(primary?10:0)+(matches(s.like)?3:0)+(re.test(wanted)?4:0)-(pm&&i>=product.length?8:0);
      return [{score,path:{name,work,try:trial}}];
    }).sort((x,y)=>y.score-x.score).slice(0,3).map(x=>x.path);
  }
  return {suggest,question};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CareerPaths;
