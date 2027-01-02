
'use strict';
const $=id=>document.getElementById(id), C=Compass;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>x==null?'待验证':Number(x.toFixed(1)).toString();
const yuan=x=>x==null?'待补数据':Number(x).toLocaleString('zh-CN')+' 元';
const span=a=>a[0]===a[1]?a[0]:a.join(' 至 ');
const heading=(i,t)=>`<div class="headline"><span class="num">0${i}</span><h2>${t}</h2></div>`;
const list=a=>`<ul>${(a||[]).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
const more=(title,a)=>a?.length?`<details><summary>${title}</summary>${list(a)}</details>`:'';
const button=(label,data='',active=false)=>`<button ${data} aria-pressed="${active}">${esc(label)}</button>`;
const getText=el=>el.value.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
let p, w, dragBase=null, tab=3, kind='首年', done;
const panel=$('panel');
function show(title,html){
  $('subject').textContent=title;
  $('body').innerHTML=html;
  $('feedback').textContent='';
  panel.showModal();
}
$('close').onclick=()=>panel.close();
function importer(){
  show('读取职业档案',`<p class="sub">选择本机 JSON，或粘贴一份完整档案。导入将替换本页内容，当前进度请先保存。</p>
    <input class="spacer" id="file" type="file" accept=".json,application/json" aria-label="选择 JSON">
    <textarea id="paste" rows="7" placeholder="也可以直接粘贴档案 JSON" aria-label="粘贴档案"></textarea><button id="accept" class="primary">生成手册</button>`);
  $('file').onchange=async e=>{
    const f=e.target.files[0];
    if(f)$('paste').value=await f.text();
  };
  $('accept').onclick=()=>{
    try{
      const next=C.validate(JSON.parse(getText($('paste'))));
      render(next);panel.close();window.scrollTo(0,0);
    }catch(e){$('feedback').textContent='未导入，请核对档案。'+e.message;}
  };
}
$('load').onclick=importer;
function snapshot(){
  const hours=Number($('weekly')?.value)||p.hours;
  return C.withHours({...p,weights:w,completed:[...done]},hours);
}
function download(name,text,type){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
$('save').onclick=()=>{
  show('保存到本机',`<p>档案可带到下一次对话。手册含插图、档案和当前权重，可独立打开。</p>
  <p class="sub">两个文件都含个人信息。路径筛选和收入视图只在本次查看时生效。</p>
  <div class="tools spacer"><button class="primary" id="json">下载档案 JSON</button><button id="page">下载手册 HTML</button></div>`);
  $('json').onclick=()=>download('职业探索档案.json',JSON.stringify(snapshot(),null,2),'application/json');
  $('page').onclick=()=>{
    const clone=document.documentElement.cloneNode(true);
    clone.querySelectorAll('.tourOnly').forEach(el=>el.remove());
    clone.querySelector('#reportView')?.removeAttribute('hidden');
    clone.querySelector('#load').hidden=false;
    clone.querySelector('#save').textContent='保存进度';
    clone.querySelector('meta[http-equiv="Content-Security-Policy"]').content=clone.querySelector('meta[http-equiv="Content-Security-Policy"]').content.replace("connect-src 'self'; ",'');
    ['book','lead','body','subject','feedback'].forEach(k=>clone.querySelector('#'+k).replaceChildren());
    clone.querySelector('#panel').removeAttribute('open');
    clone.querySelector('#data').textContent=JSON.stringify(snapshot()).replace(/</g,'\\u003c');
    download('职业探索手册.html','<!doctype html>\n'+clone.outerHTML,'text/html');
  };
};
function follow(j,reason,target=''){
  if(window.journey)return window.journey.follow(j,reason,target);
  show('带回对话继续探索',`<p class="sub">页面不连接 AI。保存档案，和下面这段话一起发给职业顾问。</p>
  <textarea id="message" rows="6" aria-label="继续探索指令"></textarea><div class="tools">
  <button class="primary" id="copy">复制指令</button><button id="archive">保存档案</button></div>`);
  $('message').value=`请参考这份职业档案。${j?'关于「'+j.name+'」，':''}${reason}${target?'我想比较「'+target+'」，请先核实日常任务和进入门槛。':''}复用已确认的资料，每次只问一个最有价值的问题。`;
  $('copy').onclick=async ()=>{
    try{await navigator.clipboard.writeText($('message').value);$('feedback').textContent='已复制。'}
    catch{$('message').select();$('feedback').textContent='文字已选中，可直接复制。'}
  };
  $('archive').onclick=()=>download('职业探索档案.json',JSON.stringify(snapshot(),null,2),'application/json');
}

const directory=JSON.parse($('directory').textContent);
const sectors=[...new Set(directory.map(r=>r.sector))];
function lookup(name){
  const exact=directory.find(r=>r.name===name||r.aliases.split('、').includes(name));
  return exact??directory.filter(r=>name.endsWith(r.name)).sort((a,b)=>b.name.length-a.name.length)[0];
}

const occupations=JSON.parse($('indexData').textContent);
function indexTools(){
  const q=$('query');
  $('sectors').onchange=e=>explore(directory.find(x=>x.sector===sectors[+e.target.value]));
  function searchRoles(){
    const term=q.value.trim().toLowerCase();
    const matches=term?directory.filter(x=>[x.name,x.aliases,x.work,x.skills].some(t=>t.toLowerCase().includes(term))).sort((a,b)=>Number(b.name.includes(term))-Number(a.name.includes(term))).slice(0,8):[];
    const jobs=term?occupations.filter(x=>x.some(t=>t.toLowerCase().includes(term))&&!matches.some(m=>m.name===x[1])).slice(0,10):[];
    $('matches').innerHTML=term?`<div class="tools">${matches.map((x,k)=>button(x.name,`data-job="${k}"`)).join('')}</div>
       ${jobs.length?'<p class="sub">职业索引里还有这些名称，点击可继续探索。</p>':''}
       <div class="tools">${jobs.map((x,k)=>button(x[1]+' · '+x[0],`data-index="${k}"`)).join('')}</div>
       ${jobs.length+matches.length?'':'<p>没有找到，请换用工作内容或相近称呼。</p>'}`:'';
    $('matches').querySelectorAll('[data-job]').forEach(el=>el.onclick=()=>{
      explore(matches[+el.dataset.job]);$('explorer').scrollIntoView();
    });
    $('matches').querySelectorAll('[data-index]').forEach(el=>el.onclick=()=>{
      const [code,name]=jobs[+el.dataset.index];
      follow({name},'我在职业索引里看到了这个方向（'+code+'），请核实它的典型工作和门槛，再用一个短任务帮我判断是否值得探索。');
    });
  }
  q.oninput=searchRoles;
}


function explore(item){
  if(!item)return;
  $('query').value='';$('matches').replaceChildren();
  const links=item.adjacent.split('、').map(lookup).filter(x=>x&&x.name!==p.currentRole), opts=directory.filter(r=>r.sector===item.sector);
  $('sectors').value=String(sectors.indexOf(item.sector));
  $('occupations').innerHTML=opts.map((x,k)=>`<option value="${k}" ${x===item?'selected':''}>${esc(x.name)}</option>`).join('');
  $('occupations').disabled=false;
  $('occupations').onchange=e=>explore(opts[+e.target.value]);
  $('map').innerHTML=`
    <div class="tree"><div class="root"><strong>${esc(item.name)}</strong><p>${esc(item.work)}</p><small>常见消耗 · ${esc(item.drain)}</small></div>
    ${links.length?`<div class="branches">${links.map((x,k)=>`<div class="branch">${button(x.name,`data-link="${k}"`)}</div>`).join('')}</div>`:''}</div>
    <div class="extra"><p><b>入门作品　</b>${esc(item.entry)}</p>
    <p><b>试一试　</b>${esc(item.trial)}</p><div class="tools spacer"><button id="goTrial" class="primary">${window.journey?'在页内体验':'带回对话体验'}</button><small>相邻岗位仅供探索，尚未验证个人匹配。</small></div></div>`;
  $('explorer').querySelectorAll('[data-link]').forEach(el=>el.onclick=()=>explore(links[+el.dataset.link]));
  $('goTrial').onclick=()=>follow(item,'我在相邻职业里发现了这个方向。请把它和我已有的经历对照，再给我一次明牌体验。');
}
function pastActions(){
  const active=new Set(p.actions||[]);
  const previous=(p.actionHistory||[]).filter(a=>!active.has(a));
  return more('过往行动',previous.map(a=>(done.has(a)?'已完成 · ':'未勾选 · ')+a));
}
function currentReview(){
  if(!p.currentRole)return '';
  const j=p.currentAssessment;
  const [fit,ability]=j?C.partsOf(j):[null,null];
  const change=p.careerIntent==='change',continueHere=!change&&j?.gate!=='blocked';
  const paths=continueHere?p.careerPaths||[]:[];
  const [first,...other]=(j?.evidence||[]).filter(x=>x!==j.why);
  const review=other.find(x=>x.startsWith('结合现职复核 · '));
  const prompt=!continueHere?'这份工作里，有哪些做法值得带到下一份工作？':
    '想一件你做得很熟的事。如果可以自由选择，你还愿意每周重复它吗？';
  return `<section id="roleReview">
    ${heading(2,'现有职业评估')}
    <div class="route">
      <div><h3>${esc(p.currentRole)}</h3><p class="sub">岗位名称和年限不计入适合度。</p>
        <div class="scores spacer">
          <div class="row"><span>兴趣与工作方式</span><b>${fmt(fit)}</b></div>
          <div class="row"><span>当前胜任</span><b>${fmt(ability)}</b></div>
        </div>
      </div>
      <div>
        ${first?`<p><b>${esc(first)}</b></p>`:''}
        <p>${j?esc(j.why):'还缺少关于这份工作的体验记录。先回忆一次你亲自完成的任务。'}</p>
        ${j?`<p><b>留意　</b>${esc(j.gap)}</p>`:''}
        ${review?`<p>${esc(review)}</p>`:''}
        ${more('更多现职判断依据',other.filter(x=>x!==review))}
        <p class="note">${prompt}</p>
        ${continueHere?`${j?`<p>${esc(j.try)}</p>`:''}<div class="tools"><button data-current="true">${window.journey?'试做一次现职任务':'带回对话体验现职'}</button></div>`:''}
      </div>
    </div>
    ${paths.length?`<h3>${p.careerIntent==='switch'?'换个赛道，保留这份工作':'同一职业的不同方向'}</h3>
      <div class="three">${paths.map(x=>`<div><b>${esc(x.name)}</b><p>${esc(x.work)}</p><p class="sub">试一试　${esc(x.try)}</p></div>`).join('')}</div>`:''}
  </section>`;
}
function progressOnly(){
  const blind=p.mode?.includes('盲测');
  $('nav').hidden=true;
  $('lead').innerHTML=`<div class="kicker">${esc(p.stage)}　/　${esc(p.mode||'探索中')}</div><h1>${esc(p.title)}</h1><p>${esc(p.summary)}</p><button class="primary" id="continue">${blind?'继续盲测':'继续探索'}</button>`;
  $('book').innerHTML=`<section>${heading(1,'上次停在这里')}<p>${esc(p.hold)}</p>
    ${more('已了解的情况',p.profile)}${more('待确认',p.questions)}${more('已完成的体验',p.trials)}${more('下一步',p.actions)}${pastActions()}${more('历史变化',p.history)}</section>${currentReview()}`;
  $('continue').onclick=()=>follow(null,blind?'接着做盲测。若无法还原隐藏材料，请换一道同难度的新题。不要提前说职业名，先听感受再揭晓。':'从上次暂停的位置继续，先确认最关键的未知信息。');
}
function shiftMessage(a){
  if(tab!==3||!a.boards[3].length)return '';
  const initial=C.ranks(p),first=a.boards[3][0],prev=initial.boards[3][0];
  if(!prev||prev.name===first.name)return '';
  const get=n=>a.jobs.find(j=>j.name===n).parts;
  const before=get(prev.name),after=get(first.name);
  const shifts=w.map((x,i)=>(x-initial.weights[i])*((after[i]??0)-(before[i]??0)));
  const id=shifts.indexOf(Math.max(...shifts));
  return `<p class="note">你${w[id]>initial.weights[id]?'提高':'降低'}了「${C.axes[id]}」的权重，${esc(first.name)}超过了${esc(prev.name)}。</p>`;
}


function card(j,i){
  const nearby=(j.near??[]).map((x,k)=>button(x,`data-near="${i},${k}"`)).join('');
  return `<article class="job" id="job${i}">
   <div class="jobtop">${j.art!=null?`<div class="art" aria-hidden="true" style="background-position:${j.art%2*100}% ${Math.floor(j.art/2)*100}%"></div>`:''}
   <div><h3>${esc(j.name)}</h3><small>${C.gates[j.gate]} · 证据${esc(j.trust)}</small></div></div>
   <p>${esc(j.why)}</p><p><b>留意　</b>${esc(j.gap)}</p>
   <details><summary>判断依据与分项</summary>${list(j.evidence)}<div class="scores">
   ${j.scores.map((x,k)=>`<div class="row"><span>${C.dims[k]}</span><span>${fmt(x)}</span></div>`).join('')}</div></details>
   <details><summary>试做或换方向</summary><p>${esc(j.try)}</p>
   <div class="tools"><button data-test="${i}">带题体验</button><button data-skip="${i}">不喜欢这份工作</button></div>
   ${nearby?`<p class="spacer sub">相邻方向</p><div class="tools">${nearby}</div>`:''}</details></article>`;
}
function reorder(idx,v){
  // Keep the same proportions throughout consecutive inputs, even across 100%.
  if(dragBase?.index!==idx)dragBase={index:idx,weights:w.slice()};
  const basis=dragBase.weights.map((x,i)=>i===idx?0:x),s=basis.reduce((a,b)=>a+b,0);
  const shares=basis.map((x,i)=>i===idx?v:(100-v)*(s?x/s:1/3));
  w=shares.map(Math.floor);
  const order=[0,1,2,3].filter(i=>i!==idx).sort((a,b)=>(shares[b]%1)-(shares[a]%1));
  for(let n=0,rem=100-w.reduce((a,b)=>a+b,0);n<rem;n++)w[order[n]]++;
  update();
}
function update(){
  const a=C.ranks(p,w);
  C.axes.forEach((x,i)=>{$('w'+i).value=w[i];$('o'+i).textContent=fmt(w[i])+'%'});
  $('preset').value=Object.keys(C.stages).find(k=>C.stages[k].every((x,i)=>x===w[i]))||'自定义';
  $('tabs').innerHTML=C.labels.map((x,i)=>button(x,`data-tab="${i}"`,i===tab)).join('');
  const items=a.boards[tab];
  const missing=p.jobs.length-items.length;
  $('ranking').innerHTML=items.map(({name,value,gate},i)=>`<div class="rank"><span class="num">${i+1}</span><div>
  <a class="name" href="#job${p.jobs.findIndex(j=>j.name===name)}">${esc(name)}</a> <small>${C.gates[gate]}</small>
  <div class="bar"><i style="width:${value}%"></i></div></div><strong>${fmt(value)}</strong></div>`).join('')+
  `${!items.length?'<p class="note">目前没有足够依据列出这个榜单，先看下方的验证建议。</p>':''}
   ${shiftMessage(a)}${tab===3&&a.close?'<p class="note">前两项很接近，轻微调权可能改变顺序。先试一次最在意的日常任务。</p>':''}
   ${missing?`<p class="sub">${missing} 项因条件限制、暂缓推荐或缺少证据未入榜。</p>`:''}
   <p class="sub">指数用于比较方向，不代表录用概率。${['仅比较兴趣、工作方式与价值观。','只列符合当前入门条件的方向。','看学习迁移、意愿和发展空间。','结合四项权重，含准备后可行的方向。'][tab]}</p>`;
}
function plans(){
  const hr=+$('weekly').value,cut=+$('cut').value;
  const current=C.withHours(p,hr);
  $('currentSummary').textContent=current.summary;
  $('currentProfile').innerHTML=(current.profile||[]).map(x=>`<div>${esc(x)}</div>`).join('');
  $('review').querySelectorAll('input[data-done]').forEach(el=>{
    el.nextElementSibling.textContent=current.actions[+el.dataset.done];
  });
  $('hval').textContent=hr+' 小时';$('cval').textContent=cut+'%';
  const shown=p.routes.filter(r=>(!r.bridge||$('bridge').checked)&&(!r.fulltime||$('full').checked)&&(r.cut==null||r.cut<=cut));
  $('paths').innerHTML=shown.map(r=>{
    const a=C.timeline(r,hr);
    return `<article class="route"><div><h3>${esc(r.name)}</h3><div class="duration">${span(a.total)} 周</div>
       <p>${esc(r.trade)}</p><small>${r.cut==null?'降薪幅度待核实':'情景降薪 '+r.cut+'%'}${r.fulltime?' · 需要脱产':''}${r.bridge?' · 含中间岗':''}</small></div>
       <div>${r.steps.map((s,i)=>`<div class="step"><div class="row"><b>${esc(s.name)}</b><small>${span(a.steps[i])} 周</small></div>
       <p>${esc(s.do)}</p><small>验收　${esc(s.pass)}</small></div>`).join('')}</div></article>`;
  }).join('')||'<p class="note">现有路线都超出筛选条件。请放宽一项或带回对话重做规划。</p>';
}
function spark(seq,lo,hi,monthsLimit){
  const range=Math.max(1,hi-lo);
  const y=v=>35-32*(v-lo)/range;
  const x=i=>2+i*176/(monthsLimit-1);
  const points=seq.map((v,i)=>`${x(i)},${y(v)}`).join(' ');
  const end=seq.length<monthsLimit?`<circle cx="${x(seq.length-1)}" cy="${y(seq.at(-1))}" r="2" fill="#17644e"/>`:'';
  return `<svg class="spark" viewBox="0 0 180 38" role="img" aria-label="累计净额走势，共 ${monthsLimit} 个月，数据截至第 ${seq.length} 个月"><path d="M0 ${y(0)}h180" stroke="#9eb6a3"/><polyline points="${points}" fill="none" stroke="#17644e" stroke-width="2.2"/>${end}</svg>`;
}
function income(){
  const side=kind==='副业与经营',key=kind==='三年'?'three':'year',monthsLimit=key==='year'?12:36;
  const all=(p.money??[]).filter(x=>!side||x.kind!=='主业').map(m=>C.schedule(p,m,Number($('weekly')?.value)||p.hours)).map(m=>({...m,...C.cash(m,p.baseline)})).sort((a,b)=>(b[key]??-Infinity)-(a[key]??-Infinity));
  const vals=all.flatMap(m=>m.series.slice(0,monthsLimit));
  const lo=Math.min(0,...vals),hi=Math.max(1,...vals);
  $('mtabs').innerHTML=['首年','三年','副业与经营'].map(x=>button(x,`data-kind="${x}"`,x===kind)).join('');
  $('earnings').innerHTML=all.map(m=>`<article class="money"><div class="row"><strong>${esc(m.name)}</strong><span class="amount">${yuan(m[key])}</span></div>
    <div class="row"><small>${esc(m.kind)} · ${key==='year'?'首年':'三年'}累计净额${m.series.length<monthsLimit?'（已填 '+m.series.length+' 个月）':''}</small>${spark(m.series.slice(0,monthsLimit),lo,hi,monthsLimit)}</div>
    <p>${m.months?'按「'+esc(p.routes[m.route].name)+'」的工期上限预留 '+m.months+' 个月。':''}${esc(m.basis)}</p><small>一次性支出 ${yuan(m.cost)} · 全期最低月 ${yuan(m.low)}${p.baseline==null?'':` · 较现状最多落后 ${yuan(m.behind)} · ${m.behind===0?'始终不低于现状':m.recovery==null?'期内未追平':'第 '+m.recovery+' 个月起追平'}`}</small>
    <details><summary>查看现金流假设</summary>${list(m.flow.map(([n,v])=>`连续 ${n} 个月，每月净额 ${yuan(v)}`))}</details></article>`).join('')||'<p>尚未建立这一类收入情景。</p>';
}
function render(next){
  p=C.withHours(C.separateCurrent(next),next?.hours);dragBase=null;tab=3;kind='首年';
  $('save').hidden=$('nav').hidden=!p;
  if(!p){
    $('lead').innerHTML='<div class="kicker">职业探索手册　/　离线版</div><h1>从上次的发现<br>继续出发</h1><p>把访谈生成的档案放进来，就能查看职业比较、练习计划和收入情景。</p><button class="primary" id="start">选择文件或粘贴 JSON</button>';
    $('start').onclick=importer;return;
  }
  document.title=p.title+' · 职业探索手册';
  w=(p.weights??C.stages[p.stage]).slice();done=new Set(p.completed??[]);
  if(!p.jobs.length&&!p.routes?.length&&!p.money?.length){progressOnly();return;}
  const extra=p.currentRole?1:0,firstDirection=extra?'roleReview':'rank';
  $('directionLink').href='#'+firstDirection;
  $('lead').innerHTML=`<div class="kicker">${p.demo?'<span class="stamp">虚构样例</span>　':''}${esc([p.date,p.mode,p.stage].filter(Boolean).join('　/　'))}</div>
    <h1>${esc(p.title).replace('，','，<wbr>')}</h1><p id="currentSummary">${esc(p.summary)}</p>
    <div class="tools"><button id="go" class="primary">比较职业方向 ↓</button><button id="next">下一步行动</button></div>`;
  const earning=C.ranks(p).earn;
  $('book').innerHTML=`<section>${heading(1,'从经历里看见自己')}
    ${p.hold?`<p class="note">${esc(p.hold)}</p>`:''}
    <div class="three" id="currentProfile">${(p.profile||[]).map(x=>`<div>${esc(x)}</div>`).join('')}</div>
    ${more('体验中出现的线索',p.trials)}${more('还要验证什么',p.questions)}
    ${!p.profile?.length&&!p.questions?.length&&!p.hold?'<p>先记录一次你真正投入的经历。</p>':''}</section>
    ${currentReview()}
    <section id="rank">${heading(2+extra,extra?'其他值得探索的职业':'哪些方向值得试')}
    <div class="split"><div><div class="tabs" id="tabs"></div><div id="ranking" aria-live="polite"></div></div>
    <div class="page"><div class="row"><b>综合榜权重</b><select id="preset" aria-label="切换权重情境">${Object.keys(C.stages).map(k=>`<option>${k}</option>`).join('')}<option disabled>自定义</option></select></div>
    <div id="weights">${C.axes.map((x,i)=>`<label>${x}<input id="w${i}" type="range" min="0" max="100"/><output id="o${i}"></output></label>`).join('')}</div>
    <div class="row"><small>调一项，其余按比例分配。</small><button id="reset">恢复初值</button></div></div></div>
    <div class="jobs">${p.jobs.map(card).join('')}</div>
    <aside id="explorer" class="explore">
      <div class="explore-head"><h3>换一个方向看看</h3>
        <div class="explore-fields">
          <span class="role-select"><select id="sectors" aria-label="选择领域"><option value="" disabled selected>选择领域</option>${sectors.map((x,k)=>`<option value="${k}">${esc(x)}</option>`).join('')}</select></span>
          <span class="role-select"><select id="occupations" aria-label="选择职业" disabled><option value="">选择职业</option></select></span>
          <span class="role-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
            <input id="query" type="search" placeholder="搜索职业、别名或技能" aria-label="检索岗位档案和职业索引">
          </span>
        </div>
      </div>
      <div id="matches" aria-live="polite"></div><div id="map"></div>
    </aside><div class="tools spacer"><button id="restart">这些都不适合我</button><button id="blind">再试一次盲测</button></div></section>
    <section id="plan">${heading(3+extra,'走到下一站')}
    ${p.routes?.length?`<div class="tune page"><label class="inline">每周投入<input type="range" min="0.5" max="${Math.max(40,p.hours||8)}" step="0.5" id="weekly" value="${p.hours??8}"><output id="hval"></output></label>
    <label class="inline">接受降薪<input type="range" min="0" max="100" value="100" id="cut"><output id="cval"></output></label>
    <label><input type="checkbox" id="bridge" checked>可经中间岗</label><label><input type="checkbox" id="full" checked>可脱产</label></div>
    <div id="paths"></div><p class="sub">按各阶段练习工时及额外等待估算，不保证入职时间。${p.hours?'':'未提供工时，暂用每周 8 小时试算。'}仅关联路线的收入情景会随工时调整。</p>`:'<p>尚未确定路线。可先验证最影响选择的一项能力。</p>'}</section>
    <section id="cash">${heading(4+extra,'换条路，收入会怎样')}
    ${earning.length?`<details><summary>增收潜力初筛</summary>${list(earning.map(x=>x.name+'　'+fmt(x.value)))}<small>综合收入、增长、交付能力、需求、稳定性、进入容易度。仅作初筛。</small></details>`:''}
    ${p.money?.length?`<div class="tabs spacer" id="mtabs"></div><div id="earnings"></div><p class="sub">按同口径累计净额比较，副业含保留的主业。折线按当前视图统一比例尺缩放，便于横向比较高低与回落。缺少的月份不外推。${p.baseline!=null?'现状每月 '+yuan(p.baseline)+'。':''}情景推演不保证实际收入。</p>`:'<p>缺少同地区、同职级的收入依据，暂不推算现金流。</p>'}</section>
    <section id="review">${heading(5+extra,'从这周开始')}
    ${(p.actions??[]).map((a,i)=>`<label class="tick"><input type="checkbox" data-done="${i}" ${done.has(a)?'checked':''}><span>${esc(a)}</span></label>`).join('')||'<p>先指出一个你想验证的判断。</p>'}
    ${pastActions()}${more('历史变化',p.history)}${more('依据和假设',p.sources)}
    <div class="tools spacer"><button id="resume" class="primary">准备下次复盘</button><button id="print">打印手册</button></div></section>`;
  $('go').onclick=()=>$(firstDirection).scrollIntoView();
  $('next').onclick=()=>$('review').scrollIntoView();
  $('preset').onchange=e=>{dragBase=null;w=C.stages[e.target.value].slice();tab=3;update()};
  $('reset').onclick=()=>{dragBase=null;w=(p.weights??C.stages[p.stage]).slice();tab=3;update()};
  C.axes.forEach((x,i)=>$('w'+i).oninput=e=>{tab=3;reorder(i,+e.target.value)});
  if(window.journey&&!C.ranks(p,w).boards[3].length&&C.ranks(p,w).boards[0].length)tab=0;
  update();
  indexTools();
  const seed=p.jobs.map(j=>lookup(j.name)).find(Boolean);
  if(seed)explore(seed);else $('map').innerHTML='<p class="sub">输入感兴趣的工作活动或岗位，查看可继续探索的方向。</p>';
  if(p.routes?.length){$('plan').oninput=()=>{plans();if(p.money?.length)income()};plans()}
  if(p.money?.length)income();
  $('resume').onclick=()=>follow(null,'我想复盘已勾选的行动，先问实际感受，再更新建议和变化记录。');
  $('restart').onclick=()=>follow(null,'这些候选都不合适。先找出我不喜欢的环节，换一个行业或任务再探索，不要从旧候选中硬选。');
  $('blind').onclick=()=>follow(null,'请用能区分两个方向的盲测任务继续。先别告诉我职业名，做完且问过感受再揭晓。');
  $('print').onclick=()=>window.print();
}
$('book').addEventListener('change',e=>{
  const i=e.target.dataset.done;
  if(i!=null){const a=p.actions[i];if(e.target.checked)done.add(a);else done.delete(a);}
});
$('book').addEventListener('click',e=>{
  const d=e.target.dataset;
  if(d.tab!=null){tab=+d.tab;update()}
  if(d.kind){kind=d.kind;income()}
  if(d.current==='true'&&p.currentRole&&p.careerIntent!=='change'&&p.currentAssessment?.gate!=='blocked')
    return follow(p.currentAssessment||{name:p.currentRole},'请带我做一次现职任务体验，区分愿意重复的部分和已经熟练的部分。');
  if(d.test!=null)follow(p.jobs[d.test],'请带我做一次明牌职业体验。先让我独立尝试，卡住再提示。');
  if(d.skip!=null){
    const j=p.jobs[d.skip];
    if(window.journey)return window.journey.exclude(j.name);
    const reasons=['工作内容没兴趣','想做但现在不会','不能接受工作环境','不符合收入或时间要求','只是对这个行业没兴趣','说不清，想换个体验'];
    show('哪部分让你不想继续？','<div class="tools spacer">'+reasons.map((r,i)=>button(r,'data-reason="'+i+'"')).join('')+'</div>');
    $('body').querySelectorAll('[data-reason]').forEach(b=>b.onclick=()=>{panel.close();follow(j,'我的感受是「'+reasons[+b.dataset.reason]+'」。请保留仍喜欢的活动，优先换一个变量，用相邻职业或新体验复验。')});
  }
  if(d.near!=null){
    const [i,k]=d.near.split(','),name=p.jobs[i].near[k],idx=p.jobs.findIndex(j=>j.name===name);
    if(idx>=0){const el=$('job'+idx);el.querySelector('details').open=true;el.scrollIntoView();}
    else if(lookup(name)){explore(lookup(name));$('explorer').scrollIntoView()}else follow(p.jobs[i],'',name);
  }
});
const init=JSON.parse($('data').textContent);
render(init?C.validate(init):null);
