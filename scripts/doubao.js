'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process');
const {PublicError,normalizeEnv,resolveCli,authFailure,timeout}=require('./provider.js');
const idOK=id=>typeof id==='string'&&/^[0-9A-Za-z][0-9A-Za-z_-]{4,120}$/.test(id);
const sessionError=()=>new PublicError(409,'当前豆包会话没有续接成功，未另开会话重发。可重新登录，或清除本页对话后开启新会话。');
function executable(env,platform=process.platform){
  if(env.COMPASS_DOUBAO_BIN){
    if(!path.isAbsolute(env.COMPASS_DOUBAO_BIN))throw new PublicError(400,'豆包启动路径需要绝对路径。');
    return resolveCli(env.COMPASS_DOUBAO_BIN,env,platform);
  }
  const home=env.HOME||env.USERPROFILE||os.homedir();
  const link=path.join(home,'.local','bin','doubao');
  if(platform==='darwin'){
    const native=path.join(home,'Library/Application Support/doubao_cli/app/current/doubao');
    if(fs.existsSync(native))return {command:native,prefix:[]};
  }
  if(platform==='win32'){
    const local=env.LOCALAPPDATA&&path.join(env.LOCALAPPDATA,'doubao_cli','app','current');
    return resolveCli('doubao',env,platform,local?[local]:[]);
  }
  return {command:fs.existsSync(link)?link:'doubao',prefix:[]};
}
function environment(env){
  const keys=['HOME','PATH','TMPDIR','USER','LANG','LOGNAME','USERPROFILE','TEMP','TMP','SystemRoot','APPDATA','LOCALAPPDATA','XDG_DATA_HOME','XDG_RUNTIME_DIR','HTTP_PROXY','HTTPS_PROXY','NO_PROXY','SSL_CERT_FILE','SSL_CERT_DIR'];
  return {...Object.fromEntries(keys.filter(k=>env[k]).map(k=>[k,env[k]])),DOUBAO_CLI_NO_UPDATE_CHECK:'1'};
}
async function invoke(bin,argv,input,signal,env){
  if(signal.aborted)throw timeout();
  const cli=typeof bin==='string'?{command:bin,prefix:[]}:bin;
  const cwd=await fs.promises.mkdtemp(path.join(os.tmpdir(),'career-doubao-'));
  try{
    if(signal.aborted)throw timeout();
    return await new Promise((resolve,reject)=>{
      const child=spawn(cli.command,[...cli.prefix,'-C',cwd,...argv],{shell:false,cwd,env,stdio:['pipe','pipe','ignore'],windowsHide:true});
      let out='',error,timer;
      function kill(e){
        if(error)return;
        error=e;
        child.kill('SIGTERM');
        timer=setTimeout(()=>child.kill('SIGKILL'),1500);timer.unref();
      }
      const onAbort=()=>kill(timeout());
      signal.addEventListener('abort',onAbort,{once:true});
      child.on('error',()=>{error=new PublicError(503,'找不到豆包 CLI。请先安装 @bytedance/doubao-cli 并用 doubao login 登录。')});
      child.stdout.setEncoding('utf8');
      child.stdout.on('data',data=>{
        if(error)return;
        out+=data;
        if(out.length>1024*1024)kill(new PublicError(502,'豆包输出过长，请缩小问题范围。'));
      });
      child.on('close',code=>{
        signal.removeEventListener('abort',onAbort);clearTimeout(timer);
        if(error)return reject(error);
        if(signal.aborted)return reject(timeout());
        let result;
        try{result=JSON.parse(out.trim())}catch{}
        if(code!==0||!result||result.is_error){
          if(code===4||authFailure.test(out)||/登录|not.authenticated|login.required/i.test(out))return reject(new PublicError(401,'豆包 CLI 尚未登录或授权已失效。请用 doubao login 完成登录后再发送。'));
          if(argv.includes('--resume'))return reject(sessionError());
          return reject(new PublicError(502,'豆包没有返回有效结果。请检查 CLI 登录、模型权限和网络，可先查看本地线索。'));
        }
        resolve(result);
      });
      child.stdin.on('error',()=>{});child.stdin.end(input);
    });
  }finally{await fs.promises.rm(cwd,{recursive:true,force:true})}
}
function makeDoubao(env=process.env,run=invoke){
  env=normalizeEnv(env);
  const cli=executable(env),bin=cli.prefix.length?cli:cli.command,childEnv=environment(env),model=env.COMPASS_DOUBAO_MODEL?.trim();
  if(model&&!/^[\p{L}\p{N}][\p{L}\p{N} _.\-()]{0,90}$/u.test(model))throw new PublicError(400,'请输入豆包支持的模型名称或 ID。');
  let binding=env.COMPASS_DOUBAO_SESSION;
  if(binding&&!idOK(binding))throw new PublicError(400,'指定的豆包会话编号无效。');
  const sessions=new Map();
  const label='豆包 · '+(model||'Auto');
  const check=async signal=>{
    const r=await run(bin,['model','list','--json'],'',signal,childEnv);
    const models=r.result?.models;
    if(!Array.isArray(models)||!models.length)throw new PublicError(503,'没有获取到豆包可用模型。');
    if(model&&!models.some(entry=>entry.name===model||entry.id===model))throw new PublicError(400,'当前登录的豆包账号不支持指定模型。');
    return '豆包 CLI 已连接，登录有效。未提交经历，也未生成回答。';
  };
  async function reply(message,signal,options={}){
    const key=options.conversation;
    if(!/^[a-f0-9]{32}$/.test(key||''))throw new PublicError(400,'请从豆包版职业漫游页面开始对话。');
    const now=Date.now();
    for(const [k,v] of sessions)if(now-v.at>12*3600000)sessions.delete(k);
    const old=sessions.get(key);
    if(options.resume&&(!binding||old||options.blind))throw sessionError();
    if(old&&old.blind!==!!options.blind)throw sessionError();
    const id=old?.id||(options.resume?binding:undefined);
    if(!old&&options.continuing&&!id)throw sessionError();
    if(options.resume)binding=undefined;
    const args=[...(id?['--resume',id]:[]),...(model?['--model',model]:[]),
      '--permission-mode','ask_always','-p','-','--output-format','json'];
    const r=await run(bin,args,message,signal,childEnv);
    if(signal.aborted)throw timeout();
    if(r.tool_calls?.length||r.tool_calls_truncated)throw new PublicError(502,'豆包返回了工具操作，本轮不采用该结果。请仅提出职业分析问题。');
    if(!idOK(r.session_id)||(id&&r.session_id!==id))throw sessionError();
    const content=r.result?.content;
    if(typeof content!=='string'||!content.trim())throw new PublicError(502,'豆包未返回文字回答，请检查本轮任务状态。');
    if(sessions.size>=128&&!sessions.has(key))sessions.delete(sessions.keys().next().value);
    sessions.set(key,{id:r.session_id,at:Date.now(),blind:!!options.blind});
    return content.trim();
  }
  return {provider:label,kind:'doubao',get canBind(){return !!binding},reply,check};
}
module.exports={makeDoubao};
