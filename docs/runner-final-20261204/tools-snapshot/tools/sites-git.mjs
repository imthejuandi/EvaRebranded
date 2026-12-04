import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
if(process.stdin.isTTY)spawnSync('stty',['-echo','-icanon'],{stdio:'inherit'});
process.stdout.write('Ready for scoped Sites Git JSON on hidden stdin.\n');
let raw='';for await(const chunk of process.stdin){raw+=chunk;if(raw.includes('\n'))break;if(raw.length>1000000)throw new Error('Input too long');}
const {credential:c,checkout,project_id,action}=JSON.parse(raw.trim());raw='';
if(JSON.parse(readFileSync(checkout+'/.openai/hosting.json','utf8')).project_id!==project_id)throw new Error('Project mismatch');
if(!c.remote_url.endsWith('/'+project_id+'.git')||!/^https:\/\/git\.chatgpt-team\.site\//.test(c.remote_url)||!/^[-\w/.]+$/.test(c.branch))throw new Error('Source scope mismatch');
const env={...process.env,GIT_TERMINAL_PROMPT:'0'};
if(c.auth_mode==='http_extra_header'){
 const n=Number(env.GIT_CONFIG_COUNT||0);env.GIT_CONFIG_COUNT=String(n+1);env['GIT_CONFIG_KEY_'+n]='http.'+c.remote_url+'.extraHeader';env['GIT_CONFIG_VALUE_'+n]='Authorization: Bearer '+c.token;
}else if(c.auth_mode!=='work_proxy')throw new Error('Unsupported auth mode');
const args=action==='inspect'?['ls-remote',c.remote_url,'refs/heads/'+c.branch]:action==='fetch'?['fetch',c.remote_url,'refs/heads/'+c.branch]:action==='push'?['push',c.remote_url,'HEAD:refs/heads/'+c.branch]:null;
if(!args)throw new Error('Unknown action');
const r=spawnSync('git',args,{cwd:checkout,env,encoding:'utf8',timeout:180000,maxBuffer:1000000});
const safe=t=>c.token?t?.replaceAll(c.token,'[REDACTED]'):t;
if(r.stdout)process.stdout.write(safe(r.stdout));if(r.stderr)process.stderr.write(safe(r.stderr));
process.exit(r.status??1);
