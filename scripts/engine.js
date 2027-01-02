'use strict';
// One scoring implementation for the command line and the offline journal.
const Compass = (() => {
  const stages = {
    '在校探索':[40,10,40,10], '应届求职':[35,20,30,15], '职场探索':[30,25,25,20],
    '在职转行':[25,30,20,25], '职业突破':[25,25,30,20], '急需就业':[15,40,10,35],
    '收入优先':[15,30,10,45], '兴趣优先':[55,10,25,10], '均衡':[25,25,25,25]
  };
  const sub = [[40,30,30],[50,30,20],[40,30,30],[40,30,30]];
  const axes = ['个人适合','当前胜任','发展潜力','现实可行'];
  const dims = ['核心兴趣','工作方式','价值观','核心任务','知识工具','实践经历','学习迁移','投入意愿','成长空间','收入匹配','就业机会','转型成本可承受度'];
  const labels = ['适合我','现在能做','值得培养','综合推荐'];
  const gates = {open:'可尝试进入',bridge:'需先补足',blocked:'受限',unknown:'门槛待核实'};
  function check(ok,msg) { if(!ok) throw Error(msg); }
  const num = x => typeof x==='number' && Number.isFinite(x);
  const val = x => typeof x==='string' && !!x.trim();
  const list = a => Array.isArray(a) && a.every(val);
  const inRange=(x,min,max)=>num(x)&&x>=min&&x<=max;
  const vector=(x,n,missing=true)=>Array.isArray(x)&&x.length===n&&Array.from(x).every(v=>inRange(v,0,100)||(missing&&v===null));
  function weights(w) { check(vector(w,4,false)&&Math.abs(w.reduce((s,x)=>s+x,0)-100)<1e-6,'四个非负权重之和须为 100');return w; }
  // Only the current weekly budget follows the slider. Preserve work shifts,
  // past observations, job evidence and other time estimates verbatim.
  function weeklyText(value,hours){
    if(typeof value!=='string'||!inRange(hours,0.5,112))return value;
    return value.replace(/[^，,。；;！!?？\n]+/g,part=>{
      if(/曾经|曾在|过去|以往|此前|当时|以前|原来|原先|历史|上次|之前|原计划|要求|至少|不得少于|不超过|上限|加班|排班/.test(part))return part;
      const budget=/((?:每周|每星期|一周|(?<=[用按])本周)(?:\s*(?:预计|计划|愿意))?(?:\s*(?:能够|能|可以|可))?(?:\s*(?:有效|可用|空余))?(?:\s*(?:投入|安排|拿出|抽出|留出|有|用))?(?:\s*时间)?(?:\s*(?:为|是|约|大约|[：:]))?\s*)(\d+(?:\.\d+)?)(\s*(?:个?小时|[hH](?![a-zA-Z])))/g;
      return part.replace(budget,(phrase,prefix,n,unit,offset)=>{
        const before=part.slice(0,offset).trim(),after=part.slice(offset+phrase.length).trim();
        if(!/投入|抽出|留出|拿出|安排|可用|空余|有效|愿意/.test(prefix)){
          const plan=/可投入|时间预算|可用|能拿出|计划|准备|(?:保持|按|用)$/.test(before)||/^(?:的)?(?:可用|计划|预算|转岗|投入|在职验证)/.test(after);
          if(!plan&&(before||after))return phrase;
        }
        return Number(n)===hours?phrase:prefix+hours+unit;
      });
    });
  }
  function withHours(plan,hours){
    if(!plan||!inRange(hours,0.5,112))return plan;
    const result={...plan,hours,summary:weeklyText(plan.summary,hours)};
    if(plan.profile)result.profile=plan.profile.map(t=>weeklyText(t,hours));
    if(plan.actions){
      result.actions=plan.actions.map(a=>weeklyText(a,hours));
      // Completed items use the action text as their key. A time edit must
      // preserve the checkmark without changing an archived completion.
      if(plan.completed){
        const active=new Set(result.actions),past=new Set(plan.actionHistory||[]);
        result.completed=plan.completed.map(a=>{
          const updated=weeklyText(a,hours);
          return !past.has(a)&&active.has(updated)?updated:a;
        });
      }
    }
    return result;
  }
  function average(v,w) {
    if(v.some((x,i)=>x==null&&w[i]>0))return null;
    return v.reduce((s,x,i)=>s+(x??0)*w[i],0)/100;
  }
  const roleKey=name=>name.normalize('NFKC').toLowerCase().replace(/\s/g,'');
  const partsOf=j=>sub.map((a,i)=>average(j.scores.slice(3*i,3*i+3),a));
  // Imported reports may still put the current role in jobs. Keep its evidence
  // while removing it from all boards without mutating the original document.
  function separateCurrent(p){
    if(!p?.currentRole)return p;
    const key=roleKey(p.currentRole),same=name=>roleKey(name)===key;
    const previous=p.jobs.find(j=>same(j.name));
    const jobs=p.jobs.filter(j=>!same(j.name)).map(j=>
      j.near?.some(same)?{...j,near:j.near.filter(name=>!same(name))}:j);
    const next={...p,jobs};
    if(previous&&!p.currentAssessment)next.currentAssessment={...previous,name:p.currentRole};
    if(!jobs.length&&!p.hold)next.hold='目前只有现有职业的记录。再试一种不同的工作，补充比较依据。';
    return next;
  }
  function validate(p){
    check(p?.version===1 && val(p.title)&&val(p.summary),'需要 version 1、title 和 summary');
    check(val(p.stage)&&Object.hasOwn(stages,p.stage),'未知 stage，可用 '+Object.keys(stages).join('、'));
    for(const k of ['date','mode'])if(p[k]!=null)check(val(p[k]),k+' 应为文字');
    if(p.demo!=null)check(typeof p.demo==='boolean','demo 使用布尔值');
    if(p.weights!=null)weights(p.weights);
    if(p.hold!=null)check(val(p.hold),'hold 填暂停推荐的理由或省略');
    for(const k of ['profile','questions','actions','actionHistory','history','sources','trials','completed'])if(p[k]!=null)check(list(p[k]),k+' 应为文字数组');
    if(p.hours!=null)check(inRange(p.hours,0.5,112),'hours 应为每周有效小时数');
    check(Array.isArray(p.jobs),'jobs 应为数组');
    if(p.currentRole!=null)check(val(p.currentRole)&&p.currentRole.length<=180,'currentRole 应为职业名称');
    if(p.careerIntent!=null)check(['','deepen','switch','change','unsure','explore'].includes(p.careerIntent)&&(!p.careerIntent||p.currentRole),'职业探索意愿无效');
    if(p.careerPaths!=null){
      check(Array.isArray(p.careerPaths)&&p.careerPaths.length<=12&&(!p.careerPaths.length||p.currentRole),'同职业方向须关联现有职业，最多 12 条');
      const paths=new Set();
      for(const r of p.careerPaths){
        check(val(r?.name)&&r.name.length<=180&&val(r.work)&&r.work.length<=1200&&val(r.try)&&r.try.length<=1200,'同职业方向需要名称、日常工作和验证任务');
        check(!paths.has(roleKey(r.name)),'同职业方向名称重复');paths.add(roleKey(r.name));
      }
    }
    if(p.currentAssessment!=null)check(p.currentRole&&p.currentAssessment.name===p.currentRole,'现职评估须与现有职业同名');
    if(!p.jobs.length)check(val(p.hold)||p.currentRole,'没有候选时用 hold 解释如何继续探索');
    const seen=new Set();
    for(const j of p.jobs){
      check(val(j?.name)&&!seen.has(j.name),'候选名称为空或重复');seen.add(j.name);
    }
    for(const j of p.currentAssessment?[...p.jobs,p.currentAssessment]:p.jobs){
      check(vector(j.scores,12),j.name+' 需要12项 0 到 100 的分值，缺失用 null');
      check(val(j.gate)&&Object.hasOwn(gates,j.gate),j.name+' 的 gate 无效');
      check(['初步','一般','较强'].includes(j.trust)&&val(j.why)&&val(j.gap)&&val(j.try),j.name+' 须有 trust、why、gap 和 try');
      if(j.evidence!=null)check(list(j.evidence),j.name+' evidence 为文字数组');
      if(j.near!=null)check(list(j.near),j.name+' near 为文字数组');
      if(j.art!=null)check([0,1,2,3].includes(j.art),'art 可用 0 到 3');
      if(j.earn!=null)check(vector(j.earn,6),'earn 应为六项分数');
    }
    check(Array.isArray(p.routes??[])&&Array.isArray(p.money??[]),'routes 和 money 应为数组');
    for(const r of p.routes??[]){
      check(val(r?.name)&&val(r.trade)&&Array.isArray(r.steps)&&r.steps.length,'路线需要 name、trade、steps');
      for(const k of ['bridge','fulltime'])if(r[k]!=null)check(typeof r[k]==='boolean',k+' 使用布尔值');
      if(r.cut!=null)check(inRange(r.cut,0,100),'cut 为预计最大降薪百分数');
      for(const t of r.steps){
        check(val(t?.name)&&val(t.do)&&val(t.pass),'每阶段需要 name、do、pass');
        for(const a of [t.hours,t.wait??[0,0]])check(Array.isArray(a)&&a.length===2&&a.every(n=>inRange(n,0,1e5))&&a[0]<=a[1],'工时或额外等待周数须为 [下限,上限]');
      }
    }
    check(p.baseline==null||num(p.baseline),'baseline 为当前每月净收入');
    for(const m of p.money??[]){
      check(val(m?.name)&&val(m.basis)&&['主业','副业','经营'].includes(m.kind),'收入路线需要 name、kind 和 basis');
      check(inRange(m.cost,0,1e10)&&Array.isArray(m.flow)&&m.flow.length,'收入路线须有 cost 和 flow');
      for(const segment of m.flow)check(Array.isArray(segment)&&segment.length===2&&Number.isInteger(segment[0])&&inRange(segment[0],1,36)&&num(segment[1]),'flow 需填 [月数,每月全部净现金流]');
      check(m.flow.reduce((s,x)=>s+x[0],0)<=36,'flow 最多 36 个月，最长情景不外推');
      if(m.route!=null)check(Number.isInteger(m.route)&&p.routes?.[m.route]&&m.flow.length>=2&&p.hours,'联动收入需要有效的 route 序号、每周工时和至少两段现金流');
    }
    return separateCurrent(p);
  }
  function ranks(p,w=p.weights??stages[p.stage]){
    weights(w);
    const jobs=separateCurrent(p).jobs.map(j=>{
      const parts=partsOf(j);
      const total=average(parts,w);
      const earn=j.earn?average(j.earn,[25,20,20,15,10,10]):null;
      return {...j,parts,total,earnIndex:earn};
    });
    const eligible=j=>!p.hold&&['open','bridge'].includes(j.gate);
    function board(i){
      const key=j=>i===3?j.total:j.parts[i];
      return jobs.filter(j=>key(j)!=null&&(i===1?j.gate==='open':i===3?eligible(j):true))
        .sort((a,b)=>key(b)-key(a)).map(j=>({name:j.name,value:key(j),gate:j.gate}));
    }
    const boards=[0,1,2,3].map(board);
    const earn=jobs.filter(j=>eligible(j)&&j.earnIndex!=null).sort((a,b)=>b.earnIndex-a.earnIndex).map(j=>({name:j.name,value:j.earnIndex}));
    const [first,second]=boards[3];
    let close=false;
    if(second){
      close=first.value-second.value<=3;
      const a=jobs.find(j=>j.name===first.name);
      for (let x=0;x<4;x++)for(let y=0;y<4;y++){
        if(x===y||w[x]<5)continue;
        const test=w.slice();test[x]-=5;test[y]+=5;
        const before=average(a.parts,test);
        if(before!=null&&jobs.some(j=>eligible(j)&&j!==a&&average(j.parts,test)!=null&&average(j.parts,test)>=before))close=true;
      }
    }
    return {jobs,boards,earn,close,weights:w};
  }
  function timeline(r,h){
    check(inRange(h,.5,112),'每周投入需在 0.5 至 112 小时内');
    const steps=r.steps.map(t=>[0,1].map(i=>Math.ceil(t.hours[i]/h+(t.wait?.[i]??0))));
    return {steps,total:[0,1].map(i=>steps.reduce((a,v)=>a+v[i],0))};
  }
  function cash(m,base){
    let total=-m.cost;
    const monthly=m.flow.flatMap(([n,v])=>Array(n).fill(v));
    const series=monthly.map(v=>total+=v);
    const delta=base==null?[]:series.map((v,i)=>v-(i+1)*base);
    const deficit=delta.map((d,i)=>d<0?i+1:0);
    const lastLoss=Math.max(0,...deficit);
    return {year:series[11]??null,three:series[35]??null,low:Math.min(...monthly),series,
      behind:base==null?null:Math.max(0,m.cost,...delta.map(n=>-n)),
      recovery:base==null||lastLoss===series.length?null:lastLoss+1};
  }
  // Change the paid preparation months only for scenarios expressly linked to a plan.
  function schedule(p,m,h=p.hours){
    if(m.route==null)return m;
    const high=timeline(p.routes[m.route],h).total[1];
    const months=Math.max(1,Math.ceil(high*12/52));
    const horizon=m.flow.reduce((n,[k])=>n+k,0);
    const seq=[[months,m.flow[0][1]],...m.flow.slice(1,-1),[horizon,m.flow.at(-1)[1]]];
    let left=horizon;
    const flow=[];
    for(const [n,value] of seq){
      if(left<=0)break;
      flow.push([Math.min(left,n),value]);left-=n;
    }
    return {...m,flow,months};
  }
  return {stages,axes,dims,labels,gates,sub,validate,separateCurrent,partsOf,weights,ranks,timeline,cash,schedule,weeklyText,withHours};
})();
if(typeof module!=='undefined') module.exports=Compass;
