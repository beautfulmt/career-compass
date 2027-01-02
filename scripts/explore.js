'use strict';
const fs=require('node:fs'),path=require('node:path');
const {compile,writeHtml}=require('./compass');
const root=path.resolve(__dirname,'../assets');
const asset=(f,enc='utf8')=>fs.readFileSync(path.join(root,f),enc);
const cleanJSON=o=>JSON.stringify(o).replace(/</g,'\\u003c');
function tasks(){
  const lines=asset('data/tasks.tsv').trim().split(/\r?\n/);
  const keys=lines.shift().split('\t');
  return lines.map(l=>Object.fromEntries(l.split('\t').map((v,i)=>[keys[i],v])));
}
function build({token='',provider='',kind='',canBind=false,seed=null,draftId}={}){
  let html=compile(null)
   .replace('<title>职业探索手册','<title>职业漫游 · 职业探索手册')
   .replace('<div class="wrap">','<div id="reportView" class="wrap" hidden>')
   .replace('<body>','<body><div id="trail" class="tourOnly"></div><div id="tourTools" class="tourOnly"></div><dialog id="sheet" class="tourOnly"></dialog><dialog id="coach" class="tourOnly"></dialog><div id="toast" class="tourOnly" role="status"></div>');
  if(token)html=html.replace("default-src 'none';","default-src 'none'; connect-src 'self';");
  const css=asset('trail.css').replace('@@MAP@@',asset('island.webp','base64')).replace('@@TILES@@',asset('vignettes.webp','base64'));
  const js=['match.js','work.js','practice.js','paths.js','trail.js'].map(f=>'<script class="tourOnly">'+asset(f)+'</script>').join('\n');
  const config={token,provider,kind,canBind,seed,draftId,tasks:tasks(),work:asset("data/work.tsv")};
  html=html.replace('</head>',()=>'<style class="tourOnly">'+css+'</style></head>');
  return html.replace('</body>',()=>'<script id="boot" class="tourOnly" type="application/json">'+cleanJSON(config)+'</script>'+js+'</body>');
}
if(require.main===module)try{
  const file=process.argv[2];
  if(!file?.endsWith('.html'))throw Error('请提供一个新的 .html 文件名');
  writeHtml(file,build());
}catch(e){console.error(e.message);process.exitCode=1}
module.exports={build};
