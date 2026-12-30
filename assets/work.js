'use strict';
// Keep the solution and future turns out of the participant's view and the live coach request.
const Workshop=(()=>{
  const browser=typeof module==='undefined'||!module.exports;
  const source=browser?JSON.parse(document.getElementById('boot').textContent).work:
    require('node:fs').readFileSync(require('node:path').join(__dirname,'data/work.tsv'),'utf8');
  const [keys,...rows]=source.trim().split(/\r?\n/).map(row=>row.split('\t'));
  const cases=new Map(rows.map(row=>[row[0],Object.fromEntries(keys.map((key,i)=>[key,row[i]]))]));
  const fallback=t=>{
    const brief=String(t.prompt||t.task||'一份工作小样').split('。')[0];
    return {
      brief:'模拟委托。'+brief+'。只用虚构材料，资料没给出的部分请标明假设。',
      ask:'先写下你想发给对方的第一条消息。还缺哪项信息，会影响你怎么做？',
      reply:'委托人今天只能看一个具体样例。资料暂时补不上，可以把未确认的部分留空。',
      first:'请按委托亲手做一小段能给对方看的样稿。需要现场实操的部分，写下观察记录样例就好。',
      change:'接手的同事没参加之前的沟通，希望一眼分清哪些内容已确认、哪处还不能用。',
      final:'把刚才的样稿改成可以交接的版本，留下一个具体的核对办法。',
      a: t.observe?.split('。').slice(1).join('。')||'能看出这次委托要解决什么',
      b:'写出了可以使用的片段',c:'标明假设和必须现场确认的部分',
      lesson:'先交出一个看得见的片段，再让使用者试一次。记录对方第一次停下来的地方。',
      transfer:'同一份委托改由第一次接手的人使用。给他做一份三行速查单，写出第一步、完成标志和出错时找谁确认。'
    };
  };
  const packet=t=>cases.get(t.id)||fallback(t);
  const count=t=>t.id==='T01'?4:3;
  const checks=t=>{const k=packet(t);return [k.a,k.b,k.c]};
  const labels=t=>t.id==='T01'?['现场走访','试点方案','回应质疑','复盘决定']:['接到委托','交付初稿','处理变化'];
  const metrics=[['日均订单','1,000 单','1,100 单'],['平均找餐','6 分钟','2 分钟'],['投诉','30 单','12 单'],['拿错餐','5 单','24 单']];
  // These are fixed observations, not a claim to understand arbitrary free text.
  function askLunch(q){
    const found=[];
    if(/员工|店员|阿姨|食堂方|出餐员|店家|商家|工作人员|放在哪|如何放|怎么放|摆放/.test(q))
      found.push('店员说「高峰期哪里有空就往哪放，没时间帮每个人找。」');
    if(/记录|数据|抽样|统计|比例|抽查|时间戳|多少单|占比|看单/.test(q))
      found.push('昨天午高峰抽查 100 单，70 单在学生到达前已做好，其中 50 单又找了超过 3 分钟。');
    if(/观察|现场|看一看|看一下|架子|动线|走一遍|布局|标识|餐架/.test(q))
      found.push('现场有三个相邻的架子，外观一样，没有分区。每袋顶部都贴着四位取餐码。');
    if(/学生|同学/.test(q)||(!found.length&&/感受|排队|刚才|昨天|经过|过程|当时|哪一?步|卡在|等了|多久|发生|怎么拿|经历|取餐|找餐|上次/.test(q)))
      found.push('学生说「昨天到食堂，餐已经做好了。我看不清袋上的号码，一袋袋翻，最后还是请人帮忙找的。」');
    return found.length?found.join('\n'):'手头没有这项记录。你可以继续问学生或店员，也可以调取昨天的抽查数据。';
  }
  function pushback(draft){
    const proposed=draft.split(/[，,。；;！!\n]/).map(x=>x.split(/不做|先不|暂不|暂缓|搁置|排除|暂时不|不加人|不考虑|不采用|不建议/)[0]).join('，');
    if(/贴纸|纸牌|线下|贴号|贴标|分区|餐架/.test(proposed))
      return '店员把你拉到一边。「午高峰时有一格先放满了，后面的餐放哪里？如果临时换了地方，来拿的人怎么知道？」';
    if(/加人|专人|引导员|安排人|多一人|志愿者/.test(proposed))
      return '店长说「这周借不到人。收银还要继续，能不能先找一种现有人手忙得过来的做法？」';
    return '研发回复「通知和柜机对接这周都排不进来。为什么要先做你这件事？只给一天开发，能不能先做个更小的验证？」';
  }
  const hints=['先处理一个具体细节。信息不够时，写下你真的会问对方的那句话。','先交给对方一份能用的小样。拿不准的地方可以标成待确认。','找出刚刚失效的那条假设。旧稿中哪些可以留下，哪一处需要你动手改？','订单量变了。试着把每一列换成每百单计算，再看看有没有副作用。'];
  function step(t,answers=[],notes=[]){
    const n=answers.length,k=packet(t),pm=t.id==='T01';
    const info=[k.brief];
    if(n>0)info.push(k.reply);
    if(n>1)info.push(pm?pushback(answers[1]):k.change);
    if(pm&&n>=3)info.push('另一所学校试行分区取餐一周，发来同口径日均数据。这是模拟对照材料，不能当成你方案的效果。');
    const asks=[k.ask,k.first,k.final,'校方今天要定是否扩大试点。请写一条决策消息，说明数据支持什么、还担心什么、明天先核查什么。'];
    const done=n>=count(t);
    return {info,notes,answered:answers,ask:done?'哪些环节愿意重复，哪些想少做？':asks[n],
      label:done?'感受':labels(t)[n],hint:done?'回忆刚才最投入的那一分钟。':hints[n],
      ...(pm&&n>=3?{metrics}:{}),done};
  }
  // Validate only properties that can actually be checked on this page.
  function preview(id,n,raw){
    const value=raw.trim();
    if(!value)return '';
    if(id==='T19'&&n>0)return '通知预览 · '+Array.from(value).length+' / 60 字\n'+value;
    if(id==='T25'&&n>0){
      const shifts=value.split(/\n/).slice(0,3).map(row=>row.match(/[甲乙丙丁]/g)||[]).filter(a=>a.length);
      if(shifts.length!==3)return '每班单独写一行，填两位同事的代号即可预检。';
      const issues=[];
      shifts.forEach((row,i)=>{
        if(row.length!==2||new Set(row).size!==2)issues.push('第'+(i+1)+'班人数');
        if(!row.some(x=>x==='甲'||x==='乙'))issues.push('第'+(i+1)+'班开台人');
        if(i===0&&row.includes('乙')||i===2&&row.includes('甲')||i===2&&n===2&&row.includes('丙'))issues.push('第'+(i+1)+'班出勤时间');
      });
      for(const name of '甲乙丙丁')if(shifts.filter(row=>row.includes(name)).length>2)issues.push(name+'的班次上限');
      return issues.length?'请复核 · '+issues.join('、'):'班表通过人数、出勤与开台条件检查。';
    }
    if(['T20','T22','T24','T50'].includes(id)&&n>0)return value.split('\n').map((l,i)=>String(i+1).padStart(2,'0')+'  '+l).join('\n');
    if(['T03','T16','T18','T29','T37','T40','T44','T51'].includes(id)&&n>0)return '收件人看到的内容\n'+value;
    return '';
  }
  function grid(id,n){
    if(n<1||n>2)return;
    const final=n===2;
    switch(id){
      case 'T02':return ['备货单',['数量','小计（元）'],['白花',final?'浅黄花':'粉花','绿叶','包装']];
      case 'T07':if(!final)return ['门店周报',['每单金额（元）','每百人次成交单数'],['上周','本周']];break;
      case 'T12':return final?['补货单',['零件和件数','来源'],['第一行','第二行','第三行']]:['记录表',['便签原文','实际包含'],['第一张','第二张','第三张']];
      case 'T20':return ['分镜表',['时长（秒）','画面'+(final?'和现场声':'')],['镜头一','镜头二','镜头三']];
      case 'T22':return ['陈列图',['陈列内容','宽度（厘米）'],['上层','中层','下层']];
      case 'T25':return ['班表',['负责开台','另一位同事'],['09:00','11:00','13:00']];
      case 'T26':return ['排产单',['款式','起止时间'],['第一段','第二段','第三段']];
      case 'T27':if(final)return ['到达时间',['抵达甲','抵达乙'],['先甲后乙','先乙后甲']];break;
      case 'T29':if(final)return ['分组通知',['发送内容'],['已出发','尚未出发','入口同事']];break;
      case 'T30':return ['交接单',['当前状态','经手人和下一步'],['203','205']];
      case 'T48':if(final)return ['两版对照',['展示到读完（%）','点击到读完（%）'],['甲','乙']];break;
      case 'T50':if(final)return ['分镜表',['起止时间','画面和口播'],['镜头一','镜头二','镜头三']];break;
    }
  }
  function worksheet(id,n,values){
    const spec=grid(id,n);
    if(!spec||!values?.some(x=>x.trim()))return '';
    const [,cols,labels]=spec;
    return labels.map((l,r)=>l+'  '+cols.map((c,i)=>c+' '+(values[r*cols.length+i]?.trim()||'空')).join('　')).join('\n');
  }
  const decimal=/^\d+(?:\.\d+)?$/;
  function shotDuration(cells){
    const times=[0,2,4].map(i=>cells[i]?.trim()||'');
    if(times.some(x=>x&&(!decimal.test(x)||Number(x)<=0)))return NaN;
    if(times.includes(''))return null;
    const sum=times.reduce((total,x)=>total+Number(x),0);
    // Decimal inputs such as 0.1 + 10.2 + 1.7 can round just below 12.
    return Math.abs(sum-12)<=12*Number.EPSILON?12:sum;
  }
  function checkSheet(id,n,values){
    if(!values?.some(x=>x.trim()))return '';
    if(id==='T25'){
      const s=Array.from({length:6},(_,i)=>values[i]?.trim()||'');
      if(s.some(v=>!/^[甲乙丙丁]$/.test(v)))return '每格填写一位同事的代号，甲、乙、丙或丁。';
      const group=[0,2,4].map(i=>s[i]+s[i+1]);
      const counts=Array.from('甲乙丙丁',x=>x+' '+s.filter(k=>k===x).length+' 段').join('　');
      if([0,2,4].some(i=>!/[甲乙]/.test(s[i])))return counts+'\n请核对第一列的开台资格。';
      return counts+'\n'+preview(id,n,group.join('\n'));
    }
    if(id==='T02'){
      const prices=[15,n===1?10:12,5,20],rows=grid(id,n)[2];
      let sum=0,complete=true;
      for(let i=0;i<4;i++){
        const qty=values[2*i]?.trim(),total=values[2*i+1]?.trim();
        if(total&&!decimal.test(total))return '小计栏只需填写数字。';
        if(qty&&(!/^\d+$/.test(qty)||!Number.isSafeInteger(+qty)))return rows[i]+'的数量请填非负整数。';
        if(i===3&&qty&&+qty!==1)return '请核对包装数量，本单只包装一束。';
        if(!qty||!total){complete=false;continue}
        if(+qty*prices[i]!==+total)return '请复算'+rows[i]+'的小计，单价为 '+prices[i]+' 元。';
        sum+=Number(total);
      }
      if(!complete)return '请补齐数量和小计，没用到的材料填 0。';
      return '已填小计合计 '+sum+' 元 · '+(sum>200?'超出预算 '+(sum-200)+' 元':'预算还余 '+(200-sum)+' 元');
    }
    if(id==='T20'){
      const seconds=shotDuration(values);
      if(seconds===null)return '请补齐三个镜头的时长。';
      return Number.isFinite(seconds)?'已排 '+seconds+' 秒 / 12 秒':'请输入大于零的数字秒数。';
    }
    return '';
  }
  function observed(id,sheets=[]){
    const proof=[],initial=sheets[1]||[],final=sheets[2]||[];
    const exact=(a,nums,percentColumns)=>nums.every((x,i)=>{
      const raw=a[i]?.trim()||'';
      const number=percentColumns.includes(i%2)?raw.replace(/\s*[%％]$/,''):raw;
      return decimal.test(number)&&Number(number)===x;
    });
    if(id==='T07'&&exact(initial,[100,20,100,15],[1]))proof.push('周报中两周客单价和每百人次成交数均核对无误');
    if(id==='T48'&&exact(final,[10,25,9,45],[0,1]))proof.push('按两种分母算对了四个百分数');
    if(id==='T02'&&final[2]>0&&+final[6]===1&&[0,1,2,3].every(i=>final[i*2]?.trim()&&final[i*2+1]?.trim())&&checkSheet(id,2,final).includes('还余'))
      proof.push('替换缺货花材后，数量、金额和总预算一致');
    if(id==='T25'&&checkSheet(id,2,final).includes('班表通过'))proof.push('临时缺人后仍排出了符合出勤、开台和工时要求的班表');
    if(id==='T20'&&[1,3,5].every(i=>final[i]?.trim())&&shotDuration(final)===12)proof.push('三段画面合计 12 秒，画面效果还需要看实拍');
    return proof;
  }
  function portrait(s){
    const rows=(s.trials||[]).filter(x=>x.work),latest=rows.at(-1);
    const last=fn=>rows.filter(fn).at(-1);
    const l=last(t=>t.enjoy||t.feeling==='想再试一次'||t.feeling==='感兴趣但需要帮助');
    const a=last(t=>t.checks?.length||t.observed?.length),d=last(t=>t.drain||['不想再做','能做但有点累'].includes(t.feeling));
    const transfer=last(t=>t.transfer);
    const activity=l?(l.enjoy||l.task+' · '+l.feeling):s.evidence||s.like?.join('、')||'还没找到，先试一个小任务。';
    const proof=a?'「'+a.task+'」'+(a.observed?.length?'表格核对 · '+a.observed.join('、'):'自查 · '+a.checks.map(x=>x.replace(/。$/,'')).join('、'))+(a.hints?.length?'。过程中用过提示。':a.observed?.length?'。只核对了这次记录。':'。还需用作品复核。'):
      s.skills?'你记下的经历 · '+s.skills.slice(0,120):latest?'已留下作品，具体做得怎样还需核对。':'可以用作业、社团或工作中的具体结果来验证。';
    return [['喜欢做什么',activity],['能力线索',proof],
      ['学习潜力',transfer?'「'+transfer.task+'」看过方法后已换题。对照两次作品，看看能否自己复用。':latest?'还没换题验证。试一次新情境，看看学到的方法能不能用上。':'待体验，第一次不会也可以接着练。'],
      ['容易消耗',d?(d.drain||d.task+' · '+d.feeling):s.dislike?.join('、')||s.tiring||'暂时没发现，留意哪些事会做却不想重复。']];
  }
  return {observed,count,packet,step,checks,labels,preview,portrait,askLunch,grid,worksheet,checkSheet};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Workshop;
