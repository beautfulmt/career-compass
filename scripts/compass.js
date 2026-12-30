#!/usr/bin/env node
'use strict';
const fs=require('fs'),path=require('path'),C=require('./engine.js');
const assets=path.resolve(__dirname,'../assets');
const read=file=>fs.readFileSync(file,'utf8');
const template=()=>read(path.join(assets,'journal.html'));
function load(file){
  const src=read(file).trim().replace(/^\uFEFF/,'');
  return C.validate(JSON.parse(src));
}
function compile(p){
  const table=read(path.join(assets,'data','profiles.tsv')).trim().split(/\r?\n/);
  const cols=table.shift().split('\t');
  const directory=table.map(line=>Object.fromEntries(line.split('\t').map((v,i)=>[cols[i],v])));
  const index=read(path.join(assets,'data','occupations.tsv')).trim().split(/\r?\n/).slice(1).map(line=>line.split('\t').slice(0,3));
  const subs={
    INDEX:JSON.stringify(index).replace(/</g,'\\u003c'),
    DIRECTORY:JSON.stringify(directory).replace(/</g,'\\u003c'),
    ENGINE:read(path.join(__dirname,'engine.js')), UI:read(path.join(assets,'journal.js')),
    STATE:JSON.stringify(p).replace(/</g,'\\u003c'),
    HERO:fs.readFileSync(path.join(assets,'paths.webp')).toString('base64'),
    WORK:fs.readFileSync(path.join(assets,'work.webp')).toString('base64')
  };
  return template().replace(/@@(ENGINE|UI|STATE|HERO|WORK|DIRECTORY|INDEX)@@/g,(_,key)=>subs[key]);
}
function search(db,terms,n) {
  if(!['profiles','tasks','work','occupations'].includes(db))throw Error('可检索 profiles、tasks、work 或 occupations');
  const [header,...lines]=read(path.join(assets,'data',db+'.tsv')).trim().split(/\r?\n/);
  const hits=lines.map(s=>{
    const fields=s.toLocaleLowerCase().split('\t');
    const key=fields[db==='profiles'?0:1];
    let points=0;
    for(const word of terms){
      if(!word)continue;
      const i=fields.findIndex(x=>x.includes(word));
      points+=key===word?12:key.includes(word)?7:i>=0?(i<3?3:1):0;
    }
    return {s,points};
  }).filter(x=>x.points||!terms.length).sort((a,b)=>b.points-a.points);
  return [header,...hits.slice(0,n).map(x=>x.s)].join('\n');
}
function writeHtml(file,html){
  try{
    fs.writeFileSync(file,html,{flag:'wx',mode:0o600});
  }catch(e){
    if(e.code==='EEXIST')throw Error('目标文件已存在，为防覆盖未写入，请换一个新文件名：'+file);
    throw e;
  }
}
function main([cmd,input,...rest]){
  if(cmd==='find'){
    const lim=rest.find(x=>x.startsWith('--limit='));
    const n=lim?Number(lim.slice(8)):10;
    if(!Number.isInteger(n)||n<1||n>2000)throw Error('limit 应为 1 至 2000');
    const words=rest.filter(x=>x!==lim).flatMap(x=>x.toLowerCase().split(/[、，,\s]+/)).filter(Boolean);
    return console.log(search(input,words,n));
  }
  if(cmd==='score'){
    const p=load(input), a=C.ranks(p);
    console.log(JSON.stringify({weights:a.weights,axes:C.axes,parts:a.jobs.map(j=>[j.name,...j.parts]),boards:Object.fromEntries(C.labels.map((l,i)=>[l,a.boards[i]])),close:a.close,earn:a.earn,plans:(p.routes??[]).map(r=>[r.name,p.hours?C.timeline(r,p.hours):null]),cash:(p.money??[]).map(m=>[m.name,C.cash(C.schedule(p,m),p.baseline)])},null,2));
    return;
  }
  if(cmd==='render'||cmd==='blank'){
    const p=cmd==='render'?load(input):null;
    const out=cmd==='render'?rest[0]:input;
    if(!out||!out.endsWith('.html'))throw Error('指定新文件名，以 .html 结尾');
    writeHtml(out,compile(p));
    console.log(path.resolve(out));return;
  }
  throw Error('node scripts/compass.js find profiles|tasks|work|occupations [关键词 ...] [--limit=10] 或 score 档案.json 或 render 档案.json 报告.html 或 blank 导入器.html');
}
if(require.main===module)try{main(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
module.exports={load,compile,search,writeHtml};
