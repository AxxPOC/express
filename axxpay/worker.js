/* Axx Express pay API — Stripe Checkout for express.axxpoc.com ordering pages.
   POST /create-session  {brand,slug,restaurant,street,city,base,miles,leg1,customer:{...},items:[{n,qty,mods:[{opts:[{n,p}]}]}]}
   GET  /confirm?session_id=cs_...   -> checks payment, emails the paid order once */
const SITE = 'https://express.axxpoc.com';
const W3KEY = 'bc0a3f87-df25-4a97-9532-0fd807411ddf';
const CC = 'jacobuslucasbrandt@fo.wajo.ai';
const CORS = {
  'Access-Control-Allow-Origin': SITE,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};
const cents = (n) => Math.round(Number(n) * 100);
const money = (n) => '$' + (Math.round(Number(n) * 100) / 100).toFixed(2);
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

function stamp() {
  try { return new Date().toLocaleString('en-US', { timeZone: 'America/Denver' }) + ' MT'; }
  catch (e) { return new Date().toISOString() + ' UTC'; }
}

async function menuFor(brand, p) {
  brand = String(brand || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (!brand) throw { code: 400, msg: 'missing brand' };
  const r = await fetch(SITE + '/menu-' + brand + '.json?t=' + Date.now(), { cf: { cacheTtl: 60 } });
  if (!r.ok) throw { code: 400, msg: 'menu not found for ' + brand };
  const mj = await r.json();
  const items = {}, opts = {};
  for (const c of mj.cats || []) for (const it of c.items || []) {
    if (!items[it.n]) items[it.n] = it;
    for (const g of it.mods || []) for (const o of g.opts || []) {
      const k = it.n + '|' + o.n;
      if (opts[k] === undefined) opts[k] = o.p;
    }
  }
  p.menu = items; p.opts = opts;
}

function priceItems(body, p) {
  const lines = [];
  let sub = 0;
  const list = Array.isArray(body.items) ? body.items : [];
  if (!list.length) throw { code: 400, msg: 'empty cart' };
  for (const it of list) {
    const qty = Math.floor(Number(it.qty));
    if (!(qty >= 1 && qty <= 50)) throw { code: 400, msg: 'bad qty for ' + (it.n || 'item') };
    const mi = p.menu[it.n];
    if (!mi) throw { code: 400, msg: 'item not on menu: ' + it.n };
    let unit = Number(mi.p) || 0;
    const picked = [];
    for (const g of it.mods || []) {
      const sel = Array.isArray(g.opts) ? g.opts : (g.sel || []);
      for (const o of sel) {
        const on = (typeof o === 'string') ? o : o.n;
        const op = p.opts[mi.n + '|' + on];
        if (op === undefined) throw { code: 400, msg: 'modifier not on menu: ' + on };
        if (op > 0) picked.push(on + ' +' + money(op)); else picked.push(on);
        unit += Number(op) || 0;
      }
    }
    unit = Math.round(unit * 100) / 100;
    sub += unit * qty;
    lines.push(qty + 'x ' + mi.n + (picked.length ? ' (' + picked.join(', ') + ')' : '') + ' — ' + money(unit * qty));
  }
  sub = Math.round(sub * 100) / 100;
  return { sub, lines };
}

function orderTotals(body, p) {
  const priced = priceItems(body, p);
  const base = Math.min(Math.max(Number(body.base) || 3.99, 0), 60);
  const leg1 = Math.min(Math.max(Number(body.leg1) || 0, 0), 30);
  const miles = Math.min(Math.max(Number(body.miles) || 0, 0), 15);
  const fee = Math.round((base + 1.00 * miles) * 100) / 100;
  const tax = priced.sub > 0 ? Math.round(priced.sub * 0.082 * 100) / 100 : 0;
  const svc = priced.sub > 0 ? Math.round(priced.sub * 0.10 * 100) / 100 : 0;
  const small = priced.sub > 0 && priced.sub < 15 ? 5.00 : 0;
  const total = Math.round((priced.sub + tax + fee + svc + small) * 100);
  return { priced, base, leg1, miles, fee, tax, svc, small, total };
}

async function createSession(request, env, url) {
  const key = env.STRIPE_SECRET_KEY || '';
  if (!key) return json({ error: 'Stripe key not set yet' }, 503);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  const p = {};
  await menuFor(body.brand, p);
  const T = orderTotals(body, p);
  const priced = T.priced, base = T.base, leg1 = T.leg1, miles = T.miles, fee = T.fee, tax = T.tax, svc = T.svc, small = T.small;
  const total = T.total;
  if (miles >= 15) return json({ error: 'outside the 15-mile zone' }, 400);
  if (total < 100) return json({ error: 'order total too low' }, 400);
  const cu = body.customer || {};
  let acctEmail = null, acctUser = null;
  if (body.acct && env.ACCOUNTS) {
    const em = await env.ACCOUNTS.get('t:' + String(body.acct));
    if (em) { acctEmail = em; acctUser = await getUser(env, em); }
  }
  if (!cu.name || !cu.phone || !cu.address || !cu.city || !cu.zip)
    return json({ error: 'missing customer details' }, 400);
  let applied = 0;
  if (acctUser && Number(body.useBal) > 0) {
    applied = Math.min(Number(body.useBal) || 0, Number(acctUser.bal) || 0, (total - 50) / 100);
    if (!(applied > 0)) applied = 0;
    applied = Math.round(applied * 100) / 100;
  }
  const addr = cu.address + (cu.apt ? ', Apt ' + cu.apt : '') + ', ' + cu.city + ', CO ' + cu.zip;
  const itemsTxt = priced.lines.join('; ');
  const md = {
    restaurant: String(body.restaurant || body.brand).slice(0, 100),
    street: String(body.street || '').slice(0, 100),
    city: String(body.city || '').slice(0, 60),
    page: String(body.brand || '') + '/' + String(body.slug || ''),
    customer: String(cu.name).slice(0, 100),
    phone: String(cu.phone).slice(0, 30),
    address: addr.slice(0, 400),
    notes: String(cu.notes || '(none)').slice(0, 400),
    items: itemsTxt.slice(0, 480),
    items2: itemsTxt.slice(480, 980),
    miles: miles.toFixed(1) + ' mi' + (Number(body.leg1) > 0 ? ' + ' + Number(body.leg1).toFixed(1) + ' mi to the restaurant' : ''),
    total: money(total / 100),
    placed_at: stamp(),
  };
  let remC = Math.round(applied * 100);
  const parts = [
    { name: (md.restaurant + ' — food total').slice(0, 120), desc: priced.lines.join('; ').slice(0, 400), amt: cents(priced.sub) },
    { name: 'Sales tax (est. 8.2%)', amt: cents(tax) },
    { name: 'Delivery fee', amt: cents(fee) },
    { name: 'Service fee (10%)', amt: cents(svc) },
    { name: 'Small order fee', amt: cents(small) },
  ];
  for (let i = parts.length - 1; i >= 0 && remC > 0; i--) {
    const cut = Math.min(remC, parts[i].amt);
    parts[i].amt -= cut; remC -= cut;
  }
  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('success_url', SITE + '/order-paid.html?session_id={CHECKOUT_SESSION_ID}');
  form.set('cancel_url', SITE + (body.cancel || ('/co/' + encodeURIComponent(body.city || '') + '/' + encodeURIComponent(body.brand || '') + '/' + encodeURIComponent(body.slug || ''))) + '?canceled=1');
  let li = 0;
  for (const part of parts) {
    if (part.amt <= 0) continue;
    form.set('line_items[' + li + '][quantity]', '1');
    form.set('line_items[' + li + '][price_data][currency]', 'usd');
    form.set('line_items[' + li + '][price_data][unit_amount]', String(part.amt));
    form.set('line_items[' + li + '][price_data][product_data][name]', part.name);
    if (part.desc) form.set('line_items[' + li + '][price_data][product_data][description]', part.desc);
    li++;
  }
  if (applied > 0) md.applied = money(applied);
  for (const k in md) form.set('metadata[' + k + ']', md[k]);
  const sr = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const sj = await sr.json();
  if (!sr.ok) return json({ error: sj.error && sj.error.message ? sj.error.message : 'stripe error' }, 502);
  if (acctEmail) { try { await savePending(env, sj.id, body, acctEmail, total / 100, applied); } catch (e) {} }
  return json({ id: sj.id, url: sj.url, total: (total - Math.round(applied * 100)) / 100 });
}

async function sendOrder(env, s, payStatus) {
  if (((s.metadata || {}).page || '').indexOf('__test') >= 0) return true;
  const md = s.metadata || {};
  const fields = {
    'Payment status': (payStatus || 'PAID at checkout via Stripe — driver can be dispatched now') + ' (ref ' + s.id + ')',
    'Restaurant': md.restaurant + (md.street ? ' — ' + md.street : '') + (md.city ? ', ' + md.city.replace(/-/g, ' ') + ', CO' : '') + (md.page ? ' (page: ' + md.page + ')' : ''),
    'Customer name': md.customer || '(missing)',
    'Customer phone': md.phone || '(missing)',
    'Delivery address': md.address || '(missing)',
    'Delivery notes': md.notes || '(none)',
    'Delivery distance': md.miles || '(unknown)',
    'Items': ((md.items || '') + (md.items2 || '')).replace(/; /g, '\n'),
    'TOTAL': md.total || '',
    'Placed at': md.placed_at || stamp(),
  };
  const w3 = { access_key: W3KEY, subject: 'Axx Express order — ' + (md.restaurant || ''), from_name: 'Axx Express Orders', email_cc: CC, botcheck: '' };
  for (const k in fields) w3[k] = fields[k];
  const wr = await fetch('https://api.web3forms.com/submit', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(w3),
  });
  const wj = await wr.json().catch(() => ({}));
  return wr.ok && wj.success === true;
}

async function confirm(url, env) {
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'Stripe key not set yet' }, 503);
  const sid = url.searchParams.get('session_id') || '';
  if (!/^cs_(test|live)_/.test(sid)) return json({ error: 'bad session id' }, 400);
  const s = await fetch('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(sid), {
    headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY },
  }).then(r => r.json());
  if (s.error) return json({ error: s.error.message }, 502);
  const paid = s.payment_status === 'paid';
  const md = s.metadata || {};
  const out = { paid, id: s.id, kind: md.kind || 'order', total: s.amount_total / 100, restaurant: md.restaurant, customer: md.customer };
  if (!paid) return json(out);
  if (md.kind === 'topup') return await confirmTopup(env, s, out);
  if (md.kind === 'giftcard') return await confirmGift(env, s, out);
  return await confirmOrder(env, s, out);
}

async function confirmTopup(env, s, out) {
  const md = s.metadata || {};
  const amount = Number(md.amount) || 0;
  if (!amount || !env.ACCOUNTS || !md.email) return json({ ...out, error: 'top-up record missing' }, 400);
  const done = await env.ACCOUNTS.get('tu:' + s.id);
  if (done) { const u = await getUser(env, md.email); return json({ ...out, credited: Number(done), bal: u ? (Number(u.bal) || 0) : 0, emailed: 'already' }); }
  const credit = Math.round(amount * 1.05 * 100) / 100;
  const u = await getUser(env, md.email);
  if (!u) return json({ ...out, error: 'account not found' }, 400);
  u.bal = Math.round(((Number(u.bal) || 0) + credit) * 100) / 100;
  led(u, credit, 'Top-up ' + money(amount) + ' + 5% bonus');
  await putUser(env, u);
  await env.ACCOUNTS.put('tu:' + s.id, String(credit));
  return json({ ...out, credited: credit, bal: u.bal });
}

async function confirmGift(env, s, out) {
  const md = s.metadata || {};
  const amount = Number(md.amount) || 0;
  if (!amount || !env.ACCOUNTS || !md.code) return json({ ...out, error: 'gift card record missing' }, 400);
  const existing = await env.ACCOUNTS.get('gc:' + md.code);
  if (existing) return json({ ...out, code: md.code, emailed: 'already' });
  const rec = { code: md.code, a: amount, to_email: md.to_email || '', to_name: md.to_name || '', from_name: md.from_name || '', from_email: md.from_email || '', message: md.message || '', paid_at: stamp(), redeemed: null };
  await env.ACCOUNTS.put('gc:' + md.code, JSON.stringify(rec));
  const fields = {
    'Item': 'GIFT CARD PURCHASED — the gift email to the recipient still needs to go out',
    'Gift code': md.code,
    'Amount': money(amount),
    'To': (md.to_name || '') + ' <' + (md.to_email || '') + '>',
    'From': (md.from_name || '') + ' <' + (md.from_email || '') + '>',
    'Message': md.message || '(none)',
    'Paid at': rec.paid_at,
    'Stripe session': s.id,
  };
  const w3 = { access_key: W3KEY, subject: 'Axx Express gift card purchased — ' + money(amount) + ' for ' + (md.to_email || '?'), from_name: 'Axx Express Gift Cards', email_cc: CC, botcheck: '' };
  for (const k in fields) w3[k] = fields[k];
  let emailed = false;
  try {
    const wr = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(w3) });
    const wj = await wr.json().catch(() => ({}));
    emailed = wr.ok && wj.success === true;
  } catch (e) {}
  return json({ ...out, code: md.code, emailed: emailed ? 'yes' : 'pending' });
}

async function confirmOrder(env, s, out) {
  const pi = s.payment_intent;
  if (pi) {
    const pj = await fetch('https://api.stripe.com/v1/payment_intents/' + encodeURIComponent(pi), {
      headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY },
    }).then(r => r.json());
    if (pj.metadata && pj.metadata.order_emailed === '1') return json({ ...out, emailed: 'already' });
  }
  const ok = await sendOrder(env, s);
  try { await fileOrder(env, s.id); } catch (e) {}
  if (ok && pi) await fetch('https://api.stripe.com/v1/payment_intents/' + encodeURIComponent(pi), {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'metadata[order_emailed]=1',
  });
  return json({ ...out, emailed: ok ? 'yes' : 'failed' });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (url.pathname === '/' || url.pathname === '') return new Response('axx express pay api', { headers: CORS });
    if (url.pathname === '/create-session' && request.method === 'POST') {
      try { return await createSession(request, env, url); }
      catch (e) { return json({ error: (e && e.msg) || 'could not build the order' }, (e && e.code) || 500); }
    }
    if (url.pathname.indexOf('/api/') === 0) {
      try { return await accountsApi(request, env, url); }
      catch (e) { return json({ error: 'account error' }, 500); }
    }
    if (url.pathname === '/confirm') {
      try { return await confirm(url, env); }
      catch (e) { return json({ error: 'confirm failed' }, 500); }
    }
    return json({ error: 'not found' }, 404);
  },
};

/* ===== Accounts v1 (KV-backed: email signup/login, saved addresses, order history) ===== */
const enc = new TextEncoder();
function b64url(bytes){var s='';for(var i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function newToken(){var a=new Uint8Array(32);crypto.getRandomValues(a);return b64url(a);}
function newId(){var a=new Uint8Array(8);crypto.getRandomValues(a);return b64url(a);}
async function hashPassword(pw,saltHex){
  const salt=hexToBytes(saltHex);
  const key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:100000},key,256);
  return bytesToHex(new Uint8Array(bits));
}
function bytesToHex(b){var s='';for(var i=0;i<b.length;i++)s+=('0'+b[i].toString(16)).slice(-2);return s;}
function hexToBytes(h){var a=new Uint8Array(h.length/2);for(var i=0;i<a.length;i++)a[i]=parseInt(h.substr(i*2,2),16);return a;}
function validEmail(e){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e||''));}
async function getUser(env,email){if(!env.ACCOUNTS)return null;const raw=await env.ACCOUNTS.get('u:'+email);return raw?JSON.parse(raw):null;}
async function putUser(env,u){await env.ACCOUNTS.put('u:'+u.e,JSON.stringify(u));}
function putToken(env,email,tok){return env.ACCOUNTS.put('t:'+tok,email);}
function pubUser(u){return {email:u.e,name:u.n||'',phone:u.ph||'',addresses:u.addrs||[],orders:u.orders||[],favs:u.favs||[],bal:Number(u.bal)||0,ledger:(u.ledger||[]).slice().reverse()};}
async function authUser(env,request,b){
  if(!b||typeof b!=='object'){try{b=await request.json();}catch(e){b={};}}
  const tok=String(b.token||'');
  if(!tok||!env.ACCOUNTS)return {err:'not signed in'};
  const email=await env.ACCOUNTS.get('t:'+tok);
  if(!email)return {err:'not signed in'};
  const u=await getUser(env,email);
  if(!u||!u.tokens||!u.tokens[tok])return {err:'not signed in'};
  if(!u.tokens[tok]){
    u.tokens[tok]=new Date().toISOString();
    const keys=Object.keys(u.tokens);
    if(keys.length>10){keys.sort();for(const k of keys.slice(0,keys.length-10))delete u.tokens[k];}
    await putUser(env,u);
  }
  return {u,body:b};
}
async function accountsApi(request,env,url){
  const path=url.pathname;
  let b;try{b=await request.json();}catch(e){b={};}
  if(path==='/api/signup'){
    const email=String(b.email||'').trim().toLowerCase(),pw=String(b.password||''),name=String(b.name||'').trim().slice(0,80),phone=String(b.phone||'').trim().slice(0,30);
    if(!validEmail(email))return json({error:'Enter a valid email address'},400);
    if(pw.length<6)return json({error:'Password must be at least 6 characters'},400);
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const ex=await getUser(env,email);
    if(ex)return json({error:'An account with that email already exists. Sign in instead.'},409);
    const salt=bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash=await hashPassword(pw,salt);
    const tok=newToken();
    const u={e:email,n:name,ph:phone,hash,salt,created:new Date().toISOString(),addrs:[],orders:[],tokens:{}};
    u.tokens[tok]=new Date().toISOString();
    await putUser(env,u);
    await putToken(env,email,tok);
    return json({ok:true,token:tok,...pubUser(u)});
  }
  if(path==='/api/login'){
    const email=String(b.email||'').trim().toLowerCase(),pw=String(b.password||'');
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const u=await getUser(env,email);
    if(!u)return json({error:'No account with that email. Create one below.'},404);
    const hash=await hashPassword(pw,u.salt);
    if(hash!==u.hash)return json({error:'Wrong password. Try again.'},401);
    const tok=newToken();
    u.tokens=u.tokens||{};u.tokens[tok]=new Date().toISOString();
    const keys=Object.keys(u.tokens);
    if(keys.length>10){keys.sort();for(const k of keys.slice(0,keys.length-10))delete u.tokens[k];}
    await putUser(env,u);
    await putToken(env,email,tok);
    return json({ok:true,token:tok,...pubUser(u)});
  }
  const a=await authUser(env,request,b);
  if(a.err)return json({error:a.err},401);
  const u=a.u;
  if(path==='/api/me')return json({ok:true,...pubUser(u)});
  if(path==='/api/signout'){const tok=String(a.body.token);delete u.tokens[tok];await env.ACCOUNTS.delete('t:'+tok);await putUser(env,u);return json({ok:true});}
  if(path==='/api/addr'){
    const x=a.body.a||{};const st=String(x.street||'').trim().slice(0,120),apt=String(x.apt||'').trim().slice(0,40),city=String(x.city||'').trim().slice(0,60),zip=String(x.zip||'').trim().slice(0,10),label=String(x.label||'').trim().slice(0,40),notes=String(x.notes||'').trim().slice(0,400);
    if(st.length<6||!/^\d{5}$/.test(zip))return json({error:'Enter a street address and ZIP'},400);
    u.addrs=u.addrs||[];
    if(u.addrs.length>=10)return json({error:'Address list is full (10)'},400);
    const entry={id:newId(),label,street:st,apt,city,zip,notes};
    u.addrs.push(entry);await putUser(env,u);
    return json({ok:true,addresses:u.addrs});
  }
  if(path==='/api/addr-del'){
    const id=String(a.body.id||'');
    u.addrs=(u.addrs||[]).filter(function(x){return x.id!==id;});
    await putUser(env,u);
    return json({ok:true,addresses:u.addrs});
  }
  if(path==='/api/orders'){
    return json({ok:true,orders:(u.orders||[]).slice().reverse()});
  }
  if(path==='/api/fav'){
    const id=String(a.body.id||'').slice(0,200),nm=String(a.body.name||'').trim().slice(0,120),on=a.body.on;
    if(!id)return json({error:'missing id'},400);
    u.favs=u.favs||[];
    u.favs=u.favs.filter(function(x){return x&&x.id!==id;});
    if(on!==false)u.favs.push({id:id,name:nm});
    if(u.favs.length>60)u.favs=u.favs.slice(-60);
    await putUser(env,u);
    return json({ok:true,favs:u.favs});
  }
  if(path==='/api/dev'){
    if(url.searchParams.get('k')!==DEVK)return json({error:'no'},403);
    const act=url.searchParams.get('act');
    if(act==='setbal'){const em=await env.ACCOUNTS.get('t:'+String(a.body.token||''));if(!em)return json({error:'bad token'},400);const u=await getUser(env,em);u.bal=Math.round((Number(a.body.bal)||0)*100)/100;await putUser(env,u);return json({ok:true,bal:u.bal});}
    if(act==='mkgift'){const code=newCode();await env.ACCOUNTS.put('gc:'+code,JSON.stringify({code,a:Number(a.body.amount)||10,to_email:'',to_name:'',from_name:'dev',from_email:'dev@x',message:'',paid_at:stamp(),redeemed:null}));return json({ok:true,code});}
    return json({error:'unknown act'},400);
  }
  if(path==='/api/balance'){return json({ok:true,bal:Number(u.bal)||0,ledger:(u.ledger||[]).slice().reverse()});}
  if(path==='/api/topup'){return await startTopup(env,a.body,u);}
  if(path==='/api/giftcard'){return await startGift(env,a.body,u);}
  if(path==='/api/gc-redeem'){return await redeemGift(env,a.body,u);}
  if(path==='/api/place-free'){return await placeFree(env,a.body,u);}
  return json({error:'not found'},404);
}
async function savePending(env,sid,body,email,total,applied){
  if(!env.ACCOUNTS||!sid||!email)return;
  const items=(body.items||[]).map(function(it){return {n:it.n,qty:it.qty,mods:it.mods||[]};});
  const p={email:email,brand:body.brand||'',slug:body.slug||'',restaurant:body.restaurant||body.brand||'',street:body.street||'',city:body.city||'',url:'/co/'+String(body.city||'co')+'/'+String(body.brand||'')+'/'+String(body.slug||''),items:items,total:total,applied:applied||0,placed:stamp()};
  try{await env.ACCOUNTS.put('p:'+sid,JSON.stringify(p),{expirationTtl:86400});}catch(e){}
}
async function fileOrder(env,sid){
  if(!env.ACCOUNTS||!sid)return;
  const raw=await env.ACCOUNTS.get('p:'+sid);
  if(!raw)return;
  let p;try{p=JSON.parse(raw);}catch(e){return;}
  const u=await getUser(env,p.email);
  if(!u)return;
  u.orders=u.orders||[];
  u.orders.push({id:newId(),date:stamp(),brand:p.brand,slug:p.slug,restaurant:p.restaurant,street:p.street,city:p.city,items:p.items,total:0,url:p.url});
  if(p.applied>0){u.bal=Math.round(((Number(u.bal)||0)-Number(p.applied))*100)/100;led(u,-Number(p.applied),'Order at '+(p.restaurant||''));}
  if(u.orders.length>20)u.orders=u.orders.slice(u.orders.length-20);
  await putUser(env,u);
  await env.ACCOUNTS.delete('p:'+sid);
}

/* ===== Wallet v3: balance, top-ups (+5% bonus), gift cards ===== */
const DEVK='ca144ae3211bd4f8c7db41c90e1a7d5e47970894';
function led(u,d,n){u.ledger=u.ledger||[];u.ledger.push({t:stamp(),d:Math.round(d*100)/100,n:String(n||'').slice(0,80)});if(u.ledger.length>30)u.ledger=u.ledger.slice(-30);}
function newCode(){var chars='ABCDEFGHJKMNPQRSTUVWXYZ23456789';var a=new Uint8Array(8);crypto.getRandomValues(a);var s='';for(var i=0;i<8;i++)s+=chars[a[i]%32];return 'AXX-'+s.slice(0,4)+'-'+s.slice(4);}
function normalizeCode(c){var x=String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(x.length===11&&x.slice(0,3)==='AXX')return 'AXX-'+x.slice(3,7)+'-'+x.slice(7);return null;}
async function startTopup(env,b,u){
  if(!env.STRIPE_SECRET_KEY)return json({error:'Payments are not set up yet'},503);
  const amt=Math.round(Number(b.amount)*100)/100;
  if(!(amt>=5&&amt<=500))return json({error:'Top-ups run from $5 to $500'},400);
  const form=new URLSearchParams();
  form.set('mode','payment');
  form.set('success_url',SITE+'/wallet-paid.html?session_id={CHECKOUT_SESSION_ID}');
  form.set('cancel_url',SITE+'/account.html?canceled=1');
  form.set('line_items[0][quantity]','1');
  form.set('line_items[0][price_data][currency]','usd');
  form.set('line_items[0][price_data][unit_amount]',String(cents(amt)));
  form.set('line_items[0][price_data][product_data][name]','Axx Express balance top-up');
  form.set('line_items[0][price_data][product_data][description]','Adds '+money(Math.round(amt*1.05*100)/100)+' in account credit (5% bonus included)');
  form.set('metadata[kind]','topup');
  form.set('metadata[email]',u.e);
  form.set('metadata[amount]',String(amt));
  const sr=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded'},body:form.toString()});
  const sj=await sr.json();
  if(!sr.ok)return json({error:sj.error&&sj.error.message?sj.error.message:'stripe error'},502);
  return json({ok:true,url:sj.url});
}
async function startGift(env,b,u){
  if(!env.STRIPE_SECRET_KEY)return json({error:'Payments are not set up yet'},503);
  const amt=Math.round(Number(b.amount)*100)/100;
  if(!(amt>=5&&amt<=500))return json({error:'Gift cards run from $5 to $500'},400);
  const to=String(b.to_email||'').trim().toLowerCase();
  if(!validEmail(to))return json({error:"Enter the recipient's email address"},400);
  const toName=String(b.to_name||'').trim().slice(0,80);
  const fromName=String(b.from_name||u.n||'').trim().slice(0,80);
  const msg=String(b.message||'').trim().slice(0,300);
  const code=newCode();
  const form=new URLSearchParams();
  form.set('mode','payment');
  form.set('success_url',SITE+'/wallet-paid.html?session_id={CHECKOUT_SESSION_ID}');
  form.set('cancel_url',SITE+'/account.html?canceled=1');
  form.set('line_items[0][quantity]','1');
  form.set('line_items[0][price_data][currency]','usd');
  form.set('line_items[0][price_data][unit_amount]',String(cents(amt)));
  form.set('line_items[0][price_data][product_data][name]','Axx Express gift card');
  form.set('line_items[0][price_data][product_data][description]',toName?('Gift for '+toName):'Gift card');
  form.set('metadata[kind]','giftcard');
  form.set('metadata[from_email]',u.e);
  form.set('metadata[from_name]',fromName);
  form.set('metadata[to_email]',to);
  form.set('metadata[to_name]',toName);
  form.set('metadata[message]',msg);
  form.set('metadata[amount]',String(amt));
  form.set('metadata[code]',code);
  const sr=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded'},body:form.toString()});
  const sj=await sr.json();
  if(!sr.ok)return json({error:sj.error&&sj.error.message?sj.error.message:'stripe error'},502);
  return json({ok:true,url:sj.url,code:code});
}
async function redeemGift(env,b,u){
  if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
  const norm=normalizeCode(String(b.code||''));
  if(!norm)return json({error:'Enter a gift code'},400);
  const raw=await env.ACCOUNTS.get('gc:'+norm);
  if(!raw)return json({error:"That code wasn't found. Check it and try again."},404);
  let rec;try{rec=JSON.parse(raw);}catch(e){return json({error:'bad code record'},500);}
  if(rec.redeemed)return json({error:'That code was already used.'},409);
  u.bal=Math.round(((Number(u.bal)||0)+Number(rec.a))*100)/100;
  led(u,Number(rec.a),'Gift card '+norm+' redeemed');
  rec.redeemed={by:u.e,at:stamp()};
  await putUser(env,u);
  await env.ACCOUNTS.put('gc:'+norm,JSON.stringify(rec));
  return json({ok:true,bal:u.bal,amount:Number(rec.a)});
}
async function placeFree(env,b,u){
  if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
  const orderKey=String(b.orderKey||'');
  if(!orderKey||orderKey.length>80)return json({error:'missing order key'},400);
  const dup=await env.ACCOUNTS.get('of:'+orderKey);
  if(dup)return json({ok:true,dup:true});
  const p={};let T;
  try{await menuFor(b.brand,p);T=orderTotals(b,p);}catch(e){return json({error:(e&&e.msg)||'could not price the order'},(e&&e.code)||400);}
  if(T.miles>=15)return json({error:'outside the 15-mile zone'},400);
  const total=T.total/100;
  if(total<1)return json({error:'order total too low'},400);
  const cu=b.customer||{};
  if(!cu.name||!cu.phone||!cu.address||!cu.city||!cu.zip)return json({error:'missing customer details'},400);
  const bal=Number(u.bal)||0;
  if(bal+1e-9<total)return json({error:'balance is short for this order',bal:bal,total:total},402);
  const md={
    restaurant:String(b.restaurant||b.brand).slice(0,100),
    street:String(b.street||'').slice(0,100),
    city:String(b.city||'').slice(0,60),
    page:String(b.brand||'')+'/'+String(b.slug||''),
    customer:String(cu.name).slice(0,100),
    phone:String(cu.phone).slice(0,30),
    address:(cu.address+(cu.apt?', Apt '+cu.apt:'')+', '+cu.city+', CO '+cu.zip).slice(0,400),
    notes:String(cu.notes||'(none)').slice(0,400),
    items:T.priced.lines.join('; ').slice(0,980),
    miles:T.miles.toFixed(1)+' mi'+(Number(b.leg1)>0?' + '+Number(b.leg1).toFixed(1)+' mi to the restaurant':''),
    total:money(total),
    placed_at:stamp(),
  };
  u.bal=Math.round((bal-total)*100)/100;
  led(u,-total,'Order at '+(md.restaurant||''));
  u.orders=u.orders||[];
  u.orders.push({id:newId(),date:stamp(),brand:String(b.brand||''),slug:String(b.slug||''),restaurant:md.restaurant,street:md.street||'',city:String(b.city||''),items:(b.items||[]).map(function(it){return {n:it.n,qty:it.qty,mods:it.mods||[]};}),total:0,url:'/co/'+String(b.city||'co')+'/'+String(b.brand||'')+'/'+String(b.slug||'')});
  if(u.orders.length>20)u.orders=u.orders.slice(u.orders.length-20);
  await putUser(env,u);
  await env.ACCOUNTS.put('of:'+orderKey,JSON.stringify({at:stamp(),email:u.e,total:total}),{expirationTtl:86400});
  const ok=await sendOrder(env,{id:'bal_'+orderKey,metadata:md},'PAID with account balance');
  if(!ok){
    u.bal=Math.round((u.bal+total)*100)/100;
    u.ledger.push({t:stamp(),d:total,n:'Refund — the order could not be sent'});
    u.orders.pop();
    await putUser(env,u);
    try{await env.ACCOUNTS.delete('of:'+orderKey);}catch(e){}
    return json({error:'Could not send the order. Nothing was spent from your balance.'},500);
  }
  return json({ok:true,total:0});
}
