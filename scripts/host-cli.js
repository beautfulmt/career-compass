'use strict';
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {normalizeEnv,resolveCli,PublicError,timeout,authFailure,instruction}=require('./provider.js');

const basic=['HOME','USER','PATH','LANG','TMPDIR','TEMP','TMP','SystemRoot','USERPROFILE','APPDATA','LOCALAPPDATA',
  'HTTPS_PROXY','HTTP_PROXY','NO_PROXY','https_proxy','http_proxy','no_proxy','SSL_CERT_FILE','SSL_CERT_DIR'];
const workOptions=['--print','--tools','--strict-mcp-config','--no-session-persistence','--setting-sources',
  '--permission-mode','--max-turns','--output-format','--system-prompt'];
const invalid=()=>new PublicError(502,'未收到完整的文字回复，请检查模型与使用额度后重试。');
const blocked=()=>new PublicError(502,'检测到非文字操作，已停止这次分析。');

function dshPatch(cwd,model,api){
  // Overlay only this invocation. Credentials stay with dsh, never in the patch.
  return [
    ...['credentials','authorization','deepseek-account'].map(id=>({id,disabled:api})),
    {id:'agent-default-model',config:{provider:api?'deepseek-official':'deepseek-account',model}},
    {id:'system-prompt',config:{personaPrefix:instruction}},
    {id:'tool-registry-native',disabled:false,config:{allow:[]}},
    {id:'session-persistence-jsonl',config:{root:path.join(cwd,'sessions')}},
    {id:'storage-json',config:{root:path.join(cwd,'storages')}},
    ...['tool-registry-ptc','session-log-deepseek','session-title-llm','session-search-sqlite','llm-retry',
      'plugin-package-inventory-deepseek','skill-filesystem','agent-instructions','session-telemetry-otel']
      .map(id=>({id,disabled:true}))
  ];
}
function parseReply(kind,stdout){
  let answer;
  try{
    if(kind==='workbuddy'){
      // Some releases return a transcript followed by the result. Never display the transcript.
      const data=JSON.parse(stdout);
      const result=Array.isArray(data)?data.at(-1):data;
      if(Array.isArray(data)&&data.slice(0,-1).some(e=>
        !['message','reasoning'].includes(e.type)||e.role==='tool'||e.tool_calls?.length||
        e.content?.some?.(block=>/tool|function_call/.test(block.type))))throw blocked();
      if(result.type!=='result'||result.subtype!=='success'||result.is_error!==false)throw invalid();
      if(result.permission_denials?.length||result.tool_calls?.length)throw blocked();
      answer=result.result;
    }else{
      let final;
      for(const line of stdout.split('\n')){
        if(!line.trim())continue;
        const event=JSON.parse(line);
        if(final)throw invalid();
        if(event.type==='final')final=event;
        else if(event.type==='tool_call'||event.type==='tool_result')throw blocked();
        else if(!['session','status','thinking','text'].includes(event.type))throw invalid();
      }
      if(final?.reason?.kind!=='completed')throw invalid();
      answer=final.text;
    }
  }catch(e){throw e instanceof PublicError?e:invalid();}
  if(typeof answer!=='string'||!answer.trim())throw invalid();
  return answer.trim();
}
function makeHost(kind,source=process.env,spawnCli=spawn){
  const env=normalizeEnv(source);
  const dsh=kind==='dsh';
  const name=dsh?'dsh':'codebuddy';
  const label=dsh?'DeepSeek dsh':'WorkBuddy Code';
  const auth=env.COMPASS_DSH_AUTH?.trim()||'account',api=dsh&&auth==='api';
  if(dsh&&!['account','api'].includes(auth))throw new PublicError(400,'COMPASS_DSH_AUTH 只支持 account 或 api。');
  const model=dsh?(env.COMPASS_DSH_MODEL?.trim()||'deepseek-flash'):env.COMPASS_WORKBUDDY_MODEL?.trim();
  if(model&&!/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,119}$/.test(model))throw new PublicError(400,'请使用有效的模型 ID。');
  const provider=label+(model?' · '+model:'')+(dsh?(api?'（API）':'（账号）'):'');
  const missing=()=>new PublicError(503,dsh?'未找到 DeepSeek Harness 的 dsh 命令，请检查安装和 PATH。':
    '未找到 WorkBuddy Code 的 codebuddy 命令，请安装腾讯官方 CLI 并登录。');
  const upgrade=()=>new PublicError(503,dsh?'请使用支持工具限制的 DeepSeek Harness dsh 0.4.0-rc.2 或更新版本，并检查其 Node.js 环境。':
    'WorkBuddy Code CLI 缺少所需参数，请升级腾讯官方 codebuddy 命令。');
  const login=()=>new PublicError(401,dsh?(api?'请检查 dsh 所用的 DEEPSEEK_API_KEY 配置。':
    '请先在同一台电脑的 DeepSeek Harness 中登录 DeepSeek 账号。'):
    '请先在终端运行 codebuddy 完成 WorkBuddy Code 登录。');

  async function invoke(cwd,args,input,signal,probe=false){
    if(signal.aborted)throw timeout();
    const childEnv=Object.fromEntries(basic.filter(k=>env[k]).map(k=>[k,env[k]]));
    if(dsh){
      childEnv.DSH_TELEMETRY_DISABLED='1';
      if(env.DSH_HOME)childEnv.DSH_HOME=env.DSH_HOME;
      if(api&&!probe&&env.DEEPSEEK_API_KEY)childEnv.DEEPSEEK_API_KEY=env.DEEPSEEK_API_KEY;
    }else{
      if(env.CODEBUDDY_CONFIG_DIR)childEnv.CODEBUDDY_CONFIG_DIR=env.CODEBUDDY_CONFIG_DIR;
      Object.assign(childEnv,{CODEBUDDY_DISABLE_AUTO_MEMORY:'1',CODEBUDDY_DISABLE_SYSTEM_REMINDER_MD:'1',
        CODEBUDDY_DISABLE_FILE_LOGS:'1',CODEBUDDY_DISABLE_TRACE_COLLECTOR:'1',CODEBUDDY_DISABLE_BACKGROUND_TASKS:'1',
        CODEBUDDY_DISABLE_GIT_PROMPT_CONTEXT:'1',CODEBUDDY_DISABLE_SHELL_SNAPSHOT:'1'});
    }
    const cli=resolveCli(name,childEnv);
    return new Promise((resolve,reject)=>{
      let child;
      try{
        child=spawnCli(cli.command,[...cli.prefix,...args],{cwd,env:childEnv,shell:false,windowsHide:true,stdio:['pipe','pipe','pipe']});
      }catch{return reject(missing())}
      let out='',err='',failure,size=0;
      const stop=error=>{if(!failure){failure=error;child.kill('SIGKILL')}};
      const abort=()=>stop(timeout());
      signal.addEventListener('abort',abort,{once:true});
      child.on('error',()=>{failure ||= missing()});
      child.stdout.setEncoding('utf8');
      child.stdout.on('data',chunk=>{
        if((size+=Buffer.byteLength(chunk))>1024*1024)return stop(invalid());
        out+=chunk;
      });
      child.stderr.setEncoding('utf8');
      child.stderr.on('data',chunk=>{err=(err+chunk).slice(-16384)});
      child.on('close',code=>{
        signal.removeEventListener('abort',abort);
        if(failure)return reject(failure);
        if(signal.aborted)return reject(timeout());
        if(code!==0||(!probe&&(!out.trim()||/("type"\s*:\s*"error"|"is_error"\s*:\s*true)/.test(out)))){
          const diagnostic=err+'\n'+out.slice(-16384);
          if(authFailure.test(diagnostic)||/ACCOUNT_SIGN_IN_REQUIRED|MISSING_CREDENTIAL|INVALID_CREDENTIAL|please (?:log|sign) in|\/login\b|请先登录/i.test(diagnostic))return reject(login());
          if(probe||/unknown option|unsupported engine|unexpected argument|invalid option/i.test(diagnostic))return reject(upgrade());
          return reject(invalid());
        }
        try{resolve(probe?out:parseReply(kind,out))}catch(e){reject(e)}
      });
      child.stdin.on('error',()=>{});
      child.stdin.end(input);
    });
  }
  async function run(message,signal){
    if(signal.aborted)throw timeout();
    const cwd=await fs.mkdtemp(path.join(os.tmpdir(),'career-compass-'));
    try{
      // Verify capabilities before writing to stdin, including when used without the launcher.
      if(dsh){
        const version=await invoke(cwd,['--version'],'',signal,true);
        const match=/^(?:dsh\s+)?v?(\d+)\.(\d+)\.(\d+)(?:-rc\.(\d+))?$/i.exec(version.trim());
        if(!match)throw upgrade();
        const [,major,minor,patch,rc]=match.map(Number);
        if(major===0&&(minor<4||(minor===4&&patch===0&&rc<2)))throw upgrade();
        const help=await invoke(cwd,['--profile','headless','--help'],'',signal,true);
        if(!['--json','--permission-mode','--approval-policy'].every(opt=>help.includes(opt)))throw upgrade();
      }else{
        const help=await invoke(cwd,['--help'],'',signal,true);
        if(!workOptions.every(opt=>help.includes(opt)))throw upgrade();
      }
      if(message===undefined)return provider+' 命令行可用。未提交资料，首次发送时验证授权。';
      let args;
      if(dsh){
        const patch=path.join(cwd,'compass.patch.yml');
        await fs.writeFile(patch,JSON.stringify(dshPatch(cwd,model,api)),{mode:0o600,flag:'wx'});
        args=['--profile','headless','--patch',patch,'--permission-mode','read-only','--approval-policy','never','--json','-'];
      }else{
        args=['-p','--tools','','--strict-mcp-config','--no-session-persistence','--setting-sources','none',
          '--permission-mode','dontAsk','--max-turns','1','--output-format','json','--system-prompt',instruction];
        if(model)args.push('--model',model);
      }
      return await invoke(cwd,args,instruction+'\n'+message,signal);
    }finally{await fs.rm(cwd,{recursive:true,force:true,maxRetries:3})}
  }
  return {provider,kind,dedicated:true,preflight:true,
    check:(signal=AbortSignal.timeout(15000))=>run(undefined,signal),
    reply:(message,signal=AbortSignal.timeout(165000))=>run(message,signal)};
}
module.exports={makeHost};
