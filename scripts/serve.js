#!/usr/bin/env node
'use strict';
const http=require('node:http');
const fs=require('node:fs');
const {randomBytes}=require('node:crypto');
const {modelFromEnv,normalizeEnv,PublicError,timeout}=require('./provider.js');
const host='127.0.0.1';
const bodyLimit=192*1024;
const bad=()=>new PublicError(400,'提交内容格式不正确，请刷新页面后重试。');
const tooLarge=()=>new PublicError(413,'内容太长，请精简问题和材料。');
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const kindOf=model=>model.kind||(model.provider==='Codex'?'codex':'custom');
const ports={codex:4178,doubao:4179,workbuddy:4182,dsh:4183};
const needsDedicated=model=>!!(model.dedicated||model.canBind||kindOf(model)==='custom');
async function readBody(req){
  if(Number(req.headers['content-length']||0)>bodyLimit)throw tooLarge();
  let n=0;const chunks=[];
  for await(const c of req){
    if((n+=c.length)>bodyLimit)throw tooLarge();
    chunks.push(c);
  }
  let body;
  try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw bad();}
  if(!object(body)||Object.keys(body).some(k=>!['mode','context','question','history'].includes(k)))throw bad();
  const {mode,context,question='',history=[]}=body;
  if(!['ask','reflect','report','fit','check'].includes(mode)||!object(context)||typeof question!=='string'||
    question.length>8000||!Array.isArray(history)||history.length>24||
    history.some(t=>!object(t)||!['user','assistant'].includes(t.role)||typeof t.text!=='string'))throw bad();
  return {mode,context,question,history:history.map(({role,text})=>({role,text}))};
}
function createBridge({
  build=require('./explore.js').build,prompt=require('./prompts.js').prompt,
  model=modelFromEnv(),seed,dedicated=!!seed||needsDedicated(model),
  timeoutMs=165000,token=randomBytes(32).toString('hex')
}={}){
  if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw Error('启动会话无效');
  // A separate per-launch identifier scopes drafts without persisting the request token.
  const draftId=randomBytes(16).toString('hex');
  const makePage=()=>build({token,provider:model.provider,kind:model.kind,canBind:model.canBind,seed,draftId});
  let bindingOffered=model.canBind,html=makePage();
  let active;
  const server=http.createServer({maxHeaderSize:16384,requestTimeout:20000,headersTimeout:10000},async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','same-origin');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('Content-Security-Policy',"default-src 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; img-src data: blob:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'");
    const reply=(status,value)=>{
      if(res.destroyed||res.writableEnded)return;
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(value));
    };
    const deny=(code,error)=>reply(403,{code,error});
    const authority=host+':'+server.address()?.port;
    const origin='http://'+authority;
    const h=req.headers,site=h['sec-fetch-site'],mode=h['sec-fetch-mode'];
    const clientError=()=>deny('SOURCE_MISMATCH','未确认请求来自本机页面。请先保存旅程，再从本机启动地址打开并载入进度。');
    if(h.host!==authority)return deny('ADDRESS_MISMATCH','请使用启动时显示的本机地址。');
    if(req.method==='GET'&&req.url==='/api/identity'){
      if(h.origin&&h.origin!==origin||site&&site!=='same-origin')return clientError();
      const identity={app:'career-compass',kind:kindOf(model)};
      // A blank launch must not inherit a prefilled profile or a bound chat.
      if(h['x-compass-launch']==='check'){
        identity.reusable=!dedicated;
        if(h['x-compass-process'])identity.sameProcess=h['x-compass-process']===String(process.pid);
      }
      return reply(200,identity);
    }
    if(req.method==='GET'&&req.url==='/'){
      const topNavigation=mode==='navigate'&&h['sec-fetch-dest']==='document';
      if(h.origin&&h.origin!==origin)return clientError();
      if(!topNavigation&&site&&!['none','same-origin'].includes(site))return clientError();
      if(bindingOffered&&!model.canBind){html=makePage();bindingOffered=false}
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;
    }
    // A missing Origin alone never establishes trust. Use browser-generated
    // Fetch Metadata for a same-origin script request, plus the session check.
    const localFetch=site==='same-origin'&&['cors','same-origin'].includes(mode)&&h['sec-fetch-dest']==='empty';
    const hiddenOrigin=h.origin===undefined||h.origin==='null';
    const foreignOrigin=!hiddenOrigin&&h.origin!==origin;
    if(site&&site!=='same-origin')return clientError();
    if(req.method==='GET'&&req.url==='/api/session'){
      if(foreignOrigin||!localFetch||h['x-compass-session']!=='refresh')return clientError();
      return reply(200,{provider:model.provider,token,reusable:!dedicated});
    }
    if(req.method!=='POST'||req.url!=='/api/coach')return reply(404,{error:'没有这个入口。'});
    // A browser integration can rewrite Origin on a genuine same-origin fetch.
    // Accept that case only on this POST, with strict browser metadata and a valid
    // per-process token. Never allow the exception on the page or token endpoint.
    if(foreignOrigin&&!(localFetch&&mode==='same-origin'))return clientError();
    if(hiddenOrigin&&!localFetch)return clientError();
    if(h['x-compass-token']!==token)return deny('SESSION_CHANGED','本机服务已更新。请保存旅程，重新打开页面后载入进度。');
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return reply(415,{error:'请使用 JSON。'});
    if(active)return reply(429,{error:'上一条分析还在进行，请稍后再试。'});
    const controller=new AbortController();
    active=controller;
    const timer=setTimeout(()=>controller.abort(),timeoutMs);
    res.once('close',()=>{if(!res.writableEnded)controller.abort();});
    try{
      const body=await readBody(req);
      if(controller.signal.aborted)throw timeout();
      if(body.mode==='check'){
        if(typeof model.check!=='function')throw new PublicError(503,'当前模型未提供连接检查，可使用离线探索。');
        const text=await model.check(controller.signal);
        if(controller.signal.aborted)throw timeout();
        return reply(200,{text});
      }
      const message=prompt(body);
      if(typeof message!=='string'||!message.trim())throw bad();
      if(Buffer.byteLength(message)>320*1024)throw tooLarge();
      const text=await model.reply(message,controller.signal,{
        conversation:body.mode==='fit'?randomBytes(16).toString('hex'):h['x-compass-conversation'],
        blind:body.mode==='fit'||body.context.blind===true,
        resume:body.mode!=='fit'&&h['x-compass-bind']==='1',continuing:body.mode!=='fit'&&h['x-compass-continue']==='1'
      });
      if(controller.signal.aborted)throw timeout();
      reply(200,{text});
    }catch(e){
      if(e instanceof PublicError)reply(e.status,{error:e.message});
      else reply(500,{error:'未能完成本次分析，请稍后重试。'});
    }finally{
      clearTimeout(timer);active=null;
    }
  });
  server.maxConnections=24;
  server.stop=()=>{active?.abort();server.close();server.closeAllConnections?.();};
  return server;
}
async function start(args){
  const inspect=args[0]==='--launch-info',check=args[0]==='--check';
  const env=normalizeEnv({...process.env});
  let port=env.COMPASS_PORT?Number(env.COMPASS_PORT):undefined,seedFile;
  for(let i=inspect||check?1:0;i<args.length;i++){
    if(args[i]==='--port')port=Number(args[++i]);
    else if(args[i]==='--provider'){
      env.COMPASS_PROVIDER=args[++i];
      if(!Object.hasOwn(ports,env.COMPASS_PROVIDER))throw new PublicError(400,'可选提供方为 codex、doubao、workbuddy、dsh。');
    }
    else if(args[i]==='--doubao-model'){
      env.COMPASS_DOUBAO_MODEL=args[++i];if(!env.COMPASS_DOUBAO_MODEL)throw new PublicError(400,'缺少豆包模型。');
    }
    else if(args[i]==='--seed'){
      seedFile=args[++i];
      if(!seedFile)throw new PublicError(400,'请指定起始档案。');
    }else throw new PublicError(400,'用法为 node scripts/serve.js [--check | --launch-info] [--provider codex|doubao|workbuddy|dsh] [--doubao-model 型号] [--port 端口] [--seed 起始档案.json]');
  }
  const model=modelFromEnv(env);
  const kind=kindOf(model);
  if((env.COMPASS_DOUBAO_MODEL||env.COMPASS_DOUBAO_SESSION)&&kind!=='doubao')throw new PublicError(400,'豆包参数须与 --provider doubao 配套。');
  port??=ports[kind]??4178;
  if(!Number.isInteger(port)||port<1||port>65535)throw new PublicError(400,'端口需在 1 到 65535 之间。');
  // Share validation and precedence with the launcher. Never print or load a seed during this probe.
  const dedicated=!!(seedFile||needsDedicated(model)||env.COMPASS_DOUBAO_MODEL||env.COMPASS_DOUBAO_SESSION);
  if(inspect){
    console.log(kind,port,dedicated?'dedicated':'reuse');
    return;
  }
  if(check||model.preflight){
    const result=await model.check(AbortSignal.timeout(15000));
    if(check){console.log(result);return;}
  }
  let seed;
  if(seedFile){
    try{seed=JSON.parse(fs.readFileSync(seedFile,'utf8').replace(/^\uFEFF/,''));if(!object(seed))throw bad();}
    catch{throw new PublicError(400,'无法读取起始档案。请提供有效的本机 JSON 文件。');}
  }
  const server=createBridge({seed,model,dedicated});
  server.once('error',e=>{
    console.error(e.code==='EADDRINUSE'?'端口已被占用，请指定其他 --port。':'本机服务启动失败。');
    process.exitCode=1;
  });
  server.listen(port,host,()=>console.log('职业探索手册  '+model.provider+'  http://'+host+':'+port+'/  按 Ctrl+C 结束'));
  for(const name of ['SIGINT','SIGTERM'])process.once(name,()=>server.stop());
}
if(require.main===module){
  start(process.argv.slice(2)).catch(e=>{
    console.error(e instanceof PublicError?e.message:'无法启动，请核对 Node.js 版本与技能包。');process.exitCode=1;
  });
}
module.exports={createBridge,start};
