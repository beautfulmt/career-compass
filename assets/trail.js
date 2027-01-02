(()=>{
'use strict';
const boot=JSON.parse($('boot').textContent), online=!!boot.token&&location.protocol==='http:';
const isDoubao=online&&boot.kind==='doubao';
const standalone=online&&['workbuddy','dsh'].includes(boot.kind);
const pageKey=()=>isDoubao?Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''):'';
let thread={key:pageKey(),started:false},previousThread=null,blindTask=null;
function clearThread(){
  busy?.abort();busy=null;
  thread={key:pageKey(),started:false};records=[];draft=null;lastPacket=null;
  sessionMode='ask';coach.replaceChildren();
}
function syncThread(){
  const next=trial?.blind?trial:null;
  if(next===blindTask)return;
  if(blindTask){
    clearThread();
    if(previousThread)({thread,records,draft}=previousThread);
    previousThread=null;
  }
  if(next){
    previousThread={thread,records,draft};
    clearThread();
  }
  blindTask=next;
}
const app=$('trail'),shelf=$('tourTools'),sheet=$('sheet'),coach=$('coach'),journal=$('reportView');
const W=Practice.work;
const studentStage=state=>['在校探索','应届求职'].includes(state.stage);
const modes=['轻量版','深度版','长期版'],names=['起点','找兴趣','做体验','看方向','定计划'];
const events=[
 ['发现需求','听一位顾客讲烦恼'],['分析规律','从数据里找原因'],['表达创作','拍一段有意思的短片'],
 ['动手制作','亲手做一件器物'],['帮助他人','把难题讲给新手'],['组织推进','带团队把计划做完'],
 ['经营生意','试着开一家小店'],['改善体验','让一个操作更顺手'],['研究技术','弄懂机器的原理'],
 ['自然观察','记录环境里的变化'],['细致核对','找出细小的偏差'],['说服沟通','让分歧双方谈拢']
];
const imgs=[0,1,2,3,4,5,6,7,8,9,10,11];
const priorities=['创造价值','稳定收入','自主安排','持续成长','生活平衡','专业认可'];
const feelings=['想再试一次','感兴趣但需要帮助','能做但有点累','不想再做'];
const directions={deepen:'继续深耕',switch:'同岗位换赛道',change:'探索其他职业',unsure:'先判断是否适合',explore:'都想看看'};
const drivers=['依然喜欢','更多是熟练','两者都有','还说不清'];
const text=(v,n=2400)=>typeof v==='string'?v.trim().slice(0,n):'';
const strings=(x,n=30)=>Array.isArray(x)?x.slice(0,n).map(y=>text(y,700)).filter(Boolean):[];
// Do not feed a student's major or a constraint back into the matcher's free text.
const profileFields=[['专业与年级 · ','major'],['本专业就业意愿 · ','intent'],['现实底线 · ','limits']];
function splitProfile(p){
  const fields={},lines=[];
  for(const line of p.profile||[]){
    const entry=profileFields.find(([label])=>line.startsWith(label));
    if(entry)fields[entry[1]]=text(line.slice(entry[0].length));
    else lines.push(line);
  }
  return {...fields,lines,background:lines.join('。').replace(/。{2,}/g,'。')};
}
const fullProfile=p=>(p.profile||[]).join('。');
const matchesProfile=(value,p)=>[splitProfile(p).background,fullProfile(p),fullProfile(p).replace(/。{2,}/g,'。')].some(v=>text(v)===text(value));
function currentField(state,key){
  const value=state[key],old=state.imported;
  if(key==='goal'&&old&&(studentStage(old)||old.currentRole)&&value===text(old.summary)){
    const line=old.profile?.find(x=>x.startsWith('当前目标 · '));
    if(line)return text(line.slice('当前目标 · '.length));
    // A previous offline recommendation is not the student's stated goal.
    if(old.currentRole||old.sources?.some(x=>x.includes('内置工作任务档案生成')))return '';
  }
  const fromProfile=old&&(key==='background'&&matchesProfile(value,old)||key==='goal'&&value===text(old.summary));
  return fromProfile?C.weeklyText(value,state.hours):value;
}
const trialCount=()=>s.trials.length+(s.imported?.trials?.length||0);
const act=(name,label,cls='')=>`<button class="${cls}" data-act="${name}">${esc(label)}</button>`;
const title=(small,large,desc='')=>`<div class="t-eyebrow">${esc(small)}</div><h1>${esc(large)}</h1>${desc?`<p>${esc(desc)}</p>`:''}`;
const field=(key,label,hint='',area=false)=>`<label>${esc(label)}${area?`<textarea data-bind="${key}" rows="3" maxlength="2300" placeholder="${esc(hint)}">${esc(s[key])}</textarea>`:`<input data-bind="${key}" type="text" maxlength="500" value="${esc(currentField(s,key))}" placeholder="${esc(hint)}">`}</label>`;
const tags=(options,k,val)=>`<div class="tagset">${options.map((n,i)=>`<button class="${val.includes(n)?'tag-on':''}" aria-pressed="${val.includes(n)}" data-act="${k}:${i}">${esc(n)}</button>`).join('')}</div>`;
const vpic=i=>i===9?'<div class="islet" aria-hidden="true"></div>':i>9?`<div class="art" style="background-position:${i===10?0:100}% 0%" aria-hidden="true"></div>`:`<div class="vignette" style="--cx:${i%3*50}%;--cy:${Math.floor(i/3)*50}%" aria-hidden="true"></div>`;
const line=(k,v)=>v?`<div class="item"><b>${esc(k)}</b>${esc(v)}</div>`:'';
let s,step=-1,avoid=false,trial=null,records=[],busy=null,preview=null,reportState=null,savedReport=null,toastTimer,dirty=false,historyVersion=0;
// A service can restart on the same port. Never reuse an unscoped draft or
// save a session token. Offline pages are isolated by their file path.
const draftScope=/^[a-f0-9]{32}$/.test(boot.draftId||'')
  ? (boot.seed?'seed:':'service:')+boot.draftId
  : boot.token||boot.seed?'':'offline:'+(location.pathname||'/');
const draftKey='career-compass-draft-v3:'+draftScope;
let draftStore=null;
function journeyData(exporting=false){
  const pending=trial?{blind:trial.blind,focus:trial.focus,answers:trial.answers,hints:trial.hints,skip:trial.skip,id:trial.t.id,...(trial.work?{work:true,sheets:trial.sheets,inputs:trial.inputs,notes:trial.notes,enjoy:trial.enjoy,drain:trial.drain,feeling:trial.feeling,marked:trial.marked}:{})}:null;
  return {journey:2,state:s,step,pending,accepted:preview,report:savedReport||(exporting&&!pending?doc():null)};
}
function saveDraft(){
  if(!draftStore)return;
  try{
    const data={...journeyData(),journal:!journal.hidden&&!trial,avoid,dirty};
    if(data.journal&&p)data.report=snapshot();
    draftStore.setItem(draftKey,JSON.stringify(data));
  }catch{
    // Quota failures leave the previous person's data untouched unless removed.
    dropDraft();draftStore=null;
    message('当前无法暂存，请在刷新前保存旅程。');
  }
}
function dropDraft(){
  try{draftStore?.removeItem(draftKey)}catch{draftStore=null}
}
function reset(){
  return {stage:'均衡',mode:'深度版',currentRole:'',careerIntent:'',driver:'',pathName:'',background:'',goal:'',tiring:'',evidence:'',limits:'',major:'',intent:'',like:[],dislike:[],skills:'',priority:[],notes:'',focus:'',reject:[],trials:[],hours:8,ratings:Object.create(null),checks:Object.create(null),imported:null,progress:[],recap:[],completed:[]};
}
s=reset();
function message(t){clearTimeout(toastTimer);$('toast').textContent=t;toastTimer=setTimeout(()=>$('toast').textContent='',3400)}
function contents(label,body){
  sheet.innerHTML=`<div class="t-head"><h2>${esc(label)}</h2>${act('close','关闭','bare')}</div><main>${body}</main>`;
  if(!sheet.open)sheet.showModal();
}
function warn(t){const spot=$('sheetWarn');if(spot)spot.textContent=t;else message(t);}
function touch({keepAdvice=false}={}){dirty=true;savedReport=null;if(!keepAdvice)preview=null;historyVersion++;saveDraft()}
function toggle(a,x){const i=a.indexOf(x);if(i<0)a.push(x);else a.splice(i,1)}
function modeName(){return s.mode||modes[1]}
function home(){
  const resume=s.progress.length||trial||s.currentRole||s.background||s.like.length||s.goal||s.priority.length||s.major||s.stage!=='均衡';
  const next=trial?2:Math.min(4,s.progress.length?Math.max(...s.progress)+1:(s.like.length?1:0));
  const cta=resume?act('page:'+next,'继续探索  →','red'):boot.seed?act('seed','接着上次，去做盲测  →','red'):act('page:0','开始探索  →','red');
  return `<div class="t-intro"><div class="t-head"><div><h1>去看看，哪种工作适合你？</h1>
  <p>${resume?`你已完成 ${s.progress.length} 站，记录了 ${trialCount()} 次体验。`:boot.seed?'已备好上次访谈的摘要。可以接着体验，也可以从头开始。':'试做一份模拟委托，看看哪些事你愿意再做一次。'}</p></div><div class="t-group">
  ${!resume&&boot.seed?act('page:0','从头开始'):''}${cta}</div></div></div>
  <div class="island" aria-label="五站职业探索地图">${[[11,48],[29,17],[43,45],[69,14],[91,24]].map(([x,y],i)=>
    `<button class="pin ${next===i?'active':''}" data-act="page:${i}" style="--x:${x}%;--y:${y}%"><span>${s.progress.includes(i)?'✓':i+1}</span>${names[i]}</button>`).join('')}</div>
  <div class="t-modes">${['约 10 分钟 · 找一条方向','约 30 至 60 分钟 · 对照不同体验','分几次进行 · 记录实践与变化'].map((x,i)=>`<button aria-pressed="${s.mode===modes[i]}" class="t-mode ${s.mode===modes[i]?'chosen':''}" data-act="mode:${i}"><i class="t-radio"></i><div><b>${modes[i]}</b><small>${x}</small></div></button>`).join('')}</div>
  <div class="t-row"><small>点地图可以跳站。${online?'主动发送时才会调用 '+esc(boot.provider)+'。':'本页离线可用。'}</small><div class="t-group">${act('import','载入档案','bare')}${resume?act('reset','重新开始','bare'):''}</div></div>`;
}
function profile(){
  if(trial?.work&&step===2)return deskSide();

  const last=s.trials.at(-1);
  const top=s.like.filter(x=>!s.dislike.includes(x)).slice(0,4);
  const role=current();
  return `<div class="t-row"><h3>我的画像</h3><small>${s.progress.length} / 5 站</small></div>
    <div class="t-meter"><i style="width:${s.progress.length*20}%"></i></div>
    ${role?line('职业起点',[role.name,directions[s.careerIntent]].filter(Boolean).join(' · ')):''}
    ${line('想弄清',currentField(s,'goal')||'还在探索，先凭直觉选。')}${line('愿意多做',top.join('、'))}
    ${line('想少做',s.dislike.join('、'))}${line('优先考虑',s.priority.slice(0,2).join('、'))}
    ${line('已经试过',last?last.task+' · '+last.feeling:'')}${line('我的补充',s.notes.slice(0,95))}
    ${s.skills||s.background?`<details><summary>已有经历</summary><p class="t-small">${esc([currentField(s,'background'),s.skills].filter(Boolean).join('。'))}</p></details>`:''}
    <div class="t-group">${act('correct','补充或纠正')}${online?act('reflect','请 AI 解读','go'):act('localGuide','查看本地线索','go')}</div>`;
}
function footer(nextLabel='下一站',other=''){return `<div class="end-row">${act('page:'+(step-1),step?'上一步':'地图','bare')}<div class="t-group">${other}${act('next',nextLabel+'  →','go')}</div></div>`}
function current(state=s){
  return studentStage(state)?null:Finder.current(background(state),directory);
}
function isCurrent(name,role){
  if(!role||!name)return false;
  const key=x=>x.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  return [role.name,...(role.job?.aliases||'').split('、')].some(x=>x&&key(x)===key(name));
}
function directionChoices(){
  const role=current();
  if(!role)return '';
  return `<div class="t-title">接下来，你想怎么探索「${esc(role.name)}」？</div>
    <div class="tagset">${Object.entries(directions).map(([key,label])=>`<button class="${s.careerIntent===key?'tag-on':''}" data-act="direction:${key}" aria-pressed="${s.careerIntent===key}">${label}</button>`).join('')}</div>`;
}
function jobField(){
  return `<label>现在或上一份工作<input type="text" list="occupationsNow" maxlength="180" data-bind="currentRole" placeholder="例如产品经理，也可以自己填写" value="${esc(s.currentRole)}"></label>
    <datalist id="occupationsNow">${directory.map(j=>`<option value="${esc(j.name)}"></option>`).join('')}</datalist>
    <div id="directionChoices">${directionChoices()}</div>`;
}
function start(){
  const newGrad=['应届求职','在校探索'].includes(s.stage);
  return `${title('01　/　'+modeName(),'你现在站在哪儿？','选最接近当下的状态。不必有实习或工作经验。想不起来的可以先跳过。')}
    ${tags(Object.keys(C.stages),'stage',[s.stage])}
    <div class="t-form">
      ${newGrad?field('major','你学的专业与年级','比如工业设计，大四')+'<div class="t-title">想做专业相关的工作吗？</div>'+tags(['很想','也看其他方向','准备跨专业','还不了解'],'intent',[s.intent]):''}
      ${newGrad?'':jobField()}
      ${field('background',newGrad?'上次小组作业、社团活动或生活里，你主动揽了哪件事？':'在哪个行业做了多久？主要负责什么？',newGrad?'比如给室友讲一道题，或一个人把出游路线排好':'如在线教育 5 年，访谈用户、设计和改进直播课堂')}
      ${field('goal','这次最想弄清什么？','比如，我擅长什么，还能做哪些工作？')}
      ${field('skills',newGrad?'同学最常请你帮什么忙？上次你怎么做的？':'身边人常请你帮忙解决什么？上次你怎么做的？',newGrad?'比如把复习资料讲明白，后来同学能自己解题了':'选一件你亲手完成的小事，写下结果或反馈。',true)}
      <details class="work-more" ${s.mode!=='轻量版'?'open':''}><summary>再想两个生活片段</summary>
        ${field('evidence','没人催，也愿意多花时间做什么？','回忆最近一次，具体到哪一步。')}
        ${field('tiring','哪件事你做得好，却不愿经常做？','比如每次都能把活动组织好，但最怕催人。')}
      </details>
    </div>${footer('看看工作场景',act('blind','直接盲测'))}`;
}
function interest(){
  return `${title('02　/　挑选场景',avoid?'哪几件事，你想少做一点？':'空出一个下午，你想做什么？','点选感兴趣的场景，选错了可以取消。会做和愿意做可以分开考虑。')}
    <div class="t-group" style="margin:0 0 16px">${act('likes','愿意做 · '+s.like.length,avoid?'':'go')}${act('dislikes','想少做 · '+s.dislike.length,avoid?'go':'')}</div>
    <div class="t-cards">${events.map(([key,x],i)=>`<button data-act="activity:${i}" aria-pressed="${(avoid?s.dislike:s.like).includes(key)}" class="scene ${s.like.includes(key)?'tag-on':s.dislike.includes(key)?'tag-no':''}">${vpic(imgs[i])}<div><b>${key}</b><small>${x}</small></div></button>`).join('')}</div>
    <div class="t-title">一份长久的工作，你最在意什么？</div>${tags(priorities,'priority',s.priority)}
    <div id="order">${order()}</div>${footer('进入工作现场')}`;
}
function order(){
  if(s.priority.length<2)return '';
  return `<p class="t-small" style="margin-top:16px">拖动或点箭头，最重要的放在最上面。</p>${s.priority.map((x,i)=>`<div class="rankpick" draggable="true" data-idx="${i}"><span class="num">${i+1}</span><strong>${x}</strong><button aria-label="上移${x}" ${i?'':'disabled'} data-act="up:${i}">↑</button><button aria-label="下移${x}" ${i===s.priority.length-1?'disabled':''} data-act="down:${i}">↓</button></div>`).join('')}`;
}
function jobDirectory(state=s){
  const role=current(state);
  if(!state.imported&&(!role||role.job))return directory;
  // Imported occupations may be more specific than a built-in title.
  const extra=(state.imported?.jobs||[]).filter(j=>!directory.some(r=>r.name===j.name)).map(j=>({
    name:j.name,sector:'导入的方向',work:j.why,drain:j.gap,trial:j.try,entry:j.try,
    skills:'',aliases:'',adjacent:(j.near||[]).join('、')
  }));
  if(role&&!role.job&&!extra.some(j=>j.name===role.name))extra.push({
    name:role.name,sector:'现有职业',aliases:'',adjacent:'',skills:'',work:'回忆一项常做的实际任务',
    drain:'需要反复做但不愿继续的步骤',trial:'选一项你上周完成的核心任务，写出要求与交付物。',entry:'一份脱敏的工作小样'
  });
  return [...directory,...extra];
}
function freshPractice(blind,focus='',activity=''){
  const source={...background(),focus:blind?'':focus};
  const jobs=jobDirectory();
  if(activity)Object.assign(source,{like:[activity],practiceActivity:activity});
  const exact=!blind&&focus&&jobs.find(x=>x.name===focus||x.aliases.split('、').includes(focus));
  if(exact){source.reject=s.reject.filter(x=>x!==exact.name);source.trials=s.trials.filter(t=>t.id!=='R:'+exact.name)}
  const t=Practice.choose(source,boot.tasks,jobs);
  trial=makeWork(t,blind,focus);
  if(!t){trial=null;message('已完成当前题库，可以回顾已做的体验。');return;}
  dirty=true;historyVersion++;lastPacket=null;go(2);
}
function swapTask(){
    const {blind,focus}=trial;
    const skip=[...trial.skip,trial.t.id];
    const t=Practice.choose({...background(),focus:blind?'':focus,trials:[...s.trials,...skip.map(id=>({id}))]},boot.tasks,jobDirectory());
    if(!t)return message('目前没有更多题目了。');
    trial=makeWork(t,blind,focus,skip);
    if(!blind&&!t.roles.includes(focus)){trial.focus='';message('该职业的专属场景已体验完，为你切换到相近工作场景。')}
    touch();return go(2);

}
function makeWork(t,blind,focus,skip=[]){
  return {t,blind,focus,work:true,skip,hints:[],answers:[],notes:[],sheets:[[],[],[]],inputs:['','','',''],enjoy:'',drain:'',feeling:'',marked:[]};
}
function hintIndices(data){
  return Array.isArray(data)?[...new Set(data.filter(n=>Number.isInteger(n)&&n>=0&&n<4))]:[];
}
function markHelp(){
  if(!trial||trial.answers.length>=(trial.work?W.count(trial.t):2))return;
  if(!trial.hints.includes(trial.answers.length))trial.hints.push(trial.answers.length);
  saveDraft();
}
function publicWork(){
  const {t,answers,notes}=trial;
  const {info,label,ask,metrics}=W.step(t,answers,notes);
  return {info:info.map(redact),label,ask,...(metrics?{metrics}:{}),notes:notes.map(redact),answered:answers.map(redact)};
}
function submittedMaterials(t,answers){
  const result=[];
  for(let i=0;i<W.count(t);i++){
    const step=W.step(t,answers.slice(0,i));
    result.push(text(redact(step.info[i]),1600),text(redact(step.ask),700));
  }
  return result;
}
function workNote(t,hints,observed){
  const help=hints.length?'查看过提示或顾问的环节 · '+hints.map(i=>W.labels(t)[i]).join('、'):'未使用页内提示。作品仍需实际核对。';
  return help+(observed.length?' 表格核对 · '+observed.join('、'):'');
}
function savedSheets(t,sheets){
  return [0,1,2].map(i=>{
    const grid=W.grid(t.id,i);
    if(!grid)return [];
    return Array.from({length:grid[1].length*grid[2].length},(_,k)=>redact(text(sheets?.[i]?.[k],75)).trim());
  });
}
function restoredWork(t,state){
  const id=text(t.id),answer=text(t.answer,8200),hints=hintIndices(t.hints).filter(i=>i<W.count({id}));
  const sheets=savedSheets({id},t.sheets);
  // Only recompute observations for a sheet contained in the submitted work.
  // Older journeys may carry free-form claims but no verifiable cells.
  sheets.forEach((cells,i)=>{
    const grid=W.worksheet(id,i,cells);
    if(grid&&!redact(answer).includes(grid))sheets[i]=[];
  });
  const observed=W.observed(id,sheets);
  let assignment=Array.isArray(t.assignment)?t.assignment.slice(0,8).map(v=>text(redact(text(v)),1600)):[];
  if(assignment.length!==W.count({id})*2||!assignment.every(Boolean)){
    const original=id&&Practice.choose({},boot.tasks,jobDirectory(state),id);
    const proposal=answer.match(/(?:^|\n)试点方案 · ([\s\S]*?)\n回应质疑 · /);
    assignment=original?.id===id?submittedMaterials(original,['',proposal?.[1]||'','']):[];
    if(id==='T01'&&assignment.length&&!proposal)assignment[4]=W.packet({id}).change;
  }
  return {work:true,answer,assignment,sheets,observed,hints,note:workNote({id},hints,observed),
    notes:strings(t.notes,8).map(redact),enjoy:text(t.enjoy,240),drain:text(t.drain,240),checks:strings(t.checks,3),
    transfer:text(t.transfer,900),transferDraft:text(t.transferDraft,900),transferHelp:!!t.transferHelp};
}
function reviewEvidence(t){
  const k=W.packet({id:t.id,prompt:t.task,observe:''});
  return {assignment:t.assignment, ...(t.id==='T01'?{notes:t.notes,metrics:W.step(t,['','','']).metrics}:{}),
    liked:t.enjoy,draining:t.drain,selfChecked:t.checks,verifiedCells:t.observed||[],helpedSteps:t.hints.map(i=>W.labels(t)[i]),
    ...(t.transfer?{method:k.lesson,newTask:k.transfer,practice:t.transfer,askedCoach:t.transferHelp}:{})};
}
function deskSide(){
  const {answers,t}=trial,labels=W.labels(t);
  return `<h3>这次委托</h3><ol class="desk-list">${labels.concat('回看感受').map((x,i)=>
    `<li class="${i===answers.length?'active':''}"><span>${i<answers.length?'✓':i+1}</span>${x}${trial.hints.includes(i)?' · 有提示':''}</li>`).join('')}</ol>
    <div class="t-group">${act('pause','稍后继续')}${act('leaveWork','退出','bare')}</div>`;
}
function workInput(el,b){
  if(!trial?.work&&el.id==='transferDraft'&&s.trials.at(-1)?.work){
    s.trials.at(-1).transferDraft=el.value.slice(0,900);dirty=true;saveDraft();return true;
  }
  if(!trial?.work)return false;
  if(b.sheetCell!=null){
    const n=trial.answers.length,values=trial.sheets[n];
    values[+b.sheetCell]=el.value.slice(0,75);
    const p=$('workPreview');
    if(p){p.textContent=W.checkSheet(trial.t.id,n,values);p.hidden=!p.textContent}
  }else if(el.id==='draftWork'){
    const n=trial.answers.length;
    trial.inputs[n]=el.value.slice(0,1200);
    const p=$('workPreview');
    if(p){p.textContent=W.checkSheet(trial.t.id,n,trial.sheets[n])||W.preview(trial.t.id,n,el.value);p.hidden=!p.textContent}
  }else if(b.feelField&&['enjoy','drain'].includes(b.feelField)){trial[b.feelField]=el.value.slice(0,240)}
  else if(b.verify!=null){
    const j=+b.verify;
    trial.marked=trial.marked.filter(x=>x!==j);
    if(el.checked)trial.marked.push(j);
  }else return false;
  dirty=true;saveDraft();return true;
}
function worksheetView(id,n){
  const spec=W.grid(id,n);if(!spec)return '';
  const [caption,cols,rows]=spec;
  const values=trial.sheets[n];
  return `<table class="work-grid"><thead><tr><th>${caption}</th>${cols.map(c=>'<th>'+esc(c)+'</th>').join('')}</tr></thead>
    <tbody>${rows.map((row,r)=>`<tr><th scope="row">${row}</th>${cols.map((col,c)=>{
      const pos=r*cols.length+c;
      return `<td><input type="text" maxlength="75" aria-label="${esc(row+' '+col)}" data-sheet-cell="${pos}" value="${esc(values[pos])}"></td>`
    }).join('')}</tr>`).join('')}</tbody></table>`;
}
function workDesk(){
  const {t,answers,blind,focus,inputs,hints,notes}=trial,n=answers.length,r=W.step(t,answers,notes);
  const pm=t.id==='T01',live=pm&&n===0;
  const past=answers.map((x,i)=>`<div class="desk-old"><b>${esc(W.labels(t)[i])}</b><p>${esc(r.info[i])}</p><p class="draft-paper">${esc(x)}</p></div>`).join('');
  const questions=notes.map(x=>`<p class="draft-paper">${esc(x)}</p>`).join('');
  const history=`<details class="desk-history" ${n===1&&!pm?'open':''}><summary>委托和我的草稿</summary>${questions}${past}</details>`;
  if(r.done){
    const toggle=`<div class="tagset">${feelings.map((x,i)=>`<button data-act="repeat:${i}" aria-pressed="${trial.feeling===x}" class="${trial.feeling===x?'tag-on':''}">${esc(x)}</button>`).join('')}</div>`;
    return `${title('03　/　回看感受','如果明天还要做，你愿意吗？')}
      ${toggle}<div class="t-form">${[['enjoy','最投入的是哪一步？'],['drain','哪一步最想交给别人？']].map(([k,x])=>
        `<label>${x}<input type="text" data-feel-field="${k}" maxlength="240" value="${esc(trial[k])}" placeholder="选填，具体到一个动作"></label>`).join('')}</div>
      ${history}
      ${trial.feeling?`<div class="t-title">回看作品，勾出你实际做到了的部分</div>
      <p class="t-small">自查可跳过。${hints.length?'提示记录会保留。':'暂时不确定的先留空。'}</p>
      ${W.checks(t).map((x,i)=>`<label class="desk-check"><input type="checkbox" data-verify="${i}" ${trial.marked.includes(i)?'checked':''}>${esc(x)}</label>`).join('')}
      `:''}
      <div class="end-row">${act('revise',trial.feeling?'按自查提示修改':'返回修改','bare')}${act('deliver','看看我的特点','go')}</div>`;
  }
  const stats=r.metrics?`<table class="evidence-grid"><thead><tr><th>日均</th><th>试点前</th><th>试点后</th></tr></thead><tbody>${r.metrics.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')}</tbody></table>`:'';
  const worksheet=worksheetView(t.id,n);
  const preview=W.checkSheet(t.id,n,trial.sheets[n])||W.preview(t.id,n,inputs[n]);
  const heading=blind?'职业盲测':focus||'职业体验';
  const read=`<div class="work-brief"><span class="t-eyebrow">${['模拟委托','补充材料','新情况','试点记录'][n]}</span><p>${esc(r.info[n])}</p>${stats}</div>`;
  const button=live?'结束走访，汇总材料':n===0?'提交，查看补充材料':n===1?'提交初稿':pm&&n===2?'发送回复':'完成交付';
  const placeholder=live?'直接写下问题，可以多次追问。':n===0?'用自己的话写。想不出来可以先看提示。':worksheet?'表格会一起提交。在这里补充说明，也可以直接写完整内容。':n===1?'在这里写第一版，先做到对方可以拿去用。':n===2?'写下你会交给对方的内容。':'直接写给校方。';
  return `${title(heading+'　/　'+(n+1)+' / '+W.count(t),r.label)}
    ${n?history:''}${n>1?`<div class="work-prior"><small>${esc(W.labels(t)[n-1])}</small><p>${esc(answers[n-1])}</p></div>`:''}${read}${live?questions:''}
    <label class="work-question" for="draftWork">${esc(r.ask)}</label>
    ${worksheet}<textarea id="draftWork" maxlength="1200" rows="${worksheet?2:n===0?3:4}" placeholder="${placeholder}">${esc(inputs[n])}</textarea>
    <div class="draft-paper" id="workPreview" aria-live="polite" ${preview?'':'hidden'}>${esc(preview)}</div>
    ${hints.includes(n)?`<div class="t-note">${esc(r.hint)}</div>`:''}
    <div class="end-row"><div class="t-group">${!n?act('switchWork','换个场景','bare'):act('revise','改上一步','bare')}${!hints.includes(n)?act('hint','给点提示','bare'):''}</div>
    <div class="t-group">${live?act('interview','发出提问',notes.length?'':'go'):''}${act('submitWork',button,live&&!notes.length?'':'go')}</div></div>`;
}
function portraitView(){
  return `<div class="insights">${W.portrait(s).map(([k,v])=>line(k,v)).join('')}</div>`;
}
function debrief(last){
  const k=W.packet({id:last.id,prompt:last.task,observe:''});
  const warning=last.blind&&['不想再做','能做但有点累'].includes(last.feeling)?'让你累的是这个动作本身，还是当时的条件？换一个情境再试，先不急着排除整个职业。':Finder.conflict(s,last.focus||s.focus);
  const previous=s.trials.slice(0,-1);
  return `${title('03　/　我的发现','这份工作里，你喜欢哪一段？',last.task+' · '+last.feeling)}
    ${portraitView()}
    <details class="work-more"><summary>回看交付和提示记录</summary><p class="draft-paper">${esc(last.answer)}</p><p>${esc(last.note)}</p></details>
    <details class="work-more" ${last.transferDraft?'open':''}><summary>学一招，换个场景再试</summary>
      <p class="t-note">${esc(k.lesson)}</p><p>${esc(k.transfer)}</p>
      ${last.transfer?`<p class="draft-paper">${esc(last.transfer)}</p><p>对照第一次的作品，哪一步这次能自己做了？</p>`:
      `<textarea aria-label="换题练习" id="transferDraft" rows="4" maxlength="900" placeholder="用刚学的方法独立试一次">${esc(last.transferDraft)}</textarea>
        <div class="t-group">${act('transfer','保留这份练习','go')}</div>`}</details>
    ${warning?`<div class="t-note">${esc(warning)}</div>`:''}
    <details class="work-more"><summary>揭晓相关职业</summary>${last.roles.map(name=>{
      const j=jobDirectory().find(x=>x.name===name);
      return j?`<p><b>${esc(name)}</b> · ${esc(j.work)}。也要面对${esc(j.drain)}。</p>`:'';
    }).join('')}<p class="t-small">同一片段可能出现在多份工作中。这次只体验了其中一部分。</p></details>
    ${previous.length?`<details class="work-more"><summary>对照之前的体验</summary>${list(previous.map(x=>x.task+' · '+x.feeling+'。'+x.reflection))}</details>`:''}
    ${last.blind?`<details class="work-more"><summary>只挑喜欢的环节，再试一份工作</summary>
        <div class="t-group">${events.map(([label],i)=>act('contrast:'+i,label)).join('')}</div></details>`:''}
    <div class="t-group">${act('blind','再试一份委托','go')}${act('explicit','指定职业')}${online?act('reflect','请顾问看作品'):''}</div>
    ${footer('结合现实看方向')}`;
}
function commitWork(){
  const {t,answers,hints,blind,focus,feeling,enjoy,drain,marked}=trial;
  if(!feeling)return message('先选一个最接近的感受，或退出这次体验。');
  const labels=W.labels(t),checks=W.checks(t).filter((_,i)=>marked.includes(i));
  const answer=answers.map((x,i)=>labels[i]+' · '+x).join('\n');
  const reflection=[enjoy&&'愿意多做 · '+enjoy,drain&&'想少做 · '+drain].filter(Boolean).join('。');
  const sheets=savedSheets(t,trial.sheets),observed=W.observed(t.id,sheets);
  const note=workNote(t,hints,observed),assignment=submittedMaterials(t,answers);
  s.trials.push({id:t.id,task:t.task,skills:t.skills,work:true,answer,reflection,feeling,observed,checks,hints,blind,focus,
    assignment,sheets,notes:trial.notes.map(redact),
    enjoy:enjoy.trim(),drain:drain.trim(),note,next:W.packet(t).transfer,roles:t.roles.slice(),transfer:'',transferDraft:'',transferHelp:false});
  trial=null;complete(2);touch();go(2);
}
function workAction(a,i){
  if(a==='transfer'){
    const last=s.trials.at(-1);
    if(!last?.work||last.transfer)return true;
    const response=text($('transferDraft').value,900);
    if(!response)message('先留下你的练习内容。');
    else{last.transfer=response;last.transferDraft='';touch();go(2,false);message('已保存。回到作品看看这次能自己做到什么。')}
    return true;
  }
  if(!trial?.work)return false;
  const {t,inputs,answers,notes}=trial,n=answers.length;
  if(a==='switchWork'||a==='leaveWork'){
    const change=a==='switchWork';
    if(!answers.length&&!inputs.some(Boolean)&&!notes.length){
      if(change){swapTask();return true}

      trial=null;touch();go(2);return true;
    }
    contents('保留这次草稿吗？',`<p>可以暂停后继续。放弃后，这次未完成的作品将不会保存。</p><div class="t-group">${act('close','继续做','go')}${act('pause','暂时离开')}${act(change?'swap':'leave','放弃草稿','bare')}</div>`);
    return true;
  }
  if(a==='revise'&&n){
    const sawChecks=!!trial.feeling;
    answers.pop();trial.marked=[];trial.feeling='';
    if(sawChecks)markHelp();
    touch();go(2);return true;
  }
  if(a==='interview'||a==='submitWork'){
    const prose=text($('draftWork').value,1200),live=t.id==='T01'&&!n;
    const grid=W.worksheet(t.id,n,trial.sheets[n]);
    const value=[grid,prose].filter(Boolean).join('\n');
    if(!value&&!(live&&notes.length)){message('写一句你的做法就好，也可以看提示。');return true}
    if(a==='interview'){
      if(!live||!value){message('请先写下新的问题。');return true}
      if(notes.length>=8){message('已记录八轮走访，可以汇总材料了。');return true}
      if(value.length>240){message('这次提问请控制在 240 字内，方便逐个核实。');return true}
      notes.push('你问「'+value+'」\n'+W.askLunch(value));
      inputs[0]='';touch();go(2,false);return true;
    }
    if(live&&notes.length&&value.length>240){message('本轮单次补充最多 240 字。');return true}
    if(live&&value&&notes.length>=8){message('走访已记录八轮。请清空输入框后汇总材料。');return true}
    const delivered=live?[...notes.map(x=>x.split('」\n')[0].slice(3)),value].filter(Boolean).join('\n').slice(0,2200):value;
    inputs[n]=prose;answers.push(delivered);touch();go(2);return true;
  }
  if(a==='repeat'){trial.feeling=feelings[i];saveDraft();go(2,false);return true}
  if(a==='deliver'&&n===W.count(t)){commitWork();return true}
  return false;
}

function practicePage(){
  if(trial?.work)return workDesk();
  const last=s.trials.at(-1);
  if(!trial){
    if(last?.work)return debrief(last);
    const count=s.mode==='轻量版'?1:2;
    return `${title('03　/　工作现场',last?'刚才，你经历了什么？':'先做一次，再看职业名称',last?'先看你的选择，也可以换一题验证。':'先接一份模拟委托，亲手交一版，再处理临时变化。写下感受后揭晓相关岗位。')}
     ${last?`<div class="practiceInfo"><div class="t-eyebrow">${esc(last.task)} · ${esc(last.feeling)}</div>
        <p>${esc(last.note)}</p><div class="t-divider"></div><small>相关岗位</small><h3>${esc(last.roles.join('、'))}</h3><p class="t-small">${esc(last.next)}</p></div>
        <details><summary>查看这次的决定</summary><p>${esc(last.answer)}</p><p class="t-small">${esc(last.reflection)}</p></details>`:''}
     ${last&&trialCount()<count?'<p class="t-note">可以换一段工作，看看同一种感受还会不会出现。</p>':''}
     <div class="t-group">${act('blind',last?'再来一次盲测':'开始盲测',last?'':'red')}${act('explicit','指定一个职业')}${last&&online?act('reflect','听听 AI 的观察'):''}</div>
     ${roleTrialOption()}
     ${trialCount()>1||s.imported?.trials?.length?`<details><summary>已体验 ${trialCount()} 次</summary>${list([...(s.imported?.trials||[]),...s.trials.map(t=>t.task+' · '+t.feeling+'。'+t.note)])}</details>`:''}
     ${footer('比较方向')}`;
  }
  const {t,answers,blind,focus}=trial,n=answers.length;
  if(n===2)return `${title('先不公布结果','如果明天还要做，你愿意吗？','选最接近的感受。前面选了哪一项，都没有标准答案。')}
    ${feelings.map((x,i)=>act('feel:'+i,x,'pick')).join('')}
    <div class="t-form"><label>最喜欢或最想交给别人的环节（可选）<textarea id="reflection" rows="2" maxlength="500"></textarea></label></div>
    <div class="end-row">${act('prevanswer','改上个选择','bare')}${act('leave','退出这题','bare')}</div>`;
  const r=Practice.round(t,n,answers[0]);
  return `${title((blind?'职业盲测':(focus||'明牌体验'))+'　/　'+(n+1)+' · 2',r.title)}
   ${n?`<div class="bio t-small">你刚才选择了「${esc(answers[0])}」</div>`:''}
   <div class="practiceInfo"><small>${n?'新情况':'模拟场景'}</small><p>${esc(r.scene)}</p></div>
   <div class="t-quote">${esc(r.ask)}</div>
   ${r.options.map((x,i)=>`<button class="pick" data-act="choice:${i}"><span class="t-number">${'ABC'[i]}</span>${esc(x)}</button>`).join('')}
   <details><summary>我有自己的做法</summary><textarea id="free" rows="3" maxlength="700" placeholder="可以用一句话说明"></textarea>${act('custom','用我的方案','go')}</details>
   ${trial.hints.includes(n)?`<div class="t-note">${esc(r.hint)}</div>`:act('hint','给一点提示','bare')}
   <div class="end-row">${n?act('prevanswer','改上个选择','bare'):act('swap','换个场景','bare')}${act('pause','暂停这题','bare')}</div>`;
}
function finishPractice(i){
  const {t,answers,blind,hints,focus}=trial;
  const review=Practice.review(t,answers[0],answers[1]);
  s.trials.push({id:t.id,task:t.task,skills:t.skills,answer:answers.join(' → '),feeling:feelings[i],reflection:text($('reflection')?.value),note:review.note,next:review.next,roles:review.roles,hints,blind,focus});
  trial=null;touch();complete(2);go(2);
}
// A new refusal can hide an imported recommendation. Keep the original
// assessment intact so removing that refusal restores its scores and routes.
function importedExclusions(state=s){
  const old=state.imported;
  if(!old)return new Set(state.reject);
  const changes={...state,
    background:matchesProfile(state.background,old)?'':state.background,
    goal:state.goal===text(old.summary)?'':state.goal};
  const result=Finder.preferences(changes,jobDirectory(state)).excluded;
  const role=current(state);
  if(role)for(const name of [role.name,...(role.job?.aliases||'').split('、')])if(name)result.add(name);
  for(const j of old.jobs)if(Finder.conflict(state,j.name))result.add(j.name);
  return result;
}
function reconsiderMajor(state){
  const old=state.imported;
  if(!old||!studentStage(old)||!old.jobs.length)return false;
  const prior=splitProfile(old);
  if(state.major===(prior.major||'')&&state.intent===(prior.intent||''))return false;
  // Refresh only provisional offline suggestions, never a custom route or assessment.
  return old.sources?.some(x=>x.includes('内置工作任务档案生成'))&&
    old.jobs.every(j=>j.gate==='unknown'&&j.trust==='初步'&&j.scores.every(x=>x===null))&&
    !old.routes?.some(r=>!r.name.startsWith('试做 · '))&&!old.money?.some(m=>m.route!=null);
}
function picks(state=s){
  const rows=Finder.pick(comparisonState(state),directory);
  if(!state.imported||reconsiderMajor(state))return rows;
  const jobs=jobDirectory(state);
  const excluded=importedExclusions(state);
  const role=current(state);
  const prior=state.imported.jobs.filter(j=>!excluded.has(j.name)&&!isCurrent(j.name,role)).map(j=>({
    ...jobs.find(row=>row.name===j.name),reason:'来自已导入的职业档案。'
  }));
  return [...prior,...rows.filter(row=>(!prior.length||row.matched)&&!excluded.has(row.name)&&!prior.some(j=>j.name===row.name))].slice(0,Math.max(prior.length,5));
}
function roleTrialOption(){
  const role=current();
  if(!role||s.careerIntent==='change'||!s.careerIntent||!rolePaths(role).length)return '';
  return `<div class="t-note career-trial">${esc(CareerPaths.question(s.careerIntent))}
    ${act('currentTrial','试做一次'+role.name+'的任务')}</div>`;
}
function rolePaths(role,state=s){
  if(!role||Finder.preferences(state,directory).excluded.has(role.name)||Finder.conflict(state,role.name))return [];
  return CareerPaths.suggest(state,role,directory);
}
function comparisonState(state=s){
  const data=background(state),role=current(state);
  if(!role)return data;
  // One path can have a catalog alias, e.g. AI 产品经理 and 人工智能产品经理.
  // Group after the independent comparison, without changing the blind inputs.
  const paths=rolePaths(role,state);
  const grouped=directory.filter(j=>{
    const candidate={name:j.name,job:j};
    if(isCurrent(j.name,role)||isCurrent(state.focus,candidate)||state.imported?.jobs.some(x=>isCurrent(x.name,candidate)))return false;
    if(state.careerIntent==='change'&&role.job)return j.name.endsWith(role.name);
    return paths.some(p=>isCurrent(p.name,candidate));
  });
  return {...data,reject:[...data.reject,...grouped.map(j=>j.name)]};
}
function localComparison(state,role){
  const blind=Finder.blindState(state,directory);
  const rows=Finder.pick(blind,directory).filter(j=>j.matched&&!Finder.conflict(blind,j.name));
  if(!rows.length)return '现在还缺少独立线索。补充一次实际交付，或试做一份委托。';
  if(rows.some(j=>j.name===role.name))return '隐去岗位和年限后，这份工作仍在本地初筛的前五个方向中。';
  return '隐去岗位和年限后，这份工作未进入本地初筛前五。可以用不同任务再验证。';
}
function repeatQuestion(){
  if(s.careerIntent==='change'||!s.driver)return CareerPaths.question(s.careerIntent);
  return ({
    '依然喜欢':'你愿意反复做的是哪一步？换个行业或团队，还能保留这一步吗？',
    '更多是熟练':'如果换一份工作也能做到同样熟练，你还愿意每天做现在的核心任务吗？',
    '两者都有':'把“做得顺手”和“做完还想继续”各写一个例子，看看是否指向同一件事。',
    '还说不清':'下次完成一件熟悉的任务后，记下你想继续钻研的部分和想交给别人的部分。'
  })[s.driver];
}
function careerPanel(role){
  const state=background(),assessment=Finder.assessCurrent(state,directory);
  const paths=rolePaths(role),away=s.careerIntent==='change';
  const value=s.driver?drivers.indexOf(s.driver):-1;
  const body=`<p>${esc(assessment.why)}</p>
    <p class="t-small">${esc(assessment.gap)}</p>
    <div class="driver-question">做这份工作，你更接近哪种感受？</div>
    <div class="tagset">${drivers.map((x,i)=>`<button data-act="driver:${i}" class="${i===value?'tag-on':''}" aria-pressed="${i===value}">${x}</button>`).join('')}</div>
    ${s.driver?`<p class="t-small">${esc(repeatQuestion())}</p>`:''}
    <div class="t-group">${!away&&assessment.gate!=='blocked'?act('currentTrial','试做现职任务'):''}${act('currentRate','核对现职能力','bare')}</div>`;
  const intro=`<div class="role-summary"><div class="t-eyebrow">现有职业评估</div><h2>${esc(role.name)}</h2>
    <p class="role-verdict">${esc(localComparison(state,role))}</p>
    ${away?`<details><summary>回看这份工作中的积累</summary>${body}</details>`:body}</div>`;
  return intro+(paths.length?`<h2 class="direction-title">${s.careerIntent==='switch'?'换个赛道，保留这份工作':'同一职业的不同方向'}</h2>
    <div class="career-paths">${paths.map((x,i)=>`<article><h3>${esc(x.name)}</h3><p>${esc(x.work)}</p>
      <details ${s.pathName===x.name?'open':''}><summary>怎么试</summary><p>${esc(x.try)}</p>
      ${act('selectPath:'+i,s.pathName===x.name?'移出计划':'加入计划',s.pathName===x.name?'go':'')}</details></article>`).join('')}</div>`:'');
}
function compare(){
  const items=picks();
  const role=current();
  const blocked=jobDirectory().map((j,i)=>s.checks[j.name]?.gate==='blocked'?act('reviewGate:'+i,j.name):'').filter(Boolean);
  const check=Finder.conflict(s,s.focus);
  const typed=!!(s.background||s.goal||s.skills||s.major)&&!s.like.length&&!s.trials.length;
  const unmatched=typed&&items.every(j=>!j.matched&&!s.imported?.jobs.some(x=>x.name===j.name));
  return `${title('04　/　换个角度','哪种日常值得留下？',role?'先看兴趣、作品和体验，再回看职业经历。岗位名称和工作年限不加分。':'这里是值得试的方向。对照入门要求和反复要做的事，再决定能不能接受。')}
    ${role?careerPanel(role)+'<h2 class="direction-title">其他值得探索的职业</h2>':''}
    ${check?`<p class="t-note">${esc(check)}</p>`:''}
    <div class="t-form">${field('limits','哪些现实条件不能妥协？','如工作地点、最低收入、能否出差。可留空。')}</div>
    <p class="t-small">在「核对条件」里记录具体依据，标为不符的岗位会移出候选。</p>
    ${blocked.length?`<details class="work-more"><summary>重新核对已受限的方向</summary><div class="t-group">${blocked.join('')}</div></details>`:''}
    ${unmatched?'<div class="t-note">内置 224 张常用岗位卡暂未直接命中你填写的细分方向，下方先提供跨领域对照。可点「另找一个方向」，或在手册页检索 1,687 项完整职业索引。</div>':''}
    ${items.map((j,i)=>`<article class="role"><div class="t-head"><h3>${esc(j.name)}</h3><span class="t-eyebrow">${s.focus===j.name?'已选作目标':esc(j.sector)}</span></div><p>${esc(j.work)}。</p><small class="t-small">${esc(j.reason)} 需留意${esc(j.drain)}。</small><div class="t-group">${act('set:'+i,s.focus===j.name?'取消目标':'设为目标',s.focus===j.name?'go':'')}${act('test:'+i,'试做')}${act('rate:'+i,s.ratings[j.name]?'修改自评':'核对条件')}${act('drop:'+i,'换掉','bare')}</div></article>`).join('')}
    <div class="t-group">${act('explicit','另找一个方向')}${s.reject.length?act('undo','恢复上个方向'):''}</div>${footer('定个小计划')}`;
}
function activeFocus(state){
  if(!state.focus||isCurrent(state.focus,current(state)))return '';
  const {reject,negative}=Finder.preferences(state,jobDirectory(state));
  return Finder.conflict(state,state.focus)||reject.has(state.focus)||Finder.hasTerm(negative,state.focus)?'':state.focus;
}
function targetLabel(){
  const path=selectedPath();
  if(path)return '这次先试 · '+path.name+'。'+path.try;
  const focus=activeFocus(s);
  return focus?'当前目标 · '+focus:'可以先比较几个方向，暂时不用选定一个。';
}
function selectedPath(){
  return s.pathName&&rolePaths(current()).find(x=>x.name===s.pathName);
}
function planning(){
  return `${title('05　/　下一步','先做一件小事','用你能投入的时间，排出第一轮验证计划。')}
    <div class="t-note" id="planFocus">${esc(targetLabel())}</div>
    <div class="t-form"><label>每周有效投入　<output id="hoursLabel">${s.hours} 小时</output><input type="range" min="0.5" max="${Math.max(40,s.hours)}" step="0.5" value="${s.hours}" id="effort"></label>
    ${field('notes','还有什么需要考虑？','比如不接受出差、希望先在岗尝试，或对画像有不同看法。',true)}</div>
    <details><summary>比较收入情景（选填，仅在本页计算）</summary>
      <p class="t-small">以元为单位，填自己的假设。转岗空窗期间按零收入试算，所有情景按月净额不变估算。</p>
      <div id="cashStatus" class="t-small" aria-live="polite"></div>
      <div class="grid2 t-form">${[['base','当前每月到手'],['nextPay','新岗位每月到手'],['gapMonths','预计空窗月数'],['cost','一次性转型成本'],['side','副业每月净增'],['sideCost','副业启动费']].map(([k,label])=>`<label>${label}<input type="number" min="0" step="1" data-cash="${k}" placeholder="可留空" value="${esc(s.cash?.[k])}"></label>`).join('')}</div><p id="cashInfo" class="t-small"></p></details>
    <div class="t-divider"></div><div class="t-group">${act('journal','生成探索手册  →','go')}${online?act('analysis','让 AI 深度分析','red'):act('help','启用 AI 顾问')}</div>
    ${preview?'<p class="t-note">这一版已包含 AI 的分析。你仍可回到前面修改选择。</p>':''}
    ${s.mode==='长期版'?`<div class="t-title">长期复盘</div><textarea id="recap" rows="2" maxlength="800" placeholder="这次做了什么？哪些环节仍想继续？"></textarea>${act('record','记入复盘')}${list(s.recap)}`:''}
    <div class="end-row">${act('page:3','上一步','bare')}${act('export','只保存进度','bare')}</div>`;
}


function effort(){
  const numbers=s.cash??{};
  const parse=k=>{
    const raw=numbers[k],n=Number(raw);
    return raw==null||String(raw).trim()===''||!Number.isFinite(n)||n<0||n>1e8?null:n;
  };
  let base=parse('base'),later=parse('nextPay'),side=parse('side'),months=Math.min(36,Math.floor(parse('gapMonths')||0));
  if(base==null&&later==null&&side==null)return {};
  const money=[];
  if(base!=null)money.push({name:'维持当前工作',kind:'主业',flow:[[36,base]],cost:0,basis:'用你填写的每月到手收入作为对照。'});
  if(later!=null)money.push({name:'直接转岗',kind:'主业',flow:[[months,0],[36-months,later]].filter(x=>x[0]),cost:parse('cost')||0,basis:months>=36?'假设 36 个月对比期内均处于准备或空窗期，期间按零收入计。':'假设从本月起有 '+months+' 个月空窗，之后每月到手 '+yuan(later)+'。未填成本按零计。'});
  if(side!=null&&base!=null)money.push({name:'主业加副业',kind:'副业',flow:[[36,base+side]],cost:parse('sideCost')||0,basis:'假设副业每月净增 '+yuan(side)+'，未填启动费按零计。'});
  return {money,baseline:base};
}
function updateBudget(){
  if(!$('cashInfo'))return;
  const {money=[],baseline}=effort();
  const previous=importedScenarios().money?.length||0;
  const filled=Object.values(s.cash||{}).some(v=>v!=null&&v!=='');
  const status=$('cashStatus');
  if(status){
    const label=money.length?'手册将使用新填写的 '+money.length+' 条收入情景。':
      previous?'手册将保留原档案的 '+previous+' 条收入情景。':'';
    status.innerHTML=label+(filled&&previous?act('clearCash','清空并恢复原档案情景','bare'):'');
  }
  const info=money.map(m=>m.name+'首年 '+yuan(C.cash(m,baseline).year)).join('，');
  const hint=s.cash?.side&&baseline==null?'请填当前每月到手，再比较副业。':
    filled&&!money.length?'请补充有效的当前或新岗位月收入，才能生成新情景。':'';
  $('cashInfo').textContent=[info,hint].filter(Boolean).join('。');
}
function importedScenarios(rejected=importedExclusions()){
  const original=s.imported;
  if(!original?.routes?.length)return {money:original?.money};
  // Keep the status and the report on the same list of still-linked scenarios.
  const removed=original.jobs.filter(j=>rejected.has(j.name));
  const index=new Map(),routes=[];
  for(const [i,r] of original.routes.entries()){
    if(removed.some(j=>r.name.includes(j.name)))continue;
    index.set(i,routes.length);routes.push(r);
  }
  const money=original.money?.flatMap(m=>m.route==null?[m]:index.has(m.route)?[{...m,route:index.get(m.route)}]:[]);
  return {routes,money};
}
function mergeImported(plan){
  const original=s.imported;
  if(!original)return;
  const rejected=importedExclusions();
  const reconsider=reconsiderMajor(s);
  const role=current();
  const kept=original.jobs.filter(j=>!reconsider&&!rejected.has(j.name)&&!isCurrent(j.name,role)).map(job=>{
    const j={...job,scores:job.scores.slice()};
    if(s.ratings[j.name])j.scores.splice(0,3,...s.ratings[j.name]);
    if(j.near)j.near=j.near.filter(name=>!rejected.has(name)&&!isCurrent(name,role));
    if(j.evidence)j.evidence=j.evidence.slice();
    return j;
  });
  const dropped=kept.length!==original.jobs.length;
  const outcome=plan.jobs.filter(j=>!kept.some(x=>x.name===j.name)&&!rejected.has(j.name));
  plan.jobs=kept.length?[...kept,...outcome.filter(j=>dropped||s.trials.length||j.name===s.focus||s.ratings[j.name]||preview?.jobs.some(x=>x.name===j.name))]:outcome;
  const prior=splitProfile(original);
  const unchangedBackground=matchesProfile(s.background,original);
  // A paused report's summary may mention jobs without expressing a preference.
  const paused=original.hold&&!original.jobs.length&&unchangedBackground&&s.goal===text(original.summary)&&
    !s.focus&&!s.like.length&&!s.skills&&s.major===(prior.major||'')&&s.intent===(prior.intent||'')&&!s.trials.length&&!Object.keys(s.ratings).length&&!preview?.jobs.length;
  if(paused){
    plan.title=original.title;plan.summary=original.summary;
    for(const k of ['jobs','routes','questions','actions','sources'])plan[k]=[];
  }
  if(original.demo)plan.demo=true;
  if(kept.length){
    if(!dropped){plan.title=original.title;plan.summary=original.summary}
    else{plan.title='继续探索 · '+kept[0].name;plan.summary=kept[0].why}
    if(original.hold)plan.hold=original.hold;else delete plan.hold;
  }
  if(!plan.jobs.length)plan.hold=original.hold||'先换一个方向，暂缓推荐。';
  // Keep the original evidence separate from the editable shorthand fields.
  const additions=plan.profile.filter(line=>!(unchangedBackground&&line.startsWith('学习或工作背景 · '))&&
    !(s.goal===text(original.summary)&&line.startsWith('当前目标 · ')));
  plan.profile=[...new Set([...prior.lines,...additions])];
  plan.trials=[...(original.trials||[]),...plan.trials];
  for(const key of ['questions','actions','actionHistory','sources']){
    if(original[key]?.length){
      if(dropped&&['questions','actions'].includes(key))continue;
      plan[key]=original[key].slice();
    }
  }
  const {routes,money}=importedScenarios(rejected);
  if(!reconsider&&routes?.length)plan.routes=routes;
  if(money)plan.money=money;
  if(original.baseline!=null)plan.baseline=original.baseline;
}
// Keep one checklist. Carry forward an unchanged task's original wording so
// its completion still matches, even if the model reformats the deadline.
function adoptActions(packet,previous){
  const key=a=>a.normalize('NFKC').replace(/\s+/g,'').replace(/^(\d+天(?:内|后)?)[,、:·]/,'$1');
  const old=previous?.actions||[];
  const unchanged=new Map(old.map(a=>[key(a),a]));
  const seen=new Set();
  function distinct(items){
    return items.filter(a=>{
      const k=key(a);
      if(seen.has(k))return false;
      seen.add(k);return true;
    });
  }
  packet.actions=distinct(packet.actions.length?packet.actions:old).map(a=>unchanged.get(key(a))||a);
  const past=distinct([...old,...(previous?.actionHistory||[])]);
  if(past.length)packet.actionHistory=past.slice(0,512);
}
function restoreActions(accepted,stored,imported,report){
  // Previously exported journeys put two timelines in report.actions. Only
  // accepted.actions identifies the intended checklist in those files.
  const read=items=>{
    if(!Array.isArray(items)||items.length>512||items.some(a=>typeof a!=='string'||!a.trim()||a.length>12000))
      throw Error('行动清单格式有误。');
    return items.map(a=>redact(a).trim()).filter(Boolean);
  };
  // An inherited v1 plan may be longer than a newly generated AI checklist.
  if(stored.actions!=null)accepted.actions=read(stored.actions);
  adoptActions(accepted,stored.actionHistory==null?imported:{actionHistory:read(stored.actionHistory)});
  if(report&&accepted.actions.length){
    report.actions=accepted.actions.slice();
    if(accepted.actionHistory?.length)report.actionHistory=accepted.actionHistory.slice();
  }
}
function doc(){
  const state=comparisonState();
  const blocks=Object.keys(s.checks).filter(name=>s.checks[name].gate==='blocked');
  state.reject=[...new Set([...state.reject,...blocks])];
  let plan=Finder.report(state,directory);
  mergeImported(plan);
  for(const j of plan.jobs){
    const c=s.checks[j.name];
    if(!c?.memo||Finder.conflict(s,j.name))continue;
    j.gate=c.gate;
    j.scores.splice(3,9,...c.values);
    if(c.imported)continue;
    (j.evidence??=[]).push('你对照岗位的自评依据 · '+c.memo+'。仅作参考，尚无独立审核。');
    if(c.gate==='blocked')j.gap='当前有硬性限制。'+j.gap;
  }
  const updated=effort();
  if(updated.money?.length)Object.assign(plan,updated);
  plan.date=new Date().toLocaleDateString('zh-CN');
  plan.history=s.recap.slice();plan.completed=s.completed.slice();
  if(s.weights)plan.weights=s.weights;
  if(preview){
    const suggested=preview.jobs.map(j=>j.name).filter(name=>!Finder.conflict(state,name)&&plan.jobs.some(j=>j.name===name)&&!state.reject.includes(name));
    plan.jobs=plan.jobs.map(j=>{
      const a=preview.jobs.find(x=>x.name===j.name);
      return a?{...j,why:a.why||j.why,gap:a.gap||j.gap,try:a.try||j.try}:j;
    }).sort((a,b)=>(suggested.includes(a.name)?suggested.indexOf(a.name):100)-(suggested.includes(b.name)?suggested.indexOf(b.name):100));
    plan.summary=preview.summary;
    plan.profile=[...preview.strengths,...plan.profile];
    if(preview.question)plan.questions.unshift(preview.question);
    if(preview.actions.length)plan.actions=preview.actions.slice();
    if(preview.actionHistory?.length)plan.actionHistory=preview.actionHistory.slice();
    else delete plan.actionHistory;
    if(suggested.length){
      plan.title='探索方向 · '+suggested[0];
      const recommended=Finder.report({...state,focus:suggested[0]},directory);
      const main=recommended.routes?.[0];
      if(main&&!s.imported?.routes?.length)plan.routes=[main,...(plan.routes||[]).filter(x=>x.name!==main.name)].slice(0,2);
    }else{
      plan.title='下一步，先验证一个想法';
      plan.hold='顾问建议暂缓结论。下方岗位仅作备选体验。';
    }
    plan.sources.unshift('包含 '+preview.provider+' 根据你提交的摘要给出的建议，仍需实践验证。');
  }
  if(s.trials.some(t=>t.work)||s.evidence||s.tiring){
    plan.profile=[...W.portrait(s).map(([k,v])=>redact(k+' · '+v)),...plan.profile];
  }
  if(s.limits.trim())plan.profile.push('现实底线 · '+redact(s.limits));
  const role=current();
  if(role){
    const assessment=plan.currentAssessment;
    const prior=s.imported?.currentAssessment||s.imported?.jobs.find(j=>isCurrent(j.name,role));
    if(prior&&isCurrent(prior.name,role)){
      if(s.checks[role.name]?.imported){
        assessment.trust=prior.trust;
        if(prior.earn)assessment.earn=prior.earn.slice();
      }
      const original=(prior.evidence||[]).filter(x=>!(/^(隐去岗位和年限后|现在还缺少独立线索|你的判断 · |AI 独立初评 · |结合现职复核 · )/.test(x)||
        Object.keys(directions).some(intent=>x===CareerPaths.question(intent))));
      assessment.evidence=[...new Set([...original,...assessment.evidence])];
    }
    if(s.careerIntent)plan.careerIntent=s.careerIntent;
    plan.careerPaths=rolePaths(role);
    const chosen=selectedPath();
    const question=repeatQuestion();
    const clues=[localComparison(background(),role),s.driver&&'你的判断 · '+s.driver,question,
      preview?.independent&&'AI 独立初评 · '+preview.independent,
      preview?.crossCheck&&'结合现职复核 · '+preview.crossCheck];
    assessment.evidence=[...new Set([...clues.filter(Boolean),...assessment.evidence])].slice(0,512);
    if(!s.focus&&plan.careerPaths.length&&(chosen||['deepen','switch'].includes(s.careerIntent))){
      const first=chosen||plan.careerPaths[0];
      plan.title='从'+role.name+'出发，试试'+first.name;
      if(!preview)plan.summary=first.work+' '+question;
      if(!preview?.actions?.length)plan.actions=['7 天内 · '+first.try,'30 天内 · 换一份材料独立再做，比较投入感和结果。','90 天后 · 对照实际反馈和长期消耗，决定是否继续。'];
      const route={name:'试做 · '+first.name,trade:'先验证日常任务是否值得重复，时间只覆盖试做。',steps:[
        {name:'做一份小样',do:first.try,hours:[1,3],pass:'留下具体作品，写明独立完成和需要提示的环节。'},
        {name:'复核意愿',do:question,hours:[1,2],pass:'能说清愿意重复和持续消耗的环节。'}]};
      if(!s.imported?.routes?.length)plan.routes=[route,...(preview?plan.routes.slice(0,1):[])];
      else if(chosen&&!plan.routes.some(r=>r.name===route.name))plan.routes.push(route);
    }
  }
  return C.validate(C.withHours(plan,state.hours));
}
function background(state=s){
  const student=studentStage(state);
  return {...state,goal:currentField(state,'goal'),background:currentField(state,'background'),major:student?state.major:'',intent:student?state.intent:'',
    skills:[state.skills,state.evidence].filter(Boolean).join('。').replace(/。{2,}/g,'。')};
}
function viewJournal(importing=false){
  if(sheet.open)sheet.close();if(coach.open)coach.close();
  const data=savedReport??doc();
  if(data.jobs.length||data.routes?.length)complete(4);
  step=4;app.hidden=true;shelf.hidden=false;journal.hidden=false;
  shelf.innerHTML=`<div class="t-shelf"><div>${act('page:4','← 调整计划','bare')}${act('page:-1','回到地图','bare')}</div><div>${act('page:2','再试一个任务')}${act('export','保存旅程')}${online?act('ask','问 AI 顾问','go'):act('help','离线体验')}</div></div>`;
  render(data);
  $('load').hidden=true;$('save').textContent='导出手册';
  if($('resume'))$('resume').textContent='在此复盘';
  if($('blind'))$('blind').textContent='做一次盲测';
  if($('restart'))$('restart').textContent='换一组方向';
  if(!data.jobs?.length&&$('continue')){
    $('continue').textContent='继续探索';
    $('continue').onclick=()=>s.mode?.includes('盲测')||data.mode?.includes('盲测')?freshPractice(true):go(0);
  }
  if(!C.ranks(data).boards.some(board=>board.length)&&$('ranking')){
    $('ranking').closest('.split').hidden=true;
    $('rank').querySelector('.headline').insertAdjacentHTML('afterend','<p class="sub">按当前线索列出试做方向。回到「看方向」给岗位自评后，可以比较适合度。胜任力和门槛需要另外核实。</p>');
  }
  scrollTo({top:0,behavior:'instant'});
  if(importing)dirty=false;
  saveDraft();
}
function complete(i){if(!s.progress.includes(i)){s.progress.push(i);dirty=true}}
function syncJournal(){
  if(!journal.hidden&&p){
    const raw=snapshot(),saved=C.withHours(raw,raw.hours);
    s.weights=saved.weights;s.completed=saved.completed;s.hours=saved.hours??s.hours;
    savedReport=saved;
  }
}
function go(i,top=true){
  syncJournal();
  syncThread();
  if(sheet.open)sheet.close();
  journal.hidden=true;shelf.hidden=true;app.hidden=false;step=i;
  document.title='职业漫游 · 职业探索手册';
  const logo='<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="18" cy="18" r="16"/><path d="M25 8 21 21 10 28 15 15Z"/><path d="M25 8 21 21 15 15Z" fill="currentColor"/></svg>';
  app.innerHTML=`<div class="t-top"><button class="t-logo" data-act="page:-1" aria-label="职业漫游，回到地图">${logo}职业漫游</button><div class="t-group">
    ${step>-1?act('page:-1','地图','bare'):''}
    ${act('manage','进度','bare')}${act(online?'ask':'help',isDoubao?'豆包顾问':online?'AI 顾问':'离线版',online?'go t-dot':'')}</div></div>`+
    (step===-1?home():`<div class="t-tab">${names.map((n,k)=>`<button class="t-page ${step===k?'here':s.progress.includes(k)?'passed':''}" data-act="page:${k}"><span class="t-number">${s.progress.includes(k)&&i!==k?'✓':k+1}</span>${n}</button>`).join('')}</div>
    <div class="t-main"><div class="t-content">${[start,interest,practicePage,compare,planning][step]()}</div>
    <aside class="t-journal" id="portrait">${profile()}</aside></div>`);
  if(!top&&app.querySelector('.t-content'))app.querySelector('.t-content').style.animation='none';
  if(step===4)updateBudget();
  if(top)scrollTo({top:0,behavior:'instant'});
  saveDraft();
}
function refreshPortrait(){if($('portrait'))$('portrait').innerHTML=profile()}
// Keep only v1 fields. A valid report may contain unrelated metadata, which must
// never be forwarded into a new download or restored as app state.
function safeReport(input){
  input=C.validate(input);
  function clean(v){
    if(typeof v==='string'){
      if(v.length>12000)throw Error('档案文字过长，请精简后重试。');
      return redact(v).trim()||'（已脱敏）';
    }
    if(Array.isArray(v))return v.map(clean);
    return v;
  }
  function pick(row,fields){
    const out={};
    for(const key of fields.split(' ')){
      if(row[key]==null)continue;
      if(Array.isArray(row[key])&&row[key].length>512)throw Error('档案列表过长，请精简后重试。');
      out[key]=clean(row[key]);
    }
    return out;
  }
  function rows(list,fn){
    if(list.length>512)throw Error('档案列表过长，请精简后重试。');
    return list.map(fn);
  }
  const p=pick(input,'version title summary stage mode date hold demo weights hours baseline profile trials questions actions actionHistory sources history completed currentRole');
  if(input.careerIntent)p.careerIntent=input.careerIntent;
  function safeJob(j){
    if(j.name.length>180)throw Error('职业名称过长。');
    return pick(j,'name scores gate trust why gap try evidence near art earn');
  }
  p.jobs=rows(input.jobs,safeJob);
  if(input.currentAssessment)p.currentAssessment=safeJob(input.currentAssessment);
  if(input.careerPaths)p.careerPaths=rows(input.careerPaths,x=>pick(x,'name work try'));
  if(input.routes)p.routes=rows(input.routes,r=>({
    ...pick(r,'name trade bridge fulltime cut'),
    steps:rows(r.steps,t=>pick(t,'name do pass hours wait'))
  }));
  if(input.money)p.money=rows(input.money,m=>pick(m,'name kind cost flow basis route'));
  return C.validate(p);
}
function safeState(data){
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('请使用保存的职业漫游进度文件。');
  const next=reset();
  if(data.imported!=null)next.imported=safeReport(data.imported);
  const jobs=[...(next.imported?.jobs||[])];
  if(next.imported?.currentAssessment)jobs.push(next.imported.currentAssessment);
  for(const j of jobs){
    next.ratings[j.name]=j.scores.slice(0,3);
    const values=j.scores.slice(3);
    if(j.gate!=='unknown'||values.some(x=>x!==null)||j.evidence?.length)
      next.checks[j.name]={values,gate:j.gate,memo:text(j.evidence?.[0]||j.why,500),imported:true};
  }
  for(const k of ['background','goal','skills','notes','major','intent','focus','evidence','tiring','limits'])next[k]=text(data[k]);
  next.currentRole=redact(text(data.currentRole??next.imported?.currentRole,180)).trim();
  const intent=data.careerIntent??next.imported?.careerIntent;
  if(typeof intent==='string'&&Object.hasOwn(directions,intent))next.careerIntent=intent;
  if(drivers.includes(data.driver))next.driver=data.driver;
  next.pathName=redact(text(data.pathName,180));
  if(next.imported&&next.background&&next.background===text(fullProfile(next.imported).replace(/。{2,}/g,'。'))){
    // Migrate journeys saved by versions that flattened the entire profile.
    const prior=splitProfile(next.imported);
    next.background=text(prior.background);
    for(const [,key] of profileFields)if(!next[key]&&prior[key])next[key]=prior[key];
  }
  if(modes.includes(data.mode))next.mode=data.mode;
  if(Object.hasOwn(C.stages,text(data.stage))) next.stage=data.stage;
  for(const k of ['like','dislike'])next[k]=events.map(e=>e[0]).filter(a=>strings(data[k]).includes(a));
  next.priority=[...new Set(strings(data.priority).filter(n=>priorities.includes(n)))];
  next.reject=strings(data.reject,512);
  for(const k of ['recap','completed']){
    if(Array.isArray(data[k]))next[k]=data[k].slice(0,512).map(t=>redact(text(t,12000)).trim()).filter(Boolean);
  }
  if(Array.isArray(data.progress))next.progress=[...new Set(data.progress.filter(i=>Number.isInteger(i)&&i>=0&&i<5))];
  if(data.weights)next.weights=C.weights(data.weights);
  if(typeof data.hours==='number'&&data.hours>=0.5&&data.hours<=112)next.hours=data.hours;
  else if(next.imported?.hours)next.hours=next.imported.hours;
  if(data.cash&&typeof data.cash==='object')next.cash=Object.fromEntries(['base','nextPay','gapMonths','cost','side','sideCost'].map(k=>[k,text(data.cash[k],12)]));
  const role=current(next);
  if(isCurrent(next.focus,role))next.focus='';
  if(role&&!role.job)jobs.push({name:role.name});
  for(const j of [...directory,...jobs]){
    const c=data.checks?.[j.name];
    if(c&&!c.imported&&text(c.memo)&&typeof c.gate==='string'&&Object.hasOwn(C.gates,c.gate)&&Array.isArray(c.values)&&c.values.length===9&&c.values.every(v=>v===null||Number.isFinite(v)&&v>=0&&v<=100))
      next.checks[j.name]={memo:redact(text(c.memo,500)),gate:c.gate,values:c.values.slice()};
    const vals=data.ratings?.[j.name];
    if(Array.isArray(vals)&&vals.length===3&&vals.every(x=>x===null||Number.isFinite(x)&&x>=0&&x<=100))next.ratings[j.name]=vals;
  }
  if(Array.isArray(data.trials)){
    next.trials=data.trials.slice(-100).filter(t=>t&&typeof t.task==='string').map(t=>({
      ...Object.fromEntries(['id','task','skills','answer','reflection','note','next','feeling','focus'].map(k=>[k,text(t[k])])),
      roles:strings(t.roles),hints:hintIndices(t.hints),blind:!!t.blind,
      ...(t.work?restoredWork(t,next):{})
    }));
  }
  return next;
}
function clearSession(){
  previousThread=null;blindTask=null;clearThread();
  busy?.abort();busy=null;historyVersion++;
  trial=null;records=[];preview=null;savedReport=null;lastPacket=null;avoid=false;draft=null;
  journal.hidden=true;$('lead').replaceChildren();$('book').replaceChildren();$('body').replaceChildren();$('data').textContent='null';
  coach.replaceChildren();p=null;
}
function journeyFile(){
  syncJournal();
  download('职业漫游进度.json',JSON.stringify(journeyData(true),null,2),'application/json');
  dirty=false;saveDraft();if(sheet.open)sheet.close();message('已导出。下次在「进度」中载入。');
}
function receive(data,fromDraft=false){
  if(data?.journey===2){
    let existing=data.report?safeReport(data.report):null;
    // Older journey files cached the imported report but not its editable data.
    const legacy=existing&&data.state&&!Object.hasOwn(data.state,'imported')&&
      text(data.state.goal)===text(existing.summary)&&matchesProfile(data.state.background,existing);
    const next=safeState(legacy?{...data.state,imported:existing}:data.state);
    const role=current(next);
    if(existing&&role&&(!existing.currentRole||existing.jobs.some(j=>isCurrent(j.name,role))))existing=null;
    const accepted=data.accepted==null?null:safeAdvice(data.accepted,
      picks(next).filter(j=>next.checks[j.name]?.gate!=='blocked'),data.accepted.provider,next);
    if(accepted)restoreActions(accepted,data.accepted,next.imported,existing);
    clearSession();s=next;savedReport=existing;preview=accepted;
    if(data.pending){
      const pending=data.pending,blind=!!pending.blind,focus=text(pending.focus);
      const skip=strings(pending.skip,80);
      const staged={...background(),focus:blind?'':focus,trials:[...s.trials.filter(x=>x.id!==pending.id),...skip.map(id=>({id}))]};
      const t=Practice.choose(staged,boot.tasks,jobDirectory(),pending.id);
      if(t&&(!pending.id||t.id===pending.id))trial={t,blind,focus,skip,hints:hintIndices(pending.hints),answers:strings(pending.answers,2)};
      if(trial&&pending.work){
        const answers=Array.isArray(pending.answers)?pending.answers.slice(0,W.count(t)).map(x=>text(x,2200)):[];
        if(answers.every(Boolean))trial={...makeWork(t,blind,focus,skip),answers,hints:hintIndices(pending.hints),
          sheets:[0,1,2].map(i=>Array.from({length:8},(_,k)=>text(pending.sheets?.[i]?.[k],75))),
          inputs:Array.from({length:4},(_,i)=>typeof pending.inputs?.[i]==='string'?pending.inputs[i].slice(0,1200):''),
          notes:strings(pending.notes,8),enjoy:text(pending.enjoy,240),drain:text(pending.drain,240),
          marked:hintIndices(pending.marked).filter(i=>i<3),feeling:feelings.includes(pending.feeling)?pending.feeling:''};
      }
    }
    dirty=fromDraft&&data.dirty===true;
    avoid=fromDraft&&data.avoid===true;
    if(fromDraft&&data.journal===true&&existing&&!trial)return viewJournal();
    go(Number.isInteger(data.step)&&data.step>=-1&&data.step<5?data.step:-1);
    if(existing&&!trial&&!fromDraft){contents('上次的旅程已载入',`<p>可以继续探索，也可以直接查看已保存的手册。</p><div class="t-group">${act('close','继续探索')}${act('journal','查看手册','go')}</div>`)}
  }else{
    const imported=safeReport(data);
    const {background,major,intent,limits}=splitProfile(imported);
    const next=safeState({stage:imported.stage,mode:imported.mode,hours:imported.hours,weights:imported.weights,
      background,major,intent,limits,goal:imported.summary,recap:imported.history,
      completed:imported.completed,progress:[0,1],imported});
    clearSession();s=next;
    const role=current();
    savedReport=role&&(!imported.currentRole||imported.jobs.some(j=>isCurrent(j.name,role)))?null:next.imported;
    viewJournal(true);
  }
}
function reorderList(from,to){
  if(from===to||to<0||from<0||from>=s.priority.length||to>=s.priority.length)return;
  s.priority.splice(to,0,s.priority.splice(from,1)[0]);touch();go(1,false);
}
function ratingOptions(labels,value){
  const options=labels.map((label,i)=>{
    const score=i?(i-1)*25:null;
    return `<option value="${score??''}" ${score===value?'selected':''}>${label}</option>`;
  });
  if(Number.isFinite(value)&&value%25!==0)options.push(`<option value="${value}" selected>原评价 ${value}</option>`);
  return options.join('');
}
function checkInputs(j){
  const old=s.checks[j.name]||{memo:'',gate:'unknown',values:[]};
  const gateChoices=[['unknown','条件还没核实'],['open','已对照，能直接尝试'],['bridge','需先补齐可改善的条件'],['blocked','资格或个人底线不符']];
  return `<details open><summary>对照现实底线和具体岗位</summary>${s.limits?`<p class="t-note">${esc(s.limits)}</p>`:''}
    <p class="t-small">选填。只有写下可核对的依据才使用这部分自评。未知项留空，不凭兴趣推断能力。</p>
    <label>岗位要求和你的经历<textarea id="evidenceInput" maxlength="500" rows="3" placeholder="只写脱敏的关键要求、相关项目和差距">${esc(old.memo)}</textarea></label>
    <label>当前门槛<select id="gateInput">${gateChoices.map(([k,label])=>`<option value="${k}" ${old.gate===k?'selected':''}>${label}</option>`).join('')}</select></label>
    ${[1,2,3].map(axis=>`<details><summary>${C.axes[axis]}</summary>${C.dims.slice(axis*3,axis*3+3).map((label,i)=>{
      const k=3*(axis-1)+i;
      return `<label>${esc(label)}<select id="ev${k}">${ratingOptions(['待验证','不符','少量符合','部分符合','大多符合','充分符合'],old.values[k])}</select></label>`
    }).join('')}</details>`).join('')}</details>`;
}
function rateJob(j){
  const old=s.ratings[j.name]??[null,null,null];
  contents('评价「'+j.name+'」',`<p>${esc(j.work)}。日常消耗可能来自${esc(j.drain)}。</p>
    <div class="t-form">${['这份工作本身吸引我','我喜欢这种工作方式','它符合我看重的事情'].map((x,i)=>`<label>${x}<select id="r${i}">${ratingOptions(['还不了解','很不符合','不太符合','一般','比较符合','非常符合'],old[i])}</select></label>`).join('')}</div>
    <p class="t-small">三项分别占适合度的 40%、30%、30%。未了解的部分保留空白。</p>${checkInputs(j)}<div class="t-divider"></div>${act('applyRating:'+jobDirectory().findIndex(x=>x.name===j.name),'保存评价','go')}`);
}
function explicit(){
  contents('想体验哪种工作？',`<p class="t-small">可以搜索职业或技能，也可以直接选择一个岗位。</p><input type="search" id="look" placeholder="例如产品经理、花艺、摄影"><div id="hits" class="t-group"></div>`);
  const jobs=jobDirectory();
  function find(){
    const term=$('look').value.trim().toLowerCase();
    const rows=jobs.filter(j=>!term||[j.name,j.aliases,j.skills].some(x=>x.toLowerCase().includes(term))).slice(0,15);
    $('hits').innerHTML=rows.map(x=>act('tryJob:'+jobs.indexOf(x),x.name)).join('')||'<p>没有完全对应的岗位，可换一个工作活动或向顾问提问。</p>';
  }
  $('look').oninput=find;find();
}
function reject(name,reason){
  if(!s.reject.includes(name))s.reject.push(name);
  if(s.focus===name)s.focus='';
  s.recap.push('换掉'+name+'。'+reason);touch();journal.hidden=true;go(3);
}
function rejectDialog(name){
  contents('为什么想换掉「'+name+'」？',`<div class="t-group" id="reasons">${['内容没兴趣','喜欢但还不会','工作环境不适合','不符合现实要求','想换个行业','只想多看几种'].map(reason=>`<button>${reason}</button>`).join('')}</div>`);
  $('reasons').onclick=e=>{if(e.target.tagName==='BUTTON')reject(name,e.target.textContent)};
}
function openManage(){
  const status=draftStore?'草稿仅在本标签页暂存。关闭标签页或更换服务前，请保存旅程。':'当前无法暂存草稿。刷新或关闭前，请保存旅程。';
  contents('我的进度',`<p>${status}进度文件包含访谈摘要、草稿与试做记录，不含顾问聊天原文。</p>
    <div class="t-group">${act('export','保存旅程','go')}${act('import','载入档案')}${act('reset','重新开始')}</div>
    <div class="t-divider"></div><p class="t-small">${online?'当前顾问 · '+esc(boot.provider):'当前为离线模式'}</p>${act('help','模型连接与隐私')}`);
}
function modelHelp(){
  contents('模型连接与隐私',`<p>${online?'当前顾问使用 '+esc(boot.provider)+'。':'你打开的是离线 HTML。可继续体验、生成手册。要实时问答，请用技能包的本机启动器。'}</p>
    <p>${isDoubao?'本机服务按需启动豆包 CLI。每次发送后进程退出，当前页面用会话编号续聊。豆包可能在账号里保留对话。清除本页对话会断开续接，不删除豆包内的历史。':standalone?'每次提问都会启动独立的命令行任务，靠本页记录续聊。不会接入桌面端的原对话。模型服务可能保留请求并使用账号或 API 额度。':'本机服务按当前配置处理问题，模型通常在云端，使用账号额度。'}点击发送或分析后，才提交本页摘要、作品、问题和最近几轮对话。</p>
    <p>自己的模型可以用兼容 Chat Completions 的服务，在启动前配置 COMPASS_BASE_URL、COMPASS_MODEL 和可选的 COMPASS_API_KEY。密钥只交给本机服务，勿粘到页面。</p><p class="t-small">切换前保存旅程，重开后载入。进度和报告是明文文件，分享前请检查内容。</p>`);
}


let lastPacket=null,draft=null;
function localGuide(){
  coach.close();
  if(trial){
    if(trial.work){markHelp();return go(2,false)}
    const r=Practice.round(trial.t,Math.min(trial.answers.length,1),trial.answers[0]);
    contents('本地提示',`<p>${esc(trial.answers.length===2?'回想你最想亲自完成的是哪一步，哪些环节会让你觉得累。':r.hint)}</p>${act('page:2','继续这次体验','go')}`);
    return;
  }
  const state=comparisonState(),report=Finder.report(state,directory),last=s.trials.at(-1);
  const paths=report.hold?[]:report.jobs.filter(j=>s.checks[j.name]?.gate!=='blocked'&&!Finder.conflict(s,j.name)).slice(0,2);
  const focus=last?('你在「'+last.task+'」里选了「'+last.feeling+'」。'+last.note):
    s.like.length?('你更愿意做'+s.like.slice(0,3).join('、')+'。先选一项任务，记录自己能独立完成的部分。'):
    state.background||state.skills?'从最近的项目里选一次你主动做的改动。你怎样发现问题，又是怎么知道它起作用的？':'先选两件你愿意主动尝试的事，再看它们与哪些工作有关。';
  contents('本地探索线索',`<p class="t-small">来自本页选择和内置岗位库，未使用大模型。</p><p>${esc(focus)}</p>
    ${paths.map(j=>`<div class="t-divider"></div><b>${esc(j.name)}</b><p>${esc(j.try)}</p>${act('tryJob:'+directory.findIndex(r=>r.name===j.name),'试做这项工作')}`).join('')}
    <div class="t-divider"></div><div class="t-group">${act('page:1','选工作场景')}${act('journal','生成本地手册','go')}</div>`);
}
function redact(value){
  return Finder.redact(value.replace(/(?:sk-|Bearer\s+)[A-Za-z0-9_\-]{10,}/gi,'[凭据已省略]'));
}
function recentTrials(state){
  const recent=state.trials.slice(-4).map(t=>({
    task:t.task,decision:t.answer,feeling:t.feeling,reflection:t.reflection,usedHints:t.hints?.length||0,...(t.work?reviewEvidence(t):{})
  }));
  if(recent.length===4)return recent;
  const imported=(state.imported?.trials||[]).slice(recent.length-4)
    .map(record=>({source:'导入档案',record:text(redact(record),1200)}));
  return [...imported,...recent];
}
// Only evidence goes into the first request. Do not inherit a previous
// conversation, a preselected list, a resume heading or the user's question.
function independentContext(){
  const v=background(),role=current();
  if(!role||trial)return null;
  const blind=Finder.blindState(v,directory);
  const prior=s.imported&&matchesProfile(v.background,s.imported)?s.imported.profile:null;
  const evidence={like:blind.like,dislike:blind.dislike,priority:blind.priority,
    work:prior?prior.filter(x=>!x.startsWith('当前目标 · ')).join('。').slice(0,2400):blind.background,
    skills:blind.skills,tiring:blind.tiring,notes:blind.notes,trials:recentTrials(v)};
  return JSON.parse(JSON.stringify(evidence,(k,value)=>typeof value==='string'?
    redact(Finder.maskIdentity(value,role)):value));
}
function contextForCoach(){
  if(trial?.blind){
    if(trial.work)return {blind:true,step:'职业盲测',current:publicWork()};
    const r=Practice.round(trial.t,Math.min(trial.answers.length,1),trial.answers[0]);
    return {blind:true,step:'职业盲测',current:{scene:r.scene,ask:r.ask,choices:r.options,answered:trial.answers.map(redact)}};
  }
  syncJournal();
  const v=background();
  const data={
    step:names[step]||'地图',stage:v.stage,mode:v.mode,background:v.background,goal:v.goal,skills:v.skills,notes:v.notes,
    like:v.like,dislike:v.dislike,priority:v.priority,focus:activeFocus(v),reject:v.reject.slice(-12),weeklyHours:v.hours,
    trials:recentTrials(v),major:v.major,intent:v.intent,tiring:v.tiring,limits:v.limits,
    changes:v.recap.slice(-3),blind:!!trial?.blind
  };
  if(trial?.work)data.current=publicWork();
  else if(trial){
    const r=Practice.round(trial.t,Math.min(trial.answers.length,1),trial.answers[0]);
    data.current={scene:r.scene,ask:r.ask,choices:r.options,answered:trial.answers};
  }
  if(!data.blind){
    const role=current();
    if(role){
      data.currentCareer={name:role.name,experience:s.currentRole||s.background,
        intent:directions[s.careerIntent]||'还未选择',motivation:s.driver,
        assessment:Finder.assessCurrent(v,directory),paths:rolePaths(role),chosen:selectedPath()?.name};
    }
    data.conflicts=picks().map(j=>Finder.conflict(v,j.name)).filter(Boolean);
    data.candidates=picks().filter(j=>v.checks[j.name]?.gate!=='blocked'&&!Finder.conflict(v,j.name)).map(j=>({name:j.name,duties:j.work,drain:j.drain,reason:j.reason,ratings:v.ratings[j.name],evidence:v.checks[j.name]}));
    const detail=C.withHours(savedReport||preview,v.hours);
    if(detail)data.lastOverview={summary:detail.summary,options:detail.jobs.map(j=>j.name),actions:detail.actions};
  }
  return JSON.parse(JSON.stringify(data,(k,v)=>typeof v==='string'?redact(v):v));
}
function adviceMatcher(candidates,state){
  const allowed=new Set(candidates.filter(j=>!Finder.conflict(state,j.name)&&state.checks[j.name]?.gate!=='blocked').map(j=>j.name));
  const key=name=>name.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  // Include unavailable roles when disambiguating aliases. A blocked title
  // must never fall through to a shorter, still-eligible occupation.
  const titles=new Map();
  for(const j of jobDirectory(state)){
    for(const term of [j.name,...j.aliases.split('、')]){
      const k=key(term);
      if(k)titles.set(k,titles.has(k)&&titles.get(k)!==j.name?null:j.name);
    }
  }
  return raw=>{
    if(typeof raw!=='string'||raw.length>240)return;
    if(allowed.has(raw))return raw;
    const k=key(raw);
    const name=titles.has(k)?titles.get(k):titles.get(k.replace(/(?:专员|岗位|岗)$/,''));
    if(allowed.has(name))return name;
  };
}
function safeAdvice(o,candidates,provider,restoreState){
  const field=v=>redact(text(v)).trim();
  const lines=(v,n)=>strings(v,n).map(field).filter(Boolean);
  const summary=field(o?.summary);
  if(!summary||!Array.isArray(o.jobs))throw Error('暂时无法整理成手册。原有进度已保留，可以重试。');
  const match=adviceMatcher(candidates,restoreState||s);
  const jobs=[];
  for(const j of o.jobs){
    const name=match(j?.name);
    if(!name||jobs.some(x=>x.name===name))continue;
    jobs.push({name,why:field(j.why),gap:field(j.gap),try:field(j.try)});
    if(jobs.length===3)break;
  }
  // Only an explicitly empty list is a recommendation to pause.
  if(o.jobs.length&&!jobs.length){
    if(restoreState)return null;
    throw Error('顾问返回的岗位名称与当前候选不符。原手册已保留，请重试。');
  }
  const result={summary,strengths:lines(o.strengths,4),question:field(o.question),actions:lines(o.actions,5),jobs,provider:field(provider).slice(0,160)||'AI 顾问'};
  if(current(restoreState||s)){
    if(restoreState&&field(o.independent))result.independent=field(o.independent);
    if(field(o.crossCheck))result.crossCheck=field(o.crossCheck);
  }
  return result;
}
function parseReport(str,candidates){
  return safeAdvice(JSON.parse(str.slice(str.indexOf('{'),str.lastIndexOf('}')+1)),candidates,boot.provider);
}
let sessionMode='ask',analysisStage='';
function historyForRequest(){
  return records.filter(m=>m.role!=='notice'&&!m.failed).slice(-8).map(m=>({role:m.role,text:redact(m.text.slice(0,1600))}));
}
function openCoach(mode='ask',question=''){
  if(!online)return modelHelp();
  if(sheet.open)sheet.close();
  if(!question&&draft&&!busy&&(mode===draft.mode||mode==='ask')){
    mode=draft.mode;question=draft.question;
  }
  sessionMode=mode;
  const analyzing=mode==='report';
  if(!question)question=mode==='reflect'?'从刚才的选择里，你发现了什么值得验证的优势？':analyzing?'请把这些选择和经历整理成一份有取舍的职业建议。':'';
  coach.innerHTML=`<div class="t-head"><h2>${isDoubao?'豆包职业顾问':'AI 职业顾问'}</h2>${act('hideCoach','收起','bare')}</div>
    ${analyzing&&current()&&!trial?'<div class="fit-note">将调用两次模型。先隐去现职和年限看兴趣与作品，再结合职业经历和选择复核。</div>':''}
    <div class="t-small">${esc(boot.provider)} · ${trial?.blind?'盲测独立对话，仅提交已展示材料、已交作品和本题对话。':'发送会提交本页摘要、近期作品、问题和对话。'}${isDoubao?'由豆包处理，使用账号额度，对话可能保存至豆包。':standalone?'仅在本页续聊，可能使用云端账号或 API 额度。':'可能使用云端模型及账号额度。'}请先检查隐私。</div>
    ${isDoubao&&boot.canBind&&!trial?.blind&&!thread.started?'<label id="bindBox" class="t-small"><input type="checkbox" id="bindThread"> 接着启动时指定的豆包对话聊（可使用原会话上下文）</label>':''}
    <div class="t-row"><details><summary>查看将发送的资料</summary><pre id="outgoing"></pre></details><button class="bare" id="connectionCheck">检查本机连接</button></div>
    <div class="t-small" id="checkResult" role="status" hidden></div>
    <div class="messages" id="msgs" aria-live="polite"></div>
    <div id="answerTools"></div><div id="advisorEdit"><textarea id="askText" rows="2" maxlength="1600" aria-label="给顾问的问题" placeholder="想知道什么？可以直接问我。">${esc(question)}</textarea></div>
    <div class="t-row"><button id="forget" class="bare">清除对话</button><button class="go" id="submitQ"></button></div>`;
  $('outgoing').textContent=JSON.stringify({context:contextForCoach(),history:historyForRequest()},null,2);
  $('submitQ').onclick=()=>busy?busy.abort():send();
  $('connectionCheck').onclick=async e=>{
    const el=e.currentTarget,out=$('checkResult');
    el.disabled=true;out.hidden=false;out.textContent='只检查本机页面与服务，不提交经历。';
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),isDoubao||standalone?20000:6500);
    try{
      const result=await askLocal({mode:'check',context:{}},ctrl.signal);
      out.textContent=result.text;
    }catch(error){
      out.textContent=error instanceof TypeError||ctrl.signal.aborted?'未连上本机服务。可以先查看本地线索。':error.message;
    }finally{clearTimeout(timer);el.disabled=false}
  };
  $('askText').oninput=e=>{draft=e.target.value?{mode:sessionMode,question:e.target.value}:null};
  $('forget').onclick=()=>{if(busy)return;clearThread();openCoach()};
  $('askText').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!busy){e.preventDefault();send()}};
  if(!coach.open)coach.showModal();
  drawMessages();
}
function drawMessages(){
  if(!$('msgs'))return;
  const quick=trial?['这个任务该从哪里想起？','换个说法解释一下当前情境。']:['我擅长的和我喜欢的，有什么差别？','根据我现在的经历，下一步先验证什么？'];
  $('msgs').innerHTML=records.length?records.map(m=>`<div class="bubble ${m.role==='user'?'mine':''}">${esc(m.text)}</div>`).join(''):`<p>可以在任何一站提问。想从哪个问题聊起？</p>${quick.map((q,i)=>act('quick:'+i,q,'quick')).join('')}`;
  if(busy)$('msgs').insertAdjacentHTML('beforeend','<div class="bubble">'+(analysisStage||'正在结合你的经历分析…')+'</div>');
  $('submitQ').textContent=busy?'停止生成':sessionMode==='report'?'发送并分析手册':sessionMode==='reflect'?'发送并解读':'发送';
  $('forget').disabled=!!busy;$('askText').disabled=!!busy;
  $('connectionCheck').disabled=!!busy;
  $('answerTools').innerHTML=busy?'':records.at(-1)?.role==='notice'?`<div class="t-group">${act('localGuide',trial?'看本地提示':'查看本地线索','go')}${act('export','保存旅程')}</div>`:!trial&&lastPacket&&lastPacket.version===historyVersion?`<div class="t-group">${act('applyAI','采用建议，更新手册','go')}${act('declineAI','先不改','bare')}</div>`:
    records.at(-1)?.role==='assistant'&&!trial?`<div class="t-group">${act('useNote','记为待验证线索')}${act('askReport','整理成手册')}</div>`:'';
  $('msgs').scrollTop=$('msgs').scrollHeight;
  const first=sessionMode==='report'?independentContext():null;
  const packet={context:contextForCoach(),history:historyForRequest()};
  $('outgoing').textContent=JSON.stringify(first?{'第一轮 · 独立初评':first,'第二轮 · 结合初评复核':packet}:packet,null,2);
}
async function askLocal(payload,signal){
  const options={mode:'same-origin',redirect:'error',cache:'no-store',referrerPolicy:'same-origin',signal};
  const body=JSON.stringify(payload);
  for(let attempt=0;attempt<2;attempt++){
    const headers={'Content-Type':'application/json','X-Compass-Token':boot.token};
    if(isDoubao&&payload.mode!=='check'&&payload.mode!=='fit'){
      headers['X-Compass-Conversation']=thread.key;
      if(thread.started)headers['X-Compass-Continue']='1';
      if($('bindThread')?.checked&&!thread.started&&!trial?.blind)headers['X-Compass-Bind']='1';
    }
    const r=await fetch('/api/coach',{...options,method:'POST',headers,body});
    const result=await r.json();
    // Only a pre-dispatch session rejection is safe to retry. Never retry
    // an ambiguous timeout or an upstream error, or change providers silently.
    if(!attempt&&r.status===403&&result.code==='SESSION_CHANGED'){
      const session=await fetch('/api/session',{...options,headers:{'X-Compass-Session':'refresh'}});
      const next=await session.json();
      if(!session.ok||!/^[a-f0-9]{64}$/.test(next.token||''))throw Error(next.error||result.error);
      if(boot.seed||next.reusable!==true||next.provider!==boot.provider||next.provider!=='Codex')throw Error('模型连接已更新。为保护隐私，未自动重发。请保存旅程，重新打开并确认模型。');
      boot.token=next.token;
      continue;
    }
    if(!r.ok||!text(result.text))throw Error(result.error||'未收到回答，可以重试。');
    return result;
  }
}
async function send(){
  if(busy||!online)return;
  const question=redact(text($('askText').value,1600)).trim();
  if(!question){$('askText').focus();return}
  draft={mode:sessionMode,question:$('askText').value};
  const ctrl=new AbortController(),ctx=contextForCoach(),ver=historyVersion,mode=sessionMode,history=historyForRequest();
  const activeWork=trial?.work?trial:null,activeTurn=activeWork?.answers.length;
  const transferWork=!trial&&step===2&&mode==='ask'&&$('transferDraft')?.closest('details')?.open?s.trials.at(-1):null;
  const entry={role:'user',text:question};
  const first=mode==='report'&&ctx.currentCareer?independentContext():null;
  analysisStage=first?'1 / 2　正在独立分析兴趣和作品…':'';
  records.push(entry);$('askText').value='';lastPacket=null;
  busy=ctrl;drawMessages();
  const timer=setTimeout(()=>ctrl.abort(),first?360000:185000);
  try{
    if(first){
      const initial=await askLocal({mode:'fit',context:first,history:[]},ctrl.signal);
      if(busy!==ctrl||ctrl.signal.aborted)return;
      if(ver!==historyVersion)throw Error('资料已更新，未发送第二轮。请重新分析。');
      ctx.independent=redact(text(initial.text,900));
      analysisStage='2 / 2　正在结合职业经历复核…';drawMessages();
    }
    const result=await askLocal({mode,question,context:ctx,history},ctrl.signal);
    if(busy!==ctrl)return;
    if(isDoubao){
      thread.started=true;
      if($('bindThread')?.checked)boot.canBind=false;
      $('bindBox')?.remove();
    }
    if(mode==='report'){
      const packet=parseReport(result.text,ctx.candidates||[]);
      if(first)packet.independent=ctx.independent;
      const stale=ver!==historyVersion;
      lastPacket={version:ver,packet};
      records.push({role:'assistant',text:[packet.independent&&'独立初评 · '+packet.independent,
        packet.crossCheck&&'现职复核 · '+packet.crossCheck,packet.summary,...packet.jobs.map(j=>j.name+' · '+j.why),packet.question,stale?'选择已更新。请重新分析当前资料。':''].filter(Boolean).join('\n\n')});
    }else{
      if(activeWork&&trial===activeWork&&trial.answers.length===activeTurn)markHelp();
      else if(transferWork?.work&&transferWork===s.trials.at(-1)&&!transferWork.transfer){transferWork.transferHelp=true;saveDraft()}
      records.push({role:'assistant',text:text(result.text,6500)});
    }
    draft=null;sessionMode='ask';
    if(!coach.open)message('顾问已回复，点「AI 顾问」查看。');
  }catch(e){
    if(busy!==ctrl)return;
    entry.failed=true;
    records.push({role:'notice',text:ctrl.signal.aborted?'已停止。原来的选择会保留。':e instanceof TypeError?'本机连接中断。请保存进度，确认服务已启动后重新载入。':e instanceof SyntaxError?'模型未按格式返回，暂未改动报告。可以重试。':e.message});
    if($('askText'))$('askText').value=draft?.question??question;
  }finally{clearTimeout(timer);if(busy===ctrl){busy=null;analysisStage='';drawMessages()}}
}
function manageInput(e){
  const el=e.target,b=el.dataset;
  if(workInput(el,b))return;
  if(b.bind){
    const roleField=b.bind==='currentRole'||b.bind==='background';
    const old=roleField&&current()?.name;
    s[b.bind]=el.value;
    if(roleField&&!studentStage(s)){
      const role=current();
      if(role?.name!==old){s.careerIntent='';s.driver='';s.pathName=''}
      if(isCurrent(s.focus,role))s.focus='';
      if($('directionChoices'))$('directionChoices').innerHTML=directionChoices();
    }
    touch();refreshPortrait();
    if(step===4){$('planFocus').textContent=targetLabel();updateBudget()}
  }
  if(el.id==='effort'){s.hours=+el.value;$('hoursLabel').textContent=el.value+' 小时';touch({keepAdvice:true});refreshPortrait()}
  if(b.cash){s.cash??={};s.cash[b.cash]=el.value;touch({keepAdvice:true});updateBudget()}
}
function onAction(e){
  const el=e.target.closest('button[data-act]');if(!el||el.disabled)return;
  const [a,arg]=el.dataset.act.split(':'),i=Number(arg);
  if(trial&&['journal','askReport','analysis'].includes(a)||trial&&a==='page'&&i>=3){
    if(coach.open)coach.close();
    contents('这轮体验还没结束',`<p>还没有记录你的感受。现在进入报告或岗位比较，可能提前看到职业名称。</p><div class="t-group">${act('page:2','回到体验','go')}${act('skipTrial','跳过这轮体验')}</div>`);
    return;
  }
  if(a==='skipTrial'){trial=null;touch();return go(3)}
  if(a==='page')return go(i);
  if(trial&&['blind','tryJob','test','seed','contrast','currentTrial'].includes(a))return go(2);
  if(a==='close')return sheet.close();
  if(a==='manage')return openManage();
  if(a==='localGuide')return localGuide();
  if(a==='help')return modelHelp();
  if(a==='export')return journeyFile();
  if(a==='seed'){
    clearSession();s=safeState(boot.seed);dirty=true;return freshPractice(true);
  }
  if(a==='reset')return contents('开始一段新旅程？',`<p>将清除本页的选择和顾问对话。需要保留的话，请先保存旅程。</p><div class="t-group">${act('export','先保存旅程')}${act('clear','重新开始','red')}</div>`);
  if(a==='clear'){clearSession();s=reset();dirty=false;go(-1);return dropDraft()}
  if(a==='clearCash'){
    delete s.cash;
    app.querySelectorAll?.('[data-cash]').forEach(el=>{el.value=''});
    touch({keepAdvice:true});updateBudget();return;
  }
  if(a==='import'){
    contents('载入旅程或旧档案',`<p>本地读取 JSON，确认后会替换当前选择。</p><input type="file" id="journeyFile" accept=".json,application/json"><textarea id="pasteState" rows="6" placeholder="也可以直接粘贴 JSON"></textarea><p class="t-alert" id="sheetWarn"></p>${act('read','载入','go')}`);
    $('journeyFile').onchange=async()=>{$('pasteState').value=await $('journeyFile').files[0].text()};return;
  }
  if(a==='read'){try{receive(JSON.parse(getText($('pasteState'))));if(sheet.open&&$('pasteState'))sheet.close()}catch{warn('档案无法识别，请使用职业漫游进度或职业探索档案 JSON。')}return}
  if(a==='mode'){s.mode=modes[i];touch();return go(-1,false)}
  if(a==='next'){
    complete(step);
    if(step===2&&trial)return go(2);
    return go(step+1);
  }
  if(a==='stage'){s.stage=Object.keys(C.stages)[i];delete s.weights;touch();return go(0,false)}
  if(a==='intent'){s.intent=el.textContent;touch();return go(0,false)}
  if(a==='direction'&&Object.hasOwn(directions,arg)&&current()){
    s.careerIntent=s.careerIntent===arg?'':arg;s.driver='';s.pathName='';
    touch();return go(0,false);
  }
  if(a==='driver'&&drivers[i]){
    s.driver=s.driver===drivers[i]?'':drivers[i];touch();return go(3,false);
  }
  if(a==='currentTrial'&&current())return freshPractice(false,current().name);
  if(a==='currentRate'&&current())return rateJob(jobDirectory().find(j=>j.name===current().name));
  if(a==='selectPath'){
    const path=rolePaths(current())[i];
    if(!path)return;
    s.pathName=s.pathName===path.name?'':path.name;s.focus='';touch();go(3,false);
    return message(s.pathName?'已加入计划，可在「定计划」查看。':'已移出计划。');
  }
  if(a==='likes'||a==='dislikes'){avoid=a==='dislikes';return go(1,false)}
  if(a==='activity'){
    const v=events[i][0];toggle(avoid?s.dislike:s.like,v);
    const opposite=avoid?s.like:s.dislike;if(opposite.includes(v))toggle(opposite,v);
    touch();return go(1,false);
  }
  if(a==='priority'){toggle(s.priority,priorities[i]);touch();return go(1,false)}
  if(a==='up'||a==='down')return reorderList(i,i+(a==='up'?-1:1));
  if(workAction(a,i))return;
  if(a==='contrast'&&!trial&&events[i]){
    const label=events[i][0];
    s.dislike=s.dislike.filter(x=>x!==label);
    if(!s.like.includes(label))s.like.push(label);
    touch();return freshPractice(true,'',label);
  }
  if(a==='blind')return freshPractice(true);
  if(a==='explicit')return explicit();
  if(a==='tryJob')return freshPractice(false,jobDirectory()[i].name);
  if(a==='hint'){markHelp();return go(2,false)}
  if(a==='choice'||a==='custom'){
    const choice=a==='choice'?Practice.round(trial.t,trial.answers.length,trial.answers[0]).options[i]:text($('free')?.value,700);
    if(!choice)return message('请写下你的想法，或选择上方一个做法。');
    trial.answers.push(choice);touch();return go(2);
  }
  if(a==='prevanswer'){trial.answers.pop();touch();return go(2)}
  if(a==='feel')return finishPractice(i);
  if(a==='swap')return swapTask();
  if(a==='pause')return go(-1);
  if(a==='leave'){trial=null;touch();return go(2)}
  if(a==='set'){const x=picks()[i].name;s.focus=s.focus===x?'':x;s.pathName='';touch();return go(3,false)}
  if(a==='drop')return rejectDialog(picks()[i].name);
  if(a==='undo'){s.reject.pop();touch();return go(3,false)}
  if(a==='test')return freshPractice(false,picks()[i].name);
  if(a==='reviewGate')return rateJob(jobDirectory()[i]);
  if(a==='rate')return rateJob(picks()[i]);
  if(a==='applyRating'){
    const name=jobDirectory()[i].name;
    const memo=text($('evidenceInput').value,500),gate=$('gateInput').value;
    const values=Array.from({length:9},(_,k)=>$('ev'+k).value===''?null:+$('ev'+k).value);
    const old=s.checks[name];
    if(gate!=='unknown'&&!memo){$('evidenceInput').focus?.();$('evidenceInput').placeholder='请先写下判断依据，方便以后重查。';return}
    if(!memo)delete s.checks[name];
    else if(memo!==old?.memo||gate!==old.gate||values.some((x,k)=>x!==old.values[k]))s.checks[name]={memo:redact(memo),gate,values};
    s.ratings[name]=[0,1,2].map(k=>$('r'+k).value===''?null:+$('r'+k).value);
    touch();go(3,false);return message('评价已保存。可在手册的适合度榜查看。');
  }
  if(a==='record'){
    if(!text($('recap').value))return message('先写下这次实践的发现。');
    s.recap.push(new Date().toLocaleDateString('zh-CN')+' · '+text($('recap').value));touch();return go(4,false);
  }
  if(a==='correct'){
    contents('把画像改得更像你',`<p>之前的判断如果不准确，可以回到对应的一站修改，也可以直接补充。</p><textarea id="editNotes" rows="5" maxlength="2300">${esc(s.notes)}</textarea><div class="t-group">${act('corrected','更新画像','go')}${act('page:1','重选场景')}</div>`);return;
  }
  if(a==='corrected'){syncJournal();s.notes=text($('editNotes').value);touch();sheet.close();refreshPortrait();if(!journal.hidden){journal.hidden=true;go(4)}else if(step===4)go(4,false);return}
  if(a==='journal')return viewJournal();
  if(a==='ask')return openCoach();
  if(a==='reflect')return openCoach('reflect');
  if(a==='analysis'||a==='askReport')return openCoach('report');
  if(a==='quick'){$('askText').value=el.textContent;sessionMode='ask';drawMessages();return}
  if(a==='hideCoach'){coach.close();return}
  if(a==='applyAI'&&!trial&&lastPacket?.version===historyVersion){
    syncJournal();
    adoptActions(lastPacket.packet,savedReport||preview||s.imported);
    preview=lastPacket.packet;savedReport=null;lastPacket=null;dirty=true;coach.close();return viewJournal();
  }
  if(a==='declineAI'){lastPacket=null;return drawMessages()}
  if(a==='useNote'){
    const m=records.at(-1);coach.close();
    contents('确认这条线索',`<p>可以修改后再记入画像，顾问建议仍需验证。</p><textarea rows="6" id="editNotes">${esc((s.notes+'\n待验证 · '+m.text).trim())}</textarea>${act('corrected','确认补充','go')}`);return;
  }
}
window.journey={exclude(name){syncJournal();rejectDialog(name)},follow(j,reason,target){
  syncJournal();
  const role=j?.name;
  if(role&&reason.includes('不喜欢'))return rejectDialog(role);
  if(role&&/体验/.test(reason)&&jobDirectory().some(x=>x.name===role))return freshPractice(false,role);
  if(!role&&reason.includes('盲测'))return freshPractice(true);
  if(!role&&reason.includes('复盘')){s.mode='长期版';return go(4)}
  if(!role&&reason.includes('都不合适')){
    const rejected=p.jobs.map(j=>j.name);
    s.reject=[...new Set([...s.reject,...rejected])];s.focus='';journal.hidden=true;touch();avoid=true;return go(1);
  }
  if(online)return openCoach('ask',[role,reason,target].filter(Boolean).join('。'));
  return role?explicit():go(0);
}};
[app,shelf,sheet,coach].forEach(el=>el.addEventListener('click',onAction));
app.addEventListener('input',manageInput);
// Snapshot after the journal's own handlers have updated weights and checkboxes.
function journalChanged(){dirty=true;syncJournal();saveDraft()}
journal.addEventListener('input',e=>{if(e.target.matches('#weekly,#weights input'))journalChanged()});
journal.addEventListener('change',e=>{if(e.target.matches('input[data-done],#preset'))journalChanged()});
journal.addEventListener('click',e=>{if(e.target.id==='reset')journalChanged()});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});

let dragFrom=null;
app.addEventListener('dragstart',e=>{const row=e.target.closest('[data-idx]');if(row){dragFrom=+row.dataset.idx;e.dataTransfer.setData('text/plain',String(dragFrom))}});
app.addEventListener('dragend',()=>dragFrom=null);
app.addEventListener('dragover',e=>{if(e.target.closest('[data-idx]'))e.preventDefault()});
app.addEventListener('drop',e=>{const row=e.target.closest('[data-idx]');if(row&&dragFrom!==null){e.preventDefault();reorderList(dragFrom,+row.dataset.idx);dragFrom=null}});
function startJourney(){
  // Access to sessionStorage itself can throw in a restricted browser.
  // Do not write while validating or rendering the initial page.
  let store,raw;
  try{
    if(draftScope){store=window.sessionStorage;raw=store?.getItem(draftKey)}
  }catch{store=null}
  if(raw){
    try{
      const cached=JSON.parse(raw);
      if(cached?.journey!==2)throw Error('无法识别草稿。');
      receive(cached,true);
      draftStore=store;
      return;
    }catch{
      try{store.removeItem(draftKey)}catch{store=null}
      clearSession();s=reset();dirty=false;
    }
  }
  go(-1);
  draftStore=store;
}
startJourney();

})();
