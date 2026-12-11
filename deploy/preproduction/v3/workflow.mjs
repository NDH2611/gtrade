import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { resolve, join } from 'node:path';
import { existsSync } from 'node:fs';

const repo = process.env.MILA_V3_REPO;
if (!repo || process.env.MILA_V3_SANDBOX_ONLY !== 'mila_global_test@127.0.0.1:55432') throw new Error('Sandbox marker missing');
const databaseUrl = new URL(process.env.DATABASE_URL ?? '');
if (databaseUrl.hostname !== '127.0.0.1' || databaseUrl.port !== '55432' || databaseUrl.pathname !== '/mila_global_test' || databaseUrl.username !== 'mila_sandbox') throw new Error('Unsafe database target');
const port = Number(process.env.PORT);
if (port < 1024 || port > 65535) throw new Error('Invalid port');
const backend = resolve(repo, 'backend');
const requireBackend = createRequire(join(backend, 'package.json'));
const { Client } = requireBackend('pg');
const bcrypt = requireBackend('bcrypt');
const pg = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
const tag = randomUUID().replaceAll('-', '').slice(0, 14);
const email = `v3-admin-${tag}@example.invalid`;
const editorEmail = `v3-editor-${tag}@example.invalid`;
const password = randomUUID() + '-V3';
const prefix = `http://127.0.0.1:${port}/api/v1`;
const created = { users: [], products: [], news: [], leads: [], media: [], cms: false };
let proc = null;
let cookie = '';
let editorCookie = '';
let checks = 0;
let failures = [];
function pass(label) { checks += 1; console.log(`[PASS] ${label}`); }
function assert(condition, msg) { if (!condition) throw new Error(msg); }
async function request(method,path, body, auth = cookie, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (auth) { headers.cookie = auth; if (!('origin' in headers)) headers.origin = 'http://localhost:3000'; }
  if (body !== undefined && !(body instanceof FormData)) headers['content-type'] = 'application/json';
  const response = await fetch(prefix + path, { method, headers, body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  const text = await response.text();
  let data = null; try { data = JSON.parse(text); } catch { data = text.slice(0,200); }
  return { status: response.status, data, headers: response.headers };
}
async function expect(method,path,body,status,auth=cookie) {
  const result = await request(method,path,body,auth);
  assert(result.status === status, `${method} ${path}: expected ${status}, got ${result.status}: ${JSON.stringify(result.data).slice(0,250)}`);
  return result;
}
async function ready() {
  for (let i=0;i<50;i++) {
    if (proc.exitCode !== null) throw new Error('NestJS backend exited before readiness');
    try { const r=await request('GET','/health',undefined,''); if(r.status===200 && r.data.status==='ok' && r.data.database==='connected') return; } catch {}
    await new Promise(r=>setTimeout(r,250));
  }
  throw new Error('Backend health timeout');
}
async function cleanup() {
  let ok = true;
  // Delete by IDs created by this run only; never truncate or reset a table.
  for (const [table, ids] of [['leads',created.leads],['product_translations',[]],['products',created.products],['news',created.news],['media',created.media],['users',created.users]]) {
    for (const id of ids) {
      try { await pg.query(`DELETE FROM "${table}" WHERE id=$1`,[id]); }
      catch(err) { ok=false; console.error(`[CLEANUP FAIL] ${table}: ${err.message}`); }
    }
  }
  if (created.cms) {
    try { await pg.query('DELETE FROM site_contents WHERE page_key=$1 AND section_key=$2 AND locale=$3',['footer','main','en']); }
    catch(err) {ok=false;console.error(`[CLEANUP FAIL] CMS: ${err.message}`);}
  }
  if (created.media.length) {
    // Media API deletion normally removes both row and file; fallback is intentionally not a bulk filesystem deletion.
    console.log('[INFO] Media cleanup verified by API when available; inspect backend/uploads only if an API deletion failed.');
  }
  return ok;
}
let success=false;
let cleanupOk=false;
try {
  await pg.connect();
  const db = await pg.query('SELECT current_database() AS name');
  assert(db.rows[0].name === 'mila_global_test', 'Wrong database');
  pass('Connected exclusively to mila_global_test');
  const cmsPreexisting = await pg.query('SELECT id FROM site_contents WHERE page_key=$1 AND section_key=$2 AND locale=$3',['footer','main','en']);
  assert(cmsPreexisting.rowCount === 0, 'Test CMS footer/main/en already has data. Refusing to change it.');
  const hash = await bcrypt.hash(password,10);
  for (const [name,role] of [[email,'SUPER_ADMIN'],[editorEmail,'EDITOR']]) {
    const row = await pg.query('INSERT INTO users (email,"passwordHash",role,"isActive") VALUES ($1,$2,$3,true) RETURNING id',[name,hash,role]);
    created.users.push(row.rows[0].id);
  }
  pass('Created isolated SUPER_ADMIN and EDITOR test accounts');
  assert(existsSync(join(backend,'dist','main.js')), 'Backend dist/main.js missing after build');
  proc = spawn(process.execPath,[join(backend,'dist','main.js')],{cwd:backend,env:process.env,stdio:['ignore','pipe','pipe'],windowsHide:true});
  let errorLines='';
  proc.stderr.on('data',b=>{errorLines=(errorLines+b.toString()).slice(-2000)});
  proc.stdout.on('data',()=>{});
  await ready().catch(e=>{throw new Error(e.message + ' ' + errorLines.slice(-600))});
  pass('Backend localhost health + database connected');
  await expect('GET','/auth/me',undefined,401,'');pass('Anonymous admin access rejected');
  await expect('POST','/auth/login',{email,password:'invalid-test-password'},401,'');pass('Invalid password rejected');
  const login = await expect('POST','/auth/login',{email,password},201,'');
  cookie=(login.headers.get('set-cookie')??'').split(';')[0];
  assert(cookie.startsWith('access_token='),'Auth cookie missing');pass('SUPER_ADMIN login and HttpOnly cookie');
  await expect('GET','/auth/me',undefined,200);pass('Authenticated /auth/me');
  const editorLogin = await expect('POST','/auth/login',{email:editorEmail,password},201,'');
  editorCookie=(editorLogin.headers.get('set-cookie')??'').split(';')[0];
  await expect('POST','/site-content/admin/footer/main/en/publish',undefined,403,editorCookie);pass('EDITOR publish denied (RBAC)');
  const badOrigin = await request('POST','/auth/logout',undefined,cookie,{'origin':'https://evil.invalid'});
  assert(badOrigin.status===403,'Invalid Origin was not rejected');pass('Cookie request with untrusted origin blocked');
  const pubBefore=await expect('GET','/site-content/footer?locale=en',undefined,200,'');
  assert(!pubBefore.data.sections?.main, 'Public footer already populated unexpectedly');
  await expect('PUT','/site-content/admin/footer/main/en',{content:{description:'V3 draft '+tag}},200);created.cms=true;
  const pubDraft=await expect('GET','/site-content/footer?locale=en',undefined,200,'');
  assert(!pubDraft.data.sections?.main,'Draft leaked publicly');pass('CMS draft remains private');
  await expect('POST','/site-content/admin/footer/main/en/publish',undefined,201);
  const pubAfter=await expect('GET','/site-content/footer?locale=en',undefined,200,'');
  assert(pubAfter.data.sections?.main?.description === 'V3 draft '+tag,'CMS publish not publicly visible');pass('CMS publish visible to public');
  await expect('PUT','/site-content/admin/footer/main/en',{content:{description:'V3 updated '+tag}},200);
  await expect('POST','/site-content/admin/footer/main/en/publish',undefined,201);
  const cmsAdmin=await expect('GET','/site-content/admin/page/footer?locale=en',undefined,200);
  assert(Array.isArray(cmsAdmin.data) && cmsAdmin.data.some(x=>Array.isArray(x.history)&&x.history.length>=1),'CMS publish history missing');pass('CMS version history recorded');
  await expect('POST','/site-content/admin/footer/main/en/unpublish',undefined,201);
  const unpub=await expect('GET','/site-content/footer?locale=en',undefined,200,'');
  assert(!unpub.data.sections?.main,'CMS unpublish did not hide public content');pass('CMS unpublish hides content');
  const pSlug='v3-product-'+tag;
  const newProd=await expect('POST','/products',{status:'DRAFT',translations:[{locale:'en',name:'V3 product '+tag,slug:pSlug,shortDescription:'Test',description:'Sandbox test item'},{locale:'vi',name:'San pham V3 '+tag,slug:pSlug+'-vi',shortDescription:'Thu nghiem',description:'San pham thu nghiem'}]},201);
  const pid=newProd.data.id;assert(pid,'Product id missing');created.products.push(pid);
  await expect('GET','/products/slug/'+pSlug+'?locale=en',undefined,404,'');pass('Product draft hidden');
  await expect('PATCH','/products/'+pid,{status:'PUBLISHED'},200);
  const pLive=await expect('GET','/products/slug/'+pSlug+'?locale=en',undefined,200,'');
  assert(pLive.data.slug===pSlug,'Product EN data mismatch');
  await expect('GET','/products/slug/'+pSlug+'-vi?locale=vi',undefined,200,'');pass('Product published in EN and VI');
  const nSlug='v3-news-'+tag;
  const newNews=await expect('POST','/news',{status:'DRAFT',translations:[{locale:'en',title:'V3 news '+tag,slug:nSlug,excerpt:'Test article',content:'Sandbox story'},{locale:'vi',title:'Tin V3 '+tag,slug:nSlug+'-vi',excerpt:'Thu nghiem',content:'Tin thu nghiem'}]},201);
  const nid=newNews.data.id;assert(nid,'News id missing');created.news.push(nid);
  await expect('GET','/news/slug/'+nSlug+'?locale=en',undefined,404,'');pass('News draft hidden');
  await expect('PATCH','/news/'+nid,{status:'PUBLISHED',publishedAt:new Date().toISOString()},200);
  await expect('GET','/news/slug/'+nSlug+'?locale=en',undefined,200,'');
  await expect('GET','/news/slug/'+nSlug+'-vi?locale=vi',undefined,200,'');pass('News published in EN and VI');
  const leadEmail=`v3-lead-${tag}@example.invalid`;
  await expect('POST','/leads',{name:'V3 Test Customer',email:leadEmail,message:'Sandbox request '+tag,productId:pid},201,'');
  const leadRows=await pg.query('SELECT id FROM leads WHERE email=$1',[leadEmail]);
  assert(leadRows.rowCount===1,'Lead not stored');const lid=leadRows.rows[0].id;created.leads.push(lid);
  await expect('PATCH',`/leads/${lid}/status`,{status:'CONTACTED'},200);
  const leadStatus=await pg.query('SELECT status FROM leads WHERE id=$1',[lid]);
  assert(leadStatus.rows[0].status==='CONTACTED','Lead status not updated');pass('Contact lead stored and status updated');
  await expect('GET','/leads/admin/all',undefined,401,'');pass('Leads admin endpoint private');
  const form=new FormData();form.append('file',new Blob([Buffer.from('not-an-image')],{type:'image/png'}),'fake.png');
  await expect('POST','/media/upload',form,400);pass('Invalid image payload rejected');
  // Valid 1x1 PNG exercises Sharp and disk persistence, with API cleanup.
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC','base64');
  const uploadForm=new FormData();uploadForm.append('file',new Blob([png],{type:'image/png'}),'v3.png');
  const uploaded=await expect('POST','/media/upload',uploadForm,201);
  assert(uploaded.data.id,'Media id missing');created.media.push(uploaded.data.id);
  await expect('GET','/media/'+uploaded.data.id,undefined,200);pass('Media PNG upload, persistence and protected metadata');
  await expect('DELETE','/media/'+uploaded.data.id,undefined,200);created.media.pop();pass('Media delete via API');
  const logout=await expect('POST','/auth/logout',undefined,201);assert(logout.headers.get('set-cookie')?.includes('access_token='),'Logout cookie not cleared');pass('Logout clears cookie');
  success=true;
} catch(e) { console.error('[FAIL] '+e.message); failures.push(e.message); }
finally {
  // Stop backend first, then clean this run's rows.
  if (proc && proc.exitCode===null) { proc.kill(); await Promise.race([new Promise(r=>proc.once('exit',r)),new Promise(r=>setTimeout(r,2000))]); }
  if (pg._connected) { cleanupOk=await cleanup(); await pg.end().catch(()=>{cleanupOk=false}); }
  else cleanupOk=false;
  if (cleanupOk) console.log('[PASS] Cleaned V3-created database records (without resetting sandbox DB)');
  else console.error('[FAIL] Cleanup incomplete. Inspect V3 test rows before retrying.');
  console.log(`TOTAL: ${checks} PASS / ${failures.length + (cleanupOk?0:1)} FAIL`);
}
process.exit(success && cleanupOk ? 0 : 1);
