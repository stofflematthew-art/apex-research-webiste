import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes, createHash, scryptSync, timingSafeEqual} from 'node:crypto';
const root=path.dirname(fileURLToPath(import.meta.url)), admin=root;
// Private owner preview plus independent, explicitly enabled educational public page.
const port=Number(process.env.PORT||10000),host='0.0.0.0';
const configuredUrl=process.env.RENDER_EXTERNAL_URL;
if(!configuredUrl)throw Error('RENDER_EXTERNAL_URL must be set by the hosting provider.');
const external=new URL(configuredUrl);
if(external.protocol!=='https:'||external.username||external.password||external.pathname!=='/'||external.search||external.hash)throw Error('Expected an HTTPS service URL.');
const approvedOrigins=new Map([[external.host,external.origin],['apexresearchusa.net','https://apexresearchusa.net'],['www.apexresearchusa.net','https://www.apexresearchusa.net']]);
const dataDir=process.env.APEX_DATA_DIR;
if(!dataDir||!path.isAbsolute(dataDir)||!fs.existsSync(dataDir)||!fs.statSync(dataDir).isDirectory())throw Error('Attach the persistent storage disk and set APEX_DATA_DIR before deployment.');
fs.accessSync(dataDir,fs.constants.R_OK|fs.constants.W_OK);
const readJson=p=>JSON.parse(fs.readFileSync(p,'utf8'));
function atomic(p,obj){const tmp=p+'.tmp';fs.writeFileSync(tmp,JSON.stringify(obj),{mode:0o600});fs.renameSync(tmp,p);}
const statePath=path.join(dataDir,'content.json'), credentialPath=path.join(dataDir,'credentials.json');
const source=fs.readFileSync(path.join(root,'index.html'),'utf8');
const education=fs.readFileSync(path.join(root,'public-education.html'),'utf8');
// Only the exact embedded education script and stylesheet may execute. The public
// document is independent of the private catalog and owner-editable draft.
const hashInline=tag=>{const blocks=[...education.matchAll(new RegExp('<'+tag+'>([\\s\\S]*?)</'+tag+'>','g'))];if(blocks.length!==1)throw Error('Expected one educational '+tag+' block.');return "'sha256-"+createHash('sha256').update(blocks[0][1]).digest('base64')+"'"};
const educationCsp="default-src 'none'; script-src "+hashInline('script')+"; style-src "+hashInline('style')+"; img-src data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'none'";
function educationResponse(res){res.setHeader('Content-Security-Policy',educationCsp);return send(res,200,'text/html; charset=utf-8',education);}

const base=readJson(path.join(admin,'base.json'));
const originalPrices=readJson(path.join(root,'prices.json'));
let state=fs.existsSync(statePath)?readJson(statePath):{draft:structuredClone(base),published:structuredClone(base),revision:0,publishedAt:null,history:[]};
let credential=fs.existsSync(credentialPath)?readJson(credentialPath):null;
const sessions=new Map();let failures=[];
const digest=s=>createHash('sha256').update(s).digest('hex');
const passwordHash=(password,salt)=>scryptSync(password,Buffer.from(salt,'hex'),64,{N:131072,r:8,p:1,maxmem:256*1024*1024});
const nonce=()=>randomBytes(32).toString('hex');
const equal=(a,b)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
if(!credential){const password=process.env.APEX_INITIAL_PASSWORD;if(typeof password!=='string'||password.length<16||password.length>256)throw Error('Set a private APEX_INITIAL_PASSWORD of 16 or more characters in Render before the first deployment.');const salt=nonce();credential={salt,hash:passwordHash(password,salt).toString('hex')};atomic(credentialPath,credential);}
delete process.env.APEX_INITIAL_PASSWORD;
const now=()=>Date.now();
const unchanged=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const persist=next=>{atomic(statePath,next);state=next;};
function parseArray(name){const start=source.indexOf('const '+name+'=')+('const '+name+'=').length;let depth=0,quote=false,escape=false;for(let i=start;i<source.length;i++){const c=source[i];if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quote=false;}else if(c==='"')quote=true;else if(c==='['||c==='{')depth++;else if(c===']'||c==='}'){if(--depth===0)return {start,end:i+1,data:JSON.parse(source.slice(start,i+1))};}}throw Error('Source array not found');}
const arrays=Object.fromEntries(['catalog','entries','sarmsDrafts','sarmsEditorial'].map(k=>[k,parseArray(k)]));
const jsSafe=x=>JSON.stringify(x).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const htmlSafe=s=>s.replace(/[&<>"'`$\\]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;','$':'&#36;','\\':'&#92;'}[c]));
function render(doc){let out=source;const swaps=[];for(const [name,info] of Object.entries(arrays)){if(unchanged(doc[name],base[name]))continue;let data=doc[name];if(name==='catalog')data=data.map((p,i)=>({...info.data[i],...p}));swaps.push({...info,value:jsSafe(data)});}
for(const s of swaps.sort((a,b)=>b.start-a.start))out=out.slice(0,s.start)+s.value+out.slice(s.end);
for(const k of Object.keys(base.home))if(doc.home[k]!==base.home[k])out=out.replace(base.home[k],()=>htmlSafe(doc.home[k]));
for(const [key,title] of [['faq','Frequently Asked Questions'],['contact','Contact Apex Research']])if(doc[key]!==base[key])out=out.replace("show('"+title+"','"+base[key]+"')",()=> "show("+jsSafe(title)+","+jsSafe(doc[key])+")");
return out;}
function pricesFor(doc){const p={...originalPrices};const labels=['1 Bottle','1 Kit','5 Kits','10 Kits'];for(const item of doc.catalog)for(const v of item.variants)v.prices.forEach((price,i)=>p[JSON.stringify([item.name,v.strength,labels[i]])]=price);for(const item of doc.sarmsDrafts)p[JSON.stringify([item.name,item.strength,'1 bottle'])]=item.reference_price;return p;}
function validate(input){const d=structuredClone(base);const str=(x,max=5000)=>{if(typeof x!=='string'||x.length>max)throw Error('Invalid text field');return x;};const price=x=>{if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>100000||Math.round(x*100)!==Math.round(x*10000)/100)throw Error('Enter a valid price (up to two decimal places).');return x;};const arr=(x,n)=>{if(!Array.isArray(x)||x.length!==n)throw Error('Invalid list');return x;};
arr(input.catalog,d.catalog.length).forEach((p,i)=>{const b=d.catalog[i];b.desc=str(p.desc);b.evidence=str(p.evidence);arr(p.variants,b.variants.length).forEach((v,j)=>{b.variants[j].prices=arr(v.prices,b.variants[j].prices.length).map(price);});});
arr(input.sarmsDrafts,d.sarmsDrafts.length).forEach((p,i)=>{d.sarmsDrafts[i].reference_price=price(p.reference_price);d.sarmsDrafts[i].price_note=str(p.price_note);});
arr(input.sarmsEditorial,d.sarmsEditorial.length).forEach((p,i)=>{for(const k of ['heading','overview','evidence'])d.sarmsEditorial[i][k]=str(p[k]);});
arr(input.entries,d.entries.length).forEach((p,i)=>{d.entries[i].summary=arr(p.summary,4).map(x=>str(x));});
for(const k of Object.keys(d.home))d.home[k]=str(input.home[k]);d.faq=str(input.faq);d.contact=str(input.contact);return d;}
const cookieName='__Host-apex_owner';function session(req){const raw=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);if(!raw||!/^[a-f0-9]{64}$/.test(raw))return null;const key=digest(raw),s=sessions.get(key);if(!s)return null;if(now()-s.last>20*60*1000||now()-s.created>8*60*60*1000){sessions.delete(key);return null;}s.last=now();return {...s,key};}
function newSession(res){for(const [k,s] of sessions)if(now()-s.last>20*60*1000)sessions.delete(k);const token=nonce(),s={csrf:nonce(),created:now(),last:now()};sessions.set(digest(token),s);res.setHeader('Set-Cookie',cookieName+'='+token+'; Secure; HttpOnly; SameSite=Strict; Path=/');return s;}
function json(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));}
function send(res,status,type,content){res.writeHead(status,{'Content-Type':type});res.end(content);}
function secured(res){res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Strict-Transport-Security','max-age=31536000');res.setHeader('X-Robots-Tag','noindex, nofollow');}
function previewHeaders(res){res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");}
function adminHeaders(res){res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");}
async function body(req){if(!String(req.headers['content-type']||'').startsWith('application/json'))throw Error('JSON required');let size=0,buf=[];for await(const chunk of req){size+=chunk.length;if(size>2*1024*1024)throw Error('Request too large');buf.push(chunk);}return JSON.parse(Buffer.concat(buf).toString('utf8'));}
const viewState=()=>({draft:state.draft,revision:state.revision,publishedAt:state.publishedAt,dirty:!unchanged(state.draft,state.published),history:state.history.map(({id,at})=>({id,at})),publicEducationEnabled:state.publicEducationEnabled===true});
const server=http.createServer(async(req,res)=>{secured(res);try{
 const url=new URL(req.url,external.origin),p=url.pathname,m=req.method;
 if(m==='GET'&&p==='/healthz')return json(res,200,{ok:true});
 const origin=approvedOrigins.get(String(req.headers.host||'').toLowerCase());
 if(!origin)return json(res,403,{error:'Use the assigned HTTPS staging address or apexresearchusa.net.'});
 if(m==='GET'&&['/admin','/admin/','/admin/app.js','/admin/style.css','/admin/logo.png'].includes(p)){adminHeaders(res);const f=({'/admin':'admin-dashboard.html','/admin/':'admin-dashboard.html','/admin/app.js':'app.js','/admin/style.css':'style.css','/admin/logo.png':'logo.png'})[p];return send(res,200,({'admin-dashboard.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8','logo.png':'image/png'})[f],fs.readFileSync(path.join(admin,f)));}
 if(m==='GET'&&p==='/'){if(state.publicEducationEnabled===true&&['https://apexresearchusa.net','https://www.apexresearchusa.net'].includes(origin))return educationResponse(res);if(!session(req)){res.writeHead(302,{Location:'/admin'});return res.end();}previewHeaders(res);return send(res,200,'text/html; charset=utf-8',render(state.published));}
 if(m==='POST'&&p==='/api/order-request')return json(res,503,{error:'Order requests and payments are disabled.'});
 if(p==='/admin/api/status'&&m==='GET'){const s=session(req);return json(res,200,{setup:false,authenticated:!!s,csrf:s?.csrf});}
 if(p==='/admin/api/login'&&m==='POST'){
   if(req.headers.origin!==origin)return json(res,403,{error:'Invalid origin'});
   failures=failures.filter(t=>now()-t<15*60*1000);if(failures.length>=5)return json(res,429,{error:'Too many attempts. Wait 15 minutes.'});
   const {password}=await body(req);if(typeof password!=='string'||password.length>256)return json(res,400,{error:'Invalid password'});
   // Count attempts before the costly password hash. Serial synchronous hashing limits concurrent work.
   failures=failures.filter(t=>now()-t<15*60*1000);if(failures.length>=5)return json(res,429,{error:'Too many attempts. Wait 15 minutes.'});failures.push(now());
   if(!equal(passwordHash(password,credential.salt).toString('hex'),credential.hash))return json(res,401,{error:'Incorrect password'});
   failures=[];const s=newSession(res);return json(res,200,{csrf:s.csrf});
 }
 if(p.startsWith('/admin/api/')||['/admin/preview','/admin/approved','/admin/public-preview'].includes(p)){const s=session(req);if(!s)return json(res,401,{error:'Sign in to continue.'});
  if(m==='POST'&&(req.headers.origin!==origin||!equal(String(req.headers['x-csrf-token']||''),s.csrf)))return json(res,403,{error:'Invalid request token'});
  if(p==='/admin/public-preview'&&m==='GET')return educationResponse(res);
  if(p==='/admin/approved'&&m==='GET'){previewHeaders(res);return send(res,200,'text/html; charset=utf-8',render(state.published));}
  if(p==='/admin/preview'&&m==='GET'){previewHeaders(res);return send(res,200,'text/html; charset=utf-8',render(state.draft));}
  if(p==='/admin/api/public-access'&&m==='POST'){
   const b=await body(req);
   if(typeof b.enabled!=='boolean')return json(res,400,{error:'A boolean public access setting is required'});
   if(b.revision!==state.revision)return json(res,409,{error:'Another window saved a change. Reload first.'});
   persist({...state,publicEducationEnabled:b.enabled,revision:state.revision+1});
   return json(res,200,viewState());
  }
  if(p==='/admin/api/content'&&m==='GET')return json(res,200,viewState());
  if(p==='/admin/api/logout'&&m==='POST'){sessions.delete(s.key);res.setHeader('Set-Cookie',cookieName+'=; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return json(res,200,{ok:true});}
  if(p==='/admin/api/password'&&m==='POST'){const {current,password}=await body(req);if(typeof current!=='string'||current.length>256||!equal(passwordHash(current,credential.salt).toString('hex'),credential.hash))return json(res,400,{error:'Incorrect current password'});if(typeof password!=='string'||password.length<16||password.length>256)return json(res,400,{error:'Use at least 16 characters.'});const salt=nonce();credential={salt,hash:passwordHash(password,salt).toString('hex')};atomic(credentialPath,credential);sessions.clear();return json(res,200,{csrf:newSession(res).csrf});}
  if(p==='/admin/api/save'&&m==='POST'){const b=await body(req);if(b.revision!==state.revision)return json(res,409,{error:'Another window saved a change. Reload first.'});persist({...state,draft:validate(b.draft),revision:state.revision+1});return json(res,200,viewState());}
  if(p==='/admin/api/publish'&&m==='POST'){const previous={id:nonce().slice(0,16),at:state.publishedAt||'Original upload',doc:state.published};persist({...state,published:structuredClone(state.draft),publishedAt:new Date().toISOString(),revision:state.revision+1,history:[previous,...state.history].slice(0,15)});return json(res,200,viewState());}
  if(p==='/admin/api/revert'&&m==='POST'){persist({...state,draft:structuredClone(state.published),revision:state.revision+1});return json(res,200,viewState());}
  if(p==='/admin/api/restore'&&m==='POST'){const {id}=await body(req);const item=state.history.find(x=>x.id===id);if(!item)return json(res,404,{error:'Backup not found'});persist({...state,draft:structuredClone(item.doc),revision:state.revision+1});return json(res,200,viewState());}
  if(p==='/admin/api/export'&&m==='POST')return json(res,403,{error:'Export is unavailable in the private hosted preview.'});
 }
 return json(res,404,{error:'Not found'});
 }catch(e){if(!res.headersSent)json(res,400,{error:'Unable to complete request. Check the form and try again.'});else res.end();}
});
server.requestTimeout=15000;server.headersTimeout=10000;server.keepAliveTimeout=5000;
server.listen(port,host,()=>console.log('Apex owner dashboard and education service ready on port '+port));
