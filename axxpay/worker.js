/* worker build marker r11: DOT blips clearable by anyone after 24 hours */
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
const CORS_SITES = ['https://express.axxpoc.com', 'https://map.axxpoc.com', 'https://axxpoc.com', 'https://www.axxpoc.com', 'http://axxpoc.com', 'http://www.axxpoc.com'];
let CORSO = SITE;
const corsHeaders = () => { const h = Object.assign({}, CORS); h['Access-Control-Allow-Origin'] = CORSO; return h; };
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...corsHeaders() } });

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

function orderTotals(body, p, member) {
  const priced = priceItems(body, p);
  const base = Math.min(Math.max(Number(body.base) || 3.99, 0), 60);
  const leg1 = Math.min(Math.max(Number(body.leg1) || 0, 0), 30);
  const miles = Math.min(Math.max(Number(body.miles) || 0, 0), 15);
  const baseFee = member ? Math.floor(base * 50) / 100 : base;
  const fee = Math.round((baseFee + 1.00 * miles) * 100) / 100;
  const tax = priced.sub > 0 ? Math.round(priced.sub * 0.082 * 100) / 100 : 0;
  const svc = priced.sub > 0 ? Math.round(priced.sub * (member ? 0.08 : 0.10) * 100) / 100 : 0;
  const small = priced.sub > 0 && priced.sub < 15 ? 5.00 : 0;
  const total = Math.round((priced.sub + tax + fee + svc + small) * 100);
  return { priced, base, leg1, miles, fee, tax, svc, small, total, member: !!member };
}

const SHOPCATALOG={'100-sheets-christmas-tissue-paper-wrapping-paper':{n:"100 Sheets Christmas Tissue Paper & Wrapping Paper",c:2999},'shark-onesie-wearable-blanket-ultra-soft-hooded-flannel':{n:"Shark Onesie Wearable Blanket \u2013 Ultra-Soft Hooded Flannel",c:5999},'needoh-teenie-cool-cats-3-pack-1':{n:"NeeDoh Teenie Cool Cats 3-Pack",c:5409},'5a-frontier-mens-winter-tactical-pant':{n:"5A Frontier\u2122 Men's Winter Tactical Pant",c:9999},'needoh-nice-ice-baby-4-pack-1':{n:"NeeDoh Nice Ice Baby 4-Pack",c:5209},'needoh-color-change-4-pack-1':{n:"NeeDoh Color Change 4-Pack",c:5059},'womens-gothic-asymmetric-hem-skirt':{n:"Women's Gothic Asymmetric Hem Skirt",c:3499},'needoh-nice-ice-mini-1':{n:"NeeDoh Nice Ice Mini",c:4749},'needoh-sensory-sampler-1':{n:"NeeDoh Sensory Sampler",c:2109},'peakline-peakvac-wand-wired-handheld-car-vacuum-cleaner-silver':{n:"Peakline PeakVac Wand | Wired Handheld Car Vacuum Cleaner, Silver",c:4999},'5a-apparel-mens-executive-long-sleeve-button-down-shirt':{n:"5A Apparel\u2122 Men's Executive Long-Sleeve Button-Down Shirt",c:4999},'wooden-playhouse-for-kids-outdoor-garden-with-working-door-blue':{n:"Wooden Playhouse For Kids Outdoor Garden With Working Door, Blue",c:49999},'needoh-good-vibes-only-1':{n:"NeeDoh Good Vibes Only",c:4459},'needoh-color-change-fidget-ball-1':{n:"NeeDoh Color Change Fidget Ball",c:3439},'wooden-peg-board-beads-game':{n:"Wooden Peg Board Beads Game",c:1999},'5a-vanguard-mens-tactical-pant':{n:"5A Vanguard\u2122 Men's Tactical Pant",c:7999},'needoh-cloud-pleaser-1':{n:"NeeDoh Cloud Pleaser",c:7309},'needoh-mello-mallow-1':{n:"NeeDoh Mello Mallow",c:5139},'needoh-stack-pack-1':{n:"NeeDoh Stack Pack",c:2109},'kids-bounce-house-inflatable-slide-with-splash-pool-water-cannon-climbing-wall':{n:"Kids Bounce House Inflatable Slide with Splash Pool, Water Cannon, Climbing Wall",c:34999},'christmas-decorative-stockings':{n:"Christmas Decorative Stockings",c:1699},'vintage-black-gold-elk-snowflake-christmas-tree-wrapping-paper':{n:"Vintage Black Gold Elk Snowflake Christmas Tree Wrapping Paper",c:1199},'jmexsuss-66ft-200-led-christmas-lights-outdoor-indoor-christmas-tree-lights':{n:"JMEXSUSS 66Ft 200 LED Christmas Lights Outdoor Indoor Christmas Tree Lights",c:8999},'needoh-nice-sicle-1':{n:"NeeDoh Nice-Sicle",c:5279},'needoh-jelly-squish-1':{n:"NeeDoh Jelly Squish",c:4729},'needoh-nice-ice-baby-single-1':{n:"NeeDoh Nice Ice Baby (Single)",c:2399},'pink-wooden-toddler-play-kitchen-with-sink-accessories-safe-gift-for-kids-3':{n:"Pink Wooden Toddler Play Kitchen With Sink & Accessories, Safe Gift For Kids 3+",c:14999},'needoh-gumdrop-1':{n:"NeeDoh Gumdrop",c:4059},'vintage-christmas-kraft-wrapping-paper-christmas-gift-wrapping-paper':{n:"Vintage Christmas Kraft Wrapping Paper Christmas Gift Wrapping Paper",c:1299},'gray-wooden-toddler-play-kitchen-with-sink-accessories-safe-gift-for-kids-3':{n:"Gray Wooden Toddler Play Kitchen With Sink & Accessories, Safe Gift For Kids 3+",c:14999},'needoh-nice-cream-cone-1':{n:"NeeDoh Nice Cream Cone",c:5809},'150-pcs-building-blocks-set-with-wheels-learning-toddler-blocks-for-3-year-old':{n:"150 PCS Building Blocks Set With Wheels, Learning Toddler Blocks For 3+ Year old",c:5999},'christmas-kraft-paper-vintage-gift-wrapping-paper':{n:"Christmas Kraft Paper Vintage Gift Wrapping Paper",c:1099},'5a-vanguard-tactical-boot-socks-unisex':{n:"5A Vanguard\u2122 Tactical Boot Socks | Unisex",c:1999},'baby-rocking-horse-lion-with-sound-plush-stuffed-rocking-for-18-36-months':{n:"Baby Rocking Horse Lion with Sound, Plush Stuffed Rocking for 18-36 Months",c:11499},'needoh-squishmas-knittens-1':{n:"NeeDoh Squishmas Knittens",c:6769},'needoh-fuzz-ball-flower-power-1':{n:"NeeDoh Fuzz Ball Flower Power",c:5399},'needoh-super-fuzz-ball-1':{n:"NeeDoh Super Fuzz Ball",c:8779},'needoh-squishmas-countdown-advent-calendar-1':{n:"NeeDoh Squishmas Countdown Advent Calendar",c:31109},'outdoor-wooden-kids-playhouse-w-picnic-table-benches-for-kids-ages-3-8':{n:"Outdoor Wooden Kids Playhouse w/ Picnic Table & Benches, for Kids Ages 3-8",c:44999},'needoh-stack-pack-variety-1':{n:"NeeDoh Stack Pack Variety",c:2109},'kids-rocking-horse':{n:"Kids Rocking Horse",c:13999},'5a-apparel-mens-slim-straight-casual-jeans':{n:"5A Apparel\u2122 Men's Slim Straight Casual Jeans",c:3999},'5a-vanguard-tactical-duty-polo':{n:"5A Vanguard\u2122 Tactical Duty Polo",c:6999},'14-foot-fenced-trampoline-with-ladder-and-rust-proof-coating':{n:"14 Foot Fenced Trampoline With Ladder And Rust Proof Coating",c:74999},'needoh-teenie-fuzz-ball-3-pack-1':{n:"NeeDoh Teenie Fuzz Ball 3-Pack",c:5539},'needoh-nice-cube-swirl-1':{n:"NeeDoh Nice Cube Swirl",c:4739},'peakline-peakvac-wand-cordless-rechargeable-handheld-vacuum-silver':{n:"Peakline PeakVac Wand | Cordless Rechargeable Handheld Vacuum, Silver",c:6999},'needoh-fuzz-ball-1':{n:"NeeDoh Fuzz Ball",c:5279},'train-table-84-pieces-wooden-kids-activity-table-with-collapsible-storage-bin':{n:"Train Table 84 Pieces Wooden Kids Activity Table With Collapsible Storage Bin",c:12999},'needoh-nice-cube-glow-1':{n:"NeeDoh Nice Cube Glow",c:4739},'needoh-color-change-1':{n:"NeeDoh Color Change",c:4559},'needoh-donut-1':{n:"NeeDoh Donut",c:8119},'prime-guard-power-blast-windshield-washer-fluid-solvent-1-gallon':{n:"Prime Guard Power Blast Windshield Washer Fluid & Solvent | 1 Gallon",c:499},'go-fast-tango-energy-drink-16-fl-oz-can':{n:"GO FAST!\u00ae Tango Energy Drink \u2013 16 fl oz Can",c:349},'wooden-dinosaur-rocking-horse-child-ride-on-toy-for-18-36-months':{n:"Wooden Dinosaur Rocking Horse, Child Ride-On Toy, For 18-36 Months",c:12499},'needoh-groovy-fruit-1':{n:"NeeDoh Groovy Fruit",c:5409},'needoh-groovy-glob-dream-drop-1':{n:"NeeDoh Groovy Glob Dream Drop",c:4269},'needoh-teenie-cool-cats-4-pack-1':{n:"NeeDoh Teenie Cool Cats 4-Pack",c:6479},'portable-cornhole-board-with-foldable-legs-and-side-handle':{n:"Portable Cornhole Board With Foldable Legs And Side Handle",c:10999},'68-piece-emergency-tire-repair-kit-cars-trucks-motorcycles':{n:"Peakline PeakPlug | 68-Piece Emergency Tire Repair Kit",c:1699},'needoh-nice-cube-1':{n:"NeeDoh Nice Cube",c:4129},'5a-vanguard-duty-boot':{n:"5A Vanguard\u2122 Duty Boot",c:11999},'christmas-rope-lights1000led-328ft-outdoor-decorative-string-strobe':{n:"Christmas Rope Lights,1000LED 328Ft Outdoor Decorative String Strobe",c:5999}};

/* ===== CJ Dropshipping fulfillment (Dec 21 2026) ===== */
const CJSKU={
'christmas-rope-lights1000led-328ft-outdoor-decorative-string-strobe':{sku:'CJSN3596852',cost:25.23},
'christmas-decorative-stockings':{sku:'CJYS2087345',cost:2.07},
'vintage-black-gold-elk-snowflake-christmas-tree-wrapping-paper':{sku:'CJYD2221064',cost:0.51},
'vintage-christmas-kraft-wrapping-paper-christmas-gift-wrapping-paper':{sku:'CJJT1351970',cost:0.27},
'christmas-kraft-paper-vintage-gift-wrapping-paper':{sku:'CJYD2428400',cost:0.20},
'outdoor-wooden-kids-playhouse-w-picnic-table-benches-for-kids-ages-3-8':{sku:'CJYZ2792680',cost:316.36},
'pink-wooden-toddler-play-kitchen-with-sink-accessories-safe-gift-for-kids-3':{sku:'CJCF3723354',cost:78.94},
'gray-wooden-toddler-play-kitchen-with-sink-accessories-safe-gift-for-kids-3':{sku:'CJCF3727440',cost:78.94},
'kids-rocking-horse':{sku:'CJYZ3673620',cost:132.74},
'150-pcs-building-blocks-set-with-wheels-learning-toddler-blocks-for-3-year-old':{sku:'CJYZ2790222',cost:35.17},
'kids-bounce-house-inflatable-slide-with-splash-pool-water-cannon-climbing-wall':{sku:'CJYZ2673046',cost:265.46},
'14-foot-fenced-trampoline-with-ladder-and-rust-proof-coating':{sku:'CJYZ2377923',cost:430.06},
'wooden-dinosaur-rocking-horse-child-ride-on-toy-for-18-36-months':{sku:'CJYZ3801335',cost:61.06},
'baby-rocking-horse-lion-with-sound-plush-stuffed-rocking-for-18-36-months':{sku:'CJFU2719763',cost:80.31},
'wooden-peg-board-beads-game':{sku:'CJYZ2313947',cost:10.00},
'portable-cornhole-board-with-foldable-legs-and-side-handle':{sku:'CJYZ2403316',cost:62.99},
'shark-onesie-wearable-blanket-ultra-soft-hooded-flannel':{sku:'CJFZ1868250',cost:19.98},
'68-piece-emergency-tire-repair-kit-cars-trucks-motorcycles':{sku:'CJYD3173451',cost:6.25}
};
async function cjToken(env){
  if(!env.ACCOUNTS||!env.CJ_API_KEY)return null;
  try{const raw=await env.ACCOUNTS.get('cjtok');if(raw){const j=JSON.parse(raw);if(j&&j.exp>Date.now()+60000)return j.tok;}}catch(e){}
  let j=null;
  try{const r=await fetch('https://developers.cjdropshipping.com/api2.0/v1/authentication/getAccessToken',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({apiKey:env.CJ_API_KEY})});j=await r.json();}catch(e){return null;}
  const tok=j&&j.data&&j.data.accessToken;
  if(!tok)return null;
  try{await env.ACCOUNTS.put('cjtok',JSON.stringify({tok:tok,exp:Date.now()+82800000}),{expirationTtl:90000});}catch(e){}
  return tok;
}
async function cjApi(env,path,body,method){
  const tok=await cjToken(env);
  if(!tok)return null;
  const o={method:method||'GET',headers:{'CJ-Access-Token':tok,'Content-Type':'application/json'}};
  if(body)o.body=JSON.stringify(body);
  let j=null;
  try{const r=await fetch('https://developers.cjdropshipping.com/api2.0'+path,o);j=await r.json();}catch(e){return null;}
  return j;
}
function cjPickLogistic(fr){
  try{
    let opts=[];
    const d=fr&&fr.data;
    if(Array.isArray(d))opts=d;
    else if(d&&Array.isArray(d.list))opts=d.list;
    else if(d&&Array.isArray(d.freightCalcRspList))opts=d.freightCalcRspList;
    else if(d)for(const k of Object.keys(d)){if(Array.isArray(d[k])&&d[k].length&&d[k][0]&&(d[k][0].logisticName||d[k][0].logisticNameEn)){opts=d[k];break;}}
    let best=null;
    for(const o of opts){
      const nm=o.logisticName||o.logisticNameEn||'';
      if(!nm)continue;
      const c=Number(o.freight!=null?o.freight:(o.totalAmount!=null?o.totalAmount:(o.postageAmount!=null?o.postageAmount:Infinity)));
      if(!best||c<best.c)best={c:c,nm:nm};
    }
    return best?best.nm:'';
  }catch(e){return '';}
}
async function cjFulfill(env,s,zc){
  if(!env.CJ_API_KEY)return;
  const items=[];
  for(const it of (zc.items||[])){const m=CJSKU[it.id];if(m)items.push({sku:m.sku,qty:Math.max(1,Math.round(Number(it.qty||1)))});}
  if(!items.length)return;
  const shp=(s.shipping_details&&s.shipping_details.address)||(s.customer_details&&s.customer_details.address);
  const nm=(s.shipping_details&&s.shipping_details.name)||(s.customer_details&&s.customer_details.name)||'';
  if(!shp||!nm){try{await env.ACCOUNTS.put('cjfail:'+s.id,'no shipping address on checkout session',{expirationTtl:604800});}catch(e){}return;}
  const prods=items.map(function(x){return{sku:x.sku,quantity:x.qty};});
  const fr=await cjApi(env,'/v1/logistic/freightCalculate',{startCountryCode:'CN',endCountryCode:'US',products:prods},'POST');
  const ln=cjPickLogistic(fr);
  if(!ln){try{await env.ACCOUNTS.put('cjfail:'+s.id,JSON.stringify({step:'freight',msg:(fr&&fr.message)||'no logistics option',ts:Date.now()}),{expirationTtl:604800});}catch(e){}return;}
  const onum='ZV'+String(s.id).replace(/[^A-Za-z0-9]/g,'').slice(-18);
  const body={orderNumber:onum,fromCountryCode:'CN',shippingCountryCode:'US',shippingCountry:'United States',
    shippingCustomerName:String(nm).slice(0,50),shippingAddress:shp.line1||'',shippingAddress2:shp.line2||'',
    shippingCity:shp.city||'',shippingProvince:shp.state||'',shippingZip:shp.postal_code||'',
    shippingPhone:(s.customer_details&&s.customer_details.phone)||'',payType:2,logisticName:ln,platform:'Api',products:prods};
  const r=await cjApi(env,'/v1/shopping/order/createOrderV2',body,'POST');
  if(r&&(r.code===200||r.success===true)){
    try{await env.ACCOUNTS.put('cjorder:'+s.id,JSON.stringify({orderId:(r.data&&r.data.orderId)||'',onum:onum,postage:(r.data&&r.data.postageAmount)||'',actual:(r.data&&r.data.actualPayment)||'',ts:Date.now()}),{expirationTtl:7776000});}catch(e){}
  }else{
    try{await env.ACCOUNTS.put('cjfail:'+s.id,JSON.stringify({step:'create',code:r&&r.code,msg:r&&r.message,onum:onum,ts:Date.now()}),{expirationTtl:604800});}catch(e){}
  }
}
async function cjStock(env){
  const out={};
  for(const sl of Object.keys(CJSKU)){
    let st=null,cost=CJSKU[sl].cost;
    try{
      const j=await cjApi(env,'/v1/product/query?productSku='+encodeURIComponent(CJSKU[sl].sku),null,'GET');
      const d=j&&j.data;
      if(d&&d.pid){
        if(d.sellPrice!=null)cost=Number(d.sellPrice);
        const s=await cjApi(env,'/v1/product/stock/getInventoryByPid?pid='+d.pid,null,'GET');
        const sd=s&&s.data;
        if(sd){
          const invs=sd.inventories||[];
          let us=invs.filter(function(x){return x.countryCode==='US';}).reduce(function(a,x){return a+Number(x.totalInventoryNum||0);},0);
          if(!us)us=invs.reduce(function(a,x){return a+Number(x.totalInventoryNum||0);},0);
          st=us||null;
        }
      }
    }catch(e){}
    out[sl]={stock:st,cost:cost};
  }
  return out;
}

async function shopCheckout(request, env) {
  const key = env.STRIPE_SECRET_KEY || '';
  if (!key) return json({ error: 'Payments are not set up yet' }, 503);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  const list = Array.isArray(body.items) ? body.items : [];
  if (!list.length) return json({ error: 'cart is empty' }, 400);
  if (list.length > 20) return json({ error: 'too many items' }, 400);
  const form = new URLSearchParams();
  form.set('mode', 'payment');
  const zv = body.source === 'zavo';
  form.set('success_url', zv ? 'https://axxpoc.com/zavo/?paid={CHECKOUT_SESSION_ID}' : 'https://axxpoc.com/shop.html?paid=1');
  form.set('cancel_url', zv ? 'https://axxpoc.com/zavo/' : 'https://axxpoc.com/shop.html');
  form.set('billing_address_collection', 'auto');
  let i = 0, total = 0;
  const zcartItems = [];
  for (const it of list) {
    const pid = String(it.id || '');
    let p = SHOPCATALOG[pid] || null;
    if (!p && pid.indexOf('zl-') === 0) {
      const zl = await zavoListing(env, pid.slice(3));
      if (zl && zl.active) p = { n: zl.title, c: zl.c, e: zl.e };
    }
    if (!p) return json({ error: 'unknown item' }, 400);
    zcartItems.push({ id: pid, qty: qty, n: p.n, c: p.c, e: p.e || '' });
    const qty = Math.floor(Number(it.qty));
    if (!(qty >= 1 && qty <= 50)) return json({ error: 'bad quantity' }, 400);
    form.set('line_items[' + i + '][quantity]', String(qty));
    form.set('line_items[' + i + '][price_data][currency]', 'usd');
    form.set('line_items[' + i + '][price_data][unit_amount]', String(p.c));
    form.set('line_items[' + i + '][price_data][product_data][name]', p.n.slice(0, 120));
    total += p.c * qty; i++;
  }
  if (total < 50) return json({ error: 'minimum order is $0.50' }, 400);
  let zvUser = null, zvBal = 0;
  if (zv && body.acct && env.ACCOUNTS) {
    const zem = await env.ACCOUNTS.get('t:' + String(body.acct));
    if (zem) { zvUser = await getUser(env, zem); if (zvUser) zvBal = Math.max(0, Math.min(Number(body.useBal) > 0 ? Number(body.useBal) : (Number(zvUser.bal) || 0), Number(zvUser.bal) || 0, total / 100)); }
  }
  if (zv && zvBal > 0 && Math.round(zvBal * 100) >= total) {
    const okey = String(body.orderKey || '').slice(0, 80);
    if (okey && env.ACCOUNTS && await env.ACCOUNTS.get('zof:' + okey)) return json({ ok: true, free: true, dup: 1 });
    if (okey && env.ACCOUNTS) await env.ACCOUNTS.put('zof:' + okey, '1', { expirationTtl: 2592000 });
    await zavoCompleteOrder(env, zcartItems, zvUser ? zvUser.e : String((body.contact || {}).email || '').toLowerCase(), total, total);
    return json({ ok: true, free: true, total: 0 });
  }
  if (zv) {
    if (body.contact && body.contact.email) form.set('customer_email', String(body.contact.email).trim().toLowerCase());
    form.set('shipping_address_collection[allowed_countries][0]', 'US');
    form.set('metadata[kind]', 'zavo');
    form.set('setup_future_usage', 'card');
    for (const k of Array.from(form.keys())) if (k.indexOf('line_items[') === 0) form.delete(k);
    let disc = Math.round(zvBal * 100);
    let charge = total - disc;
    if (charge < 50 && total >= 50) { disc = total - 50; charge = 50; }
    form.set('line_items[0][quantity]', '1');
    form.set('line_items[0][price_data][currency]', 'usd');
    form.set('line_items[0][price_data][unit_amount]', String(charge));
    form.set('line_items[0][price_data][product_data][name]', 'ZAVO order');
    form.set('line_items[0][price_data][product_data][description]', zcartItems.map(function (x) { return x.qty + 'x ' + x.n; }).join('; ').slice(0, 400));
    zvBal = disc / 100;
  }
  let sr = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
  let sj = await sr.json();
  if (!sr.ok) return json({ error: sj.error && sj.error.message ? sj.error.message : 'stripe error' }, 502);
  if (zv && env.ACCOUNTS) {
    try { await zavoCartPut(env, sj.id, { items: zcartItems, total: total, bal: Math.round(zvBal * 100), email: zvUser ? zvUser.e : String((body.contact || {}).email || '').toLowerCase(), ts: Date.now() }); } catch (e) {}
  }
  return json({ ok: true, url: sj.url, total: zv ? Math.round((total - Math.round(zvBal * 100))) / 100 : undefined });
}
async function invoiceLink(request, env) {
  const key = env.STRIPE_SECRET_KEY || '';
  if (!key) return json({ error: 'Payments are not set up yet' }, 503);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  const want = String(env.INVOICE_KEY || 'axx-invoice-2026');
  if (String(body.key || '') !== want) return json({ error: 'wrong staff key' }, 401);
  const amt = Math.round(Number(body.amount) * 100);
  if (!(amt >= 100 && amt <= 1000000)) return json({ error: 'amount must be $1 to $10,000' }, 400);
  const desc = String(body.desc || '').trim().slice(0, 200);
  if (!desc) return json({ error: 'description required' }, 400);
  const to = String(body.to || '').trim().toLowerCase();
  const ref = String(body.ref || '').trim().slice(0, 100);
  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('success_url', 'https://axxpoc.com/paid.html');
  form.set('cancel_url', 'https://axxpoc.com/');
  if (to && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) form.set('customer_email', to);
  form.set('billing_address_collection', 'auto');
  form.set('line_items[0][quantity]', '1');
  form.set('line_items[0][price_data][currency]', 'usd');
  form.set('line_items[0][price_data][unit_amount]', String(amt));
  form.set('line_items[0][price_data][product_data][name]', 'AxxPOC invoice');
  form.set('line_items[0][price_data][product_data][description]', desc);
  form.set('metadata[kind]', 'invoice');
  form.set('metadata[desc]', desc);
  if (ref) form.set('metadata[ref]', ref);
  let sr = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
  let sj = await sr.json();
  if (!sr.ok) return json({ error: sj.error && sj.error.message ? sj.error.message : 'stripe error' }, 502);
  return json({ ok: true, url: sj.url });
}

async function createSession(request, env, url) {
  const key = env.STRIPE_SECRET_KEY || '';
  if (!key) return json({ error: 'Stripe key not set yet' }, 503);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  const p = {};
  await menuFor(body.brand, p);
  const cu = body.customer || {};
  let acctEmail = null, acctUser = null;
  if (body.acct && env.ACCOUNTS) {
    const em = await env.ACCOUNTS.get('t:' + String(body.acct));
    if (em) { acctEmail = em; acctUser = await getUser(env, em); }
  }
  const T = orderTotals(body, p, plusActive(acctUser));
  const priced = T.priced, base = T.base, leg1 = T.leg1, miles = T.miles, fee = T.fee, tax = T.tax, svc = T.svc, small = T.small;
  const total = T.total;
  if (miles >= 15) return json({ error: 'outside the 15-mile zone' }, 400);
  if (total < 100) return json({ error: 'order total too low' }, 400);
  if (!cu.name || !cu.phone || !cu.address || !cu.city || !cu.zip)
    return json({ error: 'missing customer details' }, 400);
  let refdisc = 0;
  let applied = 0;
  if (acctUser && Number(body.useBal) > 0) {
    applied = Math.min(Number(body.useBal) || 0, Number(acctUser.bal) || 0, (total - Math.round(refdisc * 100) - 50) / 100);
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
  if (plusActive(acctUser)) md.plus = 'Express+ member: half-off delivery fee, 8% service fee';
  let remC = Math.round((applied + refdisc) * 100);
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

async function mailDispatch(env, fields) {
  const subject = fields._subject || 'Axx Express';
  let fk = '';
  try { fk = String((await env.ACCOUNTS.get('cfg:mailkey')) || ''); } catch (e) {}
  if (fk) {
    try {
      const parts = [];
      for (const k in fields) { if (k.indexOf('_') !== 0 && fields[k]) parts.push(k + ': ' + String(fields[k])); }
      const em = { from: 'Axx Express <onboarding@resend.dev>', to: [DISPATCH_INBOX], subject: subject, text: parts.join('\n') };
      if (fields._reply_to) em.reply_to = fields._reply_to;
      const rr = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + fk }, body: JSON.stringify(em) });
      if (rr.ok) return true;
    } catch (e) {}
  }
  try {
    const fs2 = Object.assign({}, fields);
    delete fs2._subject;
    fs2._subject = subject;
    const wr = await fetch('https://formsubmit.co/ajax/' + DISPATCH_INBOX, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(fs2) });
    const wj = await wr.json().catch(() => ({}));
    return wr.ok && (wj.success === 'true' || wj.success === true);
  } catch (e) { return false; }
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
    'Membership': md.plus || '(none)',
    'Placed at': md.placed_at || stamp(),
  };
  const fs = Object.assign({ '_subject': 'Axx Express order — ' + (md.restaurant || ''), '_template': 'table', '_captcha': 'false' }, fields);
  return await mailDispatch(env, fs);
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
  if (md.kind === 'zavo') return await confirmZavo(env, s, out);
  if (md.kind === 'topup') return await confirmTopup(env, s, out);
  if (md.kind === 'giftcard') return await confirmGift(env, s, out);
  if (md.kind === 'plus') return await confirmPlus(env, s, out);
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
  const fs = Object.assign({ '_subject': 'Axx Express gift card purchased — ' + money(amount) + ' for ' + (md.to_email || '?'), '_template': 'table', '_captcha': 'false' }, fields);
  let emailed = false;
  try { emailed = (await mailDispatch(env, fs)) ? true : false; } catch (e) {}
  return json({ ...out, code: md.code, emailed: emailed ? 'yes' : 'pending' });
}

async function confirmPlus(env, s, out) {
  if (!env.ACCOUNTS || !env.STRIPE_SECRET_KEY) return json({ ...out, error: 'storage not ready' }, 503);
  const md = s.metadata || {};
  if (!s.subscription) return json({ ...out, error: 'no subscription on session' }, 400);
  const u = await getUser(env, md.email || '');
  if (!u) return json({ ...out, error: 'account not found' }, 400);
  if (!u.plusSince) u.plusSince = stamp();
  u.plus = 1; u.plusSub = s.subscription; u.plusCancel = 0;
  let until = '';
  try {
    const su = await fetch('https://api.stripe.com/v1/subscriptions/' + encodeURIComponent(s.subscription), { headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY } }).then(r => r.json());
    if (su && su.current_period_end) { u.plusUntil = su.current_period_end; until = new Date(su.current_period_end * 1000).toISOString(); }
  } catch (e) {}
  await putUser(env, u);
  return json({ ...out, plus: 1, since: u.plusSince, until: until });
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
  try { await v4credits(env, s); } catch (e) {}
  try { await fileOrder(env, s.id); } catch (e) {}
  if (ok && pi) await fetch('https://api.stripe.com/v1/payment_intents/' + encodeURIComponent(pi), {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'metadata[order_emailed]=1',
  });
  return json({ ...out, emailed: ok ? 'yes' : 'failed' });
}
/* ===== ZAVO marketplace: seller accounts, listings, reviews, payouts ===== */
const ZAVO_SITE='https://axxpoc.com/zavo/';
const ZAVO_FEE=0.05, ZAVO_MONTHLY=999, ZAVO_MIN_CASHOUT=1000;
const ZAVO_CATS=['holiday','apparel','toys-kids','tactical-workwear','auto-tools','home-outdoor'];
function zslug(s){return String(s||'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);}
async function zavoSeller(env,email){if(!env.ACCOUNTS||!email)return null;const raw=await env.ACCOUNTS.get('zavos:'+email);return raw?JSON.parse(raw):null;}
async function zavoPutSeller(env,s){await env.ACCOUNTS.put('zavos:'+s.e,JSON.stringify(s));}
async function zavoListing(env,id){if(!env.ACCOUNTS||!id)return null;const raw=await env.ACCOUNTS.get('zli:'+id);return raw?JSON.parse(raw):null;}
async function zavoAuthTok(env,request){if(!env.ACCOUNTS)return null;const h=request.headers.get('Authorization')||'';const tok=String(h.replace(/^Bearer\s+/i,'')).trim();if(!tok)return null;const em=await env.ACCOUNTS.get('zavt:'+tok);if(!em)return null;const s=await zavoSeller(env,em);return s&&s.e===em?s:null;}
function zavoFeesDue(s){const months=Math.max(0,Math.floor((Date.now()-Number(s.joined||Date.now()))/2629800000));return Math.max(0,months*ZAVO_MONTHLY-Number(s.feePaid||0));}
function zavoEarned(s){let g=0;(s.sales||[]).forEach(function(x){g+=Number(x.net||0);});return g;}
function zavoAvailable(s){return Math.max(0,zavoEarned(s)-zavoFeesDue(s)-Number(s.pending||0));}
async function zavoCreditSeller(env,e,it){if(!env.ACCOUNTS||!e)return;const s=await zavoSeller(env,e);if(!s)return;s.sales=s.sales||[];s.sales.push({ts:stamp(),id:it.id,t:String(it.title||'').slice(0,80),qty:it.qty||1,gross:it.gross||0,net:it.net||0,sid:it.sid||''});if(s.sales.length>200)s.sales=s.sales.slice(-200);await zavoPutSeller(env,s);}
async function zavoCompleteOrder(env,items,email,totalC,balC){
  for(const it of (items||[])){const gross=Math.round(Number(it.c||0))*Math.max(1,Math.round(Number(it.qty||1)));await zavoCreditSeller(env,it.e,{id:it.id,title:it.n,qty:it.qty,gross:gross,net:Math.round(gross*(1-ZAVO_FEE))});}
  const em=String(email||'').toLowerCase();
  if(em&&/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){const u=await getUser(env,em);if(u){u.orders=u.orders||[];u.orders.push({id:newId(),date:stamp(),brand:'ZAVO',items:(items||[]).map(function(x){return{qty:x.qty||1,n:String(x.n||'').slice(0,120)};}),total:Math.round(Number(totalC||0))/100,url:ZAVO_SITE});if(u.orders.length>20)u.orders=u.orders.slice(-20);if(balC>0){u.bal=Math.round(((Number(u.bal)||0)-balC/100)*100)/100;led(u,-(balC/100),'ZAVO order');}await putUser(env,u);}}
}
async function zavoCartPut(env,sid,cart){await env.ACCOUNTS.put('zcart:'+sid,JSON.stringify(cart),{expirationTtl:2592000});}
async function zavoCartGet(env,sid){if(!env.ACCOUNTS)return null;const raw=await env.ACCOUNTS.get('zcart:'+sid);return raw?JSON.parse(raw):null;}
async function confirmZavo(env,s,out){
  if(!env.ACCOUNTS)return json(out);
  if(await env.ACCOUNTS.get('zpaid:'+s.id))return json(Object.assign({},out,{already:1}));
  const zc=await zavoCartGet(env,s.id);
  if(!zc)return json(Object.assign({},out,{nocart:1}));
  if(s.payment_status!=='paid')return json(Object.assign({},out,{paid:false}));
  await zavoCompleteOrder(env,zc.items,zc.email,zc.total,zc.bal||0);
  try{await cjFulfill(env,s,zc);}catch(cje){try{await env.ACCOUNTS.put('cjfail:'+s.id,String(cje&&cje.message||cje),{expirationTtl:604800});}catch(cje2){}}
  await env.ACCOUNTS.put('zpaid:'+s.id,'1',{expirationTtl:2592000});
  return json(Object.assign({},out,{ok:1}));
}
async function zavoReviews(env,kind,slug){if(!env.ACCOUNTS)return[];const raw=await env.ACCOUNTS.get('zrev:'+kind+':'+slug);return raw?JSON.parse(raw):[];}
function zavoRate(list){if(!list||!list.length)return{r:0,n:0};let t=0;for(const x of list)t+=Number(x.r||0);return{r:Math.round((t/list.length)*10)/10,n:list.length};}
function zavoProduct(li,origin){return{slug:'zl-'+li.id,name:li.title,price:Math.round(Number(li.c))/100,cat:li.cat||'home-outdoor',desc:li.desc||'',img:li.img?origin+'/api/zavo/img/'+li.img:(li.url||''),brand:'',seller:li.sl||'',offers:[{s:li.sl||'',price:Math.round(Number(li.c))/100}],zl:1};}
async function zavoIndex(env){if(!env.ACCOUNTS)return[];let ids=[];try{ids=JSON.parse(await env.ACCOUNTS.get('zlistings')||'[]')||[];}catch(e){ids=[];}const out=[];for(const id of ids.slice(-300)){const li=await zavoListing(env,id);if(li&&li.active)out.push(li);}return out;}
async function zavoApi(request,env,url){
  const path=url.pathname.slice('/api/zavo'.length)||'/';
  let b={};if(request.method==='POST'){try{b=await request.json();}catch(e){b={};}}
  if(path==='/signup'&&request.method==='POST'){
    if(!env.ACCOUNTS)return json({error:'storage not ready'},503);
    const store=String(b.store||'').trim().slice(0,40),email=String(b.email||'').trim().toLowerCase(),pw=String(b.password||'');
    if(store.length<2)return json({error:'Store name is required'},400);
    if(!validEmail(email))return json({error:'Enter a valid email address'},400);
    if(pw.length<6)return json({error:'Password must be at least 6 characters'},400);
    if(await zavoSeller(env,email))return json({error:'That email already has a seller account. Sign in instead.'},409);
    const salt=bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash=await hashPassword(pw,salt);
    const tok=newToken();
    let slugs={};try{slugs=JSON.parse(await env.ACCOUNTS.get('zavoslugs')||'{}')||{};}catch(e){slugs={};}
    let slug=zslug(store)||'seller';const base=slug;let n=1;
    while(slugs[slug]&&slugs[slug]!==email){n++;slug=(base+'-'+n).slice(0,40);}
    slugs[slug]=email;
    const rec={e:email,store:store,slug:slug,hash:hash,salt:salt,joined:Date.now(),sales:[],payouts:[],feePaid:0,pending:0,page:{blurb:'',phone:'',website:'',hours:''},tokens:{}};
    rec.tokens[tok]=new Date().toISOString();
    await env.ACCOUNTS.put('zavoslugs',JSON.stringify(slugs));
    await zavoPutSeller(env,rec);
    await env.ACCOUNTS.put('zavt:'+tok,email,{expirationTtl:7776000});
    return json({ok:true,token:tok,store:store,slug:slug});
  }
  if(path==='/login'&&request.method==='POST'){
    const email=String(b.email||'').trim().toLowerCase(),pw=String(b.password||'');
    const s=await zavoSeller(env,email);
    if(!s)return json({error:'No seller account with that email yet. Create one first.'},404);
    const hash=await hashPassword(pw,s.salt);
    if(hash!==s.hash)return json({error:'Wrong password. Try again.'},401);
    const tok=newToken();s.tokens=s.tokens||{};s.tokens[tok]=new Date().toISOString();
    await zavoPutSeller(env,s);
    await env.ACCOUNTS.put('zavt:'+tok,email,{expirationTtl:7776000});
    return json({ok:true,token:tok,store:s.store,slug:s.slug});
  }
  if(path==='/me'&&request.method==='GET'){
    const s=await zavoAuthTok(env,request);
    if(!s)return json({error:'not signed in'},401);
    const mine=(await zavoIndex(env)).filter(function(x){return x.e===s.e;});
    const fees=zavoFeesDue(s);let gross=0,net=0;(s.sales||[]).forEach(function(x){gross+=Number(x.gross||0);net+=Number(x.net||0);});
    return json({ok:true,store:s.store,slug:s.slug,page:s.page||{},listings:mine,payouts:(s.payouts||[]).slice().reverse(),joined:s.joined,
      earnings:{gross:gross/100,net:net/100,fee5:(gross-net)/100,monthly:fees/100,available:zavoAvailable(s)/100,held:(s.pending||0)/100},connect:!!s.connect});
  }
  if(path==='/listing'&&request.method==='POST'){
    const s=await zavoAuthTok(env,request);
    if(!s)return json({error:'not signed in'},401);
    const title=String(b.title||'').trim().slice(0,100);
    const priceC=Math.round(Number(b.price)*100);
    const desc=String(b.desc||'').trim().slice(0,2000);
    const cat=ZAVO_CATS.indexOf(zslug(b.cat))>=0?zslug(b.cat):'home-outdoor';
    if(title.length<3)return json({error:'Give the product a name'},400);
    if(!(priceC>=50&&priceC<=500000))return json({error:'Price must be between $0.50 and $5,000'},400);
    let img='',url='';
    if(b.imgB64&&String(b.imgB64).indexOf('data:image/')===0&&String(b.imgB64).length<700000){
      const m=/^data:(image\/[a-z0-9+.]+);base64,(.+)$/.exec(String(b.imgB64));
      if(m){img='z'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);await env.ACCOUNTS.put('zi:'+img,JSON.stringify({ct:m[1],b64:m[2]}),{expirationTtl:31536000});}
    } else if(b.imgUrl&&/^https:\/\//.test(String(b.imgUrl)))url=String(b.imgUrl).slice(0,500);
    const id='z'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    const li={id:id,e:s.e,sl:s.slug,store:s.store,title:title,c:priceC,desc:desc,cat:cat,img:img,url:url,ts:Date.now(),active:1};
    await env.ACCOUNTS.put('zli:'+id,JSON.stringify(li));
    let idx=[];try{idx=JSON.parse(await env.ACCOUNTS.get('zlistings')||'[]')||[];}catch(e){idx=[];}
    idx.push(id);if(idx.length>500)idx=idx.slice(-500);
    await env.ACCOUNTS.put('zlistings',JSON.stringify(idx));
    return json({ok:true,listing:zavoProduct(li,new URL(request.url).origin)});
  }
  if((path==='/unlist'||path==='/relist')&&request.method==='POST'){
    const s=await zavoAuthTok(env,request);
    if(!s)return json({error:'not signed in'},401);
    const rid=String(b.id||'').replace(/^zl-/,'');const li=await zavoListing(env,rid);
    if(!li||li.e!==s.e)return json({error:'listing not found'},404);
    li.active=path==='/relist'?1:0;
    await env.ACCOUNTS.put('zli:'+li.id,JSON.stringify(li));
    return json({ok:true});
  }
  if(path==='/page'&&request.method==='POST'){
    const s=await zavoAuthTok(env,request);
    if(!s)return json({error:'not signed in'},401);
    s.page={blurb:String(b.blurb||'').trim().slice(0,600),phone:String(b.phone||'').trim().slice(0,30),website:String(b.website||'').trim().slice(0,120),hours:String(b.hours||'').trim().slice(0,200)};
    await zavoPutSeller(env,s);
    return json({ok:true,page:s.page});
  }
  if(path==='/import'&&request.method==='POST'){
    const s=await zavoAuthTok(env,request);
    if(!s)return json({error:'not signed in'},401);
    const u=String(b.url||'').trim();
    if(!/^https?:\/\//.test(u))return json({error:'Paste a product link'},400);
    const out={};
    try{
      const r=await fetch(u,{headers:{'User-Agent':'Mozilla/5.0 (compatible; ZAVOImport/1.0)'}});
      if(r.ok){const txt=(await r.text()).slice(0,400000);
        const og=function(p){const m=new RegExp('<meta[^>]+property=["\']og:'+p+'["\'][^>]*content=["\']([^"\']+)',"i").exec(txt)||new RegExp('<meta[^>]+content=["\']([^"\']+)[^>]*property=["\']og:'+p+'["\']',"i").exec(txt);return m?m[1]:'';};
        out.title=og('title').slice(0,100);out.img=og('image').slice(0,500);
        out.desc=og('description').slice(0,2000);
        const pm=/"price"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)/.exec(txt);
        if(pm)out.price=Math.min(Math.max(parseFloat(pm[1]),0.5),5000);
        if(!out.title){const ti=/<title[^>]*>([^<]+)</i.exec(txt);if(ti)out.title=ti[1].trim().slice(0,100);}
      }
    }catch(e){}
    return json({ok:true,found:!!(out.title||out.img),prefill:out});
  }
  if(path==='/listings'&&request.method==='GET'){
    if(!env.ACCOUNTS)return json({error:'storage not ready'},503);
    const origin=new URL(request.url).origin;
    const lis=await zavoIndex(env);
    const prods=[],sellers={};
    for(const li of lis){
      prods.push(zavoProduct(li,origin));
      if(!sellers[li.e]){const s=await zavoSeller(env,li.e);if(s){const rv=await zavoReviews(env,'seller',s.slug);const ag=zavoRate(rv);const pg=s.page||{};sellers[li.e]={slug:s.slug,name:s.store,blurb:pg.blurb||'',phone:pg.phone||'',website:pg.website||'',hours:pg.hours||'',rating:ag.r,rn:ag.n};}}
    }
    return json({ok:true,products:prods,sellers:Object.values(sellers)});
  }
  if(path==='/reviews'&&request.method==='GET'){
    const kind=zslug(url.searchParams.get('kind')||''),slug=String(url.searchParams.get('slug')||'').slice(0,80);
    if(['seller','brand','product'].indexOf(kind)<0||!slug)return json({error:'bad kind'},400);
    const list=(await zavoReviews(env,kind,slug)).slice(-50).reverse();
    const ag=zavoRate(list);
    return json({ok:true,kind:kind,slug:slug,reviews:list,rating:ag.r,count:ag.n});
  }
  if(path==='/review'&&request.method==='POST'){
    if(!env.ACCOUNTS)return json({error:'storage not ready'},503);
    const em=b.tok?await env.ACCOUNTS.get('t:'+String(b.tok)):null;
    if(!em)return json({error:'Sign in to leave a review'},401);
    const u=await getUser(env,em);
    if(!u)return json({error:'Sign in to leave a review'},401);
    const kind=zslug(b.kind||''),slug=String(b.slug||'').slice(0,80);
    const r=Math.round(Number(b.rating));
    const txt=String(b.text||'').trim().slice(0,600);
    if(['seller','brand','product'].indexOf(kind)<0||!slug)return json({error:'bad kind'},400);
    if(!(r>=1&&r<=5))return json({error:'Pick a star rating'},400);
    const key='zrev:'+kind+':'+slug;
    let list=[];try{list=JSON.parse(await env.ACCOUNTS.get(key)||'[]')||[];}catch(e){list=[];}
    list=list.filter(function(x){return x&&x.e!==em;});
    list.push({e:em,n:String(u.n||em.split('@')[0]).slice(0,40),r:r,txt:txt,ts:stamp()});
    if(list.length>200)list=list.slice(-200);
    await env.ACCOUNTS.put(key,JSON.stringify(list));
    return json({ok:true});
  }
  if(path.indexOf('/img/')===0&&request.method==='GET'){
    const iid=path.slice(5);
    const raw=await env.ACCOUNTS.get('zi:'+iid);
    if(!raw)return new Response('not found',{status:404});
    let o=null;try{o=JSON.parse(raw);}catch(e){return new Response('bad image',{status:500});}
    const bytes=Uint8Array.from(atob(o.b64),function(c){return c.charCodeAt(0);});
    return new Response(bytes,{headers:{'Content-Type':o.ct||'image/jpeg','Cache-Control':'public, max-age=86400'}});
  }
  if(path==='/cashout'&&request.method==='POST'){
    const s=await zavoAuthTok(env,request);
    if(!s)return json({error:'not signed in'},401);
    const fees=zavoFeesDue(s);
    const amt=zavoAvailable(s);
    if(amt<ZAVO_MIN_CASHOUT)return json({error:'Minimum cash-out is $10. Available: $'+(amt/100).toFixed(2)},400);
    const settle=async function(st,extra){s.payouts=s.payouts||[];const p={id:newId(),ts:stamp(),amt:amt/100,st:st};if(extra)Object.assign(p,extra);s.payouts.push(p);s.feePaid=Number(s.feePaid||0)+fees;if(st!=='paid')s.pending=Number(s.pending||0)+amt;await zavoPutSeller(env,s);return json({ok:true,st:st,amt:amt/100});};
    if(s.connect){
      try{
        const tr=await fetch('https://api.stripe.com/v1/transfers',{method:'POST',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded'},body:'amount='+amt+'&currency=usd&destination='+encodeURIComponent(s.connect)});
        const tj=await tr.json();
        if(tr.ok&&tj.id)return await settle('paid',{ref:tj.id});
      }catch(e){}
      try{
        const al=await fetch('https://api.stripe.com/v1/account_links',{method:'POST',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded'},body:'account='+encodeURIComponent(s.connect)+'&refresh_url='+encodeURIComponent(ZAVO_SITE)+'&return_url='+encodeURIComponent(ZAVO_SITE)+'&type=account_onboarding'});
        const aj=await al.json();
        if(al.ok&&aj.url)return json({ok:true,needs:aj.url});
      }catch(e){}
      return await settle('requested');
    }
    try{
      const ar=await fetch('https://api.stripe.com/v1/accounts',{method:'POST',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded'},body:'type=express&email='+encodeURIComponent(s.e)+'&business_profile[name]='+encodeURIComponent(s.store.slice(0,60))+'&capabilities[transfers][requested]=true&capabilities[card_payments][requested]=true'});
      const aj2=await ar.json();
      if(ar.ok&&aj2.id){
        s.connect=aj2.id;await zavoPutSeller(env,s);
        try{
          const al=await fetch('https://api.stripe.com/v1/account_links',{method:'POST',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded'},body:'account='+encodeURIComponent(aj2.id)+'&refresh_url='+encodeURIComponent(ZAVO_SITE)+'&return_url='+encodeURIComponent(ZAVO_SITE)+'&type=account_onboarding'});
          const lj=await al.json();
          if(al.ok&&lj.url)return json({ok:true,needs:lj.url,connect:1});
        }catch(e){}
        return json({ok:true,connect:1});
      }
    }catch(e){}
    return await settle('requested');
  }
  if(path==='/confirm'&&request.method==='GET'){
    const sid=String(url.searchParams.get('session_id')||'');
    if(!/^cs_(test|live)_/.test(sid))return json({error:'bad session id'},400);
    if(!env.STRIPE_SECRET_KEY)return json({error:'Stripe key not set yet'},503);
    const s=await fetch('https://api.stripe.com/v1/checkout/sessions/'+encodeURIComponent(sid),{headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY}}).then(function(r){return r.json();});
    if(s.error)return json({error:s.error.message},502);
    return await confirmZavo(env,s,{id:s.id,total:s.amount_total/100});
  }
  if(path==='/cjstock'&&request.method==='GET'){
    if(!env.CJ_API_KEY)return json({error:'CJ not connected yet'},503);
    return json(await cjStock(env));
  }
  if(path==='/cjretry'&&request.method==='POST'){
    const want=String(env.INVOICE_KEY||'axx-invoice-2026');
    if(String(b.key||'')!==want)return json({error:'wrong staff key'},401);
    const sid=String(b.session_id||'').slice(0,80);
    if(!sid||!env.ACCOUNTS)return json({error:'bad session id'},400);
    const zc=await zavoCartGet(env,sid);
    if(!zc)return json({error:'no cart for that session'},404);
    const sf=await fetch('https://api.stripe.com/v1/checkout/sessions/'+encodeURIComponent(sid),{headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY}}).then(function(r){return r.json();});
    if(sf.error)return json({error:sf.error.message},502);
    if(await env.ACCOUNTS.get('cjorder:'+sid))return json({ok:true,already:1});
    await cjFulfill(env,sf,zc);
    const ok=await env.ACCOUNTS.get('cjorder:'+sid),bad=await env.ACCOUNTS.get('cjfail:'+sid);
    return json({ok:!!ok,fail:bad?JSON.parse(bad):null});
  }
  return json({error:'not found'},404);
}

/* ===== Accounts v4: account numbers, cash back, referrals, friends, sends, split ===== */
function isPremium(brand,rest){const l=(String(brand||'')+' '+String(rest||'')).toLowerCase();return l.indexOf('texas roadhouse')>=0||l.indexOf('texas-roadhouse')>=0||l.indexOf('axxgrocery')>=0||l.indexOf('axx grocery')>=0;}
async function ensureAn(env,u){
  if(u.an||!env.ACCOUNTS)return;
  const u2=await getUser(env,u.e);
  if(u2&&u2.an){u.an=u2.an;return;}
  for(let i=0;i<25;i++){
    const num=String(Math.floor(100000+Math.random()*900000));
    const ex=await env.ACCOUNTS.get('an:'+num);
    if(ex)continue;
    u.an=num;
    try{await env.ACCOUNTS.put('an:'+num,u.e);}catch(e){u.an='';continue;}
    await putUser(env,u);
    return;
  }
}
async function ensureWid(env,u){
  if(u.wid||!env.ACCOUNTS)return;
  const u2=await getUser(env,u.e);
  if(u2&&u2.wid){u.wid=u2.wid;return;}
  const A='23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  for(let i=0;i<25;i++){
    let c='WX-';
    for(let k=0;k<8;k++){c+=A[Math.floor(Math.random()*A.length)];if(k===3)c+='-';}
    if(await env.ACCOUNTS.get('wid:'+c))continue;
    u.wid=c;
    try{await env.ACCOUNTS.put('wid:'+c,u.e);}catch(e){u.wid='';continue;}
    await putUser(env,u);
    return;
  }
}
async function v4credits(env,s){
  if(!env.ACCOUNTS)return;
  const sid=s.id,md=s.metadata||{};
  const raw=await env.ACCOUNTS.get('p:'+sid);
  let p=null;try{p=raw?JSON.parse(raw):null;}catch(e){p=null;}
  if(p&&!(await env.ACCOUNTS.get('loy:'+sid))){
    const bu=await getUser(env,p.email);
    const mp=!!(bu&&bu.plus);
    const rate=isPremium(p.brand,p.restaurant)?(mp?0.03:0.02):(mp?0.02:0.01);
    const cr=Math.round(Number(p.total||0)*rate*100)/100;
    if(cr>0&&bu){
      bu.bal=Math.round(((Number(bu.bal)||0)+cr)*100)/100;led(bu,cr,'Cash back — '+(p.restaurant||'')+' ('+Math.round(rate*100)+'%)');
    }
    if(bu){bu.spend=Math.round(((Number(bu.spend)||0)+Number(p.total||0))*100)/100;await refReward(env,bu);await putUser(env,bu);}
    await env.ACCOUNTS.put('loy:'+sid,String(cr||0),{expirationTtl:604800});
  }
  }
let CTX=null;
/* ===== CDOT/511 feed import: auto-blips + road-conditions overlay (r6) ===== */
var CDOT_API = 'https://api-511x-co.carsprogram.org/events';
var CDOT_CLASSES = ['roadReports', 'wazeReports', 'roadClosures', 'roadWork', 'winterDriving'];
var WZDX_STATES = [
  { st: 'IN', name: 'INDOT',    url: 'https://in.carsprogram.org/carsapi_v1/api/wzdx' },
  { st: 'KY', name: 'KYTC',     url: 'https://storage.googleapis.com/kytc-its-2020-openrecords/public/feeds/WZDx/kytc_wzdx_v4.1.geojson' },
  { st: 'IA', name: 'Iowa DOT', url: 'https://iowa-atms.cloud-q-free.com/api/rest/dataprism/wzdx/wzdxfeed' },
  { st: 'ID', name: 'ITD',      url: 'https://511.idaho.gov/api/wzdx' },
  { st: 'KS', name: 'KDOT',     url: 'https://kscars.kandrive.gov/carsapi_v1/api/wzdx' },
  { st: 'OK', name: 'ODOT',     url: 'https://oktraffic.org/api/Geojsons/workzones?&access_token=feOPynfHRJ5sdx8tf3IN5yOsGz89TAUuzHsN3V0jo1Fg41LcpoLhIRltaTPmDngD' },
  { st: 'MN', name: 'MnDOT',    url: 'https://mn.carsprogram.org/carsapi_v1/api/wzdx' },
  { st: 'MO', name: 'MoDOT',    url: 'https://traveler.modot.org/timconfig/feed/desktop/mo_wzdx.json' },
  { st: 'SD', name: 'SDDOT',    url: 'https://sd.cdn.iteris-atis.com/wzdx/sd_wzdx_v1.geojson' },
  { st: 'ND', name: 'NDDOT',    url: 'https://travelfiles.dot.nd.gov/geojson_nc/wzdx_geojson.json' }
];
function cdotPts(g) {
  try {
    var t = g.type, c = g.coordinates || [];
    if (t === 'Point') return [c];
    if (t === 'MultiPoint') return c.slice();
    if (t === 'MultiLineString') { var a = []; for (var i = 0; i < c.length; i++) a = a.concat(c[i]); return a; }
    if (t === 'LineString') return c.slice();
  } catch (e) {}
  return [];
}
function cdotInBox(pts) { return !!(pts && pts.length); }
function cdotStrip(s) { try { return String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); } catch (e) { return ''; } }
function cdotType(p) {
  var s = ((p.title || '') + ' ' + (p.tooltip || '') + ' ' + (p.description || '') + ' ' + (p.icon || '')).toLowerCase();
  if (/crash|accident/.test(s)) return 'accident';
  if (/police|law enforcement/.test(s)) return 'police';
  if (/disable|strand|stall|breakdown|flat tire/.test(s)) return 'disabled_vehicle';
  if (/object|debris|animal/.test(s)) return 'road_object';
  if (/closed|closure/.test(s)) return 'lane_closure';
  if (/construction|roadwork|maintenance|lane closed|shoulder closed|bridge/.test(s)) return 'construction';
  return 'hazard';
}
function cdotStatus(p) { try { var s = JSON.stringify(p).toLowerCase(); return /clos|shut|block/.test(s) ? 'closed' : 'impacted'; } catch (e) { return 'impacted'; } }
function cdotBuild(cls, j, dot, stl) {
  var out = { blips: [], lines: [] };
  if (!j || !Array.isArray(j.features)) return out;
  if (!dot) { dot = 'CDOT'; stl = 'co'; }
  var names = null;
  for (var i = 0; i < j.features.length; i++) {
    var f = j.features[i], p = f.properties || {}, g = f.geometry || {};
    var pts = cdotPts(g);
    if (!pts.length) continue;
    if (cls === 'winterDriving' || /LineString$/.test(g.type || '')) {
      if (cdotInBox(pts) && out.lines.length < 600) {
        var np = Object.assign({}, p); np.status = cdotStatus(p);
        out.lines.push({ type: 'Feature', geometry: g, properties: np });
      }
      continue;
    }
    if (!cdotInBox(pts) || out.blips.length >= 400) continue;
    var st = (p.startTime && p.startTime.time) ? Number(p.startTime.time) : 0;
    if (!st && p.start_date) { var sd = Date.parse(p.start_date); if (isFinite(sd)) st = sd; }
    var title = cdotStrip(p.title || (p.road_names && p.road_names[0]));
    var note = ((title ? title + '. ' : '') + cdotStrip(p.description)).slice(0, 160);
    var tp = cdotType(p);
    if (tp === 'road_closed' && pts.length >= 2) {
      var base = ('cdot:' + stl + ':' + String(p.id || i)).slice(0, 44);
      out.blips.push({ id: base + ':a', type: tp, lat: Math.round(pts[0][1] * 1e5) / 1e5, lng: Math.round(pts[0][0] * 1e5) / 1e5, note: note, ts: st, by: dot });
      var le = pts[pts.length - 1];
      out.blips.push({ id: base + ':b', type: tp, lat: Math.round(le[1] * 1e5) / 1e5, lng: Math.round(le[0] * 1e5) / 1e5, note: note, ts: st, by: dot });
    } else {
      out.blips.push({ id: ('cdot:' + stl + ':' + String(p.id || i)).slice(0, 48), type: tp, lat: Math.round(pts[0][1] * 1e5) / 1e5, lng: Math.round(pts[0][0] * 1e5) / 1e5, note: note, ts: st, by: dot });
    }
  }
  return out;
}
function wzdxBuild(j, dot, stl) {
  var out = { blips: [], lines: [] };
  if (!j || !Array.isArray(j.features)) return out;
  var n = Math.min(j.features.length, 3000);
  for (var i = 0; i < n; i++) {
    var f = j.features[i], p = f.properties || {}, g = f.geometry || {};
    var cf = p.core_fields || p.core_details || p;
    var desc = cdotStrip(cf.description || (cf.road_names && cf.road_names[0]) || '');
    var title = cdotStrip((cf.road_names && cf.road_names[0]) || '');
    var et = String(cf.event_type || 'work-zone');
    var st0 = 0; try { var sd0 = Date.parse(p.start_date || cf.start_date || ''); if (isFinite(sd0)) st0 = sd0; } catch (e) {}
    var pts = cdotPts(g);
    if (!pts.length) continue;
    var impact = String(cf.vehicle_impact || '').toLowerCase();
    var isClosed = et.indexOf('closure') >= 0 || impact.indexOf('all-lanes-closed') >= 0;
    var status = isClosed ? 'closed' : (impact.indexOf('some-lanes-closed') >= 0 ? 'heavy' : 'impacted');
    var lp = { title: title, tooltip: desc.slice(0, 140), description: desc, status: status, st: String(stl).toUpperCase(), dot: dot, priority: status === 'heavy' ? 2 : 3 };
    if (g.type === 'LineString' || g.type === 'MultiLineString') {
      if (out.lines.length < 900) out.lines.push({ type: 'Feature', geometry: g, properties: lp });
    } else if (pts.length >= 2) {
      if (isClosed) {
        var base = ('cdot:' + stl + ':' + String(p.road_event_id || cf.road_event_id || i)).slice(0, 44);
        out.blips.push({ id: base + ':a', type: 'road_closed', lat: Math.round(pts[0][1] * 1e5) / 1e5, lng: Math.round(pts[0][0] * 1e5) / 1e5, note: ((title ? title + '. ' : '') + desc).slice(0, 160), ts: st0, by: dot });
        var le = pts[pts.length - 1];
        out.blips.push({ id: base + ':b', type: 'road_closed', lat: Math.round(le[1] * 1e5) / 1e5, lng: Math.round(le[0] * 1e5) / 1e5, note: ((title ? title + '. ' : '') + desc).slice(0, 160), ts: st0, by: dot });
      } else if (out.lines.length < 900) {
        out.lines.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: pts }, properties: lp });
      }
    } else if (out.blips.length < 400) {
      out.blips.push({ id: ('cdot:' + stl + ':' + String(p.road_event_id || cf.road_event_id || i)).slice(0, 48), type: isClosed ? 'road_closed' : 'construction', lat: Math.round(pts[0][1] * 1e5) / 1e5, lng: Math.round(pts[0][0] * 1e5) / 1e5, note: ((title ? title + '. ' : '') + desc).slice(0, 160), ts: st0, by: dot });
    }
    if (out.blips.length >= 400) break;
  }
  return out;
}
async function cdotRefresh(env) {
  if (!env || !env.ACCOUNTS) return;
  var meta = null;
  try { meta = JSON.parse(await env.ACCOUNTS.get('map:cdot') || 'null'); } catch (e) { meta = null; }
  if (!meta || typeof meta !== 'object' || meta.v !== 9) meta = { v: 9, h: {}, ts: 0, blips: [], lines: [], per: {} };
  if (!meta.h) meta.h = {};
  if (!meta.per) meta.per = {};
  var hashes = {};
  for (var i = 0; i < CDOT_CLASSES.length; i++) {
    var cls = CDOT_CLASSES[i];
    try {
      var hr = await fetch(CDOT_API + '/hash?eventClassifications=' + cls);
      if (hr.ok) { var hj = null; try { hj = await hr.json(); } catch (e2) {} if (hj && hj.hash) hashes['co|' + cls] = String(hj.hash).slice(0, 80); }
    } catch (e3) {}
  }
  try { var wh = await fetch('https://api.511.org/wzdx/hash'); if (wh.ok) { var wj = null; try { wj = await wh.json(); } catch (e2b) {} hashes['wzdx'] = String((wj && wj.hash) || Date.now() - Math.floor(Date.now() / 300000) * 300000).slice(0, 80); } } catch (e0) { hashes['wzdx'] = String(Math.floor(Date.now() / 300000)).slice(0, 80); }
  var stale = Date.now() - (meta.ts || 0) > 600000;
  var dirty = false;
  for (var k = 0; k < CDOT_CLASSES.length; k++) {
    var cls2 = CDOT_CLASSES[k];
    if (hashes['co|' + cls2] && hashes['co|' + cls2] !== meta.h['co|' + cls2]) {
      try {
        var fr = await fetch(CDOT_API + '/map-features?eventClassifications=' + cls2);
        if (fr.ok) {
          var fj = null; try { fj = await fr.json(); } catch (e4) {}
          if (fj) { meta.per['co|' + cls2] = cdotBuild(cls2, fj, 'CDOT', 'co'); meta.h['co|' + cls2] = hashes['co|' + cls2]; dirty = true; }
        }
      } catch (e5) {}
    }
  }
  var wzGo = (hashes['wzdx'] && hashes['wzdx'] !== meta.h['wzdx']) || stale || !meta.per['wzdx'] || !meta.per['wzdxlast'] || (Date.now() - meta.per['wzdxlast'] > 480000);
  if (wzGo) {
    var merged = { blips: [], lines: [] };
    for (var si = 0; si < WZDX_STATES.length; si++) {
      try {
        var sr = await fetch(WZDX_STATES[si].url);
        if (sr.ok) {
          var sj = null; try { sj = await sr.json(); } catch (e4b) {}
          if (sj) {
            var sb = wzdxBuild(sj, WZDX_STATES[si].name, WZDX_STATES[si].st.toLowerCase());
            merged.blips = merged.blips.concat(sb.blips || []);
            merged.lines = merged.lines.concat(sb.lines || []);
          }
        }
      } catch (e6) {}
    }
    meta.per['wzdxlast'] = Date.now();
    if (merged.blips.length || merged.lines.length) { meta.per['wzdx'] = merged; if (hashes['wzdx']) meta.h['wzdx'] = hashes['wzdx']; dirty = true; }
  }
  if (dirty || stale || !meta.blips) {
    var bl = [], ln = [];
    for (var m = 0; m < CDOT_CLASSES.length; m++) {
      var per = meta.per['co|' + CDOT_CLASSES[m]];
      if (!per) continue;
      bl = bl.concat(per.blips || []); ln = ln.concat(per.lines || []);
    }
    var perW = meta.per['wzdx'];
    if (perW) { bl = bl.concat(perW.blips || []); ln = ln.concat(perW.lines || []); }
    meta.blips = bl; meta.lines = ln;
    meta.ts = Date.now();
    try { await env.ACCOUNTS.put('map:cdot', JSON.stringify(meta)); } catch (e6) {}
  }
}
async function cdotBlips(env, CTX) {
  try {
    var cm = null;
    try { cm = JSON.parse(await env.ACCOUNTS.get('map:cdot') || 'null'); } catch (e) { cm = null; }
    if (cm && Array.isArray(cm.blips)) {
      if (!cm.ts || Date.now() - cm.ts > 600000) { try { ctx.waitUntil(cdotRefresh(env)); } catch (e2) {} }
      try {
        const mbj = JSON.parse(await env.ACCOUNTS.get('map:blips') || 'null');
        const dis = mbj && mbj.dot_clear ? mbj.dot_clear : null;
        if (dis) { const outf = cm.blips.filter(function (x) { return !dis[x.id]; }); if (outf.length !== cm.blips.length) return outf; }
      } catch (e9) {}
      return cm.blips;
    }
  } catch (e3) {}
  try { ctx.waitUntil(cdotRefresh(env)); } catch (e4) {}
  return [];
}

export class CadDO {
  constructor(state, env) { this.state = state; this.env = env; this.mem = new Map(); this.subs = new Map(); this.enc = new TextEncoder(); }
  async fetch(req) {
    const up = new URL(req.url);
    if (up.pathname === '/sub') {
      const k2 = up.searchParams.get('k') || '';
      if (!k2) return new Response(JSON.stringify({ error: 'no key' }), { status: 400 });
      const enc = this.enc || (this.enc = new TextEncoder());
      let ctrl = null; let hb = null;
      const stream = new ReadableStream({
        start: (c) => {
          ctrl = c;
          let set = this.subs.get(k2); if (!set) { set = new Set(); this.subs.set(k2, set); }
          set.add(ctrl);
          try { c.enqueue(enc.encode('retry: 3000\n\n')); } catch (e) {}
          hb = setInterval(function () { try { c.enqueue(enc.encode(': ping\n\n')); } catch (e) { try { clearInterval(hb); } catch (e2) {} } }, 25000);
        },
        cancel: () => { if (hb) { try { clearInterval(hb); } catch (e) {} } try { const set = this.subs.get(k2); if (set) { set.delete(ctrl); if (!set.size) this.subs.delete(k2); } } catch (e) {} }
      });
      return new Response(stream, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' } });
    }
    if (up.pathname === '/frame') {
      if (!this.frames) this.frames = new Map();
      if (req.method === 'GET') {
        const ag = up.searchParams.get('ag') || '';
        const un = up.searchParams.get('u') || '';
        const now = Date.now();
        for (const [fk, fv] of this.frames) { if (now - (fv.ts || 0) > 120000) this.frames.delete(fk); }
        if (un) { const f = this.frames.get(ag + '|' + un) || null; return new Response(JSON.stringify(f), { headers: { 'content-type': 'application/json' } }); }
        const list = [];
        for (const [fk, fv] of this.frames) { if (ag && fk.indexOf(ag + '|') !== 0) continue; list.push({ unit: fv.unit, by: fv.by, mode: fv.mode, ts: fv.ts, call: fv.call || '', b: fv.b || '' }); }
        return new Response(JSON.stringify({ ok: true, list: list }), { headers: { 'content-type': 'application/json' } });
      }
      let fb = {}; try { fb = await req.json(); } catch (e) { return new Response(JSON.stringify({ error: 'bad request' }), { status: 400 }); }
      const fk2 = String(fb.ag || '') + '|' + String(fb.unit || 'unit');
      this.frames.set(fk2, { b: String(fb.b || ''), mode: String(fb.mode || ''), ts: Date.now(), unit: String(fb.unit || 'unit'), by: String(fb.by || ''), call: String(fb.call || '') });
      if (this.frames.size > 40) { let ok0 = null, ot = Infinity; for (const [fk3, fv3] of this.frames) { if ((fv3.ts || 0) < ot) { ot = fv3.ts || 0; ok0 = fk3; } } if (ok0) this.frames.delete(ok0); }
      return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
    }
    let b = {}; try { b = await req.json(); } catch (e) { return new Response(JSON.stringify({ error: 'bad request' }), { status: 400 }); }
    const isSave = b.op === 'save' || (up.pathname === '/save');
    const k = String(b.k || '');
    if (!k) return new Response(JSON.stringify({ error: 'no key' }), { status: 400 });
    if (isSave) {
      this.mem.set(k, b.v);
      try { const set = this.subs.get(k); if (set && set.size) { const msg = this.enc.encode('data: ' + JSON.stringify({ rev: (b.v && b.v.rev) || 0, ts: (b.v && b.v.ts) || 0 }) + '\n\n'); set.forEach(function (c) { try { c.enqueue(msg); } catch (e) { set.delete(c); } }); } } catch (e2) {}
      if (b.rk) this.mem.set(b.rk, String(b.v && b.v.rev || 0));
      if (!b.nk) { try { await this.env.ACCOUNTS.put(k, JSON.stringify(b.v)); } catch (e) {} }
      if (b.rk) { try { await this.env.ACCOUNTS.put(b.rk, String(b.v && b.v.rev || 0)); } catch (e) {} }
      return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
    }
    if (!this.mem.has(k)) {
      let v = null;
      try { v = JSON.parse(await this.env.ACCOUNTS.get(k) || 'null'); } catch (e) { v = null; }
      this.mem.set(k, v);
    }
    return new Response(JSON.stringify(this.mem.get(k) === undefined ? null : this.mem.get(k)), { headers: { 'content-type': 'application/json' } });
  }
}

export default {
  async scheduled(event, env, ctx) { try { ctx.waitUntil(cdotRefresh(env)); } catch (e) {} },
  async fetch(request, env, ctx) {
    CTX=ctx||null;
    const url = new URL(request.url);
    { const _ro = request.headers.get('Origin') || ''; CORSO = CORS_SITES.indexOf(_ro) >= 0 ? _ro : SITE; }
    if (request.method === 'OPTIONS') {
      const _o = request.headers.get('origin') || '';
      const _allow = ['https://express.axxpoc.com','https://map.axxpoc.com','http://map.axxpoc.com','https://cad.axxpoc.com','http://cad.axxpoc.com','https://mdt.axxpoc.com','http://mdt.axxpoc.com','https://axxpoc.com','https://www.axxpoc.com','http://axxpoc.com','http://www.axxpoc.com'];
      const _h = Object.assign({}, CORS, { 'Access-Control-Allow-Origin': _allow.indexOf(_o) >= 0 ? _o : SITE, 'Vary': 'Origin' });
      return new Response(null, { status: 204, headers: _h });
    }
    if (url.pathname === '/' || url.pathname === '') return new Response('axx express pay api', { headers: CORS });
    if (url.pathname === '/create-session' && request.method === 'POST') {
      try { return await createSession(request, env, url); }
      catch (e) { return json({ error: (e && e.msg) || 'could not build the order' }, (e && e.code) || 500); }
    }
    if (url.pathname === '/shop-checkout' && request.method === 'POST') {
      try { return await shopCheckout(request, env); }
      catch (e) { return json({ error: (e && e.msg) || 'checkout failed' }, (e && e.code) || 500); }
    }
    if (url.pathname === '/invoice' && request.method === 'POST') {
      try { return await invoiceLink(request, env); }
      catch (e) { return json({ error: (e && e.msg) || 'invoice failed' }, (e && e.code) || 500); }
    }
    if (url.pathname.indexOf('/api/cad/') === 0 || url.pathname === '/api/roadconditions') {
      try { return await cadApi(request, env, url); }
      catch (e) { return json({ error: 'cad error' }, 500); }
    }
    if (url.pathname.indexOf('/api/chat/') === 0) {
      try { return await chatApi(request, env, url); }
      catch (e) { return chatJson({ error: 'chat error' }, 500, request.headers.get('origin') || ''); }
    }
    if (url.pathname === '/api/devops') {
      if (url.searchParams.get('k') !== DEVK) return json({ error: 'no' }, 403);
      try { return await devOpsApi(request, env, url); }
      catch (e) { return json({ error: 'devops error' }, 500); }
    }
    if (url.pathname.indexOf('/api/donate/') === 0) {
      try { return await donateApi(request, env, url); }
      catch (e) { return chatJson({ error: 'donate error' }, 500, request.headers.get('origin') || ''); }
    }
    if (url.pathname.indexOf('/api/map/') === 0) {
      try { return await mapApi(request, env, url); }
      catch (e) { return json({ error: 'map error' }, 500); }
    }
    if (url.pathname.indexOf('/api/engage/') === 0) {
      try { return await engageApi(request, env, url); }
      catch (e) { return json({ error: 'engage error' }, 500); }
    }
    if (url.pathname.indexOf('/api/zavo/') === 0) {
      try { return await zavoApi(request, env, url); }
      catch (e) { return json({ error: 'zavo error' }, 500); }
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

/* ===== AxxPOC CAD API (cad.axxpoc.com / mdt.axxpoc.com) ===== */
const CAD_LEGACY_AG = 'axx';
const AXX_PROD_AG = 'axx-public-operations-center';
function cadStSeed(st, ag) {
  if (ag !== AXX_PROD_AG) return false;
  if (Array.isArray(st.stations) && st.stations.length) return false;
  st.seq = st.seq || {};
  const i1 = (st.seq.s = (st.seq.s || 0) + 1), i2 = (st.seq.s = (st.seq.s || 0) + 1), i3 = (st.seq.s = (st.seq.s || 0) + 1);
  st.stations = [{ id: 'S' + i1, name: 'Vanguard Station' }, { id: 'S' + i2, name: 'Frontier Station' }, { id: 'S' + i3, name: 'Regional Operations Center' }];
  return true;
}
function cadStName(st, id) { const s = (st.stations || []).filter(function (x) { return x.id === id; })[0]; return s ? s.name : ''; }
function cadStByName(st, nm) { return (st.stations || []).filter(function (x) { return String(x.name).toLowerCase() === String(nm || '').toLowerCase(); })[0] || null; }
async function cadAcct(env, email) { const raw = await env.ACCOUNTS.get('cad:' + email); return raw ? JSON.parse(raw) : null; }
async function cadPut(env, a) { await env.ACCOUNTS.put('cad:' + a.e, JSON.stringify(a)); }
function twEsc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;'); }
function twXml(body, status) { return new Response(body, { status: status || 200, headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Cache-Control': 'no-store' } }); }
async function twHash(s) { const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(String(s || '').toLowerCase())); let h = ''; const u = new Uint8Array(d); for (let i = 0; i < u.length; i++) h += ('0' + u[i].toString(16)).slice(-2); return h.slice(0, 12); }
async function twTwiMLApp(env, acctSid, sidK, secK) {
  let ap = ''; try { ap = String(await env.ACCOUNTS.get('cad:twimlapp') || ''); } catch (e0) {}
  if (ap) return ap;
  const au = 'Basic ' + btoa(sidK + ':' + secK);
  try {
    const lr = await fetch('https://api.twilio.com/2010-04-01/Accounts/' + acctSid + '/Applications.json?PageSize=25', { headers: { Authorization: au } });
    if (lr.ok) { const lj = await lr.json(); const hit = (lj.applications || []).filter(function (x) { return x.friendly_name === 'AxxCADBridge'; })[0]; if (hit) { try { await env.ACCOUNTS.put('cad:twimlapp', hit.sid); } catch (e1) {} return hit.sid; } }
    const vu = 'https://axx-express-pay.jacobuslucasbrandt.workers.dev/api/cad/phone/twilio/voice';
    const cr = await fetch('https://api.twilio.com/2010-04-01/Accounts/' + acctSid + '/Applications.json', { method: 'POST', headers: { Authorization: au, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ FriendlyName: 'AxxCADBridge', VoiceUrl: vu, VoiceMethod: 'POST' }).toString() });
    if (cr.ok) { const cjx = await cr.json(); if (cjx && cjx.sid) { try { await env.ACCOUNTS.put('cad:twimlapp', cjx.sid); } catch (e2) {} return cjx.sid; } }
  } catch (e3) {}
  return '';
}
async function twAcctNum(env, acctSid, sidK, secK) {
  let n = ''; try { n = String(await env.ACCOUNTS.get('cad:twimlnum') || ''); } catch (eN0) {}
  if (n) return n;
  try {
    const au = 'Basic ' + btoa(sidK + ':' + secK);
    const r = await fetch('https://api.twilio.com/2010-04-01/Accounts/' + acctSid + '/IncomingPhoneNumbers.json?PageSize=20', { headers: { Authorization: au } });
    if (r.ok) { const j = await r.json(); const hit = (j.incoming_phone_numbers || []).filter(function (x) { return x.capabilities && x.capabilities.voice; })[0]; if (hit) { n = hit.phone_number; try { await env.ACCOUNTS.put('cad:twimlnum', n); } catch (eN2) {} } }
  } catch (eN3) {}
  return n;
}
async function twSigOk(env, request, tf) {
  const tok = String(env.TWILIO_AUTH_TOKEN || '');
  if (!tok) return true;
  try {
    let data = request.url;
    Object.keys(tf).sort().forEach(function (k) { data += k + tf[k]; });
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(tok), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
    let raw = ''; for (let i = 0; i < sig.length; i++) raw += String.fromCharCode(sig[i]);
    return btoa(raw) === String(request.headers.get('x-twilio-signature') || '');
  } catch (e) { return true; }
}
async function cadAuth(env, tok) {
  if (!tok || !env.ACCOUNTS) return null;
  const email = await env.ACCOUNTS.get('ct:' + tok);
  if (!email) return null;
  return await cadAcct(env, email);
}
function cadAg(a) { return (a && a.agency) ? String(a.agency) : CAD_LEGACY_AG; }
function cadStKey(ag) { return ag === CAD_LEGACY_AG ? 'cad:state' : 'cad:state:' + ag; }
function cadStub(env, ag) { return env.CADDO.get(env.CADDO.idFromName('cad:' + ag)); }
function cadUnitCsPrefix(type){var m={'medic':'Medic','ambulance':'Medic','engine':'Engine','fire truck':'Fire','patrol':'Patrol','police':'Patrol','sheriff':'Patrol','delivery':'Delivery','responder':'Responder','unit':'Responder','supervisor':'Supervisor','tow truck':'Tow','community response unit':'CRU','community service unit':'CSU','swat':'SWAT','roadside service vehicle':'RSV'};return m[type]||'Responder';}
function cadUnitNextCs(units,type){var p=cadUnitCsPrefix(type),mx=0;(units||[]).forEach(function(u){var m=new RegExp('^'+p+'-(\\d+)$').exec(String(u.cs||''));if(m)mx=Math.max(mx,parseInt(m[1],10));});return p+'-'+(mx+1);}
function cadUnitStaffed(st,u){if((u.p||[]).length)return true;var em=String(u.email||'');if(!em)return false;return (st.personnel||[]).some(function(p){return p.e===em;});}
async function cadUnitBackfillCs(env,st,agency){var dirty=false;for(const u of st.units){if(u.cs)continue;var an='';if(u.email){try{var a2=await cadAcct(env,u.email);an=(a2&&a2.n)||'';}catch(e2){}}u.cs=(an&&u.name===an)?cadUnitNextCs(st.units,u.type):(String(u.name||'').trim()||cadUnitNextCs(st.units,u.type)).slice(0,40);dirty=true;}if(dirty)await cadSave(env,st,agency,1);return dirty;}
async function cadState(env, ag) {
  let st = null;
  try {
    const r = await cadStub(env, ag).fetch('https://cad.do/get', { method: 'POST', body: JSON.stringify({ k: cadStKey(ag) }) });
    if (r.ok) st = await r.json();
  } catch (e) { st = null; }
  if (st === null) { try { st = JSON.parse(await env.ACCOUNTS.get(cadStKey(ag)) || 'null'); } catch (e) { st = null; } }
  if (!st || typeof st !== 'object') st = { units: [], calls: [], seq: { call: 1000 }, ts: 0 };
  st.units = Array.isArray(st.units) ? st.units.slice(0, 120) : [];
  st.calls = Array.isArray(st.calls) ? st.calls.slice(-200) : [];
  st.comm = Array.isArray(st.comm) ? st.comm.slice(-300) : [];
  st.agencies = Array.isArray(st.agencies) ? st.agencies.slice(0, 300) : [];
  st.stations = Array.isArray(st.stations) ? st.stations.slice(0, 60) : [];
  return st;
}
async function cadSave(env, st, ag, keep) {
  st.ts = Date.now(); if (!keep) { st.rev = (st.rev || 0) + 1; }
  try {
    await cadStub(env, ag).fetch('https://cad.do/save', { method: 'POST', body: JSON.stringify({ op: 'save', k: cadStKey(ag), v: st, rk: keep ? '' : ('cad:rev:' + ag) }) });
  } catch (e) {
    try { if (!keep) await env.ACCOUNTS.put('cad:rev:' + ag, String(st.rev)); } catch (e2) {}
    try { await env.ACCOUNTS.put(cadStKey(ag), JSON.stringify(st)); } catch (e2) {}
  }
}

/* ===== CAD radio (PTT, DO-backed ephemeral state, per agency) ===== */
function radKey(ag) { return 'cad:radio:' + ag; }
async function radGet(env, ag) { let v = null; try { const r = await cadStub(env, ag).fetch('https://cad.do/get', { method: 'POST', body: JSON.stringify({ k: radKey(ag) }) }); if (r.ok) v = await r.json(); } catch (e) { v = null; } return (v && typeof v === 'object') ? v : null; }
async function radPut(env, ag, v) { try { await cadStub(env, ag).fetch('https://cad.do/save', { method: 'POST', body: JSON.stringify({ op: 'save', k: radKey(ag), v: v, nk: 1 }) }); } catch (e) {} }
function radPrune(v) {
  const now = Date.now();
  const on = {};
  for (const k in (v.on || {})) { const p = v.on[k]; if (p && now - (p.ts || 0) < 65000) { if (p.talk && now - (p.talkAt || 0) > 4000) p.talk = 0; on[k] = p; } }
  v.on = on;
  const sig = {};
  for (const k in (v.sig || {})) { if (on[k]) { sig[k] = (v.sig[k] || []).filter(function (m) { return now - (m.ts || 0) < 300000; }).slice(-40); } }
  v.sig = sig;
}
function radTalker(v) { for (const k in (v.on || {})) { if (v.on[k].talk) return k; } return ''; }
async function cadEnsureAdminPerson(env, acct, ag) {
  if (!acct || (acct.roles || []).indexOf('admin') < 0) return null;
  try {
    const st = await cadState(env, ag);
    st.personnel = Array.isArray(st.personnel) ? st.personnel : [];
    let p = st.personnel.filter(function (x) { return x.e === acct.e; })[0];
    if (!p) {
      st.seq = st.seq || {}; st.seq.p = (st.seq.p || 0) + 1;
      p = { id: 'P' + st.seq.p, n: acct.n || 'Admin', ph: '', e: acct.e, roles: (acct.roles || []).slice(0), lu: 1, created: Date.now() };
      st.personnel.push(p);
      await cadSave(env, st, ag);
    }
    return p;
  } catch (e) { return null; }
}
const UNIT_STATUSES = ['available', 'enroute', 'onscene', 'unavailable', 'offduty'];
const CALL_TYPES = ['crash', 'fire', 'medical', 'police', 'roadside', 'towing', 'security', 'pi', 'service', 'other'];
function cadPrio(v) { const s = String(v == null ? '' : v); if (['1', '2', '3', '4'].indexOf(s) >= 0) return s; if (s === 'high') return '2'; if (s === 'low') return '4'; return '3'; }
function cadBlotterArea(a) {
  let s = String(a || '').toLowerCase();
  s = s.split(/[\n\r.]/)[0].split(',')[0];
  s = s.replace(/\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g, ' ');
  s = s.replace(/\b(apt|apartment|unit|ste|suite|rm|room|#)\s*[\w-]+/g, ' ');
  s = s.replace(/\b\d{1,6}\b/g, ' ');
  s = s.replace(/[^a-z0-9 ']/g, ' ');
  s = s.replace(/\s+/g, ' ').trim().slice(0, 80);
  return s || 'area not listed';
}
async function cadUnitRef(env, email) { try { const raw = await env.ACCOUNTS.get('cad:um:' + email); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
async function cadSetUnitRef(env, email, ag, id) { try { await env.ACCOUNTS.put('cad:um:' + email, JSON.stringify({ ag: ag, id: id })); } catch (e) {} }


function cadFmtTs(ts) {
  const d = new Date(Number(ts) || 0);
  if (!d.getTime()) return '';
  try { return d.toLocaleString('en-US', { timeZone: 'America/Denver', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' MT'; }
  catch (e) { return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'; }
}
async function cadCaseCompile(env, st, agency, c) {
  const units = st.units || [];
  const unitName = function (id) { const u = units.filter(function (x) { return x.id === id; })[0]; return u ? (u.name || u.id) : id; };
  const scans = [];
  for (let i = 0; i < (c.sights || []).length; i++) {
    let s = null;
    try { s = JSON.parse(await env.ACCOUNTS.get('sight:' + agency + ':' + c.sights[i].id) || 'null'); } catch (e) { s = null; }
    if (s) scans.push({ id: s.id, plate: s.plate, vin: s.vin || null, conf: s.conf, at: s.at, lat: s.lat, lng: s.lng, spd: s.spd, make: s.make || '', model: s.model || '', color: s.color || '', thumb: s.thumb || '', by: s.by || '' });
  }
  const stmts = [];
  for (let i = 0; i < (c.stmts || []).length; i++) {
    let s2 = null;
    try { s2 = JSON.parse(await env.ACCOUNTS.get('stmt:' + agency + ':' + c.stmts[i].id) || 'null'); } catch (e2) { s2 = null; }
    if (s2) stmts.push({ id: s2.id, name: s2.name, contact: s2.contact || '', text: s2.text || '', at: s2.at, by: s2.by || '' });
  }
  const evs = [];
  for (let i = 0; i < (c.sightev || []).length; i++) {
    let s3 = null;
    try { s3 = JSON.parse(await env.ACCOUNTS.get('sightev:' + agency + ':' + c.sightev[i].id) || 'null'); } catch (e3) { s3 = null; }
    if (s3) evs.push({ id: s3.id, at: s3.at, by: s3.by || '', name: s3.name || '', dob: s3.dob || '', addr: s3.addr || '', lic: s3.lic || '', vmake: s3.vmake || '', vmodel: s3.vmodel || '', vcolor: s3.vcolor || '', vplate: s3.vplate || '', notes: s3.notes || '', lat: s3.lat, lng: s3.lng, photos: (s3.atts || []).length });
  }
  const tl = [];
  tl.push({ at: c.openedAt || 0, kind: 'opened', txt: 'Call opened - ' + (c.type || '') + (c.addr ? ' - ' + c.addr : ''), by: c.by || '' });
  (c.notesLog || []).forEach(function (n) { tl.push({ at: n.at, kind: 'note', txt: n.txt, by: n.by || '' }); });
  (c.atts || []).forEach(function (a) { tl.push({ at: a.at, kind: 'att', txt: (a.k === 'video' ? 'Video clip' : a.k === 'audio' ? 'Voice note' : a.k === 'doc' ? 'Document' : 'Photo') + ' added' + (a.lat && a.lng ? ' (GPS ' + a.lat + ', ' + a.lng + ')' : ''), by: a.by || '', aid: a.id, ak: a.k }); });
  (c.sights || []).forEach(function (s4) { tl.push({ at: s4.at, kind: 'scan', txt: 'Plate scan ' + s4.plate, by: s4.by || '', sid: s4.id }); });
  (c.sightev || []).forEach(function (s5) { tl.push({ at: s5.at, kind: 'evid', txt: 'Evidence pack ' + s5.id + (s5.idf ? ' (ID captured)' : '') + (s5.veh ? ' (vehicle)' : ''), by: s5.by || '', eid: s5.id }); });
  (c.stmts || []).forEach(function (s6) { tl.push({ at: s6.at, kind: 'stmt', txt: 'Witness statement - ' + s6.name, by: s6.by || '', wid: s6.id }); });
  (c.custody || []).forEach(function (x) { tl.push({ at: x.at, kind: x.act === 'case' ? 'case' : (x.act === 'view' ? 'view' : 'custody'), txt: x.what, by: x.by || '' }); });
  if (c.case) tl.push({ at: c.case.at, kind: 'case', txt: 'Case file created', by: c.case.by || '' });
  if (c.closedAt) tl.push({ at: c.closedAt, kind: 'closed', txt: 'Call closed', by: c.closedBy || '' });
  tl.sort(function (p, q) { return (p.at || 0) - (q.at || 0); });
  const pts = [];
  if (c.lat && c.lng) pts.push({ lat: c.lat, lng: c.lng, kind: 'scene', label: 'Call location', at: c.openedAt || 0 });
  scans.forEach(function (s7) { if (s7.lat && s7.lng) pts.push({ lat: s7.lat, lng: s7.lng, kind: 'scan', label: 'Plate ' + s7.plate, at: s7.at }); });
  evs.forEach(function (s8) { if (s8.lat && s8.lng) pts.push({ lat: s8.lat, lng: s8.lng, kind: 'evid', label: 'Evidence ' + s8.id + (s8.name ? ' (' + s8.name + ')' : ''), at: s8.at }); });
  (c.atts || []).forEach(function (a2) { if (a2.lat && a2.lng) pts.push({ lat: a2.lat, lng: a2.lng, kind: a2.k === 'photo' ? 'photo' : (a2.k === 'video' ? 'video' : 'audio'), label: (a2.k === 'video' ? 'Video clip ' : a2.k === 'audio' ? 'Voice note ' : 'Photo ') + a2.id, at: a2.at, aid: a2.id }); });
  const atts = (c.atts || []).map(function (a3) { return { id: a3.id, k: a3.k, mime: a3.mime, by: a3.by || '', at: a3.at, size: a3.size, lat: a3.lat || null, lng: a3.lng || null }; });
  return {
    call: { id: c.id, num: c.num || '', type: c.type, prio: c.prio, addr: c.addr, notes: c.notes, cf: c.cf || '', cl: c.cl || '', cp: c.cp || '', ce: c.ce || '', status: c.status, openedAt: c.openedAt, closedAt: c.closedAt || 0, closedBy: c.closedBy || '', lat: c.lat || null, lng: c.lng || null, editedBy: c.editedBy || '', editedAt: c.editedAt || 0 },
    agency: agency, units: (c.assigned || []).map(unitName), atts: atts, scans: scans, evs: evs, stmts: stmts, timeline: tl, pts: pts,
    custody: (c.custody || []).slice().reverse(),
    ck: (c.case && c.case.ck) || {},
    case: c.case ? { key: c.case.key, at: c.case.at, by: c.case.by || '', views: c.case.views || 0, lastView: c.case.lastView || 0 } : null
  };
}
async function cadCaseMedia(env, comp) {
  const c = comp.call;
  const media = {};
  let budget = 24000000;
  for (let i = 0; i < (comp.atts || []).length; i++) {
    let raw = null;
    try { raw = await env.ACCOUNTS.get('cadatt:' + comp.agency + ':' + c.id + ':' + comp.atts[i].id); } catch (e4) { raw = null; }
    if (!raw) continue;
    let obj = null; try { obj = JSON.parse(raw); } catch (e5) { obj = null; }
    if (!obj || !obj.data) continue;
    const sz = obj.data.length;
    if (sz <= budget) { media[comp.atts[i].id] = obj; budget -= sz; }
  }
  return media;
}
function cadCaseHtml(comp, agnName, media) {
  function eH(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  const c = comp.call;
  const prn = { '1': 'P1 Critical', '2': 'P2 High', '3': 'P3 Standard', '4': 'P4 Low' }[String(c.prio)] || ('P' + c.prio);
  const h = [];
  h.push('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Case file ' + eH(c.num || c.id) + ' - ' + eH(agnName) + '</title>');
  h.push('<style>body{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;margin:0;background:#f4f5f7;color:#16181d}.wrap{max-width:900px;margin:0 auto;padding:18px 16px 60px}.hd{background:#101317;color:#fff;padding:18px 20px;border-radius:12px;margin-bottom:14px}.hd h1{margin:0 0 4px;font-size:21px}.hd .sub{color:#9fb0c0;font-size:13px}.sec{background:#fff;border:1px solid #e3e6ea;border-radius:12px;padding:14px 16px;margin-bottom:12px;page-break-inside:avoid}.sec h2{margin:0 0 10px;font-size:14px;text-transform:uppercase;letter-spacing:.06em;color:#5a6675}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}.kv{font-size:13px}.kv b{display:block;font-size:11px;text-transform:uppercase;color:#8a94a0;font-weight:600;margin-bottom:2px}.tl{list-style:none;margin:0;padding:0}.tl li{padding:5px 0;border-bottom:1px solid #eef1f4;font-size:13.5px}.tl li:last-child{border-bottom:0}.t{color:#8a94a0;font-variant-numeric:tabular-nums;margin-right:8px;font-size:12px}.who{color:#5a6675;font-size:12px}.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}.pgrid img{width:100%;border-radius:8px;border:1px solid #e3e6ea}table{border-collapse:collapse;width:100%;font-size:13px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #eef1f4}th{font-size:11px;text-transform:uppercase;color:#8a94a0;font-weight:600}.stmt{border-left:3px solid #2563eb;padding:6px 10px;margin:8px 0;background:#f8fafc;border-radius:0 8px 8px 0;font-size:13.5px}.ck{list-style:none;margin:0;padding:0;font-size:14px}.ck li{padding:3px 0}video,audio{width:100%;max-width:640px;display:block;margin:8px 0}.note{color:#5a6675;font-size:12.5px}.ft{color:#8a94a0;font-size:11.5px;text-align:center;margin-top:18px}@media print{body{background:#fff}.hd{background:#101317!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.prbtn{display:none}}</style></head><body><div class="wrap">');
  h.push('<div class="hd"><h1>CASE FILE ' + eH(c.num || c.id) + '</h1><div class="sub">' + eH(agnName) + ' - AxxPOC CAD</div></div>');
  h.push('<button class="prbtn" onclick="window.print()" style="margin:0 0 12px;padding:8px 14px;border-radius:8px;border:1px solid #cbd3db;background:#fff;font-size:13px;cursor:pointer">Print / save as PDF</button>');
  h.push('<div class="sec"><h2>Incident</h2><div class="grid"><div class="kv"><b>Call</b>' + eH(c.id) + '</div><div class="kv"><b>Type</b>' + eH(c.type) + '</div><div class="kv"><b>Priority</b>' + eH(prn) + '</div><div class="kv"><b>Status</b>' + eH(c.status) + '</div><div class="kv"><b>Opened</b>' + eH(cadFmtTs(c.openedAt)) + '</div>' + (c.closedAt ? '<div class="kv"><b>Closed</b>' + eH(cadFmtTs(c.closedAt)) + (c.closedBy ? ' by ' + eH(c.closedBy) : '') + '</div>' : '') + '<div class="kv"><b>Location</b>' + eH(c.addr || 'none listed') + '</div>' + (c.lat && c.lng ? '<div class="kv"><b>Coordinates</b>' + eH(c.lat + ', ' + c.lng) + '</div>' : '') + '<div class="kv"><b>Units assigned</b>' + eH(comp.units.join(', ') || 'none') + '</div></div>');
  const who = [c.cf, c.cl].filter(Boolean).join(' ');
  const ct2 = [c.cp, c.ce].filter(Boolean).join(' | ');
  if (who || ct2 || c.notes) h.push('<div style="margin-top:10px"><div class="kv"><b>Caller</b>' + eH([who, ct2].filter(Boolean).join(' - ') || 'none listed') + '</div>' + (c.notes ? '<div class="kv" style="margin-top:8px"><b>Details at intake</b>' + eH(c.notes) + '</div>' : '') + '</div>');
  h.push('</div>');
  if (comp.pts.length) {
    let mnLa = 90, mxLa = -90, mnLo = 180, mxLo = -180;
    comp.pts.forEach(function (p) { if (p.lat >= -85 && p.lat <= 85 && p.lng >= -180 && p.lng <= 180) { mnLa = Math.min(mnLa, p.lat); mxLa = Math.max(mxLa, p.lat); mnLo = Math.min(mnLo, p.lng); mxLo = Math.max(mxLo, p.lng); } });
    if (mnLa < 90) {
      const padL = 0.012;
      const src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + (mnLo - padL) + '%2C' + (mnLa - padL) + '%2C' + (mxLo + padL) + '%2C' + (mxLa + padL) + '&layer=mapnik&marker=' + comp.pts[0].lat + '%2C' + comp.pts[0].lng;
      h.push('<div class="sec"><h2>Map - evidence points</h2><iframe style="width:100%;height:280px;border:0;border-radius:8px" src="' + eH(src) + '"></iframe><div style="margin-top:8px;font-size:13px">' + comp.pts.map(function (p) { return '<div>' + eH(p.label) + ' <span class="t">' + eH(cadFmtTs(p.at)) + '</span> - ' + eH(p.lat + ', ' + p.lng) + '</div>'; }).join('') + '</div></div>');
    }
  }
  h.push('<div class="sec"><h2>Timeline</h2><ul class="tl">' + comp.timeline.map(function (t) { return '<li><span class="t">' + eH(cadFmtTs(t.at)) + '</span>' + eH(t.txt) + (t.by ? ' <span class="who">- ' + eH(t.by) + '</span>' : '') + '</li>'; }).join('') + '</ul></div>');
  const atts = comp.atts || [];
  const photos = atts.filter(function (a) { return a.k === 'photo'; });
  const vids = atts.filter(function (a) { return a.k === 'video' || a.k === 'audio'; });
  if (photos.length) h.push('<div class="sec"><h2>Photos</h2><div class="pgrid">' + photos.map(function (a) { const m = media[a.id]; return '<figure style="margin:0"><img alt="photo ' + eH(a.id) + '" src="' + (m ? 'data:' + eH(m.mime) + ';base64,' + m.data : '') + '"' + (m ? '' : ' style="display:none"') + '>' + (m ? '' : '<div class="note">Photo ' + eH(a.id) + ' too large for this view</div>') + '<figcaption class="note">' + eH(cadFmtTs(a.at)) + (a.by ? ' - ' + eH(a.by) : '') + (a.lat && a.lng ? ' - GPS ' + eH(a.lat + ', ' + a.lng) : '') + '</figcaption></figure>'; }).join('') + '</div></div>');
  if (vids.length) h.push('<div class="sec"><h2>Video and audio</h2>' + vids.map(function (a) { const m = media[a.id]; const cap = '<div class="note">' + (a.k === 'video' ? 'Body cam / video clip ' : 'Voice note ') + eH(a.id) + ' - ' + eH(cadFmtTs(a.at)) + (a.by ? ' - ' + eH(a.by) : '') + (a.lat && a.lng ? ' - GPS ' + eH(a.lat + ', ' + a.lng) : '') + (m ? '' : ' - too large for this view, available on request') + '</div>'; if (!m) return cap; return (a.k === 'video' ? '<video controls preload="metadata" src="data:' + eH(m.mime) + ';base64,' + m.data + '"></video>' : '<audio controls src="data:' + eH(m.mime) + ';base64,' + m.data + '"></audio>') + cap; }).join('') + '</div>');
  if (comp.scans.length) h.push('<div class="sec"><h2>Vehicle scans</h2><table><tr><th>Plate / VIN</th><th>Confidence</th><th>Time</th><th>Location</th><th>Speed</th><th>Vehicle</th><th>By</th></tr>' + comp.scans.map(function (s) { return '<tr><td>' + eH(s.plate || ('VIN ' + s.vin)) + '</td><td>' + eH(s.conf + '%') + '</td><td>' + eH(cadFmtTs(s.at)) + '</td><td>' + eH(s.lat && s.lng ? (s.lat + ', ' + s.lng) : 'none') + '</td><td>' + eH(s.spd != null ? s.spd + ' mph' : '-') + '</td><td>' + eH([s.make, s.model, s.color].filter(Boolean).join(' ') || '-') + '</td><td>' + eH(s.by || '') + '</td></tr>'; }).join('') + '</table></div>');
  if (comp.evs.length) h.push('<div class="sec"><h2>People and ID captures</h2>' + comp.evs.map(function (v) { return '<div class="stmt"><b>' + eH(v.name || 'Evidence pack ' + v.id) + '</b>' + (v.dob ? ' - DOB ' + eH(v.dob) : '') + (v.lic ? ' - License ' + eH(v.lic) : '') + (v.addr ? '<br>' + eH(v.addr) : '') + ((v.vmake || v.vmodel || v.vcolor || v.vplate) ? '<br>Vehicle: ' + eH([v.vmake, v.vmodel, v.vcolor, v.vplate ? 'plate ' + v.vplate : ''].filter(Boolean).join(' ')) : '') + (v.notes ? '<br>' + eH(v.notes) : '') + (v.lat && v.lng ? '<br>GPS ' + eH(v.lat + ', ' + v.lng) : '') + '<div class="note">' + eH(cadFmtTs(v.at)) + (v.by ? ' - captured by ' + eH(v.by) : '') + (v.photos ? ' - ' + v.photos + ' photo(s)' : '') + '</div></div>'; }).join('') + '</div>');
  if (comp.stmts.length) h.push('<div class="sec"><h2>Witness statements</h2>' + comp.stmts.map(function (w) { return '<div class="stmt"><b>' + eH(w.name) + '</b>' + (w.contact ? ' - ' + eH(w.contact) : '') + '<div>' + eH(w.text || '(no written statement)') + '</div><div class="note">' + eH(cadFmtTs(w.at)) + (w.by ? ' - taken by ' + eH(w.by) : '') + '</div></div>'; }).join('') + '</div>');
  const ckKeys = Object.keys(comp.ck || {}).filter(function (k) { return comp.ck[k]; });
  if (ckKeys.length) h.push('<div class="sec"><h2>Checklist done</h2><ul class="ck">' + ckKeys.map(function (k) { return '<li>&#10003; ' + eH(k) + '</li>'; }).join('') + '</ul></div>');
  if ((comp.custody || []).length) h.push('<div class="sec"><h2>Chain of custody</h2><ul class="tl">' + comp.custody.map(function (x) { return '<li><span class="t">' + eH(cadFmtTs(x.at)) + '</span>' + eH(x.what) + (x.by ? ' <span class="who">- ' + eH(x.by) + '</span>' : '') + '</li>'; }).join('') + '</ul></div>');
  h.push('<div class="ft">Generated by AxxPOC CAD - ' + eH(cadFmtTs(Date.now())) + ' - shareable case link for incident ' + eH(c.num || c.id) + '</div>');
  h.push('</div></body></html>');
  return h.join('');
}

async function cadApi(request, env, url) {
  const mo = request.headers.get('origin') || '';
  const ch = { 'Access-Control-Allow-Origin': MAP_ORIGINS.indexOf(mo) >= 0 ? mo : 'https://cad.axxpoc.com', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
  const cj = function(obj, st) { return new Response(JSON.stringify(obj), { status: st || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, ch) }); };
  const path = url.pathname;
  if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
  if (path === '/api/roadconditions' && request.method === 'GET') {
    let cm = null;
    try { cm = JSON.parse(await env.ACCOUNTS.get('map:cdot') || 'null'); } catch (e) { cm = null; }
    if (!cm || !cm.ts || Date.now() - cm.ts > 600000) { try { CTX.waitUntil(cdotRefresh(env)); } catch (e2) {} }
    return cj({ ok: true, type: 'FeatureCollection', features: (cm && cm.lines) || [], ts: (cm && cm.ts) || 0 });
  }
  if (path === '/api/cad/stream' && request.method === 'GET') {
    const qp = url.searchParams.get('token') || '';
    const acctS = await cadAuth(env, qp);
    if (!acctS) return cj({ error: 'not signed in' }, 401);
    const agS = cadAg(acctS);
    try {
      const rr = await cadStub(env, agS).fetch('https://cad.do/sub?k=' + encodeURIComponent(cadStKey(agS)));
      return new Response(rr.body, { status: rr.status, headers: Object.assign({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' }, ch) });
    } catch (e) { return cj({ error: 'stream unavailable' }, 503); }
  }
  if (path === '/api/cad/blotter' && request.method === 'GET') {
    const stB = await cadState(env, AXX_PROD_AG);
    const seedB = cadStSeed(stB, AXX_PROD_AG);
    let migB = !stB.stationMig;
    if (migB) {
      const vgB = cadStByName(stB, 'Vanguard Station');
      if (vgB) (stB.calls || []).forEach(function (c) { if (!c.station) { c.station = vgB.id; c.stn = vgB.name; } });
      stB.stationMig = 1;
    }
    const nowB = Date.now();
    const cutB = nowB - 365 * 86400000;
    const calls = (stB.calls || []).filter(function (c) { return (c.openedAt || 0) >= cutB; }).sort(function (p, q) { return (q.openedAt || 0) - (p.openedAt || 0); }).slice(0, 300).map(function (c) {
      return { id: c.id, type: c.type, prio: c.prio, st: c.status, t: c.openedAt || 0, ct: c.closedAt || 0, area: cadBlotterArea(c.addr), stn: c.stn || cadStName(stB, c.station) };
    });
    if (seedB || migB) { try { await cadSave(env, stB, AXX_PROD_AG); } catch (e) {} }
    return cj({ ok: true, calls: calls, ts: nowB });
  }

  if (path === '/api/cad/caseview' && request.method === 'GET') {
    const key = String(url.searchParams.get('key') || '').trim().toLowerCase();
    if (!/^[a-z0-9]{20,40}$/.test(key)) return cj({ error: 'bad link' }, 400);
    let ref = null;
    try { ref = JSON.parse(await env.ACCOUNTS.get('cadcasekey:' + key) || 'null'); } catch (e) { ref = null; }
    if (!ref || !ref.ag || !ref.callId) return cj({ error: 'link not found' }, 404);
    const stV = await cadState(env, ref.ag);
    const cV = (stV.calls || []).filter(function (x) { return x.id === ref.callId; })[0];
    if (!cV) return cj({ error: 'link not found' }, 404);
    const compV = await cadCaseCompile(env, stV, ref.ag, cV);
    try {
      cV.case = cV.case || {}; cV.case.views = (cV.case.views || 0) + 1; cV.case.lastView = Date.now();
      cV.custody = (cV.custody || []); cV.custody.push({ at: Date.now(), by: 'case link', act: 'view', what: 'Case link opened' }); cV.custody = cV.custody.slice(-200);
      await cadSave(env, stV, ref.ag);
    } catch (e2) {}
    const mediaV = await cadCaseMedia(env, compV);
    return new Response(cadCaseHtml(compV, ref.agencyName || ref.ag, mediaV), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  }

  if (path === '/api/cad/badge') {
    const bag = String(new URL(request.url).searchParams.get('a') || '').trim().toLowerCase();
    const bid = String(new URL(request.url).searchParams.get('i') || '').trim();
    if (!bag || !bid) return cj({ error: 'Missing badge reference' }, 400);
    let bagN = bag, bdph = '', bdem = '';
    try { const br = await env.ACCOUNTS.get('cad:ag:' + bag); if (br) { const bj = JSON.parse(br); bagN = bj.name || bag; bdph = bj.dph || ''; bdem = bj.dem || ''; } } catch (e) {}
    const bst = await cadState(env, bag);
    const bp = (bst.personnel || []).filter(function (x) { return x && x.id === bid; })[0];
    if (!bp) return cj({ error: 'Badge not found' }, 404);
    let bph = bp.phot || '';
    if (!bph && bp.e) { try { const ba = await cadAcct(env, bp.e); if (ba && ba.phot) bph = ba.phot; } catch (e) {} }
    return cj({ ok: true, n: bp.n || '', rk: bp.rk || '', ti: bp.ti || '', bg: bp.bg || '', cs: bp.cs || '', phot: bph, ph: bp.ph || '', e: bp.e || '', agn: bagN, dph: bdph, dem: bdem });
  }
  if (path === '/api/cad/idpub') return cj({ error: 'ID lookup is disabled' }, 404);

  let b; try { b = await request.clone().json(); } catch (e) { b = {}; }
  if (path === '/api/cad/phone/twilio/voice') {
    const tf = {};
    try { new URLSearchParams(await request.text()).forEach(function (v, k) { tf[k] = v; }); } catch (eT) {}
    if (!await twSigOk(env, request, tf)) {
      if (url.searchParams.get('k') === DEVK) {
        const tk = String(env.TWILIO_AUTH_TOKEN || '');
        let dd = request.url; Object.keys(tf).sort().forEach(function (k) { dd += k + tf[k]; });
        let sg = ''; try { const ky = await crypto.subtle.importKey('raw', new TextEncoder().encode(tk), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']); const sb = new Uint8Array(await crypto.subtle.sign('HMAC', ky, new TextEncoder().encode(dd))); let rr = ''; for (let i = 0; i < sb.length; i++) rr += String.fromCharCode(sb[i]); sg = btoa(rr); } catch (eS) { sg = 'err:' + String(eS); }
        return cj({ tkLen: tk.length, tkHead: tk.slice(0, 2), tkTail: tk.slice(-4), u: request.url, dLen: dd.length, sig: sg, hdr: String(request.headers.get('x-twilio-signature') || ''), keys: Object.keys(tf).sort() });
      }
      return twXml('<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>', 403);
    }
    const nrm = function (s) { return String(s || '').replace(/\D/g, ''); };
    const rawTo = String(tf.To || '').trim();
    const to = String(tf.To || '').replace('client:', '');
    const digits = String(tf.Digits || '').trim();
    let ag = env.TWILIO_DISPATCH_AG || AXX_PROD_AG;
    try {
      const cA = JSON.parse(await env.ACCOUNTS.get('cad:phone:cfg:' + AXX_PROD_AG) || 'null');
      const cB = JSON.parse(await env.ACCOUNTS.get('cad:phone:cfg:' + CAD_LEGACY_AG) || 'null');
      const tl = nrm(to).slice(-10);
      const hit = function (c) { return !!(c && ((nrm(c.pstn) && nrm(c.pstn).slice(-10) === tl) || (nrm(c.main) && nrm(c.main).slice(-10) === tl))); };
      if (hit(cB)) ag = CAD_LEGACY_AG; else if (hit(cA)) ag = AXX_PROD_AG;
    } catch (eA) {}
    const st = await cadState(env, ag);
    st.personnel = Array.isArray(st.personnel) ? st.personnel : [];
    let cfg = null; try { cfg = JSON.parse(await env.ACCOUNTS.get('cad:phone:cfg:' + ag) || 'null'); } catch (eC) { cfg = null; }
    if (!cfg) cfg = { main: '', greet: '', menu: [{ k: '1', label: 'Dispatch', to: 'dispatch' }, { k: '2', label: 'Officer directory', to: 'directory' }], pstn: '' };
    const m1 = (cfg.menu[0] && cfg.menu[0].label) || 'Dispatch', m2 = (cfg.menu[1] && cfg.menu[1].label) || 'Officer directory';
    const act = '/api/cad/phone/twilio/voice';
    const say = function (t) { return '<Say voice="Polly.Joanna">' + twEsc(t) + '</Say>'; };
    const head = '<?xml version="1.0" encoding="UTF-8"?><Response>';
    const callerC = String(tf.Caller || '').indexOf('client:') === 0;
    let outTo = '';
    if (/^\+\d{10,15}$/.test(rawTo)) outTo = rawTo;
    else if (/^\d{10}$/.test(rawTo)) outTo = '+1' + rawTo;
    else if (/^1\d{10}$/.test(rawTo)) outTo = '+' + rawTo;
    if (callerC && outTo) {
      const isMainL = (nrm(cfg.main) && nrm(outTo).slice(-10) === nrm(cfg.main).slice(-10)) || (nrm(cfg.pstn) && nrm(outTo).slice(-10) === nrm(cfg.pstn).slice(-10));
      if (isMainL) {
        const idents = [];
        for (const p of st.personnel) { if (p && (p.roles || []).indexOf('dispatch') >= 0 && p.e) idents.push('axx-' + await twHash(p.e)); }
        if (!idents.length) return twXml(head + say('No dispatchers are available right now. Goodbye.') + '</Response>');
        const dialC = '<Dial timeout="60">' + idents.map(function (i) { return '<Client>' + twEsc(i) + '</Client>'; }).join('') + '</Dial>';
        return twXml(head + dialC + say('All dispatchers are busy right now. Goodbye.') + '</Response>');
      }
      const cidNum = await twAcctNum(env, env.TWILIO_ACCOUNT_SID, env.TWILIO_API_KEY_SID, env.TWILIO_API_KEY_SECRET);
      if (!cidNum) return twXml(head + say('No outgoing caller id is set up yet. Goodbye.') + '</Response>');
      return twXml(head + '<Dial callerId="' + twEsc(cidNum) + '" timeout="60"><Number>' + twEsc(outTo) + '</Number></Dial>' + say('The call could not be connected. Goodbye.') + '</Response>');
    }
    if (digits === '1') {
      const idents = [];
      for (const p of st.personnel) { if (p && (p.roles || []).indexOf('dispatch') >= 0 && p.e) idents.push('axx-' + await twHash(p.e)); }
      if (!idents.length) return twXml(head + say('No dispatchers are available right now. Goodbye.') + '</Response>');
      const dial = '<Dial timeout="60">' + idents.map(function (i) { return '<Client>' + twEsc(i) + '</Client>'; }).join('') + '</Dial>';
      return twXml(head + say('Connecting you to dispatch.') + dial + say('All dispatchers are busy right now. Goodbye.') + '</Response>');
    }
    if (digits === '2') {
      const dir = st.personnel.filter(function (p) { return p && p.n && p.ph; }).slice(0, 8);
      if (!dir.length) return twXml(head + say('No officers are listed in the directory yet. Goodbye.') + '</Response>');
      let lines = '';
      for (const p of dir) lines += say(p.n + '.') + say(nrm(p.ph).split('').join(', '));
      return twXml(head + say('Officer directory.') + lines + '</Response>');
    }
    if (!digits) {
      let agname = ''; try { const aj = JSON.parse(await env.ACCOUNTS.get('cad:ag:' + ag) || 'null'); if (aj && aj.name) agname = aj.name; } catch (eN) {}
      const menuSay = say('You have reached ' + (agname || 'dispatch') + '. For ' + m1 + ', press 1. For ' + m2 + ', press 2.');
      return twXml(head + (cfg.greet ? say(cfg.greet) : '') + menuSay + '<Gather numDigits="1" timeout="8" action="' + act + '"/>' + say('Goodbye.') + '</Response>');
    }
    let agname2 = ''; try { const aj2 = JSON.parse(await env.ACCOUNTS.get('cad:ag:' + ag) || 'null'); if (aj2 && aj2.name) agname2 = aj2.name; } catch (eN2) {}
    const menuSay2 = say('You have reached ' + (agname2 || 'dispatch') + '. For ' + m1 + ', press 1. For ' + m2 + ', press 2.');
    return twXml(head + menuSay2 + '<Gather numDigits="1" timeout="8" action="' + act + '"/>' + say('Goodbye.') + '</Response>');
  }
  if (path === '/api/cad/public' && request.method === 'POST') {
    const pag = String(b.agency || AXX_PROD_AG).trim().toLowerCase().slice(0, 60);
    let agok = false; try { agok = !!(await env.ACCOUNTS.get('cad:ag:' + pag)); } catch (ep0) {}
    if (!agok) return cj({ error: 'Unknown agency' }, 404);
    const what = String(b.what || '').trim().slice(0, 800);
    const where = String(b.where || '').trim().slice(0, 200);
    if (what.length < 5 || where.length < 3) return cj({ error: 'Please describe what happened and where.' }, 400);
    const st = await cadState(env, pag);
    st.comm = st.comm || [];
    st.seq = st.seq || {}; st.seq.comm = (st.seq.comm || 5000) + 1;
    st.comm.push({ id: 'R-' + st.seq.comm, at: Date.now(), type: String(b.type || 'other').slice(0, 40), what: what, where: where, name: String(b.name || '').trim().slice(0, 60), phone: String(b.phone || '').trim().slice(0, 30), status: 'new' });
    st.comm = st.comm.slice(-300);
    await cadSave(env, st, pag);
    return cj({ ok: true, id: 'R-' + st.seq.comm });
  }
  if (path === '/api/cad/signup') {
    const ag = String(b.agency || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
    const an = String(b.agencyName || '').trim().slice(0, 60) || ag;
    const atyRaw = String(b.atype || '').trim().toLowerCase().slice(0, 24);
    const ATYPES = ['law-enforcement','security','fire','medical','towing','roadside','delivery','loss-prevention','other'];
    const aty = ATYPES.indexOf(atyRaw) >= 0 ? atyRaw : 'other';
    const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || ''), nm = String(b.name || '').trim().slice(0, 40);
    if (!ag || ag.length < 2) return cj({ error: 'Agency name is required' }, 400);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return cj({ error: 'Enter a valid email' }, 400);
    if (pw.length < 8) return cj({ error: 'Password needs at least 8 characters' }, 400);
    if (!nm) return cj({ error: 'Your name is required' }, 400);
    if (await env.ACCOUNTS.get('cad:ag:' + ag)) return cj({ error: 'That agency is already registered' }, 409);
    if (await cadAcct(env, email)) return cj({ error: 'That email already has a CAD account' }, 409);
    const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await hashPassword(pw, salt);
    const tok = newToken();
    const rec = { e: email, n: nm, hash: hash, salt: salt, roles: ['dispatch', 'admin'], agency: ag, created: new Date().toISOString(), tokens: {} };
    rec.tokens[tok] = new Date().toISOString();
    await cadPut(env, rec);
    await env.ACCOUNTS.put('ct:' + tok, email);
    await env.ACCOUNTS.put('cad:ag:' + ag, JSON.stringify({ ag: ag, name: an, ty: aty, created: new Date().toISOString() }));
    const pp0 = await cadEnsureAdminPerson(env, { e: email, n: nm, roles: ['dispatch', 'admin'] }, ag);
    if (pp0) { rec.p = pp0.id; await cadPut(env, rec); }
    return cj({ ok: true, token: tok, name: nm, email: email, roles: rec.roles, agency: ag, agencyName: an });
  }
  if (path === '/api/cad/login') {
    const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
    const a = await cadAcct(env, email);
    if (!a) return cj({ error: 'No CAD account with that email' }, 404);
    const hash = await hashPassword(pw, a.salt);
    if (hash !== a.hash) return cj({ error: 'Wrong password' }, 401);
    const tok = newToken();
    a.tokens = a.tokens || {}; a.tokens[tok] = new Date().toISOString();
    await cadPut(env, a);
    await env.ACCOUNTS.put('ct:' + tok, email);
    let agn = ''; try { const agRaw = await env.ACCOUNTS.get('cad:ag:' + cadAg(a)); if (agRaw) agn = JSON.parse(agRaw).name || ''; } catch (e) {}
    if ((a.roles || []).indexOf('admin') >= 0) { const pp1 = await cadEnsureAdminPerson(env, a, cadAg(a)); if (pp1 && a.p !== pp1.id) { a.p = pp1.id; await cadPut(env, a); } }
    return cj({ ok: true, token: tok, name: a.n, email: a.e, roles: a.roles || [], agency: cadAg(a), agencyName: agn || cadAg(a), phot: a.phot || '' });
  }
  if (path === '/api/cad/drvpos') {
    const au = await authUser(env, request, b);
    if (au.err) return cj({ error: au.err }, 401);
    const dem = au.u.e;
    const ref = await cadUnitRef(env, dem);
    let st0 = null, du = null, rag = CAD_LEGACY_AG;
    if (ref && ref.ag && ref.id) { st0 = await cadState(env, ref.ag); du = st0.units.filter(function(x) { return x.id === ref.id; })[0]; if (du) rag = ref.ag; }
    if (!du) { st0 = await cadState(env, CAD_LEGACY_AG); du = st0.units.filter(function(x) { return x.email === dem; })[0]; }
    if (!du) return cj({ error: 'no unit linked to this account' }, 404);
    const dlat = Number(b.lat), dlng = Number(b.lng);
    if (isFinite(dlat) && isFinite(dlng)) { du.lat = Math.round(dlat * 1e5) / 1e5; du.lng = Math.round(dlng * 1e5) / 1e5; du.seen = Date.now(); }
    const dstn = String(b.st || '');
    if (dstn && UNIT_STATUSES.indexOf(dstn) >= 0) du.st = dstn;
    await cadSave(env, st0, rag);
    return cj({ ok: true });
  }
  const acct = await cadAuth(env, String(b.token || ''));
  if (!acct) return cj({ error: 'not signed in' }, 401);
  const isDispatch = (acct.roles || []).indexOf('dispatch') >= 0;
  const isAdminRole = (acct.roles || []).indexOf('admin') >= 0;
  const agency = cadAg(acct);
  if ((acct.roles || []).indexOf('admin') >= 0 && !acct.p) { try { const pp2 = await cadEnsureAdminPerson(env, acct, agency); if (pp2) { acct.p = pp2.id; await cadPut(env, acct); } } catch (e2) {} }
  if (path === '/api/cad/me') return cj({ ok: true, name: acct.n, email: acct.e, roles: acct.roles || [], agency: agency, phot: acct.phot || '' });
  if (path === '/api/cad/photo') {
    const phP = String(b.photo || '');
    if (phP !== '' && !/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+\/=]+$/.test(phP)) return cj({ error: 'Pick a photo file (PNG, JPG or WebP)' }, 400);
    if (phP.length > 200000) return cj({ error: 'Photo is too large - pick a smaller one' }, 400);
    acct.phot = phP;
    await cadPut(env, acct);
    try {
      const stP = await cadState(env, agency);
      stP.personnel = Array.isArray(stP.personnel) ? stP.personnel : [];
      const ownP = stP.personnel.filter(function (p) { return p.e === acct.e; })[0] || null;
      if (ownP) { ownP.phot = phP; ownP.lu = Date.now(); await cadSave(env, stP, agency); }
    } catch (eP) {}
    return cj({ ok: true, phot: phP });
  }
  if (path === '/api/cad/state') {
    const st = await cadState(env, agency);
    await cadUnitBackfillCs(env, st, agency);
    let pblob = { blips: [] };
    try { pblob = JSON.parse(await env.ACCOUNTS.get('map:blips') || '{"blips":[]}'); } catch (e) {}
    const blips = (pblob.blips || []).filter(function (x) { return !x.clr; }).concat(await cdotBlips(env, CTX)).sort(function (p, q) { return (q.ts || 0) - (p.ts || 0); }).slice(0, 40);
    const shFullS = await cadShFull(env, agency);
    let agRecS = null; try { agRecS = JSON.parse(await env.ACCOUNTS.get('cad:ag:' + agency) || 'null'); } catch (eS0) {}
    let shreqsS = []; try { shreqsS = JSON.parse(await env.ACCOUNTS.get('cadshreqs') || '[]'); } catch (eS1) {}
    let shfeedS = []; try { shfeedS = JSON.parse(await env.ACCOUNTS.get('cadshfeed') || '[]'); } catch (eS2) {}
    const mineS = shreqsS.filter(function (x) { return x && x.ag === agency; }).pop() || null;
    const isChiefS = (agency === AXX_PROD_AG && String(acct.e || '').toLowerCase() === 'ytwolf32@gmail.com');
    return cj({ ok: true, state: st, blips: blips, me: { name: acct.n, email: acct.e, roles: acct.roles, agency: agency, phot: acct.phot || '' }, sh: shFullS ? 'full' : 'sharing', agencyType: (agRecS && agRecS.ty) || '', agname: (agRecS && agRecS.name) || '', dph: (agRecS && agRecS.dph) || '', dem: (agRecS && agRecS.dem) || '', shmine: mineS ? mineS.st : null, shreqs: isChiefS ? shreqsS.filter(function (x) { return x && x.st === 'pending'; }) : undefined, shfeed: shFullS ? shfeedS.filter(function (x) { return x && x.ag && x.ag !== agency; }).slice(-25).reverse() : [] });
  }
  if (path === '/api/cad/rev') {
    const st2 = await cadState(env, agency);
    return cj({ ok: true, rev: parseInt(st2.rev || 0, 10) || 0, wv: 24 });
  }
  if (path === '/api/cad/pos') {
    const st = await cadState(env, agency);
    await cadUnitBackfillCs(env, st, agency);
    st.personnel = Array.isArray(st.personnel) ? st.personnel : [];
    const meP = st.personnel.filter(function(p) { return p.e === acct.e; })[0] || null;
    let unit = null;
    if (meP && meP.u) unit = st.units.filter(function(x) { return x.id === meP.u; })[0] || null;
    if (!unit) unit = st.units.filter(function(x) { return x.email === acct.e; }).sort(function(p,q) { return (q.seen||0)-(p.seen||0); })[0] || null;
    const lat = Number(b.lat), lng = Number(b.lng);
    if (!unit && (acct.roles || []).indexOf('responder') >= 0) {
      const seqs = (st.units || []).map(function(u) { const m = /^U(\d+)-/.exec(String(u.id || '')); return m ? +m[1] : 0; });
      const next = (seqs.length ? Math.max.apply(null, seqs) : 0) + 1;
      unit = { id: 'U' + next + '-' + (next * 2 + 37), name: acct.n, cs: cadUnitNextCs(st.units, 'unit'), type: 'unit', st: 'available', email: acct.e, calls: [], p: [] };
      st.units.push(unit);
      if (meP) { unit.p = [meP.id]; meP.u = unit.id; }
    }
    if (!unit) return cj({ error: 'no unit linked to this account' }, 404);
    if (isFinite(lat) && isFinite(lng)) { unit.lat = Math.round(lat * 1e5) / 1e5; unit.lng = Math.round(lng * 1e5) / 1e5; unit.seen = Date.now(); await cadSave(env, st, agency, 1); }
    return cj({ ok: true, unit: { id: unit.id, name: unit.name, cs: unit.cs } });
  }
  if (path === '/api/cad/att') {
    const cid = String((b.callId || '') + ''), aid = String((b.attId || '') + '');
    if (!/^[A-Za-z0-9-]{1,24}$/.test(cid) || !/^[A-Za-z0-9]{1,24}$/.test(aid)) return cj({ error: 'bad id' }, 400);
    let raw = null; try { raw = await env.ACCOUNTS.get('cadatt:' + agency + ':' + cid + ':' + aid); } catch (e2) {}
    if (!raw) return cj({ error: 'attachment not found' }, 404);
    return cj({ ok: true, att: JSON.parse(raw) });
  }
  if (path.indexOf('/api/cad/phone/') === 0 && path.indexOf('/api/cad/phone/twilio/') !== 0) {
    const pk = path.slice('/api/cad/phone/'.length);
    const st = await cadState(env, agency);
    st.personnel = Array.isArray(st.personnel) ? st.personnel : [];
    let v = null; try { const r0 = await cadStub(env, agency).fetch('https://cad.do/get', { method: 'POST', body: JSON.stringify({ k: 'cad:phone:' + agency }) }); if (r0.ok) v = await r0.json(); } catch (e0) { v = null; }
    if (!v || typeof v !== 'object') v = { on: {}, calls: {}, sig: {}, seq: 0 };
    v.sig = v.sig || {}; v.calls = v.calls || {}; v.on = v.on || {};
    const nowP = Date.now();
    Object.keys(v.on).forEach(function (k2) { if (nowP - (v.on[k2].ts || 0) > 75000) { delete v.on[k2]; delete v.sig[k2]; } });
    const timedOut = [];
    Object.keys(v.calls).forEach(function (k2) { const c2 = v.calls[k2];
      if (c2 && c2.st === 'ring' && nowP - (c2.at || 0) > 60000) { c2.st = 'ended'; c2.et = nowP; c2.missed = 1; timedOut.push(c2); }
      if (!c2 || nowP - (c2.at || 0) > 21600000 || (c2.st === 'ended' && nowP - (c2.et || c2.ts || 0) > 600000)) delete v.calls[k2]; });
    if (timedOut.length) {
      timedOut.forEach(function (c2) {
        pushTo(c2.from, { t: 'end', call: { id: c2.id, dur: 0 } });
        (c2.toE || []).forEach(function (em) { pushTo(em, { t: 'end', call: { id: c2.id, dur: 0 } }); });
      });
      try { const hkT = 'cad:phone:hist:' + agency; let hT = []; try { hT = JSON.parse(await env.ACCOUNTS.get(hkT) || '[]'); } catch (eT) { hT = []; }
        timedOut.forEach(function (c2) { hT.unshift({ id: c2.id, at: c2.at, from: c2.from, fromN: c2.fromN, to: (c2.toE || []).slice(0, 10), toN: c2.toN, dur: 0, missed: 1, ansN: '', ansE: '' }); });
        while (hT.length > 300) hT.pop();
        await env.ACCOUNTS.put(hkT, JSON.stringify(hT)); } catch (eT2) {}
    }
    const myCids = Object.keys(v.on).filter(function (k2) { return v.on[k2].e === acct.e; });
    const putP = async function () { try { await cadStub(env, agency).fetch('https://cad.do/save', { method: 'POST', body: JSON.stringify({ op: 'save', k: 'cad:phone:' + agency, v: v, nk: 1 }) }); } catch (e3) {} };
    const pushTo = function (email, d) { Object.keys(v.on).forEach(function (k2) { if (v.on[k2].e === email) { v.sig[k2] = v.sig[k2] || []; v.sig[k2].push({ f: 'sys', d: d, ts: Date.now() }); while (v.sig[k2].length > 60) v.sig[k2].shift(); } }); };
    if (pk === 'join') {
      const cid = String(b.cid || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 40) || ('C' + Date.now().toString(36));
      v.on[cid] = { e: acct.e, n: acct.n, ts: Date.now() };
      await putP();
      return cj({ ok: true, cid: cid });
    }
    if (pk === 'poll') {
      const cidQ = String(b.cid || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 40);
      if (cidQ) { if (v.on[cidQ]) v.on[cidQ].ts = Date.now(); else v.on[cidQ] = { e: acct.e, n: acct.n, ts: Date.now() }; }
      const sig = (cidQ && v.sig[cidQ]) ? v.sig[cidQ] : []; if (cidQ) v.sig[cidQ] = [];
      const mine = Object.keys(v.calls).filter(function (k2) { const c2 = v.calls[k2]; return c2 && (c2.from === acct.e || (c2.toE || []).indexOf(acct.e) >= 0); }).map(function (k2) { const c2 = v.calls[k2]; return { id: c2.id, st: c2.st, fromN: c2.fromN, fromE: c2.from, toN: c2.toN, ansN: c2.ansN || '', ansE: c2.ansE || '', ts: c2.ts, at: c2.at }; });
      const roster = Object.keys(v.on).map(function (k2) { return { e: v.on[k2].e, n: v.on[k2].n }; });
      await putP();
      return cj({ ok: true, sig: sig, calls: mine, roster: roster });
    }
    if (pk === 'state') {
      const dir = st.personnel.filter(function (p) { return p && p.n; }).map(function (p) { return { id: p.id, n: p.n, rk: p.rk || '', ph: p.ph || '', e: p.e || '', on: !!(p.e && Object.keys(v.on).some(function (k2) { return v.on[k2].e === p.e; })) }; });
      let cfg = null; try { cfg = JSON.parse(await env.ACCOUNTS.get('cad:phone:cfg:' + agency) || 'null'); } catch (e4) { cfg = null; }
      if (!cfg) cfg = { main: '', greet: '', menu: [{ k: '1', label: 'Dispatch', to: 'dispatch' }, { k: '2', label: 'Officer directory', to: 'directory' }], pstn: '' };
      let hist = []; try { hist = JSON.parse(await env.ACCOUNTS.get('cad:phone:hist:' + agency) || '[]'); } catch (e5) { hist = []; }
      hist = hist.filter(function (h2) { return h2 && (h2.from === acct.e || (h2.to || []).indexOf(acct.e) >= 0); }).slice(0, 100);
      return cj({ ok: true, cfg: cfg, dir: dir, hist: hist, online: myCids.length > 0, roles: acct.roles || [] });
    }
    if (pk === 'config') {
      if (!isAdminRole) return cj({ error: 'Only admins can change phone settings' }, 403);
      const cfgC = { main: String(b.main || '').trim().slice(0, 30), greet: String(b.greet || '').trim().slice(0, 200), menu: [{ k: '1', label: String(b.m1 || 'Dispatch').trim().slice(0, 60) || 'Dispatch', to: 'dispatch' }, { k: '2', label: String(b.m2 || 'Officer directory').trim().slice(0, 60) || 'Officer directory', to: 'directory' }], pstn: String(b.pstn || '').trim().slice(0, 80) };
      await env.ACCOUNTS.put('cad:phone:cfg:' + agency, JSON.stringify(cfgC));
      return cj({ ok: true, cfg: cfgC });
    }
    if (pk === 'call') {
      if (myCids.length === 0) return cj({ error: 'Open the Phone tab first so your screen can receive calls' }, 400);
      const busy = Object.keys(v.calls).filter(function (k2) { const c2 = v.calls[k2]; return c2 && c2.st !== 'ended' && (c2.from === acct.e || (c2.toE || []).indexOf(acct.e) >= 0); })[0];
      if (busy) return cj({ error: 'You are already on a call' }, 400);
      const toS = String(b.to || '').trim();
      let toE = [], toN = '';
      if (toS === 'dispatch') { st.personnel.forEach(function (p) { if (p && (p.roles || []).indexOf('dispatch') >= 0 && p.e && p.e !== acct.e) { toE.push(p.e); if (!toN) toN = p.n; } }); toN = toN || 'Dispatch'; }
      else { const tp = st.personnel.filter(function (p) { return p && p.id === toS; })[0]; if (!tp) return cj({ error: 'Person not found' }, 404); if (tp.e && tp.e === acct.e) return cj({ error: "You can't call yourself" }, 400); toE = tp.e ? [tp.e] : []; toN = tp.n; }
      if (!toE.length) return cj({ error: 'No CAD line to ring for that person yet - they need a CAD login' }, 404);
      v.seq = (v.seq || 0) + 1;
      const call = { id: 'P' + v.seq, from: acct.e, fromN: acct.n, to: toS, toE: toE, toN: toN, st: 'ring', ts: nowP, at: nowP };
      v.calls[call.id] = call;
      toE.forEach(function (em) { pushTo(em, { t: 'ring', call: { id: call.id, fromN: acct.n, fromE: acct.e, toN: toN } }); });
      await putP();
      return cj({ ok: true, call: { id: call.id, toN: toN, st: 'ring' } });
    }
    if (pk === 'signal') {
      const cS = v.calls[String(b.id || '')];
      if (!cS) return cj({ ok: true, gone: 1 });
      const toRaw = String(b.to || '').trim().toLowerCase().slice(0, 60);
      let toCid = v.on[toRaw] ? toRaw : Object.keys(v.on).filter(function (k2) { return v.on[k2].e === toRaw; })[0] || '';
      if (!toCid) { const otherE = cS.from === acct.e ? (cS.ansE || '') : cS.from; if (otherE) toCid = Object.keys(v.on).filter(function (k2) { return v.on[k2].e === otherE; })[0] || ''; }
      if (!toCid) return cj({ ok: true, gone: 1 });
      v.sig[toCid] = v.sig[toCid] || [];
      v.sig[toCid].push({ f: acct.e, d: b.d, ts: Date.now() });
      while (v.sig[toCid].length > 80) v.sig[toCid].shift();
      await putP();
      return cj({ ok: true });
    }
    if (pk === 'answer') {
      const cA = v.calls[String(b.id || '')];
      if (!cA) return cj({ error: 'Call is gone' }, 404);
      if (cA.st !== 'ring') return cj({ ok: true, st: cA.st });
      if ((cA.toE || []).indexOf(acct.e) < 0) return cj({ error: 'Not your call' }, 403);
      cA.st = 'active'; cA.ansE = acct.e; cA.ansN = acct.n; cA.ts = Date.now();
      pushTo(cA.from, { t: 'answer', call: { id: cA.id, ansN: acct.n, ansE: acct.e } });
      (cA.toE || []).forEach(function (em) { if (em !== acct.e) pushTo(em, { t: 'elsewhere', call: { id: cA.id, ansN: acct.n } }); });
      await putP();
      return cj({ ok: true, call: { id: cA.id, st: 'active', fromN: cA.fromN } });
    }
    if (pk === 'end') {
      const cE = v.calls[String(b.id || '')];
      if (!cE) return cj({ ok: true });
      const wasRing = cE.st === 'ring';
      const durE = cE.st === 'active' ? Math.max(1, Math.round((nowP - (cE.ts || 0)) / 1000)) : 0;
      const missedE = wasRing && cE.from !== acct.e ? 1 : 0;
      cE.st = 'ended'; cE.et = nowP; cE.dur = durE;
      pushTo(cE.from, { t: 'end', call: { id: cE.id, dur: durE } });
      (cE.toE || []).forEach(function (em) { pushTo(em, { t: 'end', call: { id: cE.id, dur: durE } }); });
      await putP();
      try {
        const hk = 'cad:phone:hist:' + agency;
        let h = []; try { h = JSON.parse(await env.ACCOUNTS.get(hk) || '[]'); } catch (e6) { h = []; }
        h.unshift({ id: cE.id, at: cE.at, from: cE.from, fromN: cE.fromN, to: (cE.toE || []).slice(0, 10), toN: cE.toN, dur: durE, missed: missedE, ansN: cE.ansN || '', ansE: cE.ansE || '' });
        while (h.length > 300) h.pop();
        await env.ACCOUNTS.put(hk, JSON.stringify(h));
      } catch (e7) {}
      return cj({ ok: true });
    }
    return cj({ error: 'Unknown phone action' }, 404);
  }
  if (path === '/api/cad/phone/twilio/token') {
    const sidK = String(env.TWILIO_API_KEY_SID || ''), secK = String(env.TWILIO_API_KEY_SECRET || '');
    if (!sidK || !secK || !env.TWILIO_ACCOUNT_SID) return cj({ error: 'Phone line not configured yet' }, 503);
    const acctSid = String(env.TWILIO_ACCOUNT_SID);
    const ident = 'axx-' + await twHash(acct.e);
    const nowI = Math.floor(Date.now() / 1000);
    const b64u = function (o) { return btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
    const voiceGrants = { incoming: { allow: true } };
    try { const aps = await twTwiMLApp(env, acctSid, sidK, secK); if (aps) voiceGrants.outgoing = { application_sid: aps }; } catch (eO) {}
    const payload = { jti: sidK + '-' + nowI, iss: sidK, sub: acctSid, nbf: nowI, exp: nowI + 3600, grants: { identity: ident, voice: voiceGrants } };
    const data = b64u({ alg: 'HS256', typ: 'JWT', cty: 'twilio-fpa;v=1' }) + '.' + b64u(payload);
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secK), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
    let raw = ''; for (let i = 0; i < sig.length; i++) raw += String.fromCharCode(sig[i]);
    const sigB = btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return cj({ ok: true, token: data + '.' + sigB, identity: ident });
  }
  if (path === '/api/cad/action') {
    const kind = String(b.kind || '');
    const st = await cadState(env, agency);
    if (kind === 'radiojoin' || kind === 'radiopoll' || kind === 'radiosig' || kind === 'radiotalk' || kind === 'radioleave' || kind === 'radiolist') {
      if (!isDispatch && (acct.roles || []).indexOf('responder') < 0) return cj({ error: 'radio is for dispatchers and responders' }, 403);
      let v = await radGet(env, agency); if (!v || typeof v !== 'object' || !v.on) v = { on: {}, sig: {} };
      radPrune(v);
      const cid = String(b.cid || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 40);
      if (kind === 'radiojoin') {
        if (!cid) return cj({ error: 'bad cid' }, 400);
        v.on[cid] = { e: acct.e, n: acct.n, r: (acct.roles || [])[0] || '', ts: Date.now(), talk: 0, talkAt: 0, link: 0 };
        const peers = Object.keys(v.on).filter(function (x) { return x !== cid; }).map(function (x) { return { cid: x, n: v.on[x].n, e: v.on[x].e, ts: v.on[x].ts || 0 }; });
        await radPut(env, agency, v);
        return cj({ ok: true, cid: cid, peers: peers, talk: radTalker(v) });
      }
      if (kind === 'radiolist') return cj({ ok: true, on: Object.keys(v.on).map(function (x) { return { cid: x, n: v.on[x].n, e: v.on[x].e, r: v.on[x].r, talk: v.on[x].talk ? 1 : 0, link: v.on[x].link || 0, ts: v.on[x].ts || 0 }; }), talk: radTalker(v) });
      const me = v.on[cid];
      if (!me) return cj({ ok: true, gone: 1 });
      if (kind === 'radiopoll') {
        me.ts = Date.now();
        if (b.link != null) me.link = Math.max(0, Math.min(9, Number(b.link) | 0));
        const out = { ok: true, on: Object.keys(v.on).map(function (x) { return { cid: x, n: v.on[x].n, e: v.on[x].e, r: v.on[x].r, talk: v.on[x].talk ? 1 : 0, link: v.on[x].link || 0, ts: v.on[x].ts || 0 }; }), sig: (v.sig[cid] || []), talk: radTalker(v) };
        v.sig[cid] = [];
        await radPut(env, agency, v);
        return cj(out);
      }
      if (kind === 'radiosig') {
        const to = String(b.to || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 40);
        if (!to || !v.on[to] || to === cid) return cj({ error: 'peer gone' }, 404);
        v.sig[to] = v.sig[to] || [];
        v.sig[to].push({ f: cid, d: b.d, ts: Date.now() });
        while (v.sig[to].length > 40) v.sig[to].shift();
        await radPut(env, agency, v);
        return cj({ ok: true });
      }
      if (kind === 'radiotalk') {
        if (b.talk) {
          const cur = radTalker(v);
          if (cur && cur !== cid) return cj({ error: 'busy', who: (v.on[cur] && v.on[cur].n) || '' });
          me.talk = 1; me.talkAt = Date.now();
        } else { me.talk = 0; }
        await radPut(env, agency, v);
        return cj({ ok: true, talk: radTalker(v) });
      }
      if (kind === 'radioleave') {
        delete v.on[cid]; delete v.sig[cid];
        await radPut(env, agency, v);
        return cj({ ok: true });
      }
    }
    if (kind === 'sightpush' || kind === 'sightcams' || kind === 'sightpull') {
      if (!isDispatch && (acct.roles || []).indexOf('responder') < 0) return cj({ error: 'no access' }, 403);
      if (kind === 'sightpush') {
        const fdata = String(b.b || '');
        if (!fdata) return cj({ error: 'no frame' }, 400);
        if (fdata.length > 280000) return cj({ error: 'frame too large' }, 413);
        const funit = (String(b.unit || '').slice(0, 40)) || acct.n;
        try { await cadStub(env, agency).fetch('https://cad.do/frame', { method: 'POST', body: JSON.stringify({ ag: agency, unit: funit, b: fdata, mode: String(b.mode || '').slice(0, 20), by: acct.n, call: String(b.call || '').slice(0, 40) }) }); } catch (e) {}
        return cj({ ok: true });
      }
      if (kind === 'sightcams') {
        let clist = [];
        try { const cr = await cadStub(env, agency).fetch('https://cad.do/frame?ag=' + encodeURIComponent(agency)); if (cr.ok) { const cj2 = await cr.json(); clist = (cj2 && cj2.list) || []; } } catch (e) {}
        return cj({ ok: true, list: clist });
      }
      let cfr = null;
      try { const cr2 = await cadStub(env, agency).fetch('https://cad.do/frame?ag=' + encodeURIComponent(agency) + '&u=' + encodeURIComponent(String(b.unit || ''))); if (cr2.ok) cfr = await cr2.json(); } catch (e) {}
      return cj({ ok: true, f: cfr });
    }
    if (kind === 'unitstatus') {
      const unit = st.units.filter(function(x) { return x.id === String(b.unitId || ''); })[0];
      if (!unit) return cj({ error: 'unit not found' }, 404);
      if (!isDispatch && unit.email !== acct.e) return cj({ error: 'only dispatch can change other units' }, 403);
      const stn = String(b.st || '');
      if (UNIT_STATUSES.indexOf(stn) < 0) return cj({ error: 'bad status' }, 400);
      unit.st = stn; unit.seen = Date.now();
      if (stn !== 'enroute' && stn !== 'onscene') {
        (unit.calls || []).forEach(function(cid) {
          const c = st.calls.filter(function(x) { return x.id === cid; })[0];
          if (c) { c.assigned = (c.assigned || []).filter(function(y) { return y !== unit.id; }); }
        });
        unit.calls = [];
      }
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'newuser') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || ''), nm = String(b.name || '').trim().slice(0, 40);
      const role = String(b.role || 'dispatch');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return cj({ error: 'Enter a valid email' }, 400);
      if (pw.length < 8) return cj({ error: 'Password needs at least 8 characters' }, 400);
      if (!nm) return cj({ error: 'Name is required' }, 400);
      if (['dispatch', 'responder'].indexOf(role) < 0) return cj({ error: 'bad role' }, 400);
      if (await cadAcct(env, email)) return cj({ error: 'That email already has a CAD account' }, 409);
      const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      const rec = { e: email, n: nm, hash: await hashPassword(pw, salt), salt: salt, roles: role === 'responder' ? ['responder'] : ['dispatch'], agency: agency, created: new Date().toISOString(), tokens: {} };
      await cadPut(env, rec);
      return cj({ ok: true, state: st });
    }
    if (kind === 'listusers') {
      const out = [];
      try { const l = await env.ACCOUNTS.list({ prefix: 'cad:' }); for (const k of l.keys) { if (k.name.indexOf('@') >= 0) { try { const d = JSON.parse(await env.ACCOUNTS.get(k.name) || '{}'); if (cadAg(d) === agency) out.push({ email: d.e, name: d.n || '', roles: d.roles || [] }); } catch (e) {} } } } catch (e) {}
      return cj({ ok: true, users: out });
    }
    if (kind === 'deluser') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const em = String(b.email || '').trim().toLowerCase();
      const a2 = await cadAcct(env, em);
      if (!a2 || cadAg(a2) !== agency) return cj({ error: 'not found' }, 404);
      if ((a2.roles || []).indexOf('admin') >= 0) return cj({ error: 'cannot remove an admin' }, 400);
      await env.ACCOUNTS.delete('cad:' + em);
      return cj({ ok: true, state: st });
    }
    if (kind === 'agset') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const agKey = 'cad:ag:' + agency;
      let aj = {}; try { aj = JSON.parse(await env.ACCOUNTS.get(agKey) || '{}'); } catch (e) {}
      if (b.dph != null) aj.dph = String(b.dph || '').trim().slice(0, 40);
      if (b.dem != null) aj.dem = String(b.dem || '').trim().toLowerCase().slice(0, 80);
      await env.ACCOUNTS.put(agKey, JSON.stringify(aj));
      return cj({ ok: true, dph: aj.dph || '', dem: aj.dem || '' });
    }
    if (kind === 'pnew') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const nm = String(b.name || '').trim().slice(0, 40);
      if (nm.length < 2) return cj({ error: 'Name is required' }, 400);
      st.personnel = Array.isArray(st.personnel) ? st.personnel : [];
      if (st.personnel.length >= 200) return cj({ error: 'Personnel list is full' }, 400);
      const roles = (Array.isArray(b.roles) ? b.roles : []).filter(function (x) { return ['dispatch', 'admin', 'responder', 'driver'].indexOf(x) >= 0; });
      st.seq = st.seq || {}; st.seq.p = (st.seq.p || 0) + 1;
      const p = { id: 'P' + st.seq.p, n: nm, cs: String(b.cs || '').trim().slice(0, 24), ph: String(b.ph || '').trim().slice(0, 24), e: String(b.e || '').trim().toLowerCase().slice(0, 80), roles: roles, lu: 0, created: Date.now() };
      p.rk = String(b.rk || '').trim().slice(0, 40); p.ti = String(b.ti || '').trim().slice(0, 60);
      p.bg = String(b.bg || '').trim().slice(0, 24);
      st.personnel.push(p);
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'pupd') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      st.personnel = Array.isArray(st.personnel) ? st.personnel : [];
      const p = st.personnel.filter(function (x) { return x.id === String(b.id || ''); })[0];
      if (!p) return cj({ error: 'person not found' }, 404);
      const nm = String(b.name == null ? p.n : b.name).trim().slice(0, 40);
      if (nm.length < 2) return cj({ error: 'Name is required' }, 400);
      const em = String(b.e == null ? p.e : b.e).trim().toLowerCase().slice(0, 80);
      if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return cj({ error: 'Enter a valid email' }, 400);
      if (p.lu && em !== p.e) return cj({ error: 'This person already signs in with ' + p.e + '; delete the login before changing the email' }, 400);
      const roles = Array.isArray(b.roles) ? b.roles.filter(function (x) { return ['dispatch', 'admin', 'responder', 'driver'].indexOf(x) >= 0; }) : (p.roles || []);
      p.n = nm; p.cs = String(b.cs == null ? p.cs : b.cs).trim().slice(0, 24); p.ph = String(b.ph == null ? p.ph : b.ph).trim().slice(0, 24); p.e = em; p.roles = roles; p.rk = String(b.rk == null ? (p.rk || '') : b.rk).trim().slice(0, 40); p.ti = String(b.ti == null ? (p.ti || '') : b.ti).trim().slice(0, 60);
      p.bg = String(b.bg == null ? (p.bg || '') : b.bg).trim().slice(0, 24);
      const bphIn = b.phot == null ? null : String(b.phot || '');
      if (bphIn !== null) { if (bphIn !== '' && !/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+\/=]+$/.test(bphIn)) return cj({ error: 'Pick a photo file (PNG, JPG or WebP)' }, 400); if (bphIn.length > 200000) return cj({ error: 'Photo is too large - pick a smaller one' }, 400); p.phot = bphIn; }
      if (p.lu) { try { const a2 = await cadAcct(env, p.e); if (a2 && a2.p === p.id) { a2.n = nm; if (roles.length) a2.roles = roles; await cadPut(env, a2); } } catch (e2) {} }
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'pdel') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      st.personnel = Array.isArray(st.personnel) ? st.personnel : [];
      const p = st.personnel.filter(function (x) { return x.id === String(b.id || ''); })[0];
      if (!p) return cj({ error: 'person not found' }, 404);
      if (p.lu) { try { const a2 = await cadAcct(env, p.e); if (a2 && a2.p === p.id) await env.ACCOUNTS.delete('cad:' + p.e); } catch (e2) {} }
      (st.units || []).forEach(function (u2) { if (u2.p) u2.p = u2.p.filter(function (y) { return y !== p.id; }); });
      st.personnel = st.personnel.filter(function (x) { return x.id !== p.id; });
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'plogin') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      st.personnel = Array.isArray(st.personnel) ? st.personnel : [];
      const p = st.personnel.filter(function (x) { return x.id === String(b.id || ''); })[0];
      if (!p) return cj({ error: 'person not found' }, 404);
      if (p.lu) return cj({ error: 'This person already has a login' }, 409);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.e || '')) return cj({ error: 'Add an email to this person first' }, 400);
      const pw = String(b.pw || '');
      if (pw.length < 8) return cj({ error: 'Password needs at least 8 characters' }, 400);
      if (await cadAcct(env, p.e)) return cj({ error: 'That email already has a CAD account' }, 409);
      const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      const rec = { e: p.e, n: p.n, hash: await hashPassword(pw, salt), salt: salt, roles: (p.roles && p.roles.length) ? p.roles : ['responder'], agency: agency, created: new Date().toISOString(), tokens: {}, p: p.id };
      await cadPut(env, rec);
      p.lu = 1;
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    const isResp = (acct.roles || []).indexOf('responder') >= 0;
    const selfU = (st.units || []).filter(function (x) { return x.id === String(b.unitId || ''); })[0];
    const respSelf = isResp && kind === 'assign' && selfU && selfU.email === acct.e;
    if (!isDispatch && !(isResp && (kind === 'note' || kind === 'catt' || kind === 'stmt' || kind === 'sightvehicle' || kind === 'casecreate' || kind === 'caseget' || kind === 'caseck' || kind === 'msgsin' || kind === 'msgsread' || kind === 'sightsave' || kind === 'sightlist' || kind === 'sightget' || kind === 'sightev' || kind === 'sightevget' || kind === 'sightbolo' || kind.indexOf('rec') === 0)) && !respSelf) return cj({ error: 'dispatcher role required' }, 403);
    if (kind === 'drvproof') {
      const uid = String(b.unitId || '');
      const unit = (st.units || []).filter(function (x) { return x.id === uid; })[0];
      if (!unit) return cj({ error: 'unit not found' }, 404);
      const em = String(unit.email || '').toLowerCase().trim();
      if (!em) return cj({ error: 'This unit is not linked to a driver account' }, 400);
      if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
      const ol = await env.ACCOUNTS.list({ prefix: 'off:' });
      let best = null, act = null;
      for (const k of ol.keys) {
        try {
          const o = JSON.parse(await env.ACCOUNTS.get(k.name) || 'null');
          if (!o || o.by !== em) continue;
          if (o.st === 'claimed') { if (!act || (o.claimedAtMs || 0) > (act.claimedAtMs || 0)) act = o; }
          else if (o.st === 'done') { if (!best || (o.claimedAtMs || o.atMs || 0) > (best.claimedAtMs || best.atMs || 0)) best = o; }
        } catch (e2) {}
      }
      const o = act || best;
      if (!o) return cj({ error: 'No delivery orders on file for this unit' }, 404);
      let photo = false;
      try { const pl = await env.ACCOUNTS.list({ prefix: 'dph:' + o.oid }); photo = pl.keys.length > 0; } catch (e2) {}
      return cj({ ok: true, proof: { oid: o.oid, active: o.st === 'claimed', st: o.st, r: o.r || '', raddr: o.raddr || '', caddr: o.caddr || '', claimedAtMs: o.claimedAtMs || null, arrivedMs: o.arrivedMs || null, placedMs: o.placedMs || null, pickedMs: o.pickedMs || null, pay: o.pay || '', cashMs: o.cashMs || null, photo: photo } });
    }
    if (kind === 'oredraw') {
      const uid = String(b.unitId || '');
      const unit = (st.units || []).filter(function (x) { return x.id === uid; })[0];
      if (!unit) return cj({ error: 'unit not found' }, 404);
      const em = String(unit.email || '').toLowerCase().trim();
      if (!em) return cj({ error: 'This unit is not linked to a driver account' }, 400);
      if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
      const ol = await env.ACCOUNTS.list({ prefix: 'off:' });
      let act = null;
      for (const k of ol.keys) {
        try {
          const o = JSON.parse(await env.ACCOUNTS.get(k.name) || 'null');
          if (o && o.by === em && o.st === 'claimed' && (!act || (o.claimedAtMs || 0) > (act.claimedAtMs || 0))) act = o;
        } catch (e2) {}
      }
      if (!act) return cj({ error: 'No active delivery to redraw for this unit' }, 404);
      act.redrawMs = Date.now();
      await putOff(env, act);
      const pings = [];
      for (const pk of ['psub:', 'csub:']) {
        try {
          const s = JSON.parse(await env.ACCOUNTS.get(pk + em) || 'null');
          if (s && s.e && String(s.e).indexOf('https://') === 0) pings.push(await sendPush(env, { e: s.e, k: pk + em }));
        } catch (e2) {}
      }
      return cj({ ok: true, redrawn: act.oid, pings: pings });
    }
    if (kind === 'newcall') {
      let type = String(b.type || 'other').trim().slice(0, 60) || 'other';
      const lt = type.toLowerCase();
      if (CALL_TYPES.indexOf(lt) >= 0) type = lt;
      st.seq = st.seq || {}; st.seq.call = (st.seq.call || 1000) + 1;
      const c = { id: 'C-' + st.seq.call, type: type, prio: cadPrio(b.prio), addr: String(b.addr || '').slice(0, 200), notes: String(b.notes || '').slice(0, 600), cf: String(b.cf || '').trim().slice(0, 40), cl: String(b.cl || '').trim().slice(0, 40), cp: String(b.cp || '').trim().slice(0, 30), ce: String(b.ce || '').trim().toLowerCase().slice(0, 80), status: 'open', openedAt: Date.now(), by: acct.n, assigned: [] };
      cadStSeed(st, agency);
      const sid4 = String(b.station || '').trim();
      const s4 = sid4 ? (cadStByName(st, sid4) || (st.stations || []).filter(function (x) { return x.id === sid4; })[0]) : cadStByName(st, 'Vanguard Station');
      if (s4) { c.station = s4.id; c.stn = s4.name; }
      if (isFinite(parseFloat(b.lat)) && isFinite(parseFloat(b.lng))) { c.lat = Math.round(parseFloat(b.lat) * 1e5) / 1e5; c.lng = Math.round(parseFloat(b.lng) * 1e5) / 1e5; }
      st.calls.push(c);
      await cadSave(env, st, agency);
      return cj({ ok: true, call: c, state: st });
    }
    if (kind === 'agencies') {
      const out = [];
      try { const l = await env.ACCOUNTS.list({ prefix: 'cad:ag:' }); for (const k of l.keys) { try { const d = JSON.parse(await env.ACCOUNTS.get(k.name) || '{}'); if (d.ag) out.push({ ag: d.ag, name: d.name || d.ag }); } catch (e) {} } } catch (e) {}
      out.sort(function (x, y) { var a2 = String(x.name).toLowerCase(), b2 = String(y.name).toLowerCase(); return a2 < b2 ? -1 : (a2 > b2 ? 1 : 0); });
      return cj({ ok: true, agencies: out });
    }

    if (kind === 'agencylist') {
      st.agencies = Array.isArray(st.agencies) ? st.agencies : [];
      let dirty = false;
      try {
        const l = await env.ACCOUNTS.list({ prefix: 'cad:ag:' });
        for (const k of l.keys) {
          try {
            const d = JSON.parse(await env.ACCOUNTS.get(k.name) || '{}');
            if (!d.ag) continue;
            const have = st.agencies.filter(function (a) { return a.ag === d.ag; })[0];
            if (!have) {
              st.seq = st.seq || {}; st.seq.a = (st.seq.a || 0) + 1;
              st.agencies.push({ id: 'A' + st.seq.a, ag: d.ag, name: d.name || d.ag, onCad: 1, nums: [], addrs: [], prs: [], notes: '', by: 'system', created: Date.now() });
              dirty = true;
            } else { const nm2 = d.name || d.ag; if (have.name !== nm2) { have.name = nm2; dirty = true; } }
          } catch (e) {}
        }
      } catch (e) {}
      if (dirty) await cadSave(env, st, agency);
      return cj({ ok: true, agencies: st.agencies });
    }
    if (kind === 'agencyadd') {
      if (!isDispatch) return cj({ error: 'dispatcher role required' }, 403);
      const nm = String(b.name || '').trim().slice(0, 60);
      if (nm.length < 2) return cj({ error: 'Agency name is required' }, 400);
      st.agencies = Array.isArray(st.agencies) ? st.agencies : [];
      if (st.agencies.length >= 300) return cj({ error: 'Agency list is full' }, 400);
      const nums = (Array.isArray(b.nums) ? b.nums : []).slice(0, 12).map(function (x) { return { n: String((x && x.n) || '').trim().slice(0, 24), w: String((x && x.w) || '').trim().slice(0, 60) }; }).filter(function (x) { return x.n; });
      const addrs = (Array.isArray(b.addrs) ? b.addrs : []).slice(0, 12).map(function (x) { return { a: String((x && x.a) || '').trim().slice(0, 160), t: String((x && x.t) || '').trim().slice(0, 60) }; }).filter(function (x) { return x.a; });
      st.seq = st.seq || {}; st.seq.a = (st.seq.a || 0) + 1;
      const prs = (Array.isArray(b.prs) ? b.prs : []).slice(0, 60).map(function (x) { return { n: String((x && x.n) || '').trim().slice(0, 60), bd: String((x && x.bd) || '').trim().slice(0, 24), v: String((x && x.v) || '').trim().slice(0, 80), r: String((x && x.r) || '').trim().slice(0, 40) }; }).filter(function (x) { return x.n; });
      const stnA = (Array.isArray(b.stns) ? b.stns : []).slice(0, 20).map(function (x) { return { n: String((x && x.n) || '').trim().slice(0, 60), d: String((x && x.d) || '').trim().slice(0, 60) }; }).filter(function (x) { return x.n; });
      const rec = { id: 'A' + st.seq.a, ag: '', name: nm, onCad: 0, nums: nums, addrs: addrs, stns: stnA, prs: prs, notes: String(b.notes || '').trim().slice(0, 600), by: acct.n, created: Date.now() };
      st.agencies.push(rec);
      await cadSave(env, st, agency);
      return cj({ ok: true, agency: rec, state: st });
    }
    if (kind === 'agencyupd') {
      if (!isDispatch) return cj({ error: 'dispatcher role required' }, 403);
      const rec = (st.agencies || []).filter(function (a) { return a.id === String(b.agId || ''); })[0];
      if (!rec) return cj({ error: 'agency not found' }, 404);
      if (b.name !== undefined) { const nm = String(b.name).trim().slice(0, 60); if (nm.length < 2) return cj({ error: 'Agency name is required' }, 400); if (!rec.ag) rec.name = nm; }
      if (Array.isArray(b.nums)) rec.nums = b.nums.slice(0, 12).map(function (x) { return { n: String((x && x.n) || '').trim().slice(0, 24), w: String((x && x.w) || '').trim().slice(0, 60) }; }).filter(function (x) { return x.n; });
      if (Array.isArray(b.addrs)) rec.addrs = b.addrs.slice(0, 12).map(function (x) { return { a: String((x && x.a) || '').trim().slice(0, 160), t: String((x && x.t) || '').trim().slice(0, 60) }; }).filter(function (x) { return x.a; });
      if (Array.isArray(b.prs)) rec.prs = b.prs.slice(0, 60).map(function (x) { return { n: String((x && x.n) || '').trim().slice(0, 60), bd: String((x && x.bd) || '').trim().slice(0, 24), v: String((x && x.v) || '').trim().slice(0, 80), r: String((x && x.r) || '').trim().slice(0, 40) }; }).filter(function (x) { return x.n; });
      if (Array.isArray(b.stns)) rec.stns = b.stns.slice(0, 20).map(function (x) { return { n: String((x && x.n) || '').trim().slice(0, 60), d: String((x && x.d) || '').trim().slice(0, 60) }; }).filter(function (x) { return x.n; });
      if (b.notes !== undefined) rec.notes = String(b.notes).trim().slice(0, 600);
      await cadSave(env, st, agency);
      return cj({ ok: true, agency: rec, state: st });
    }
    if (kind === 'agencydel') {
      if (!isDispatch) return cj({ error: 'dispatcher role required' }, 403);
      const i = (st.agencies || []).findIndex(function (a) { return a.id === String(b.agId || ''); });
      if (i < 0) return cj({ error: 'agency not found' }, 404);
      if (st.agencies[i].ag) return cj({ error: 'This agency runs on the CAD and is managed automatically' }, 400);
      st.agencies.splice(i, 1);
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'stationlist') {
      const sd0 = cadStSeed(st, agency);
      if (sd0) await cadSave(env, st, agency);
      return cj({ ok: true, stations: st.stations || [], state: st });
    }
    if (kind === 'stationadd') {
      if (!isDispatch) return cj({ error: 'dispatcher role required' }, 403);
      cadStSeed(st, agency);
      const nm5 = String(b.name || '').trim().slice(0, 60);
      if (nm5.length < 2) return cj({ error: 'Station name is required' }, 400);
      if ((st.stations || []).some(function (x) { return String(x.name).toLowerCase() === nm5.toLowerCase(); })) return cj({ error: 'That station already exists' }, 400);
      if (st.stations.length >= 60) return cj({ error: 'Station list is full' }, 400);
      st.seq = st.seq || {}; st.seq.s = (st.seq.s || 0) + 1;
      const rec5 = { id: 'S' + st.seq.s, name: nm5, by: acct.n, created: Date.now() };
      st.stations.push(rec5);
      await cadSave(env, st, agency);
      return cj({ ok: true, station: rec5, state: st });
    }
    if (kind === 'stationedit') {
      if (!isDispatch) return cj({ error: 'dispatcher role required' }, 403);
      const rec6 = (st.stations || []).filter(function (x) { return x.id === String(b.stId || ''); })[0];
      if (!rec6) return cj({ error: 'station not found' }, 404);
      const nm6 = String(b.name || '').trim().slice(0, 60);
      if (nm6.length < 2) return cj({ error: 'Station name is required' }, 400);
      rec6.name = nm6;
      (st.calls || []).forEach(function (c) { if (c.station === rec6.id) c.stn = nm6; });
      await cadSave(env, st, agency);
      return cj({ ok: true, station: rec6, state: st });
    }
    if (kind === 'stationdel') {
      if (!isDispatch) return cj({ error: 'dispatcher role required' }, 403);
      const i6 = (st.stations || []).findIndex(function (x) { return x.id === String(b.stId || ''); });
      if (i6 < 0) return cj({ error: 'station not found' }, 404);
      st.stations.splice(i6, 1);
      (st.calls || []).forEach(function (c) { if (c.station === String(b.stId || '')) { delete c.station; c.stn = ''; } });
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'callstation') {
      const c7 = st.calls.filter(function (x) { return x.id === String(b.callId || ''); })[0];
      if (!c7) return cj({ error: 'call not found' }, 404);
      const sid7 = String(b.stId || '').trim();
      if (!sid7) { delete c7.station; c7.stn = ''; }
      else {
        const s7 = (st.stations || []).filter(function (x) { return x.id === sid7; })[0];
        if (!s7) return cj({ error: 'station not found' }, 404);
        c7.station = s7.id; c7.stn = s7.name;
      }
      c7.editedBy = acct.n; c7.editedAt = Date.now();
      await cadSave(env, st, agency);
      return cj({ ok: true, call: c7, state: st });
    }
    if (kind === 'cagentag') {
      if (!isDispatch) return cj({ error: 'dispatcher role required' }, 403);
      const c = st.calls.filter(function (x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      let rec = (st.agencies || []).filter(function (a) { return a.id === String(b.agId || ''); })[0];
      if (!rec && String(b.ag || '').trim()) {
        const slug = String(b.ag).trim().toLowerCase();
        rec = (st.agencies || []).filter(function (a) { return a.ag === slug; })[0];
        if (!rec) {
          let nm = slug;
          try { const ar = await env.ACCOUNTS.get('cad:ag:' + slug); if (ar) nm = JSON.parse(ar).name || slug; } catch (e) {}
          st.seq = st.seq || {}; st.seq.a = (st.seq.a || 0) + 1;
          rec = { id: 'A' + st.seq.a, ag: slug, name: nm, onCad: 1, nums: [], addrs: [], prs: [], notes: '', by: acct.n, created: Date.now() };
          (st.agencies = st.agencies || []).push(rec);
        }
      }
      if (!rec) return cj({ error: 'agency not found' }, 404);
      c.agtags = Array.isArray(c.agtags) ? c.agtags : [];
      if (c.agtags.length >= 40) return cj({ error: 'Too many agencies on one call' }, 400);
      const offs = (Array.isArray(b.off) ? b.off : []).slice(0, 20).map(function (x) { return { n: String((x && x.n) || '').trim().slice(0, 60), bd: String((x && x.bd) || '').trim().slice(0, 24), v: String((x && x.v) || '').trim().slice(0, 80), r: String((x && x.r) || '').trim().slice(0, 40) }; }).filter(function (x) { return x.n; });
      st.seq = st.seq || {}; st.seq.t = (st.seq.t || 0) + 1;
      const t = { id: 'T' + st.seq.t, agId: rec.id, agn: rec.name, onc: rec.onCad ? 1 : 0, cfs: String(b.cfs || '').trim().slice(0, 40), inc: String(b.inc || '').trim().slice(0, 40), stn: String(b.stn || '').trim().slice(0, 60), off: offs, by: acct.n, at: Date.now() };
      c.agtags.push(t);
      let pd = false;
      (t.off || []).forEach(function (o) { if (!rec.prs.some(function (p) { return p.n === o.n && p.bd === o.bd; })) { rec.prs.push({ n: o.n, bd: o.bd, v: o.v, r: o.r }); if (rec.prs.length > 60) rec.prs.shift(); pd = true; } });
      (c.notesLog = c.notesLog || []).push({ by: acct.n, at: Date.now(), txt: 'Agency on call: ' + rec.name + (t.cfs ? ' · CFS ' + t.cfs : '') + (t.inc ? ' · INC ' + t.inc : '') + (t.stn ? ' · ' + t.stn : '') + ((t.off || []).length ? ' · ' + t.off.map(function (o) { return o.n; }).join(', ') : '') });
      await cadSave(env, st, agency);
      return cj({ ok: true, tag: t, state: st });
    }
    if (kind === 'cagentagdel') {
      if (!isDispatch) return cj({ error: 'dispatcher role required' }, 403);
      const c = st.calls.filter(function (x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      c.agtags = (c.agtags || []).filter(function (t) { return t.id !== String(b.tagId || ''); });
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'calltransfer') {
      if (!isDispatch) return cj({ error: 'dispatcher role required' }, 403);
      const toAg = String(b.toAg || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
      if (!toAg || toAg === agency) return cj({ error: 'Pick a different agency' }, 400);
      let agn = toAg;
      try { const ar = await env.ACCOUNTS.get('cad:ag:' + toAg); if (!ar) return cj({ error: 'That agency is not on the CAD' }, 404); agn = JSON.parse(ar).name || toAg; } catch (e) { return cj({ error: 'That agency is not on the CAD' }, 404); }
      const c = st.calls.filter(function (x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      let st2 = null;
      try { const r = await cadStub(env, toAg).fetch('https://cad.do/get', { method: 'POST', body: JSON.stringify({ k: cadStKey(toAg) }) }); if (r.ok) st2 = await r.json(); } catch (e) { st2 = null; }
      if (!st2 || typeof st2 !== 'object') st2 = { units: [], calls: [], seq: { call: 1000 }, ts: 0 };
      st2.units = Array.isArray(st2.units) ? st2.units.slice(0, 120) : [];
      st2.calls = Array.isArray(st2.calls) ? st2.calls.slice(-200) : [];
      st2.seq = st2.seq || {}; st2.seq.call = (st2.seq.call || 1000) + 1;
      st2.rev = (st2.rev || 0) + 1;
      let ourName = agency;
      try { const o = await env.ACCOUNTS.get('cad:ag:' + agency); if (o) ourName = JSON.parse(o).name || agency; } catch (e) {}
      const nc = { id: 'C-' + st2.seq.call, type: c.type, prio: c.prio, addr: c.addr, notes: ('Transferred from ' + ourName + ' by ' + acct.n + (c.num ? ' · original incident #' + c.num : '') + '. ' + (c.notes || '')).slice(0, 600), cf: c.cf, cl: c.cl, cp: c.cp, ce: c.ce, status: 'open', openedAt: Date.now(), by: acct.n, assigned: [], xfrom: agency, xid: c.id };
      if (c.asst) nc.asst = c.asst;
      if (isFinite(parseFloat(c.lat)) && isFinite(parseFloat(c.lng))) { nc.lat = c.lat; nc.lng = c.lng; }
      st2.calls.push(nc);
      try { await cadStub(env, toAg).fetch('https://cad.do/save', { method: 'POST', body: JSON.stringify({ op: 'save', k: cadStKey(toAg), v: st2, rk: 'cad:rev:' + toAg }) }); } catch (e) { return cj({ error: 'Could not reach the other agency' }, 502); }
      c.xto = { ag: toAg, agn: agn, at: Date.now(), by: acct.n, cid: nc.id };
      (c.notesLog = c.notesLog || []).push({ by: acct.n, at: Date.now(), txt: 'Call transferred to ' + agn + ' (their call ' + nc.id + ')' });
      await cadSave(env, st, agency);
      return cj({ ok: true, theirs: nc.id, state: st });
    }
    if (kind === 'callimport') {
      const items = Array.isArray(b.calls) ? b.calls.slice(0, 100) : [];
      if (!items.length) return cj({ error: 'No calls found in the file' }, 400);
      const arch = !!b.arch;
      st.seq = st.seq || {};
      let added = 0;
      for (const it of items) {
        if (!it || typeof it !== 'object') continue;
        let type = String(it.type || 'other').trim().slice(0, 60) || 'other';
        const lt = type.toLowerCase();
        if (CALL_TYPES.indexOf(lt) >= 0) type = lt;
        st.seq.call = (st.seq.call || 1000) + 1;
        const dt = arch && isFinite(parseFloat(it.dt)) ? parseInt(parseFloat(it.dt), 10) : 0;
        cadStSeed(st, agency);
      const c = { id: 'C-' + st.seq.call, type: type, prio: cadPrio(it.prio), addr: String(it.addr || '').slice(0, 200), notes: String(it.notes || '').slice(0, 600), cf: String(it.cf || '').trim().slice(0, 40), cl: String(it.cl || '').trim().slice(0, 40), cp: String(it.cp || '').trim().slice(0, 30), ce: String(it.ce || '').trim().toLowerCase().slice(0, 80), status: arch ? 'closed' : 'open', openedAt: dt || Date.now(), by: acct.n, assigned: [] };
      const sv2 = cadStByName(st, 'Vanguard Station');
      if (sv2) { c.station = sv2.id; c.stn = sv2.name; }
        if (arch) { c.closedAt = dt || Date.now(); c.closedBy = acct.n; }
        const nn = String(it.num || '').trim().slice(0, 30); if (nn) c.num = nn;
        if (isFinite(parseFloat(it.lat)) && isFinite(parseFloat(it.lng))) { c.lat = Math.round(parseFloat(it.lat) * 1e5) / 1e5; c.lng = Math.round(parseFloat(it.lng) * 1e5) / 1e5; }
        st.calls.push(c); added++;
      }
      if (added) await cadSave(env, st, agency);
      return cj({ ok: true, added: added, state: st });
    }
    if (kind === 'reopen') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      c.status = 'open'; delete c.closedAt; delete c.closedBy;
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'closecall') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      c.status = 'closed'; c.closedAt = Date.now(); c.closedBy = acct.n;
      try { let agN0 = agency; try { const ar0 = JSON.parse(await env.ACCOUNTS.get('cad:ag:' + agency) || 'null'); if (ar0 && ar0.name) agN0 = ar0.name; } catch (ae0) {}
        let sf0 = []; try { sf0 = JSON.parse(await env.ACCOUNTS.get('cadshfeed') || '[]'); } catch (ae1) {}
        sf0.push({ id: c.id, ag: agency, an: agN0, ty: c.type, pr: c.prio, ar: c.addr, t: c.closedAt });
        await env.ACCOUNTS.put('cadshfeed', JSON.stringify(sf0.slice(-100))); } catch (fe0) {}
      (c.assigned || []).forEach(function(uid) {
        const u2 = st.units.filter(function(x) { return x.id === uid; })[0];
        if (u2) { u2.calls = (u2.calls || []).filter(function(y) { return y !== c.id; }); if (!(u2.calls || []).length && (u2.st === 'onscene' || u2.st === 'enroute')) u2.st = 'available'; }
      });
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'assign') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      const u2 = st.units.filter(function(x) { return x.id === String(b.unitId || ''); })[0];
      if (!c || !u2) return cj({ error: 'call or unit not found' }, 404);
      if (c.status !== 'open') return cj({ error: 'call is closed' }, 409);
      c.assigned = c.assigned || [];
      if (c.assigned.indexOf(u2.id) < 0) c.assigned.push(u2.id);
      u2.calls = u2.calls || [];
      if (u2.calls.indexOf(c.id) < 0) u2.calls.push(c.id);
      u2.seen = Date.now();
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'unassign') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      const u2 = st.units.filter(function(x) { return x.id === String(b.unitId || ''); })[0];
      if (c && u2) {
        c.assigned = (c.assigned || []).filter(function(y) { return y !== u2.id; });
        u2.calls = (u2.calls || []).filter(function(y) { return y !== c.id; });
        if (!(u2.calls || []).length && (u2.st === 'onscene' || u2.st === 'enroute')) u2.st = 'available';
        await cadSave(env, st, agency);
      }
      return cj({ ok: true, state: st });
    }
    if (kind === 'uupd') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const uu = st.units.filter(function(x) { return x.id === String(b.unitId || ''); })[0];
      if (!uu) return cj({ error: 'unit not found' }, 404);
      const un = String(b.name || '').trim().slice(0, 40);
      if (un.length >= 2) uu.name = un;
      if (['medic', 'engine', 'patrol', 'delivery', 'responder', 'supervisor', 'tow truck', 'ambulance', 'police', 'sheriff', 'fire truck', 'community response unit', 'community service unit', 'swat', 'roadside service vehicle'].indexOf(b.type) >= 0) uu.type = b.type;
      if (b.cs !== undefined) { const ucs = String(b.cs || '').trim().slice(0, 40); if (ucs) uu.cs = ucs; else delete uu.cs; }
      if (b.email !== undefined) {
        const ne = String(b.email || '').trim().toLowerCase().slice(0, 80);
        if (ne && ne.indexOf('@') < 0) return cj({ error: 'bad email' }, 400);
        const olde = String(uu.email || '').toLowerCase();
        uu.email = ne;
        if (ne) await cadSetUnitRef(env, ne, agency, uu.id);
        else if (olde) { try { const r = await cadUnitRef(env, olde); if (r && r.ag === agency && r.id === uu.id) await env.ACCOUNTS.delete('cad:um:' + olde); } catch (e2) {} }
      }
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'addunit') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const nm = String(b.name || '').trim().slice(0, 40);
      if (nm.length < 2) return cj({ error: 'unit name required' }, 400);
      const id = 'U' + (st.units.length + 1) + '-' + Math.floor(Math.random() * 90 + 10);
      const ue = String(b.email || '').trim().toLowerCase().slice(0, 80);
      if (ue && ue.indexOf('@') < 0) return cj({ error: 'bad email' }, 400);
      st.units.push({ id: id, name: nm, cs: nm, type: ['medic', 'engine', 'patrol', 'delivery', 'responder', 'supervisor', 'tow truck', 'ambulance', 'police', 'sheriff', 'fire truck', 'community response unit', 'community service unit', 'swat', 'roadside service vehicle'].indexOf(b.type) >= 0 ? b.type : 'responder', st: 'offduty', email: ue, calls: [], p: [], lat: null, lng: null, seen: 0 });
      if (ue) await cadSetUnitRef(env, ue, agency, id);
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'delunit') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const did = String(b.unitId || '');
      (st.personnel || []).forEach(function (x) { if (x.u === did) delete x.u; });
      st.units = st.units.filter(function(x) { return x.id !== did; });
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'linkunit') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const u2 = st.units.filter(function(x) { return x.id === String(b.unitId || ''); })[0];
      if (u2) { u2.email = String(b.email || '').trim().toLowerCase(); if (u2.email) await cadSetUnitRef(env, u2.email, agency, u2.id); await cadSave(env, st, agency); }
      return cj({ ok: true, state: st });
    }
    if (kind === 'punit') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      st.personnel = Array.isArray(st.personnel) ? st.personnel : [];
      const u2 = st.units.filter(function(x) { return x.id === String(b.unitId || ''); })[0];
      if (!u2) return cj({ error: 'unit not found' }, 404);
      const p = st.personnel.filter(function (x) { return x.id === String(b.personId || ''); })[0];
      if (!p) return cj({ error: 'person not found' }, 404);
      (st.units || []).forEach(function (u3) { if (u3.p) u3.p = u3.p.filter(function (y) { return y !== p.id; }); });
      if (b.remove) { delete p.u; }
      else {
        u2.p = (u2.p || []).filter(function (y) { return y !== p.id; });
        if (u2.p.length >= 2) return cj({ error: 'A unit holds up to 2 personnel' }, 400);
        u2.p.push(p.id); p.u = u2.id;
      }
      u2.seen = Date.now();
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'dispatch') {
      const u2 = st.units.filter(function(x) { return x.id === String(b.unitId || ''); })[0];
      if (!u2) return cj({ error: 'unit not found' }, 404);
      const lat = Number(b.lat), lng = Number(b.lng);
      if (!(isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return cj({ error: 'bad location' }, 400);
      u2.dest = { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, at: Date.now(), by: acct.n };
      if (u2.st === 'available' || u2.st === 'offduty') u2.st = 'enroute';
      u2.seen = Date.now();
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'undispatch') {
      const u2 = st.units.filter(function(x) { return x.id === String(b.unitId || ''); })[0];
      if (u2) { delete u2.dest; u2.seen = Date.now(); await cadSave(env, st, agency); }
      return cj({ ok: true, state: st });
    }
    if (kind === 'cedit') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || '') && x.status === 'open'; })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      if (b.type != null && String(b.type).trim()) {
        const lt = String(b.type).trim();
        if (CALL_TYPES.indexOf(lt.toLowerCase()) >= 0) c.type = lt.toLowerCase();
        else c.type = lt.slice(0, 60);
      }
      if (b.prio != null) c.prio = cadPrio(b.prio);
      if (b.addr != null) {
        const na = String(b.addr).trim().slice(0, 200);
        if (na && na !== c.addr) { c.addr = na; delete c.lat; delete c.lng; }
      }
      if (isFinite(parseFloat(b.lat)) && isFinite(parseFloat(b.lng))) { c.lat = Math.round(parseFloat(b.lat) * 1e5) / 1e5; c.lng = Math.round(parseFloat(b.lng) * 1e5) / 1e5; }
      if (b.notes != null) c.notes = String(b.notes).trim().slice(0, 600);
      if (b.cf != null) c.cf = String(b.cf).trim().slice(0, 40);
      if (b.cl != null) c.cl = String(b.cl).trim().slice(0, 40);
      if (b.cp != null) c.cp = String(b.cp).trim().slice(0, 30);
      if (b.ce != null) c.ce = String(b.ce).trim().toLowerCase().slice(0, 80);
      c.editedBy = acct.n; c.editedAt = Date.now();
      await cadSave(env, st, agency);
      return cj({ ok: true, call: c, state: st });
    }
    if (kind === 'cnum') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      if (!c.num) {
        const d = new Date(Date.now() - 7 * 3600 * 1000);
        const stamp = ('0' + (d.getUTCMonth() + 1)).slice(-2) + ('0' + d.getUTCDate()).slice(-2) + String(d.getUTCFullYear()).slice(2);
        c.num = String(Math.floor(1000 + Math.random() * 9000)) + stamp;
        await cadSave(env, st, agency);
      }
      return cj({ ok: true, num: c.num, state: st });
    }
    if (kind === 'note') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (c) { c.notesLog = c.notesLog || []; c.notesLog.push({ at: Date.now(), by: acct.n, txt: String(b.txt || '').slice(0, 300) }); c.notesLog = c.notesLog.slice(-30); await cadSave(env, st, agency); return cj({ ok: true, state: st }); }
      return cj({ error: 'call not found' }, 404);
    }
    if (kind === 'logdel') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const c2 = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c2) return cj({ error: 'call not found' }, 404);
      const at = Number(b.at) || 0;
      const i0 = (c2.notesLog || []).findIndex(function(n) { return Number(n.at) === at; });
      if (i0 < 0) return cj({ error: 'entry not found' }, 404);
      c2.notesLog.splice(i0, 1);
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st });
    }
    if (kind === 'sightsave') {
      if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
      const plate = String(b.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      let vin = String(b.vin || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (vin && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) vin = '';
      if (!vin && (plate.length < 4 || plate.length > 8)) return cj({ error: 'bad plate' }, 400);
      const conf = Math.max(0, Math.min(100, Math.round(Number(b.conf) || 0)));
      let thumb = String(b.thumb || '');
      if (thumb.indexOf('base64,') >= 0) thumb = thumb.slice(thumb.indexOf('base64,') + 7);
      if (!thumb || !/^[A-Za-z0-9+/=\s]+$/.test(thumb.slice(0, 80))) thumb = '';
      if (thumb.length > 500000) thumb = '';
      const at = Date.now();
      const sid = 'S' + at.toString(36) + Math.floor(Math.random() * 46656).toString(36);
      const callId = String(b.callId || '');
      const scan = { id: sid, plate: plate, vin: vin || null, conf: conf, state: String(b.vstate || '').slice(0, 4), make: String(b.make || '').slice(0, 40), model: String(b.model || '').slice(0, 60), color: String(b.color || '').slice(0, 20), lat: Number(b.lat) || null, lng: Number(b.lng) || null, spd: Number(b.spd) || null, hdg: Number(b.hdg) || null, by: acct.n, agency: agency, at: at, callId: callId || null, thumb: thumb };
      let idx = [];
      try { idx = JSON.parse(await env.ACCOUNTS.get('sightidx:' + agency) || '[]'); } catch (e) { idx = []; }
      const prior = idx.filter(function (x) { return x && x.plate === plate; }).slice(-5).reverse().map(function (x) { return { id: x.id, at: x.at, callId: x.callId || null, by: x.by || null }; });
      idx.push({ id: sid, plate: plate, at: at, callId: callId || null, by: acct.n });
      if (idx.length > 3000) idx = idx.slice(-3000);
      try { await env.ACCOUNTS.put('sightidx:' + agency, JSON.stringify(idx)); } catch (e2) {}
      try { await env.ACCOUNTS.put('sight:' + agency + ':' + sid, JSON.stringify(scan)); } catch (e3) {}
      const pkey = plate || ('VIN:' + vin);
      if (pkey) {
        let pidx = [];
        try { pidx = JSON.parse(await env.ACCOUNTS.get('sightplate:' + agency + ':' + pkey) || '[]'); } catch (epp1) { pidx = []; }
        pidx.push({ id: sid, at: at, lat: scan.lat, lng: scan.lng, spd: scan.spd, conf: conf, callId: callId || null, by: acct.n });
        if (pidx.length > 200) pidx = pidx.slice(-200);
        try { await env.ACCOUNTS.put('sightplate:' + agency + ':' + pkey, JSON.stringify(pidx)); } catch (epp2) {}
      }
      let boloHit = null;
      try {
        const bl = JSON.parse(await env.ACCOUNTS.get('sightbolo:' + agency) || '[]');
        const be = bl.filter(function (x) { return x && x.plate === plate; })[0];
        if (be) {
          boloHit = { id: 'H' + at.toString(36) + Math.floor(Math.random() * 46656).toString(36), plate: plate, boloId: be.id, reason: be.reason || '', scanId: sid, by: acct.n, lat: scan.lat, lng: scan.lng, at: at, callId: callId || null };
          let hl = [];
          try { hl = JSON.parse(await env.ACCOUNTS.get('sightbolohit:' + agency) || '[]'); } catch (e4) { hl = []; }
          hl.push(boloHit); hl = hl.slice(-200);
          try { await env.ACCOUNTS.put('sightbolohit:' + agency, JSON.stringify(hl)); } catch (e5) {}
          st.boloLast = { plate: plate, reason: boloHit.reason, by: acct.n, at: at, lat: scan.lat, lng: scan.lng, callId: callId || null };
          await cadSave(env, st, agency);
        }
      } catch (e6) {}
      if (callId) {
        const c = st.calls.filter(function (x) { return x.id === callId; })[0];
        if (c) { c.sights = (c.sights || []).filter(function (x) { return x && x.id; }); c.sights.push({ id: sid, plate: plate, by: acct.n, at: at }); c.sights = c.sights.slice(-40); await cadSave(env, st, agency); }
      }
      return cj({ ok: true, scan: { id: sid, plate: plate, conf: conf, at: at, callId: callId || null }, prior: prior, bolo: boloHit ? { plate: boloHit.plate, reason: boloHit.reason, by: boloHit.by, at: boloHit.at } : null });
    }
    if (kind === 'sightlist') {
      if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
      let idx = [];
      try { idx = JSON.parse(await env.ACCOUNTS.get('sightidx:' + agency) || '[]'); } catch (e) { idx = []; }
      const n = Math.max(1, Math.min(120, Number(b.n) || 60));
      const counts = {};
      idx.forEach(function (x) { if (x && x.plate) counts[x.plate] = (counts[x.plate] || 0) + 1; });
      return cj({ ok: true, scans: idx.slice(-n).reverse().map(function (x) { return { id: x.id, plate: x.plate, at: x.at, callId: x.callId || null, by: x.by || null, hits: counts[x.plate] || 1 }; }) });
    }
    if (kind === 'sightget') {
      if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
      let s = null;
      try { s = JSON.parse(await env.ACCOUNTS.get('sight:' + agency + ':' + String(b.id || '')) || 'null'); } catch (e) { s = null; }
      if (s) return cj({ ok: true, scan: s });
      return cj({ error: 'scan not found' }, 404);
    }
    if (kind === 'sightev') {
      if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
      const c = st.calls.filter(function (x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      const clip = function (k, n) { return String(b[k] || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n); };
      const ev = { id: 'E' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36), callId: c.id, agency: agency, by: acct.n, at: Date.now(), name: clip('name', 80), dob: clip('dob', 24), addr: clip('addr', 160), lic: clip('lic', 40), vmake: clip('vmake', 40), vmodel: clip('vmodel', 60), vcolor: clip('vcolor', 24), vplate: String(b.vplate || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), notes: clip('notes', 1000), lat: Number(b.lat) || null, lng: Number(b.lng) || null, atts: [] };
      const photos = Array.isArray(b.photos) ? b.photos.slice(0, 4) : [];
      for (let pi = 0; pi < photos.length; pi++) {
        let data = String(photos[pi] || '');
        if (data.indexOf('base64,') >= 0) data = data.slice(data.indexOf('base64,') + 7);
        if (!data || !/^[A-Za-z0-9+/=\s]+$/.test(data.slice(0, 80))) continue;
        if (data.length > 2800000) continue;
        const at2 = Date.now();
        const aid = 'A' + at2.toString(36) + Math.floor(Math.random() * 46656).toString(36);
        const asize = Math.floor(data.length * 3 / 4);
        try { await env.ACCOUNTS.put('cadatt:' + agency + ':' + c.id + ':' + aid, JSON.stringify({ k: 'photo', mime: 'image/jpeg', data: data, by: acct.n, at: at2, size: asize, sight: ev.id })); } catch (e2) { continue; }
        c.atts = (c.atts || []).filter(function (x) { return x && x.id; });
        c.atts.push({ id: aid, k: 'photo', mime: 'image/jpeg', by: acct.n, at: at2, size: asize });
        c.atts = c.atts.slice(-24);
        ev.atts.push(aid);
      }
      const hasP = ev.atts.length, hasId = (ev.name || ev.dob || ev.addr || ev.lic) ? 1 : 0, hasV = (ev.vmake || ev.vmodel || ev.vcolor || ev.vplate) ? 1 : 0, hasN = ev.notes ? 1 : 0;
      if (!hasP && !hasId && !hasV && !hasN) return cj({ error: 'nothing to save' }, 400);
      try { await env.ACCOUNTS.put('sightev:' + agency + ':' + ev.id, JSON.stringify(ev)); } catch (e3) { return cj({ error: 'could not store evidence' }, 500); }
      c.sightev = (c.sightev || []).filter(function (x) { return x && x.id; });
      c.sightev.push({ id: ev.id, at: ev.at, by: ev.by, p: hasP, idf: hasId, veh: hasV, nt: hasN });
      c.sightev = c.sightev.slice(-40);
      c.custody = (c.custody || []); c.custody.push({ at: ev.at, by: acct.n, act: 'added', what: 'Evidence pack ' + ev.id + (ev.name ? ' (' + ev.name + ')' : '') }); c.custody = c.custody.slice(-200);
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st, ev: { id: ev.id, at: ev.at, atts: ev.atts } });
    }
    if (kind === 'sightevget') {
      if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
      let ev2 = null;
      try { ev2 = JSON.parse(await env.ACCOUNTS.get('sightev:' + agency + ':' + String(b.id || '')) || 'null'); } catch (e) { ev2 = null; }
      if (ev2) return cj({ ok: true, ev: ev2 });
      return cj({ error: 'evidence not found' }, 404);
    }
    if (kind === 'sightbolo') {
      if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
      const act = String(b.act || 'list');
      let bl2 = [];
      try { bl2 = JSON.parse(await env.ACCOUNTS.get('sightbolo:' + agency) || '[]'); } catch (e7) { bl2 = []; }
      bl2 = bl2.filter(function (x) { return x && x.id && x.plate; });
      const clipR = function (s) { return String(s || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 240); };
      if (act === 'add') {
        const plate = String(b.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (plate.length < 4 || plate.length > 8) return cj({ error: 'plate needs 4 to 8 letters or numbers' }, 400);
        if (bl2.filter(function (x) { return x.plate === plate; }).length) return cj({ error: plate + ' is already on the watchlist' }, 400);
        bl2.push({ id: 'B' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36), plate: plate, reason: clipR(b.reason), by: acct.n, at: Date.now() });
        bl2 = bl2.slice(-300);
        try { await env.ACCOUNTS.put('sightbolo:' + agency, JSON.stringify(bl2)); } catch (e8) { return cj({ error: 'could not store watchlist' }, 500); }
        return cj({ ok: true, entries: bl2 });
      }
      if (act === 'edit') {
        const e0 = bl2.filter(function (x) { return x.id === String(b.id || ''); })[0];
        if (!e0) return cj({ error: 'watchlist entry not found' }, 404);
        if (b.plate != null && String(b.plate).trim()) {
          const plate = String(b.plate).toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (plate.length < 4 || plate.length > 8) return cj({ error: 'plate needs 4 to 8 letters or numbers' }, 400);
          if (bl2.filter(function (x) { return x.plate === plate && x.id !== e0.id; }).length) return cj({ error: plate + ' is already on the watchlist' }, 400);
          e0.plate = plate;
        }
        if (b.reason != null) e0.reason = clipR(b.reason);
        e0.editedBy = acct.n; e0.editedAt = Date.now();
        try { await env.ACCOUNTS.put('sightbolo:' + agency, JSON.stringify(bl2)); } catch (e9) { return cj({ error: 'could not store watchlist' }, 500); }
        return cj({ ok: true, entries: bl2 });
      }
      if (act === 'del') {
        const id = String(b.id || ''); const before = bl2.length;
        bl2 = bl2.filter(function (x) { return x.id !== id; });
        if (bl2.length === before) return cj({ error: 'watchlist entry not found' }, 404);
        try { await env.ACCOUNTS.put('sightbolo:' + agency, JSON.stringify(bl2)); } catch (e10) { return cj({ error: 'could not store watchlist' }, 500); }
        return cj({ ok: true, entries: bl2 });
      }
      let hl2 = [];
      try { hl2 = JSON.parse(await env.ACCOUNTS.get('sightbolohit:' + agency) || '[]'); } catch (e11) { hl2 = []; }
      hl2 = hl2.filter(Boolean);
      return cj({ ok: true, entries: bl2, hits: hl2.slice(-40).reverse() });
    }

    if (kind === 'stmt') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      const nm = String(b.name || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 80);
      const ct2 = String(b.contact || '').trim().slice(0, 80);
      const tx = String(b.text || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 4000);
      if (!nm) return cj({ error: 'witness name required' }, 400);
      if (!tx && !ct2) return cj({ error: 'add what they said or a way to reach them' }, 400);
      const at3 = Date.now();
      const sid3 = 'W' + at3.toString(36) + Math.floor(Math.random() * 46656).toString(36);
      const rec3 = { id: sid3, callId: c.id, agency: agency, by: acct.n, at: at3, name: nm, contact: ct2, text: tx };
      try { await env.ACCOUNTS.put('stmt:' + agency + ':' + sid3, JSON.stringify(rec3)); } catch (e3) { return cj({ error: 'could not store statement' }, 500); }
      c.stmts = (c.stmts || []).filter(function (x) { return x && x.id; });
      c.stmts.push({ id: sid3, name: nm, at: at3, by: acct.n });
      c.stmts = c.stmts.slice(-40);
      c.custody = (c.custody || []); c.custody.push({ at: at3, by: acct.n, act: 'added', what: 'Witness statement - ' + nm }); c.custody = c.custody.slice(-200);
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st, stmt: rec3 });
    }
    if (kind === 'sightvehicle') {
      if (!env.ACCOUNTS) return cj({ error: 'storage not ready' }, 503);
      const qPlate = String(b.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      let qVin = String(b.vin || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (qVin && !/^[A-HJ-NPR-Z0-9]{17}$/.test(qVin)) qVin = '';
      const qkey = (qVin ? 'VIN:' + qVin : (qPlate.length >= 4 && qPlate.length <= 8 ? qPlate : ''));
      if (!qkey) return cj({ error: 'bad plate or vin' }, 400);
      let pidx = [];
      try { pidx = JSON.parse(await env.ACCOUNTS.get('sightplate:' + agency + ':' + qkey) || '[]'); } catch (e4) { pidx = []; }
      if (!pidx.length && qPlate && !qVin) {
        let idx4 = [];
        try { idx4 = JSON.parse(await env.ACCOUNTS.get('sightidx:' + agency) || '[]'); } catch (e5) { idx4 = []; }
        const mine = idx4.filter(function (x) { return x && x.plate === qPlate; }).slice(-100);
        for (let i4 = 0; i4 < mine.length; i4++) {
          let full4 = null;
          try { full4 = JSON.parse(await env.ACCOUNTS.get('sight:' + agency + ':' + mine[i4].id) || 'null'); } catch (e6) { full4 = null; }
          if (full4) pidx.push({ id: full4.id, at: full4.at, lat: full4.lat, lng: full4.lng, spd: full4.spd, conf: full4.conf, callId: full4.callId || null, by: full4.by || null });
        }
        if (pidx.length) { try { await env.ACCOUNTS.put('sightplate:' + agency + ':' + qkey, JSON.stringify(pidx.slice(-200))); } catch (e7) {} }
      }
      const entries = pidx.slice(-120).reverse();
      const enrich = [];
      for (let j4 = 0; j4 < Math.min(12, entries.length); j4++) {
        let full5 = null;
        try { full5 = JSON.parse(await env.ACCOUNTS.get('sight:' + agency + ':' + entries[j4].id) || 'null'); } catch (e8) { full5 = null; }
        if (full5) enrich.push({ id: full5.id, at: full5.at, conf: full5.conf, make: full5.make || '', model: full5.model || '', color: full5.color || '', state: full5.state || '', lat: full5.lat, lng: full5.lng, spd: full5.spd, hdg: full5.hdg, callId: full5.callId || null, thumb: full5.thumb || '', by: full5.by || '' });
      }
      const used5 = {};
      entries.forEach(function (x) { if (x.callId) used5[x.callId] = 1; });
      const callMap5 = {};
      (st.calls || []).forEach(function (x) { if (used5[x.id]) callMap5[x.id] = { id: x.id, type: x.type, addr: x.addr, num: x.num || '', status: x.status, openedAt: x.openedAt }; });
      return cj({ ok: true, key: qkey, plate: qVin ? '' : qPlate, vin: qVin || null, count: pidx.length, first: pidx.length ? pidx[0].at : null, last: pidx.length ? pidx[pidx.length - 1].at : null, entries: entries, recent: enrich, calls: callMap5 });
    }
    if (kind === 'casecreate') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      if (!c.case) {
        let k6 = '';
        const chars6 = 'abcdefghjkmnpqrstuvwxyz23456789';
        for (let i6 = 0; i6 < 28; i6++) k6 += chars6[Math.floor(Math.random() * chars6.length)];
        c.case = { key: k6, at: Date.now(), by: acct.n, ck: {} };
        c.custody = (c.custody || []); c.custody.push({ at: c.case.at, by: acct.n, act: 'case', what: 'Case file created' }); c.custody = c.custody.slice(-200);
        try {
          let agn6 = agency;
          try { const agRaw6 = await env.ACCOUNTS.get('cad:ag:' + agency); if (agRaw6) agn6 = (JSON.parse(agRaw6).name || agency); } catch (e9) {}
          await env.ACCOUNTS.put('cadcasekey:' + k6, JSON.stringify({ ag: agency, callId: c.id, agencyName: agn6 }));
        } catch (e10) {}
        await cadSave(env, st, agency);
      }
      return cj({ ok: true, case: c.case });
    }
    if (kind === 'caseck') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c || !c.case) return cj({ error: 'no case file yet' }, 404);
      const it = String(b.item || '').slice(0, 60);
      if (!it) return cj({ error: 'bad item' }, 400);
      c.case.ck = c.case.ck || {};
      if (b.on) c.case.ck[it] = 1; else delete c.case.ck[it];
      await cadSave(env, st, agency);
      return cj({ ok: true, case: c.case, state: st });
    }
    if (kind === 'caseget') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      const comp = await cadCaseCompile(env, st, agency, c);
      return cj({ ok: true, casefile: comp });
    }
    if (kind === 'caseshare') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c || !c.case) return cj({ error: 'no case file yet' }, 404);
      const toAg = String(b.toAg || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
      if (!toAg) return cj({ error: 'Enter the agency name to share with' }, 400);
      if (toAg === agency) return cj({ error: 'That is your own agency' }, 400);
      let agn7 = null; try { agn7 = JSON.parse(await env.ACCOUNTS.get('cad:ag:' + toAg) || 'null'); } catch (e7) {}
      if (!agn7 || !agn7.ag) return cj({ error: 'That agency is not on the CAD' }, 404);
      c.case.shared = (c.case.shared || []).filter(function(x) { return x && x.ag; });
      if (!c.case.shared.filter(function(x) { return x.ag === toAg; }).length) {
        c.case.shared.push({ ag: toAg, by: acct.n, at: Date.now() });
        c.case.shared = c.case.shared.slice(-10);
        let lst = []; try { lst = JSON.parse(await env.ACCOUNTS.get('casesharedin:' + toAg) || '[]'); } catch (e8) {}
        if (!lst.filter(function(x) { return x && x.ag === agency && x.callId === c.id; }).length) {
          lst.push({ ag: agency, callId: c.id, key: c.case.key, at: Date.now(), by: acct.n, title: String(c.notes || c.addr || c.id || '').slice(0, 80) });
          await env.ACCOUNTS.put('casesharedin:' + toAg, JSON.stringify(lst.slice(-40)));
        }
        c.custody = (c.custody || []); c.custody.push({ at: Date.now(), by: acct.n, act: 'share', what: 'Case shared with ' + toAg }); c.custody = c.custody.slice(-200);
        await cadSave(env, st, agency);
      }
      return cj({ ok: true, shared: c.case.shared });
    }
    if (kind === 'casesharedin') {
      let lst = []; try { lst = JSON.parse(await env.ACCOUNTS.get('casesharedin:' + agency) || '[]'); } catch (e9) {}
      return cj({ ok: true, list: lst });
    }
    if (kind === 'caselist') {
      const list = (st.calls || []).filter(function (x) { return x && x.case; }).sort(function (p, q) { return ((q.case && q.case.at) || 0) - ((p.case && p.case.at) || 0); }).slice(0, 200).map(function (c) {
        return { id: c.id, num: c.num || '', type: c.type || '', addr: c.addr || '', notes: String(c.notes || '').slice(0, 120), status: c.status, openedAt: c.openedAt || 0, closedAt: c.closedAt || 0,
          case: { at: (c.case && c.case.at) || 0, by: (c.case && c.case.by) || '', views: (c.case && c.case.views) || 0, shared: ((c.case && c.case.shared) || []).map(function (y) { return y.ag; }).filter(Boolean) },
          n: { att: (c.atts || []).length, stmt: (c.stmts || []).length, scan: (c.sights || []).length, ev: (c.sightev || []).length }, ckDone: Object.keys((c.case && c.case.ck) || {}).length };
      });
      return cj({ ok: true, list: list });
    }
    if (kind === 'analytics') {
      const cs = st.calls || [];
      const now = Date.now();
      const day8 = function (t) { return new Date(t - 7 * 3600000).toISOString().slice(0, 10); };
      const days = []; const dayMap = {};
      for (let i = 13; i >= 0; i--) { const d = day8(now - i * 86400000); const o = { d: d, n: 0 }; days.push(o); dayMap[d] = o; }
      let open = 0, closed = 0, today = 0, d7 = 0, d30 = 0, closeSum = 0, closeN = 0;
      const byType = {}, byPrio = {}, byAddr = {};
      cs.forEach(function (c) {
        if (c.status === 'closed') closed++; else open++;
        byType[c.type || 'other'] = (byType[c.type || 'other'] || 0) + 1;
        byPrio[c.prio || 'P3'] = (byPrio[c.prio || 'P3'] || 0) + 1;
        const db = dayMap[day8(c.at || now)]; if (db) db.n++;
        const age = now - (c.at || now);
        if (age < 86400000) today++;
        if (age < 7 * 86400000) d7++;
        if (age < 30 * 86400000) d30++;
        if (c.status === 'closed' && c.closedAt) { closeSum += (c.closedAt - c.at); closeN++; }
        const ad = String(c.addr || '').trim().toLowerCase(); if (ad) byAddr[ad] = (byAddr[ad] || 0) + 1;
      });
      const top = Object.keys(byAddr).map(function (k) { return { a: k, n: byAddr[k] }; }).sort(function (x, y) { return y.n - x.n; }).slice(0, 5);
      const types = Object.keys(byType).map(function (k) { return { t: k, n: byType[k] }; }).sort(function (x, y) { return y.n - x.n; }).slice(0, 8);
      return cj({ ok: true, a: { total: cs.length, open: open, closed: closed, today: today, d7: d7, d30: d30, avgClose: closeN ? Math.round(closeSum / closeN / 60000) : null, closeN: closeN, byType: types, byPrio: byPrio, days: days, top: top, ts: now } });
    }
    if (kind === 'commreports') {
      return cj({ ok: true, list: (st.comm || []).slice(-200).reverse(), formUrl: 'https://cad.axxpoc.com/report.html' });
    }
    if (kind === 'commaccept') {
      const r = (st.comm || []).filter(function (x) { return x.id === String(b.id || ''); })[0];
      if (!r) return cj({ error: 'report not found' }, 404);
      if (r.status !== 'new') return cj({ error: 'already ' + r.status }, 400);
      let ctype = String(r.type || 'other');
      const lt = ctype.toLowerCase(); if (CALL_TYPES.indexOf(lt) >= 0) ctype = lt;
      st.seq = st.seq || {}; st.seq.call = (st.seq.call || 1000) + 1;
      const c = { id: 'C-' + st.seq.call, type: ctype, prio: cadPrio(b.prio), addr: String(r.where || '').slice(0, 200), notes: '[community report ' + r.id + (r.name ? ' from ' + r.name : '') + (r.phone ? ' · ' + r.phone : '') + '] ' + String(r.what || '').slice(0, 600), status: 'open', openedAt: Date.now(), by: acct.n, assigned: [] };
      cadStSeed(st, agency);
      const s5 = cadStByName(st, 'Vanguard Station');
      if (s5) { c.station = s5.id; c.stn = s5.name; }
      st.calls.push(c);
      r.status = 'accepted'; r.callId = c.id; r.by = acct.n;
      await cadSave(env, st, agency);
      return cj({ ok: true, call: c });
    }
    if (kind === 'commdismiss') {
      const r2 = (st.comm || []).filter(function (x) { return x.id === String(b.id || ''); })[0];
      if (!r2) return cj({ error: 'report not found' }, 404);
      r2.status = 'dismissed'; r2.by = acct.n;
      await cadSave(env, st, agency);
      return cj({ ok: true });
    }
    if (kind === 'shreq') {
      if (await cadShFull(env, agency)) return cj({ ok: true, st: 'approved' });
      let rq0 = []; try { rq0 = JSON.parse(await env.ACCOUNTS.get('cadshreqs') || '[]'); } catch (eq0) {}
      const mine0 = rq0.filter(function (x) { return x && x.ag === agency; }).pop() || null;
      if (mine0 && mine0.st === 'pending') return cj({ ok: true, st: 'pending' });
      if (mine0 && mine0.st === 'denied') { mine0.st = 'pending'; mine0.by = acct.n; mine0.at = Date.now(); }
      else {
        let an0 = agency, ty0 = ''; try { const ar0 = JSON.parse(await env.ACCOUNTS.get('cad:ag:' + agency) || 'null'); if (ar0 && ar0.name) an0 = ar0.name; if (ar0 && ar0.ty) ty0 = ar0.ty; } catch (eq1) {}
        rq0.push({ ag: agency, an: an0, name: an0, atype: ty0, by: acct.n, at: Date.now(), st: 'pending' });
      }
      await env.ACCOUNTS.put('cadshreqs', JSON.stringify(rq0.slice(-100)));
      return cj({ ok: true, st: 'pending' });
    }
    if (kind === 'shdec') {
      if (!(agency === AXX_PROD_AG && String(acct.e || '').toLowerCase() === 'ytwolf32@gmail.com')) return cj({ error: 'Only Chief J. Brandt can decide shared-database access' }, 403);
      const dag = String(b.agency || '').trim().toLowerCase().slice(0, 32);
      const dec = (b.ok === true || b.ok === 'true' || b.ok === 1) ? 'approved' : 'denied';
      let rq1 = []; try { rq1 = JSON.parse(await env.ACCOUNTS.get('cadshreqs') || '[]'); } catch (eq2) {}
      const hit = rq1.filter(function (x) { return x && x.ag === dag; }).pop() || null;
      if (!hit) return cj({ error: 'No request from that agency' }, 404);
      hit.st = dec; hit.decidedBy = acct.n; hit.decidedAt = Date.now();
      await env.ACCOUNTS.put('cadshreqs', JSON.stringify(rq1.slice(-100)));
      if (dec === 'approved') {
        let fl = []; try { fl = JSON.parse(await env.ACCOUNTS.get('cadshfull') || '[]'); } catch (eq3) {}
        if (fl.indexOf(dag) < 0) { fl.push(dag); await env.ACCOUNTS.put('cadshfull', JSON.stringify(fl.slice(-200))); }
      }
      return cj({ ok: true, st: dec, ag: dag });
    }
    if (kind === 'intcfg') {
      if (!isAdminRole) return cj({ error: 'admin role required' }, 403);
      const ik = 'cad:intcfg:' + agency;
      if (b.set) {
        const iid = String(b.iid || '').trim().toLowerCase().slice(0, 40);
        if (!/^[a-z0-9-]{2,40}$/.test(iid)) return cj({ error: 'bad integration id' }, 400);
        const on = !!b.on;
        let cfg = {}; try { cfg = JSON.parse(await env.ACCOUNTS.get(ik) || '{}'); } catch (eI0) {}
        const cur = cfg[iid] || { f: {} };
        const f = {};
        const fo = (b.fields && typeof b.fields === 'object') ? b.fields : {};
        Object.keys(fo).slice(0, 12).forEach(function (k2) { const kk = String(k2).replace(/[^a-z0-9]/gi, '').slice(0, 24); if (kk) f[kk] = String(fo[k2] || '').slice(0, 500); });
        Object.keys(f).forEach(function (kk) { if (!f[kk] && cur.f && cur.f[kk]) f[kk] = cur.f[kk]; });
        cfg[iid] = { on: on, f: f, by: acct.n, at: Date.now() };
        await env.ACCOUNTS.put(ik, JSON.stringify(cfg));
        if (['aws-rekognition', 'azure-face', 'compreface', 'custom-fr'].indexOf(iid) >= 0) {
          const u = f.frurl || f.url || '', kk3 = f.frkey || f.key || f.secret || '';
          if (on && u) await env.ACCOUNTS.put('cad:agcfg:' + agency, JSON.stringify({ frurl: u, frkey: kk3 }));
          else if (!on) { try { const c2 = JSON.parse(await env.ACCOUNTS.get('cad:agcfg:' + agency) || '{}'); if (c2 && c2.frurl === u) await env.ACCOUNTS.put('cad:agcfg:' + agency, JSON.stringify({})); } catch (eI1) {} }
        }
        return cj({ ok: true, iid: iid, on: on });
      }
      let cfg = {}; try { cfg = JSON.parse(await env.ACCOUNTS.get(ik) || '{}'); } catch (eI2) {}
      const out = {};
      Object.keys(cfg).forEach(function (k4) { const c = cfg[k4] || {}; const f2 = c.f || {}; out[k4] = { on: !!c.on, at: c.at || 0, url: f2.frurl || f2.url || '', haskey: !!(f2.key || f2.secret || f2.frkey) }; });
      return cj({ ok: true, ints: out });
    }
    if (kind === 'catt') {
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      const ak = String(b.ak || '');
      if (['photo', 'video', 'audio', 'link', 'doc'].indexOf(ak) < 0) return cj({ error: 'bad attachment type' }, 400);
      let data = String(b.data || '');
      if (ak === 'link') {
        data = data.trim().slice(0, 800);
        if (!/^https?:\/\//i.test(data)) return cj({ error: 'Evidence link must start with http' }, 400);
      } else {
        if (data.indexOf('base64,') >= 0) data = data.slice(data.indexOf('base64,') + 7);
        if (!data || !/^[A-Za-z0-9+/=\s]+$/.test(data.slice(0, 80))) return cj({ error: 'bad attachment data' }, 400);
        const cap = ak === 'video' ? 12500000 : 2800000;
        if (data.length > cap) return cj({ error: ak === 'video' ? 'Video is too large, keep clips under about 9 MB' : (ak === 'audio' ? 'Recording is too large' : (ak === 'doc' ? 'PDF is too large, keep it under 2 MB' : 'Photo is too large')) }, 413);
      }
      const mime = String(b.mime || (ak === 'video' ? 'video/mp4' : ak === 'audio' ? 'audio/webm' : ak === 'link' ? 'text/uri-list' : ak === 'doc' ? 'application/pdf' : 'image/jpeg')).slice(0, 60);
      if (ak === 'doc' && mime.indexOf('application/pdf') !== 0) return cj({ error: 'Attach a PDF file' }, 400);
      const at2 = Date.now();
      const aid = 'A' + at2.toString(36) + Math.floor(Math.random() * 46656).toString(36);
      const asize = Math.floor(data.length * 3 / 4);
      const alat = Number(b.lat), alng = Number(b.lng);
      const aloc = (isFinite(alat) && isFinite(alng) && Math.abs(alat) <= 90 && Math.abs(alng) <= 180) ? { lat: Math.round(alat * 1e5) / 1e5, lng: Math.round(alng * 1e5) / 1e5 } : null;
      try { await env.ACCOUNTS.put('cadatt:' + agency + ':' + c.id + ':' + aid, JSON.stringify({ k: ak, mime: mime, data: data, fn: String(b.fn || '').trim().slice(0, 90) || null, by: acct.n, at: at2, size: asize, lat: aloc ? aloc.lat : null, lng: aloc ? aloc.lng : null })); } catch (e2) { return cj({ error: 'could not store attachment' }, 500); }
      c.atts = (c.atts || []).filter(function (x) { return x && x.id; });
      c.atts.push({ id: aid, k: ak, mime: mime, fn: String(b.fn || '').trim().slice(0, 90) || null, by: acct.n, at: at2, size: asize, lat: aloc ? aloc.lat : null, lng: aloc ? aloc.lng : null });
      c.atts = c.atts.slice(-24);
      c.custody = (c.custody || []); const clbl = String(b.label || '').trim().slice(0, 60);
      c.custody.push({ at: at2, by: acct.n, act: 'added', what: (clbl ? clbl + ': ' : '') + (ak === 'photo' ? 'Photo' : ak === 'video' ? 'Video clip' : ak === 'link' ? 'Evidence link' : ak === 'doc' ? 'Document' : 'Voice note') + ' ' + aid + (aloc ? ' (GPS ' + aloc.lat + ', ' + aloc.lng + ')' : '') }); c.custody = c.custody.slice(-200);
      await cadSave(env, st, agency);
      return cj({ ok: true, state: st, att: { id: aid, k: ak, mime: mime, by: acct.n, at: at2, size: asize, lat: aloc ? aloc.lat : null, lng: aloc ? aloc.lng : null } });
    }
    if (kind === 'msgsend' || kind === 'msgsin' || kind === 'msgsread' || kind === 'msgusers') return await cadMsg(env, cj, b, acct, agency, isAdminRole, kind);
    if (kind === 'recsave' || kind === 'recsearch' || kind === 'recbycall' || kind === 'recdel' || kind === 'recattach' || kind === 'recget' || kind === 'recupd' || kind === 'reclink' || kind === 'recunlink' || kind === 'recassocs' || kind === 'recph' || kind === 'recany' || kind === 'recext' || kind === 'recimp' || kind === 'frsearch' || kind === 'frcfg' || kind === 'frext') return await cadRecords(env, cj, b, acct, agency, isAdminRole, kind);
    if (kind === 'calldelete') {
      if (agency !== AXX_PROD_AG || String(acct.e || '').toLowerCase() !== 'ytwolf32@gmail.com') return cj({ error: 'Only Chief J. Brandt can delete archived calls' }, 403);
      const c = st.calls.filter(function(x) { return x.id === String(b.callId || ''); })[0];
      if (!c) return cj({ error: 'call not found' }, 404);
      if (c.status !== 'closed') return cj({ error: 'Only archived (closed) calls can be deleted' }, 400);
      let sids = (c.sights || []).map(function (x) { return x && x.id; }).filter(Boolean);
      try {
        let idx = JSON.parse(await env.ACCOUNTS.get('sightidx:' + agency) || '[]');
        idx.forEach(function (x) { if (x && x.callId === c.id && x.id) sids.push(x.id); });
        idx = idx.filter(function (x) { return !(x && (x.callId === c.id || sids.indexOf(x.id) >= 0)); });
        try { await env.ACCOUNTS.put('sightidx:' + agency, JSON.stringify(idx.slice(-3000))); } catch (e2) {}
      } catch (e3) {}
      sids = Array.from(new Set(sids));
      const plates = {};
      for (const sid of sids) {
        try {
          const raw = await env.ACCOUNTS.get('sight:' + agency + ':' + sid);
          if (raw) { const sc = JSON.parse(raw); if (sc && sc.plate) plates[sc.plate] = 1; }
          await env.ACCOUNTS.delete('sight:' + agency + ':' + sid);
        } catch (e4) {}
      }
      for (const pl of Object.keys(plates)) {
        try {
          let pidx = JSON.parse(await env.ACCOUNTS.get('sightplate:' + agency + ':' + pl) || '[]');
          pidx = pidx.filter(function (x) { return !(x && sids.indexOf(x.id) >= 0); });
          await env.ACCOUNTS.put('sightplate:' + agency + ':' + pl, JSON.stringify(pidx.slice(-200)));
        } catch (e5) {}
      }
      try {
        const l = await env.ACCOUNTS.list({ prefix: 'cadatt:' + agency + ':' + c.id + ':' });
        for (const k of l.keys) { try { await env.ACCOUNTS.delete(k.name); } catch (e6) {} }
      } catch (e7) {}
      try { if (c.case && c.case.key) await env.ACCOUNTS.delete('cadcasekey:' + c.case.key); } catch (e8) {}
      st.calls = st.calls.filter(function (x) { return x.id !== c.id; });
      (st.units || []).forEach(function (u) { if (u && Array.isArray(u.calls)) u.calls = u.calls.filter(function (y) { return y !== c.id; }); });
      await cadSave(env, st, agency);
      return cj({ ok: true, deleted: c.id, state: st });
    }
    return cj({ error: 'unknown action' }, 400);
  }
  return cj({ error: 'not found' }, 404);
}


/* ===== CAD shared records (cross-agency, encrypted at rest) ===== */
let RECKEY_CACHE=null;
async function cadRecKeys(env){
  if(RECKEY_CACHE)return RECKEY_CACHE;
  const hex=String(env.CADREC_KEY||'');
  if(!/^[0-9a-fA-F]{64}$/.test(hex))return null;
  const raw=hexToBytes(hex.toLowerCase());
  const aes=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  const mac=await crypto.subtle.importKey('raw',raw,{name:'HMAC',hash:'SHA-256'},false,['sign']);
  RECKEY_CACHE={aes:aes,mac:mac};
  return RECKEY_CACHE;
}
function b64ToBytes(x){x=String(x||'').replace(/-/g,'+').replace(/_/g,'/');while(x.length%4)x+='=';const bin=atob(x);const a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return a;}
async function recHmac(env,s){const ks=await cadRecKeys(env);if(!ks)return '';const d=await crypto.subtle.sign('HMAC',ks.mac,new TextEncoder().encode(String(s)));return bytesToHex(new Uint8Array(d)).slice(0,40);}
async function recEnc(env,obj){const ks=await cadRecKeys(env);if(!ks)return null;const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},ks.aes,new TextEncoder().encode(JSON.stringify(obj)));return {i:b64url(iv),c:b64url(new Uint8Array(ct))};}
async function recDec(env,blob){const ks=await cadRecKeys(env);if(!ks)return null;try{const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64ToBytes(blob.i)},ks.aes,b64ToBytes(blob.c));return JSON.parse(new TextDecoder().decode(pt));}catch(e){return null;}}
function recNormName(s){return String(s||'').toLowerCase().replace(/\s+/g,' ').trim();}
function recPub(e){const c=Object.assign({},e);delete c.by;delete c.upby;return c;}
function fpDec(sv){try{if(typeof sv!=='string'||!/^[A-Za-z0-9+/=]+$/.test(sv))return null;const bin=atob(sv);if(bin.length!==512)return null;const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const f=new Float32Array(u.buffer);if(f.length!==128)return null;for(let i=0;i<128;i++){if(!isFinite(f[i]))return null;}return f;}catch(e){return null;}}
function fpEncW(f){let bin='';const u=new Uint8Array(f.buffer,f.byteOffset,128*4);for(let i=0;i<u.length;i++)bin+=String.fromCharCode(u[i]);return btoa(bin);}
function fpcos(a,b){let d=0,na=0,nb=0;for(let i=0;i<128;i++){d+=a[i]*b[i];na+=a[i]*a[i];nb+=b[i]*b[i];}const nn=Math.sqrt(na)*Math.sqrt(nb);return nn>0?d/nn:0;}
function recSmClean(v){if(!Array.isArray(v))return [];return v.slice(0,10).map(function(x){return {k:String((x&&x.k)||'').trim().slice(0,30),u:String((x&&x.u)||'').trim().slice(0,200)};}).filter(function(x){return x.u;});}
var RKINDS=['subject','vehicle','address','business'];
function recHay(rk,e){var s='';if(rk==='subject')s=[e.n,e.fn,e.mn,e.ln,e.inv,e.dob,e.dl,e.st,e.ht,e.sx,e.ey,e.hr,e.dm,e.desc,e.adrn].join(' ');else if(rk==='vehicle')s=[e.plate,e.vin,e.yr,e.mk,e.md,e.cl,e.st,e.dm,e.note,e.ownn].join(' ');else if(rk==='business')s=[e.n,e.t,e.tel,e.em,e.web,e.addr,e.ownn,e.note,(e.sm||[]).map(function(x){return x.k+' '+x.u;}).join(' ')].join(' ');else s=[e.addr,e.st,e.note].join(' ');return recNormName(s+' '+(e.pubn||''));}
async function recIdxH(env,rk,e){if(rk==='subject'){return {hn:await recHmac(env,'n:'+e.n),hd:e.dob?await recHmac(env,'d:'+e.dob):'',hl:e.dl?await recHmac(env,'l:'+e.dl):'',hs:await recHmac(env,'s:'+((e.n.split(' ').pop()||'').slice(0,40)))};}if(rk==='vehicle'){return {hp:e.plate?await recHmac(env,'p:'+e.plate):'',hv:e.vin?await recHmac(env,'v:'+e.vin):''};}if(rk==='business'){return {hb:await recHmac(env,'n:'+e.n),ha:e.addr?await recHmac(env,'a:'+recNormAddr(e.addr)):''};}return {ha:await recHmac(env,'a:'+recNormAddr(e.addr))};}
function recNormId(s){return String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');}
function fzNorm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();}
function fzLev(a,b,cap){if(a===b)return 0;const la=a.length,lb=b.length;if(Math.abs(la-lb)>cap)return cap+1;const d=[];for(let i=0;i<=la;i++){d.push(new Array(lb+1).fill(0));d[i][0]=i;}for(let j=0;j<=lb;j++)d[0][j]=j;for(let i=1;i<=la;i++){let rowMin=d[i][0];for(let j=1;j<=lb;j++){let v=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,d[i-2][j-2]+1);d[i][j]=v;if(v<rowMin)rowMin=v;}if(rowMin>cap)return cap+1;}return d[la][lb];}
function fzCap(n){return n<=3?0:(n<=5?1:(n<=8?2:3));}
function fzTokHit(qt,tt){if(!qt)return 1;if(qt===tt)return 4;if(tt.indexOf(qt)===0)return 3;if(qt.length>=3&&tt.indexOf(qt)>=0)return 2;const cap=fzCap(qt.length);if(cap&&fzLev(qt,tt,cap)<=cap)return 1;return 0;}
function fzScore(qtext,hay){const q=fzNorm(qtext);if(!q)return 1;const h=fzNorm(hay);if(!h)return 0;const qt=q.split(' '),ht=h.split(' ');let total=0;for(let i=0;i<qt.length;i++){let best=0;for(let j=0;j<ht.length;j++){const s2=fzTokHit(qt[i],ht[j]);if(s2>best)best=s2;if(best===4)break;}if(!best)return 0;total+=best;}return total;}

function recNormDob(s){let t=String(s||'').trim();let m=t.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);if(m){let y=m[3].length===2?(Number(m[3])<30?2000+Number(m[3]):1900+Number(m[3])):Number(m[3]);return y+'-'+('0'+Number(m[1])).slice(-2)+'-'+('0'+Number(m[2])).slice(-2);}m=t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(m)return m[1]+'-'+('0'+Number(m[2])).slice(-2)+'-'+('0'+Number(m[3])).slice(-2);return recNormName(t);}
function recNormAddr(s){return String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();}
async function spfBrFetch(env,url){
  if(!env.CF_BR_TOKEN)return null;
  try{
    const r2=await fetch('https://api.cloudflare.com/client/v4/accounts/8bde30ddc78c651910e6fb7ecb6fde54/browser-rendering/content',{method:'POST',headers:{'Authorization':'Bearer '+env.CF_BR_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({url:url,rejectResourceTypes:['image','font','media'],gotoOptions:{waitUntil:'domcontentloaded',timeout:25000}})});
    if(!r2.ok)return null;
    const j=await r2.json();
    if(j&&j.success===true&&typeof j.result==='string'&&j.result.length>2000&&j.result.indexOf('Attention Required')<0)return j.result;
  }catch(e){}
  return null;
}
async function cadShFull(env, ag){
  if (ag === 'axx' || ag === AXX_PROD_AG) return true;
  let l = [];
  try { l = JSON.parse(await env.ACCOUNTS.get('cadshfull') || '[]'); } catch (e) {}
  return l.indexOf(ag) >= 0;
}
async function cadRecords(env,cj,b,acct,agency,isAdminRole,kind){
  const shFull = await cadShFull(env, agency);
  const ks=await cadRecKeys(env);
  if(!ks)return cj({error:'Records key not configured yet'},503);
  const idxGet=async function(k2){try{return JSON.parse(await env.ACCOUNTS.get(k2)||'[]');}catch(e){return [];}};
  const idxPut=async function(k2,arr){try{await env.ACCOUNTS.put(k2,JSON.stringify(arr.slice(-2000)));}catch(e2){}};
  const recGet=async function(rk){const raw=await env.ACCOUNTS.get(rk);if(!raw)return null;let bl=null;try{bl=JSON.parse(raw);}catch(e){return null;}const rec=await recDec(env,bl);return rec&&rec.entries?rec:null;};
  const recPut=async function(rk,rec){const bl=await recEnc(env,rec);if(!bl)return false;try{await env.ACCOUNTS.put(rk,JSON.stringify(bl));return true;}catch(e){return false;}};
  if(kind==='recimp'){
    const ti=String(b.t||'').slice(0,140),ui=String(b.u||'').trim().slice(0,300);
    const mi=ti.match(/^(.*?)\s+in\s+(.+)$/i);
    const nm=recNormName(mi?mi[1]:ti).slice(0,60);
    if(nm.length<2)return cj({error:'Name is required'},400);
    b.rkind='subject';b.n=nm;b.fn='';b.mn='';b.ln='';
    if(mi){const cs=mi[2];const smi=cs.match(/,\s*([A-Za-z]{2})\s*$/);if(smi)b.st=smi[1];b.adrn=cs;}
    b.dm=('Imported from '+String(b.src||'SearchPeopleFree').slice(0,40)+(ui?' \u00b7 '+ui:'')).slice(0,300);
    kind='recsave';
  }
  if(kind==='recsave'){
    const rk=String(b.rkind||'');
    if(['subject','vehicle','address','business'].indexOf(rk)<0)return cj({error:'bad record kind'},400);
    const now=Date.now();
    const eid='E'+now.toString(36)+Math.floor(Math.random()*1296).toString(36);
    let e=null,hmacs=null,idn='';
    if(rk==='subject'){
      const fn0=recNormName(b.fn).slice(0,30),mn0=recNormName(b.mn).slice(0,30),ln0=recNormName(b.ln).slice(0,30);
      const n=(fn0||mn0||ln0)?recNormName([fn0,mn0,ln0].filter(Boolean).join(' ')):recNormName(b.n);
      const ht=String(b.ht||'').trim().slice(0,20),sx=String(b.sx||'').trim().slice(0,20),ey=String(b.ey||'').trim().slice(0,20),hr=String(b.hr||'').trim().slice(0,20),dm=String(b.dm||'').trim().slice(0,300);
      if(n.length<2||n.length>60)return cj({error:'Name is required (2-60 characters)'},400);
      const dob=recNormDob(b.dob).slice(0,10),dl=recNormId(b.dl).slice(0,25),desc=String(b.desc||'').trim().slice(0,400),st=recNormId(b.st).slice(0,20);
      e={id:eid,k:'subject',n:n,fn:fn0,mn:mn0,ln:ln0,ph:'',ht:ht,sx:sx,ey:ey,hr:hr,dm:dm,dob:dob,dl:dl,st:st,desc:desc,adrn:String(b.adrn||'').trim().slice(0,120),adk:(/^rec:address:[0-9a-f]{6,40}$/.test(String(b.adk||'').trim())?String(b.adk).trim():''),ag:agency,by:acct.n,call:String(b.callId||'').slice(0,24),at:now};
      hmacs={hn:await recHmac(env,'n:'+n),hd:dob?await recHmac(env,'d:'+dob):'',hl:dl?await recHmac(env,'l:'+dl):'',hs:await recHmac(env,'s:'+((n.split(' ').pop()||'').slice(0,40)))};
      idn='s:'+hmacs.hn;
    }else if(rk==='vehicle'){
      const plate=recNormId(b.plate).slice(0,12),vin=recNormId(b.vin).slice(0,24);
      if(plate.length<2&&vin.length<6)return cj({error:'Enter a plate or a VIN'},400);
      const mk=String(b.mk||'').trim().slice(0,30),md=String(b.md||'').trim().slice(0,30),cl=String(b.cl||'').trim().slice(0,24),note=String(b.note||'').trim().slice(0,400),st=recNormId(b.st).slice(0,20);
      const yr=String(b.yr||'').trim().slice(0,20),dm=String(b.dm||'').trim().slice(0,300);
      e={id:eid,k:'vehicle',plate:plate,vin:vin,mk:mk,md:md,cl:cl,yr:yr,dm:dm,ph:'',st:st,note:note,ownn:String(b.ownn||'').trim().slice(0,120),ownk:(/^rec:subject:[0-9a-f]{6,40}$/.test(String(b.ownk||'').trim())?String(b.ownk).trim():''),ag:agency,by:acct.n,call:String(b.callId||'').slice(0,24),at:now};
      hmacs={hp:plate?await recHmac(env,'p:'+plate):'',hv:vin?await recHmac(env,'v:'+vin):''};
      idn='v:'+(plate?'p:'+hmacs.hp:'v:'+hmacs.hv);
    }else if(rk==='business'){
      const bn=recNormName(b.n).slice(0,80);
      if(bn.length<2)return cj({error:'Business name is required'},400);
      const bt=String(b.t||'').trim().slice(0,40),btel=String(b.tel||'').trim().slice(0,24),bem=String(b.em||'').trim().slice(0,80),bweb=String(b.web||'').trim().slice(0,120),baddr=String(b.addr||'').trim().slice(0,160);
      const ownn=String(b.ownn||'').trim().slice(0,120),note=String(b.note||'').trim().slice(0,400),st=recNormId(b.st).slice(0,20);
      const sm=recSmClean(b.sm);
      e={id:eid,k:'business',n:bn,t:bt,tel:btel,em:bem,web:bweb,addr:baddr,ownn:ownn,note:note,sm:sm,st:st,ph:'',pubn:'',publ:'',ag:agency,by:acct.n,call:String(b.callId||'').slice(0,24),at:now};
      hmacs={hb:await recHmac(env,'n:'+bn),ha:baddr?await recHmac(env,'a:'+recNormAddr(baddr)):''};
      idn='b:'+hmacs.hb;
    }else{
      const addr=recNormName(b.addr);if(addr.length<5)return cj({error:'Address is required'},400);
      const note=String(b.note||'').trim().slice(0,400),st=recNormId(b.st).slice(0,20);
      e={id:eid,k:'address',addr:addr,st:st,note:note,ag:agency,by:acct.n,call:String(b.callId||'').slice(0,24),at:now};
      hmacs={ha:await recHmac(env,'a:'+recNormAddr(addr))};
      idn='a:'+hmacs.ha;
    }
    const rk2='rec:'+rk+':'+(await recHmac(env,idn)).slice(0,32);
    const rec=(await recGet(rk2))||{t:rk,entries:[]};
    if(e.call)e.calls=[e.call];
    rec.entries.push(e);rec.entries=rec.entries.slice(-50);
    if(!(await recPut(rk2,rec)))return cj({error:'could not store record'},500);
    const idxk='recidx:'+rk;
    let idx=await idxGet(idxk);
    let hit=idx.filter(function(x){return x.k===rk2;})[0];
    if(!hit){hit=Object.assign({k:rk2},hmacs);idx.push(hit);await idxPut(idxk,idx);}
    else{['hn','hd','hl','hs','hp','hv','ha','hb'].forEach(function(f2){if(hmacs[f2])hit[f2]=hmacs[f2];});await idxPut(idxk,idx);}
    if(e.call&&/^[A-Za-z0-9-]{1,24}$/.test(e.call)){
      const ck='reccall:'+agency+':'+e.call;
      let cl2=await idxGet(ck);
      if(!cl2.filter(function(x){return x.k===rk2&&x.e===eid;}).length){cl2.push({k:rk2,e:eid});await env.ACCOUNTS.put(ck,JSON.stringify(cl2.slice(-80)));}
    }
    try{const tk=(rk==='subject')?e.adk:(rk==='vehicle')?e.ownk:'';if(tk){const tr=await recGet(tk);if(tr&&tr.entries&&tr.entries.length){const te=tr.entries[tr.entries.length-1];const ak2='recassoc:'+agency;const al=await idxGet(ak2);const lbl=(rk==='vehicle')?'owner':'';if(!al.filter(function(x){return (x.k1===rk2&&x.e1===eid&&x.k2===tk&&x.e2===te.id)||(x.k2===rk2&&x.e2===eid&&x.k1===tk&&x.e1===te.id);}).length){al.push({id:'L'+now.toString(36)+Math.floor(Math.random()*1296).toString(36),k1:rk2,e1:eid,k2:tk,e2:te.id,label:lbl,by:acct.n,at:now});await env.ACCOUNTS.put(ak2,JSON.stringify(al.slice(-400)));}}}}catch(ea){}
    return cj({ok:true,entry:recPub(e)});
  }
  const recScan=async function(idx,rk2,test){const out=[];for(let i=0;i<idx.length&&out.length<40;i++){const rec=await recGet(idx[i].k);if(!rec||rec.t!==rk2)continue;const es=rec.entries.slice().reverse();if(!es.length)continue;if(test(es))out.push(idx[i].k);}return out;};
  if(kind==='recsearch'){
    const rk=String(b.rkind||'');
    if(['subject','vehicle','address','business'].indexOf(rk)<0)return cj({error:'bad record kind'},400);
    const idx=await idxGet('recidx:'+rk);
    let want=[];
    if(rk==='subject'){
      const dl=recNormId(b.dl),dob=recNormDob(b.dob),nm=recNormName(b.n);
      const wl=dl?await recHmac(env,'l:'+dl):'',wd=(dob&&dob!==recNormName(b.dob))?await recHmac(env,'d:'+dob):'';
      const wn=nm?await recHmac(env,'n:'+nm):'',ws=nm?await recHmac(env,'s:'+nm.split(' ').pop()):'';
      want=idx.filter(function(x){return (wl&&x.hl===wl)||(wd&&x.hd===wd)||(wn&&x.hn===wn)||(!wl&&!wd&&ws&&x.hs===ws);}).map(function(x){return x.k;});
      if(!want.length){want=await recScan(idx,'subject',function(es){return es.some(function(x){const hay=recHay('subject',x);if(nm&&fzScore(nm,hay)>0)return true;if(dob&&(x.dob||'')===dob)return true;if(dl&&(x.dl||'')===dl)return true;return false;});});}
    }else if(rk==='vehicle'){
      const plate=recNormId(b.plate).slice(0,12),vin=recNormId(b.vin).slice(0,24);
      const wp=plate?await recHmac(env,'p:'+plate):'',wv2=vin?await recHmac(env,'v:'+vin):'';
      const mkm=recNormName(b.mk),mdm=recNormName(b.md);
      if(!wp&&!wv2&&!mkm&&!mdm)return cj({error:'Enter a plate, a VIN, a make or a model'},400);
      want=idx.filter(function(x){return (wp&&x.hp===wp)||(wv2&&x.hv===wv2);}).map(function(x){return x.k;});
      if(!want.length){want=await recScan(idx,'vehicle',function(es){return es.some(function(x){if(wp){const p2=String(x.plate||'').toUpperCase().replace(/[^A-Z0-9]/g,'');const pcap=fzCap(plate.length);if(p2===plate||(plate.length>=3&&p2.indexOf(plate)>=0)||(pcap&&fzLev(plate,p2,pcap)<=pcap))return true;}if(wv2&&String(x.vin||'')===vin)return true;const hay=recHay('vehicle',x);if((mkm||mdm)&&fzScore([mkm,mdm].filter(Boolean).join(' '),hay)>0)return true;return false;});});}
    }else if(rk==='address'){
      const addr=recNormName(b.addr);if(!addr)return cj({error:'Enter an address'},400);
      const wa=await recHmac(env,'a:'+recNormAddr(addr));
      want=idx.filter(function(x){return x.ha===wa;}).map(function(x){return x.k;});
      if(!want.length){want=await recScan(idx,'address',function(es){return es.some(function(x){const hay=recHay('address',x);return !!addr&&fzScore(addr,hay)>0;});});}
    }else if(rk==='business'){
      const bn=recNormName(b.n);
      if(!bn)return cj({error:'Enter a business name'},400);
      const wb=await recHmac(env,'n:'+bn);
      want=idx.filter(function(x){return x.hb===wb;}).map(function(x){return x.k;});
      if(!want.length){want=await recScan(idx,'business',function(es){return es.some(function(x){const hay=recHay('business',x);return !!bn&&fzScore(bn,hay)>0;});});}
    }
    const stq=recNormId(b.st).slice(0,20);
    const out=[];
    for(let i=0;i<want.length&&out.length<40;i++){
      const rec=await recGet(want[i]);if(!rec)continue;
      let es=rec.entries.slice().reverse();
      if(!shFull){es=es.filter(function(x){return String(x.ag||'')===agency;});if(!es.length)continue;}
      if(stq){es=es.filter(function(x){return String(x.st||'').toUpperCase()===stq;});if(!es.length)continue;}
      out.push({key:want[i],t:rec.t,entries:es.slice(0,25).map(recPub)});
    }
    return cj({ok:true,hits:out});
  }
  if(kind==='recext'){
    const nm=recNormName(b.n).slice(0,60), st2=String(b.st||'').trim().toUpperCase().slice(0,2);
    if(!nm)return cj({error:'Enter a name'},400);
    const slug=nm.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
    if(!slug)return cj({error:'Enter a name'},400);
    const url='https://www.searchpeoplefree.com/find/'+slug+(st2?'/'+st2:'');
    const ck='spf:'+slug+':'+st2;
    let cached=null;
    if(!b.fresh){try{cached=await env.ACCOUNTS.get(ck,'json');}catch(e){}}
    const now=Date.now();
    if(cached&&cached.at&&now-cached.at<600000)return cj({ok:true,cached:true,url:url,blocked:cached.d.blocked,status:cached.d.status,count:cached.d.count,results:cached.d.results});
    let stp=0,body='',blocked=true,viaBr=false,src='spf',wres0=null;
    try{
      const rsp=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36','Accept':'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8','Accept-Language':'en-US,en;q=0.9'}});
      stp=rsp.status;blocked=stp!==200;
      if(stp===200)body=await rsp.text();
    }catch(e){blocked=true;stp=0;}
    if(blocked){
      const br=await spfBrFetch(env,url);
      if(br){body=br;blocked=false;viaBr=true;stp=200;}
    }
    if(blocked){
      let wbody='';
      const wq='"'+String(b.n||nm).trim().slice(0,80)+'"';
      const wtry=[
        ['https://html.duckduckgo.com/html/?q='+encodeURIComponent(wq),/<a[^>]+rel="nofollow"[^>]+class="result__a"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:class="result__snippet"[^>]*>([\s\S]*?)<\/a>)?/g,'ddg'],
        ['https://lite.duckduckgo.com/lite/?q='+encodeURIComponent(wq),/<a[^>]+class="result-link"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>([\s\S]{0,600}?)(?:class="result-snippet"[^>]*>([\s\S]*?)<\/td>)?/g,'lite'],
        ['https://www.bing.com/search?q='+encodeURIComponent(wq)+'&count=10&mkt=en-US&setlang=en-US',/<li class="b_algo"[\s\S]*?<h2[^>]*>\s*<a[^>]+href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>[\s\S]*?<\/li>/g,null]
      ];
      for(const wt2 of wtry){
        if(wres0)break;
        try{
          const wr=await fetch(wt2[0],{headers:{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36','Accept':'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8','Accept-Language':'en-US,en;q=0.9'}});
          if(wr.status!==200)continue;
          const wb=await wr.text();
          const ws2=[];const wseen={};
          let wm;
          if(wt2[2]==='lite'){
            while((wm=wt2[1].exec(wb))&&ws2.length<8){
              let wu=String(wm[1]);
              const um=wu.match(/uddg=([^&"]+)/);if(um){try{wu=decodeURIComponent(um[1]);}catch(e2){continue;}}
              const wt3=String(wm[2]).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,140);
              const wsn=wm[4]?String(wm[4]).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,220):'';
              if(wt3&&wu&&/^https?:\/\//.test(wu)&&!wseen[wu]&&!/duckduckgo\.com/.test(wu)){wseen[wu]=1;ws2.push({type:'web',url:wu,title:wt3,n:nm,city:'',snippet:wsn});}
            }
          }else if(wt2[2]==='ddg'){
            while((wm=wt2[1].exec(wb))&&ws2.length<8){
              let wu=String(wm[0].match(/href="([^"]+)"/)?wm[0].match(/href="([^"]+)"/)[1]:'');
              const um=wu.match(/uddg=([^&"]+)/);if(um){try{wu=decodeURIComponent(um[1]);}catch(e2){continue;}}
              const wt3=String(wm[1]).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,140);
              const wsn=wm[2]?String(wm[2]).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,220):'';
              if(wt3&&wu&&/^https?:/.test(wu)&&!wseen[wu]){wseen[wu]=1;ws2.push({type:'web',url:wu,title:wt3,n:nm,city:'',snippet:wsn});}
            }
          }else{
            while((wm=wt2[1].exec(wb))&&ws2.length<8){
              let wu=String(wm[1]).replace(/&amp;/g,'&');
              const um=wu.match(/[?&]u=a1([A-Za-z0-9_-]+)(&|$)/);
              if(um){try{let b64=um[1].replace(/-/g,'+').replace(/_/g,'/');while(b64.length%4)b64+='=';const dec=atob(b64);if(/^https?:\/\//.test(dec))wu=dec;}catch(e2){}}
              const wt3=String(wm[2]).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,140),wsn=String(wm[3]).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,220);
              if(wt3&&wu&&/^https?:\/\//.test(wu)&&!wseen[wu]&&!/bing\.com|duckduckgo\.com|microsoft\.com\/bing/.test(wu)){wseen[wu]=1;ws2.push({type:'web',url:wu,title:wt3,n:nm,city:'',snippet:wsn});}
            }
          }
          if(ws2.length){wbody=wb;wres0=ws2;}
        }catch(e){}
      }
      if(wres0&&wres0.length){blocked=false;stp=200;src='web';}
    }
    let results=[];
    if(body){
      const re=/<h[23][^>]*>\s*<a[^>]+href="(\/find\/[^"?#]+)"[^>]*>([\s\S]*?)<\/a>/g;
      let m2;const seen={};
      while((m2=re.exec(body))&&results.length<10){
        const href=m2[1];const title=String(m2[2]).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,140);
        if(title&&!seen[href]){seen[href]=1;if(title&&!seen[href]){seen[href]=1;var nm2=title,ci2='';var mi2=title.match(/^(.*?)\s+in\s+(.+)$/i);if(mi2){nm2=mi2[1];ci2=mi2[2];}results.push({url:'https://www.searchpeoplefree.com'+href,title:title,n:nm2,city:ci2});}}
      }
    }
    if(wres0&&wres0.length)results=results.concat(wres0);
    const d={blocked:blocked,status:stp,count:results.length,results:results,viaBr:viaBr,src:src};
    try{await env.ACCOUNTS.put(ck,JSON.stringify({at:now,d:d}),{expirationTtl:900});}catch(e){}
    const out2={ok:true,url:url,...d};if(isAdminRole&&b.dbg)out2.dbg=String(body||'').slice(0,3000);return cj(out2);
  }
  if(kind==='recbycall'){
    const cid=String(b.callId||'');if(!/^[A-Za-z0-9-]{1,24}$/.test(cid))return cj({error:'bad call id'},400);
    const cl2=await idxGet('reccall:'+agency+':'+cid);
    const out=[];
    for(let i=0;i<cl2.length&&out.length<60;i++){
      const rec=await recGet(cl2[i].k);if(!rec)continue;
      const es=rec.entries.filter(function(x){return x.id===cl2[i].e;});
      if(es.length)out.push({key:cl2[i].k,t:rec.t,entry:recPub(es[0]),entries:rec.entries.slice().reverse().slice(0,25).map(recPub)});
    }
    return cj({ok:true,recs:out});
  }
  if(kind==='recdel'){
    return cj({error:'Deleting records is disabled. Records can be edited instead.'},403);
    const rk=String(b.rkind||''),eid=String(b.eid||''),rk2=String(b.rkey||'');
    if(['subject','vehicle','address','business'].indexOf(rk)<0||!eid||!/^rec:(subject|vehicle|address|business):[0-9a-f]{6,40}$/.test(rk2))return cj({error:'bad request'},400);
    const rec=await recGet(rk2);if(!rec)return cj({error:'record not found'},404);
    const ent=rec.entries.filter(function(x){return x.id===eid;})[0];
    if(!ent)return cj({error:'entry not found'},404);
    if(ent.ag!==agency)return cj({error:'another agency saved this entry'},403);
    rec.entries=rec.entries.filter(function(x){return x.id!==eid;});
    if(rec.entries.length){if(!(await recPut(rk2,rec)))return cj({error:'could not store record'},500);}
    else{await recPut(rk2,{t:rec.t,entries:[]});const idx=await idxGet('recidx:'+rk);await idxPut('recidx:'+rk,idx.filter(function(x){return x.k!==rk2;}));}
    return cj({ok:true});
  }
  if(kind==='recattach'){
    const rk2=String(b.rkey||''),eid=String(b.eid||'');
    if(!/^rec:(subject|vehicle|address|business):[0-9a-f]{6,40}$/.test(rk2)||!eid)return cj({error:'bad request'},400);
    const rec=await recGet(rk2);if(!rec)return cj({error:'record not found'},404);
    const ent=rec.entries.filter(function(x){return x.id===eid;})[0];
    if(!ent)return cj({error:'entry not found'},404);
    const cid=String(b.callId||'');if(!/^[A-Za-z0-9-]{1,24}$/.test(cid))return cj({error:'bad call id'},400);
    const ck='reccall:'+agency+':'+cid;
    let cl2=await idxGet(ck);
    if(!cl2.filter(function(x){return x.k===rk2&&x.e===eid;}).length){cl2.push({k:rk2,e:eid});await env.ACCOUNTS.put(ck,JSON.stringify(cl2.slice(-80)));}
    if((ent.calls||[]).indexOf(cid)<0){ent.calls=(ent.calls||[]).concat([cid]).slice(-50);await recPut(rk2,rec);}
    return cj({ok:true,entry:recPub(ent)});
  }
  if(kind==='recget'){
    const rk2=String(b.rkey||'');
    if(!/^rec:(subject|vehicle|address|business):[0-9a-f]{6,40}$/.test(rk2))return cj({error:'bad request'},400);
    const rec=await recGet(rk2);if(!rec)return cj({error:'record not found'},404);
    return cj({ok:true,t:rec.t,entries:rec.entries.slice().reverse().map(recPub)});
  }
  if(kind==='recupd'){
    const canEd=isAdminRole||((acct.roles||[]).indexOf('dispatch')>=0);
    if(!canEd)return cj({error:'dispatcher or admin role required'},403);
    const rk=String(b.rkind||''),eid=String(b.eid||''),rk2=String(b.rkey||'');
    if(['subject','vehicle','address','business'].indexOf(rk)<0||!eid||!/^rec:(subject|vehicle|address|business):[0-9a-f]{6,40}$/.test(rk2))return cj({error:'bad request'},400);
    const rec=await recGet(rk2);if(!rec||rec.t!==rk)return cj({error:'record not found'},404);
    const ent=rec.entries.filter(function(x){return x.id===eid;})[0];
    if(!ent)return cj({error:'entry not found'},404);
    if(ent.ag!==agency)return cj({error:'another agency saved this entry'},403);
    const idx=await idxGet('recidx:'+rk);let ih=idx.filter(function(x){return x.k===rk2;})[0];
    let ch=false;
    if(rk==='subject'){
      if(b.fn!=null||b.mn!=null||b.ln!=null){
        const p=(ent.n||'').split(' ');
        const cfn=ent.fn||(p[0]||''),cmn=ent.mn||(p.length>2?p.slice(1,-1).join(' '):''),cln=ent.ln||(p.length>1?p[p.length-1]:'');
        const fn2=recNormName(b.fn!=null?b.fn:cfn).slice(0,30),mn2=recNormName(b.mn!=null?b.mn:cmn).slice(0,30),ln2=recNormName(b.ln!=null?b.ln:cln).slice(0,30);
        const n2=recNormName([fn2,mn2,ln2].filter(Boolean).join(' '));
        if(n2.length<2||n2.length>60)return cj({error:'Name is required (2-60 characters)'},400);
        if(n2!==ent.n){ent.fn=fn2;ent.mn=mn2;ent.ln=ln2;ent.n=n2;ch=true;if(ih){ih.hn=await recHmac(env,'n:'+n2);ih.hs=await recHmac(env,'s:'+((n2.split(' ').pop()||'').slice(0,40)));}}
      }
      if(b.dob!=null){const dob=recNormDob(b.dob).slice(0,10);if(dob!==ent.dob){ent.dob=dob;ch=true;if(ih&&dob)ih.hd=await recHmac(env,'d:'+dob);}}
      if(b.dl!=null){const dl=recNormId(b.dl).slice(0,25);if(dl!==ent.dl){ent.dl=dl;ch=true;if(ih&&dl)ih.hl=await recHmac(env,'l:'+dl);}}
      if(b.st!=null){const st=recNormId(b.st).slice(0,20);if(st!==ent.st){ent.st=st;ch=true;}}
      if(b.ht!=null){const v2=String(b.ht).trim().slice(0,20);if(v2!==ent.ht){ent.ht=v2;ch=true;}}
      if(b.sx!=null){const v2=String(b.sx).trim().slice(0,20);if(v2!==ent.sx){ent.sx=v2;ch=true;}}
      if(b.ey!=null){const v2=String(b.ey).trim().slice(0,20);if(v2!==ent.ey){ent.ey=v2;ch=true;}}
      if(b.hr!=null){const v2=String(b.hr).trim().slice(0,20);if(v2!==ent.hr){ent.hr=v2;ch=true;}}
      if(b.dm!=null){const v2=String(b.dm).trim().slice(0,300);if(v2!==ent.dm){ent.dm=v2;ch=true;}}
      if(b.desc!=null){const d2=String(b.desc).trim().slice(0,400);if(d2!==ent.desc){ent.desc=d2;ch=true;}}
      if(b.adrn!=null){const a2=String(b.adrn).trim().slice(0,120);if(a2!==ent.adrn){ent.adrn=a2;ch=true;}}
      if(b.adk!=null){const ak4=(/^rec:address:[0-9a-f]{6,40}$/.test(String(b.adk).trim())?String(b.adk).trim():'');if(ak4!==ent.adk){ent.adk=ak4;ch=true;}}
      if(b.sm!=null){const s2=recSmClean(b.sm);if(JSON.stringify(s2)!==JSON.stringify(ent.sm||[])){ent.sm=s2;ch=true;}}
    }else if(rk==='vehicle'){
      if(b.plate!=null){const pl=recNormId(b.plate).slice(0,12);if(pl!==ent.plate){ent.plate=pl;ch=true;if(ih&&pl)ih.hp=await recHmac(env,'p:'+pl);}}
      if(b.vin!=null){const vn=recNormId(b.vin).slice(0,24);if(vn!==ent.vin){ent.vin=vn;ch=true;if(ih&&vn)ih.hv=await recHmac(env,'v:'+vn);}}
      if(!ent.plate&&!ent.vin)return cj({error:'Enter a plate or a VIN'},400);
      [['mk',30],['md',30],['cl',24],['st',20],['yr',20],['dm',300]].forEach(function(f2){if(b[f2[0]]!=null){const v2=String(b[f2[0]]).trim().slice(0,f2[1]);if(v2!==ent[f2[0]]){ent[f2[0]]=v2;ch=true;}}});
      if(b.note!=null){const nt=String(b.note).trim().slice(0,400);if(nt!==ent.note){ent.note=nt;ch=true;}}
      if(b.ownn!=null){const o2=String(b.ownn).trim().slice(0,120);if(o2!==ent.ownn){ent.ownn=o2;ch=true;}}
      if(b.ownk!=null){const ok4=(/^rec:subject:[0-9a-f]{6,40}$/.test(String(b.ownk).trim())?String(b.ownk).trim():'');if(ok4!==ent.ownk){ent.ownk=ok4;ch=true;}}
    }else if(rk==='business'){
      if(b.n!=null){const n2=recNormName(b.n).slice(0,80);if(n2.length<2)return cj({error:'Business name is required'},400);if(n2!==ent.n){ent.n=n2;ch=true;if(ih)ih.hb=await recHmac(env,'n:'+n2);}}
      [['t',40],['tel',24],['em',80],['web',120],['ownn',120],['st',20]].forEach(function(f2){if(b[f2[0]]!=null){const v2=String(b[f2[0]]).trim().slice(0,f2[1]);if(v2!==ent[f2[0]]){ent[f2[0]]=v2;ch=true;}}});
      if(b.addr!=null){const a2=String(b.addr).trim().slice(0,160);if(a2!==ent.addr){ent.addr=a2;ch=true;if(ih&&a2)ih.ha=await recHmac(env,'a:'+recNormAddr(a2));}}
      if(b.note!=null){const nt=String(b.note).trim().slice(0,400);if(nt!==ent.note){ent.note=nt;ch=true;}}
      if(b.sm!=null){const s2=recSmClean(b.sm);if(JSON.stringify(s2)!==JSON.stringify(ent.sm||[])){ent.sm=s2;ch=true;}}
    }else{
      if(b.addr!=null){const a2=recNormName(b.addr);if(a2.length<5)return cj({error:'Address is required'},400);if(a2!==ent.addr){ent.addr=a2;ch=true;if(ih)ih.ha=await recHmac(env,'a:'+recNormAddr(a2));}}
      if(b.st!=null){const st=recNormId(b.st).slice(0,20);if(st!==ent.st){ent.st=st;ch=true;}}
      if(b.note!=null){const nt=String(b.note).trim().slice(0,400);if(nt!==ent.note){ent.note=nt;ch=true;}}
    }
    if(b.pubn!=null){const p2=String(b.pubn).trim().slice(0,4000);if(p2!==ent.pubn){ent.pubn=p2;ch=true;}}
    if(b.publ!=null){const p3=String(b.publ).trim().slice(0,300);if(p3!==ent.publ){ent.publ=p3;ch=true;}}
    if(!ch)return cj({ok:true,entry:recPub(ent),unchanged:true});
    ent.up=Date.now();ent.upby=acct.n;
    if(!(await recPut(rk2,rec)))return cj({error:'could not store record'},500);
    if(!ih){const nh2=await recIdxH(env,rk,ent);if(nh2){idx.push(Object.assign({k:rk2},nh2));ih=idx[idx.length-1];}}
    await idxPut('recidx:'+rk,idx);
    return cj({ok:true,entry:recPub(ent)});
  }
  if(kind==='reclink'){
    const canEd=isAdminRole||((acct.roles||[]).indexOf('dispatch')>=0);
    if(!canEd)return cj({error:'dispatcher or admin role required'},403);
    const k1=String(b.k1||''),k2=String(b.k2||''),e1=String(b.e1||''),e2=String(b.e2||'');
    const rx=/^rec:(subject|vehicle|address|business):[0-9a-f]{6,40}$/;
    if(!rx.test(k1)||!rx.test(k2)||!e1||!e2||(k1===k2&&e1===e2))return cj({error:'bad request'},400);
    const r1=await recGet(k1),r2=await recGet(k2);
    if(!r1||!r1.entries.filter(function(x){return x.id===e1;}).length)return cj({error:'first record not found'},404);
    if(!r2||!r2.entries.filter(function(x){return x.id===e2;}).length)return cj({error:'second record not found'},404);
    const ak5='recassoc:'+agency;const al=await idxGet(ak5);
    const lbl=String(b.label||'').trim().slice(0,40);
    const dup=al.filter(function(x){return (x.k1===k1&&x.e1===e1&&x.k2===k2&&x.e2===e2)||(x.k1===k2&&x.e1===e2&&x.k2===k1&&x.e2===e1);})[0];
    if(dup)return cj({ok:true,link:dup,already:true});
    const L={id:'L'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),k1:k1,e1:e1,k2:k2,e2:e2,label:lbl,by:acct.n,at:Date.now()};
    al.push(L);await env.ACCOUNTS.put(ak5,JSON.stringify(al.slice(-400)));
    return cj({ok:true,link:L});
  }
  if(kind==='recunlink'){
    if(!isAdminRole)return cj({error:'admin role required'},403);
    const lid=String(b.lid||'');const ak5='recassoc:'+agency;const al=await idxGet(ak5);
    const nl=al.filter(function(x){return x.id!==lid;});
    if(nl.length===al.length)return cj({error:'link not found'},404);
    await env.ACCOUNTS.put(ak5,JSON.stringify(nl.slice(-400)));
    return cj({ok:true});
  }
  if(kind==='recassocs'){
    const rk2=String(b.rkey||'');
    if(!/^rec:(subject|vehicle|address|business):[0-9a-f]{6,40}$/.test(rk2))return cj({error:'bad request'},400);
    const al=await idxGet('recassoc:'+agency);
    const out=[];
    for(let i=al.length-1;i>=0&&out.length<40;i--){
      const L=al[i];const m1=(L.k1===rk2),m2=(L.k2===rk2);
      if(!m1&&!m2)continue;
      const ot=m1?{k:L.k2,e:L.e2}:{k:L.k1,e:L.e1};
      const rr=await recGet(ot.k);if(!rr)continue;
      let re_=null;if(ot.e)re_=rr.entries.filter(function(x){return x.id===ot.e;})[0];
      if(!re_)re_=rr.entries[rr.entries.length-1];
      if(!re_)continue;
      out.push({id:L.id,label:String(L.label||''),at:L.at,other:{key:ot.k,eid:re_.id,t:rr.t,entry:recPub(re_)}});
    }
    return cj({ok:true,links:out});
  }
  if(kind==='recany'){
    const q=recNormName(b.q).slice(0,80);if(q.length<2)return cj({error:'Search is too short'},400);
    const out=[];
    for(let ki=0;ki<RKINDS.length;ki++){
      const rk2=RKINDS[ki];
      const idx=await idxGet('recidx:'+rk2);
      const want=await recScan(idx,rk2,function(es){return es.some(function(x){return recHay(rk2,x).indexOf(q)>=0;});});
      for(let i=0;i<want.length&&out.length<60;i++){
        const rec=await recGet(want[i]);if(!rec||rec.t!==rk2)continue;
        const es=rec.entries.slice().reverse().filter(function(e){return recHay(rk2,e).indexOf(q)>=0;});
        if(es.length)out.push({key:want[i],t:rec.t,entries:es.slice(0,25).map(recPub)});
      }
      if(out.length>=60)break;
    }
    return cj({ok:true,hits:out});
  }
  if(kind==='recph'){
    const canEd=isAdminRole||((acct.roles||[]).indexOf('dispatch')>=0);
    if(!canEd)return cj({error:'dispatcher or admin role required'},403);
    const rk2=String(b.rkey||''),eid=String(b.eid||'');
    if(!/^rec:(subject|vehicle|address|business):[0-9a-f]{6,40}$/.test(rk2)||!eid)return cj({error:'bad request'},400);
    const rec=await recGet(rk2);if(!rec)return cj({error:'record not found'},404);
    const ent=rec.entries.filter(function(x){return x.id===eid;})[0];
    if(!ent)return cj({error:'entry not found'},404);
    if(ent.ag!==agency)return cj({error:'another agency saved this entry'},403);
    let data=String(b.data||'');
    if(data.indexOf('base64,')>=0)data=data.slice(data.indexOf('base64,')+7);
    if(!data||!/^[A-Za-z0-9+/=\s]+$/.test(data.slice(0,80)))return cj({error:'bad photo data'},400);
    if(data.length>2800000)return cj({error:'Photo is too large'},413);
    const mime=String(b.mime||'image/jpeg').slice(0,60);
    const at3=Date.now();
    const aid='A'+at3.toString(36)+Math.floor(Math.random()*46656).toString(36);
    try{await env.ACCOUNTS.put('cadatt:'+agency+':rec:'+aid,JSON.stringify({k:'photo',mime:mime,data:data,by:acct.n,at:at3,size:Math.floor(data.length*3/4)}));}catch(e3){return cj({error:'could not store photo'},500);}
    ent.ph=aid;ent.up=at3;ent.upby=acct.n;
    if(Array.isArray(b.fps)){const fps2=[];for(const fs of b.fps.slice(0,6)){const f=fpDec(String(fs||''));if(f)fps2.push(fpEncW(f));}if(fps2.length)ent.fps=fps2;}
    if(!(await recPut(rk2,rec)))return cj({error:'could not store record'},500);
    return cj({ok:true,ph:aid,entry:ent});
  }
  if(kind==='frsearch'){
    const canFr=isAdminRole||((acct.roles||[]).indexOf('dispatch')>=0);
    if(!canFr)return cj({error:'dispatcher or admin role required'},403);
    let ds=[];
    try{ds=(Array.isArray(b.ds)?b.ds:[]).slice(0,4).map(function(x){return fpDec(String(x||''));}).filter(Boolean);}catch(e0){}
    if(!ds.length)return cj({error:'No face data received'},400);
    const idx=await idxGet('recidx:subject');
    const ms=[];let scanned=0;
    for(let i=0;i<idx.length&&scanned<400;i++){
      const rec=await recGet(idx[i].k);if(!rec||rec.t!=='subject')continue;
      let es=rec.entries||[];if(!shFull){es=es.filter(function(x){return String(x.ag||'')===agency;});}scanned++;
      let done=false;
      for(let e2=es.length-1;e2>=0&&!done;e2--){
        const fps=(es[e2].fps||[]).map(fpDec).filter(Boolean);
        if(!fps.length)continue;
        let best=-1;
        for(const q of ds){for(const f of fps){const s2=fpcos(q,f);if(s2>best)best=s2;}}
        if(best>0.35)ms.push({k:idx[i].k,e:es[e2].id,n:es[e2].n||'person',sim:Math.round(best*1000)/1000});
        done=true;
      }
    }
    ms.sort(function(a,c){return c.sim-a.sim;});
    const hits=ms.slice(0,12).map(function(x){return{k:x.k,e:x.e,n:x.n,p:Math.max(0,Math.min(100,Math.round((x.sim-0.4)/0.45*100)))};});
    return cj({ok:true,hits:hits,scanned:scanned});
  }
  if(kind==='frcfg'){
    if(!isAdminRole)return cj({error:'admin role required'},403);
    const ck='cad:agcfg:'+agency;
    if(b.set){
      const frurl=String(b.frurl||'').trim().slice(0,300),frkey=String(b.frkey||'').trim().slice(0,200);
      if(frurl&&!/^https:\/\//.test(frurl))return cj({error:'External FR URL must start with https://'},400);
      await env.ACCOUNTS.put(ck,JSON.stringify({frurl:frurl,frkey:frkey}));
      return cj({ok:true,frurl:frurl});
    }
    let cfg=null;try{cfg=JSON.parse(await env.ACCOUNTS.get(ck)||'null');}catch(e){}
    return cj({ok:true,frurl:(cfg&&cfg.frurl)||'',haskey:!!(cfg&&cfg.frkey)});
  }
  if(kind==='frext'){
    const canFr=isAdminRole||((acct.roles||[]).indexOf('dispatch')>=0);
    if(!canFr)return cj({error:'dispatcher or admin role required'},403);
    let cfg=null;try{cfg=JSON.parse(await env.ACCOUNTS.get('cad:agcfg:'+agency)||'null');}catch(e){}
    if(!cfg||!cfg.frurl)return cj({ok:true,unconfigured:true});
    let img=String(b.img||'');
    if(img.indexOf('base64,')>=0)img=img.slice(img.indexOf('base64,')+7);
    if(!img||img.length>2800000)return cj({error:'bad image'},400);
    let r2=null;
    try{
      r2=await fetch(cfg.frurl,{method:'POST',headers:Object.assign({'content-type':'application/json'},cfg.frkey?{'authorization':'Bearer '+cfg.frkey}:{}),body:JSON.stringify({image:'data:image/jpeg;base64,'+img,agency:agency,by:acct.n}),signal:AbortSignal.timeout(20000)});
    }catch(e){return cj({error:'External FR service did not respond'},502);}
    let txt='';try{txt=await r2.text();}catch(e){}
    if(txt.length>20000)txt=txt.slice(0,20000);
    return cj({ok:true,status:r2.status,res:txt});
  }
  return cj({error:'unknown action'},400);
}

/* ===== CAD messaging (cross-agency, KV-backed) ===== */
async function cadMsg(env,cj,b,acct,agency,isAdminRole,kind){
  const me=String(acct.e||'').trim().toLowerCase();
  if(kind==='msgusers'){
    const out=[];
    try{
      let ls=await env.ACCOUNTS.list({prefix:'cad:'});
      let done=false;
      while(!done){
        for(const k of ls.keys){
          const kn=String(k.name);
          if(kn.indexOf('cad:ag:')===0||kn.indexOf('cad:um:')===0)continue;
          if(kn.slice(4).indexOf('@')<0)continue;
          let u=null;try{u=JSON.parse(await env.ACCOUNTS.get(kn)||'null');}catch(e){}
          if(u&&u.e&&u.e!==me)out.push({e:u.e,n:u.n||'',ag:u.agency||''});
        }
        if(!ls.truncated)done=true;else ls=await env.ACCOUNTS.list({prefix:'cad:',cursor:ls.cursor});
      }
    }catch(e){}
    out.sort(function(a2,c2){return String(a2.n).localeCompare(String(c2.n));});
    return cj({ok:true,users:out.slice(0,300)});
  }
  if(kind==='msgsend'){
    const to=String(b.to||'').trim().toLowerCase();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to))return cj({error:'Enter a valid recipient email'},400);
    const t=String(b.t||'').trim().slice(0,1000);
    if(!t)return cj({error:'Message is empty'},400);
    if(to===me)return cj({error:'You cannot message yourself'},400);
    const at=Date.now();const id='M'+at.toString(36)+Math.floor(Math.random()*1296).toString(36);
    const mk={id:id,from:me,fn:acct.n||'',ag:agency,to:to,t:t,at:at,rd:false};
    try{
      let inb=[];try{inb=JSON.parse(await env.ACCOUNTS.get('cadmsgto:'+to)||'[]');}catch(e){}
      inb.push(mk);await env.ACCOUNTS.put('cadmsgto:'+to,JSON.stringify(inb.slice(-300)));
      let sent=[];try{sent=JSON.parse(await env.ACCOUNTS.get('cadmsgsent:'+me)||'[]');}catch(e){}
      const sk=Object.assign({},mk,{rd:true});sent.push(sk);await env.ACCOUNTS.put('cadmsgsent:'+me,JSON.stringify(sent.slice(-300)));
    }catch(e){return cj({error:'could not send message'},500);}
    return cj({ok:true,msg:mk});
  }
  if(kind==='msgsin'){
    let inb=[];try{inb=JSON.parse(await env.ACCOUNTS.get('cadmsgto:'+me)||'[]');}catch(e){}
    let sent=[];try{sent=JSON.parse(await env.ACCOUNTS.get('cadmsgsent:'+me)||'[]');}catch(e){}
    inb=inb.slice(-300);sent=sent.slice(-300);
    const unread=inb.filter(function(m){return !m.rd;}).length;
    return cj({ok:true,inbox:inb.reverse(),sent:sent.reverse(),unread:unread});
  }
  if(kind==='msgsread'){
    let inb=[];try{inb=JSON.parse(await env.ACCOUNTS.get('cadmsgto:'+me)||'[]');}catch(e){}
    const ids=Array.isArray(b.ids)?b.ids.map(String).slice(0,300):null;
    let n=0;inb.forEach(function(m){if(!m.rd&&(!ids||ids.indexOf(m.id)>=0)){m.rd=true;n++;}});
    if(n)await env.ACCOUNTS.put('cadmsgto:'+me,JSON.stringify(inb.slice(-300)));
    return cj({ok:true,read:n});
  }
  return cj({error:'unknown action'},400);
}

/* ===== AxxPOC Map API (map.axxpoc.com) ===== */
const MAP_ORIGINS = ['https://map.axxpoc.com','http://map.axxpoc.com','https://cad.axxpoc.com','http://cad.axxpoc.com','https://mdt.axxpoc.com','http://mdt.axxpoc.com','https://express.axxpoc.com','https://axxpoc.com','https://www.axxpoc.com','http://axxpoc.com','http://www.axxpoc.com'];
async function mapApi(request, env, url) {
  const mo = request.headers.get('origin') || '';
  const mh = { 'Access-Control-Allow-Origin': MAP_ORIGINS.indexOf(mo) >= 0 ? mo : 'https://map.axxpoc.com', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
  const mj = function(obj, st) { return new Response(JSON.stringify(obj), { status: st || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, mh) }); };
  const path = url.pathname;
  if (!env.ACCOUNTS) return mj({ error: 'storage not ready' }, 503);
  if (path === '/api/map/blips' && request.method === 'POST') {
    let pb; try { pb = await request.json(); } catch (e) { pb = {}; }
    if (String(pb.id || '').indexOf('cdot:') === 0 || String(pb.type || '') === 'road_closed') {
      let au = null;
      try { const ca = await cadAuth(env, String(pb.token || '')); if (ca && ((ca.roles || []).indexOf('dispatch') >= 0 || (ca.roles || []).indexOf('admin') >= 0)) au = ca; } catch (e) {}
      let ok = !!au;
      if (!ok && String(pb.id || '').indexOf('cdot:') === 0 && pb.clr) {
        try {
          const cmg = JSON.parse(await env.ACCOUNTS.get('map:cdot') || 'null');
          const hit = cmg && Array.isArray(cmg.blips) ? cmg.blips.filter(function (x) { return x.id === String(pb.id).slice(0, 48); })[0] : null;
          if (hit && Date.now() - (hit.ts || 0) >= 86400000) ok = true;
        } catch (e9) {}
      }
      if (!ok) return mj({ ok: false, error: 'DOT reports are dispatch-only for the first 24 hours' }, 403);
    }
    const lat = Number(pb.lat), lng = Number(pb.lng);
    if (!(lat >= -85 && lat <= 85 && lng >= -180 && lng <= 180)) return mj({ ok: false, error: 'out of area' }, 400);
    let asst = null;
    if (pb.asst && typeof pb.asst === 'object' && String(pb.type || '') === 'disabled_vehicle') {
      const s0 = String(pb.asst.svc || '').toLowerCase();
      const t0 = String(pb.asst.tel || '').replace(/[^0-9+]/g, '');
      if (['tow', 'tire', 'jump', 'fuel', 'lockout', 'other'].indexOf(s0) >= 0 && t0.length >= 7) {
        asst = { who: String(pb.asst.who) === 'other' ? 'other' : 'self', svc: s0, mk: String(pb.asst.mk || '').slice(0, 60), cl: String(pb.asst.cl || '').slice(0, 30), pl: String(pb.asst.pl || '').toUpperCase().slice(0, 12), fuel: String(pb.asst.fuel || '').slice(0, 20), gal: Math.min(Math.max(Math.round(Number(pb.asst.gal) || 0), 0), 60), cn: String(pb.asst.cn || '').slice(0, 40), tel: t0.slice(0, 24), addr: String(pb.asst.addr || '').slice(0, 120), note: String(pb.asst.note || '').slice(0, 300) };
      } else return mj({ ok: false, error: 'Phone number and service are required for an assistance request' }, 400);
    }
    let blob; try { blob = JSON.parse(await env.ACCOUNTS.get('map:blips') || '{"blips":[]}'); } catch (e) { blob = { blips: [] }; }
    blob.blips = blob.blips || [];
    const clr = pb.clr ? { at: Date.now(), by: String(pb.by || 'public').slice(0, 24) } : null;
    const rec = { id: String(pb.id || 'p' + Date.now() + Math.floor(Math.random() * 999)).slice(0, 40), type: String(pb.type || 'hazard').slice(0, 20), lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, note: String(pb.note || '').slice(0, 160), ts: Number(pb.ts) || Date.now(), by: String(pb.by || 'public').slice(0, 24) };
    if (pb.call !== undefined) rec.call = String(pb.call).trim().slice(0, 24);
    const ex = blob.blips.filter(function (x) { return x.id === rec.id; })[0];
    if (ex) { if (clr) { if (!ex.clr) ex.clr = clr; } else if (!ex.clr || ex.clr.at < rec.ts) { ex.type = rec.type; ex.note = rec.note; ex.ts = rec.ts; ex.by = rec.by; ex.lat = rec.lat; ex.lng = rec.lng; if (rec.call !== undefined) ex.call = rec.call; } }
    else if (!clr) blob.blips.push(rec);
    if (clr && String(rec.id).indexOf('cdot:') === 0 && !ex) { blob.dot_clear = blob.dot_clear || {}; blob.dot_clear[String(rec.id).slice(0, 48)] = { at: Date.now(), by: rec.by }; }
    let asstCall = '';
    if (asst) {
      try {
        let targetAg = 'axx';
        if (pb.token) { const ca = await cadAuth(env, String(pb.token)); if (ca && ((ca.roles || []).indexOf('dispatch') >= 0 || (ca.roles || []).indexOf('admin') >= 0)) targetAg = cadAg(ca); }
        else {
          const ipk = String(request.headers.get('cf-connecting-ip') || 'x').slice(0, 40);
          let rl = {}; try { rl = JSON.parse(await env.ACCOUNTS.get('asst:rl') || '{}'); } catch (e1) {}
          const nowm = Date.now();
          rl[ipk] = (rl[ipk] || []).filter(function (t) { return nowm - t < 3600000; });
          if (rl[ipk].length >= 5) return mj({ ok: false, error: 'Too many assistance requests. Please call dispatch at (719) 425-5297.' }, 429);
          rl[ipk].push(nowm);
          for (const rk2 in rl) { if (!rl[rk2].length || nowm - rl[rk2][rl[rk2].length - 1] > 7200000) delete rl[rk2]; }
          try { await env.ACCOUNTS.put('asst:rl', JSON.stringify(rl)); } catch (e1) {}
        }
        const stA = await cadState(env, targetAg);
        stA.seq = stA.seq || {}; stA.seq.call = (stA.seq.call || 1000) + 1;
        const svcN = { tow: 'Tow', tire: 'Tire change', jump: 'Jump start', fuel: 'Fuel delivery', lockout: 'Lockout', other: 'Assistance' }[asst.svc] || 'Assistance';
        const bits = [svcN + ' requested via PXTH map', asst.who === 'other' ? 'reported for someone else' : 'driver on scene'];
        if (asst.mk) bits.push('Vehicle: ' + asst.mk + (asst.cl ? ' ' + asst.cl : '') + (asst.pl ? ', plate ' + asst.pl : ''));
        if (asst.svc === 'fuel') bits.push('Fuel: ' + (asst.fuel || 'unspecified') + (asst.gal ? ', ~' + asst.gal + ' gal' : ''));
        if (asst.note) bits.push(asst.note);
        const cA = { id: 'C-' + stA.seq.call, type: asst.svc === 'tow' ? 'towing' : 'roadside', prio: '3', addr: asst.addr || '(map pin, see location)', notes: bits.join(' | ').slice(0, 600), cf: asst.cn, cl: '', cp: asst.tel, ce: '', status: 'open', openedAt: Date.now(), by: 'PXTH map assist', assigned: [], lat: rec.lat, lng: rec.lng, asst: asst, src: 'map' };
        stA.calls.push(cA);
        await cadSave(env, stA, targetAg);
        asstCall = cA.id;
        rec.call = asstCall;
      } catch (e2) { asstCall = ''; }
    }
    blob.blips = blob.blips.filter(function (x) { return !(x.clr && Date.now() - x.clr.at > 259200000); });
    if (blob.dot_clear) { const dcut = Date.now() - 259200000; for (const dk in blob.dot_clear) { if (blob.dot_clear[dk].at < dcut) delete blob.dot_clear[dk]; } }
    blob.blips.sort(function (p, q) { return (q.ts || 0) - (p.ts || 0); });
    if (blob.blips.length > 150) blob.blips = blob.blips.slice(0, 150);
    blob.ts = Date.now();
    try { await env.ACCOUNTS.put('map:blips', JSON.stringify(blob)); } catch (e) {}
    return mj({ ok: true, call: asstCall, blips: blob.blips.filter(function (x) { return !x.clr; }) });
  }
  if (path === '/api/map/blips' && (request.method === 'GET' || request.method === 'POST')) {
    let blob = { blips: [] };
    try { blob = JSON.parse(await env.ACCOUNTS.get('map:blips') || '{"blips":[]}'); } catch (e) {}
    const cbl = await cdotBlips(env, CTX);
    return mj({ ok: true, blips: (blob.blips || []).filter(function(x) { return !x.clr; }).concat(cbl).sort(function (p, q) { return (q.ts || 0) - (p.ts || 0); }).slice(0, 150), ts: blob.ts || 0 });
  }
  let b; try { b = await request.json(); } catch (e) { b = {}; }
  const a = await authUser(env, request, b);
  if (a.err) return mj({ error: a.err }, 401);
  const u = a.u;
  if (path === '/api/map/sync') {
    const reports = Array.isArray(b.reports) ? b.reports.slice(0, 120) : null;
    const cleared = (b.cleared && typeof b.cleared === 'object' && !Array.isArray(b.cleared)) ? b.cleared : {};
    const waypoints = Array.isArray(b.waypoints) ? b.waypoints.slice(0, 30) : null;
    if (reports || waypoints) {
      const mine = { reports: reports || [], cleared: cleared, waypoints: waypoints || [], ts: Date.now() };
      try { await env.ACCOUNTS.put('mp:' + u.e, JSON.stringify(mine)); } catch (e) {}
    }
    let blob; try { blob = JSON.parse(await env.ACCOUNTS.get('map:blips') || '{"blips":[]}'); } catch (e) { blob = { blips: [] }; }
    blob.blips = blob.blips || [];
    let changed = false;
    if (reports) {
      reports.forEach(function(r) {
        if (!r || !r.id || r.feed) return;
        const lat = Number(r.lat), lng = Number(r.lng);
        if (!(lat >= 36.8 && lat <= 41.2 && lng < -102 && lng > -109.2)) return;
        const ex = blob.blips.filter(function(x) { return x.id === r.id; })[0];
        if (r.status === 'cleared') { if (ex && !ex.clr) { ex.clr = { at: Date.now(), by: u.e }; changed = true; } return; }
        if (r.status !== 'active') return;
        const rec = { id: String(r.id).slice(0, 40), type: String(r.type || 'hazard').slice(0, 20), lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, note: String(r.note || '').slice(0, 160), ts: Number(r.ts) || Date.now(), by: String(u.n || u.e.split('@')[0]).slice(0, 24) };
        if (ex) {
          if (ex.clr && ex.clr.at > rec.ts) return;
          if (ex.clr) delete ex.clr;
          ex.type = rec.type; ex.note = rec.note; ex.ts = rec.ts; ex.by = rec.by; ex.lat = rec.lat; ex.lng = rec.lng; changed = true;
        }
        else { blob.blips.push(rec); changed = true; }
      });
    }
    Object.keys(cleared).forEach(function(cid) {
      const ex = blob.blips.filter(function(x) { return x.id === cid; })[0];
      if (ex && !ex.clr) { ex.clr = { at: Date.now(), by: u.e }; changed = true; }
    });
    if (changed) {
      const now = Date.now();
      blob.blips = blob.blips.filter(function(x) { return !(x.clr && now - x.clr.at > 259200000); });
      blob.blips.sort(function(p, q) { return (q.ts || 0) - (p.ts || 0); });
      if (blob.blips.length > 150) blob.blips = blob.blips.slice(0, 150);
      blob.ts = now;
      try { await env.ACCOUNTS.put('map:blips', JSON.stringify(blob)); } catch (e) {}
    }
    return mj({ ok: true, saved: true, blips: (blob.blips || []).filter(function(x) { return !x.clr; }) });
  }
  if (path === '/api/map/load') {
    let mine = {}; try { mine = JSON.parse(await env.ACCOUNTS.get('mp:' + u.e) || '{}'); } catch (e) {}
    return mj({ ok: true, reports: mine.reports || [], cleared: mine.cleared || {}, waypoints: mine.waypoints || [] });
  }
  return mj({ error: 'not found' }, 404);
}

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
function validUn(x){return /^[a-zA-Z0-9_]{3,20}$/.test(String(x||''));}
async function getUser(env,email){if(!env.ACCOUNTS)return null;const raw=await env.ACCOUNTS.get('u:'+email);return raw?JSON.parse(raw):null;}
async function putUser(env,u){await env.ACCOUNTS.put('u:'+u.e,JSON.stringify(u));}
function putToken(env,email,tok){return env.ACCOUNTS.put('t:'+tok,email);}
function pubUser(u){return {email:u.e,un:u.un||'',name:u.n||'',phone:u.ph||'',an:u.an||'',wid:u.wid||'',addresses:u.addrs||[],orders:u.orders||[],favs:u.favs||[],bal:Number(u.bal)||0,ledger:(u.ledger||[]).slice().reverse(),refc:u.refc||'',refby:u.refby||'',plus:!!u.plus,plusSince:u.plusSince||'',plusUntil:u.plusUntil||0,friends:(u.friends||[]).map(function(f){return {an:f.an,n:f.n};}),sin:(u.sin||[]).map(function(f){return {an:f.an,n:f.n,amt:f.amt||0,note:f.note||''};}),fin:(u.fin||[]).map(function(f){return {an:f.an,n:f.n,amt:f.amt||0,note:f.note||''};}),fout:(u.fout||[]).map(function(f){return {an:f.an,n:f.n};}),spout:(u.spout||[]).slice().reverse(),refs:(u.reflist||[]).map(function(r){return {e:r.e,at:r.at,paid:!!r.paid};})};}
async function plusSync(env,u){
  if(!u.plusSub||!env.STRIPE_SECRET_KEY)return;
  let su=null;
  try{su=await fetch('https://api.stripe.com/v1/subscriptions/'+encodeURIComponent(u.plusSub),{headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY}}).then(r=>r.json());}catch(e){return;}
  if(!su||!su.id)return;
  const nowS=Math.floor(Date.now()/1000);
  const active=su.status==='active'&&(!su.cancel_at_period_end||nowS<(su.current_period_end||0));
  let changed=false;
  const giftUntil=(u.plusGift&&u.plusUntil)?u.plusUntil:0;
  if(active){if(!u.plus){u.plus=1;changed=true;}if(su.current_period_end&&u.plusUntil!==su.current_period_end&&!(giftUntil>su.current_period_end)){u.plusUntil=su.current_period_end;changed=true;}}
  else if(u.plus&&!giftUntil){u.plus=0;changed=true;}
  if(changed)await putUser(env,u);
}
function plusActive(u){if(!u||!u.plus)return 0;if(u.plusGift&&u.plusUntil&&(u.plusUntil*1000)<=Date.now())return 0;return 1;}
function frKey(x,y){const p=String(x),q=String(y);return p<q?('fr:'+p+'_'+q):('fr:'+q+'_'+p);}
async function isFriend(env,x,y){if(!env.ACCOUNTS)return false;try{const k=frKey(x,y);let v=await env.ACCOUNTS.get(k);if(v)return true;await new Promise(function(r){setTimeout(r,400);});v=await env.ACCOUNTS.get(k);return !!v;}catch(e){return false;}}
async function linkFriends(env,a,b){
  if(!env.ACCOUNTS)return false;
  if(!a.an)await ensureAn(env,a);
  if(!b.an)await ensureAn(env,b);
  if(!a.an||!b.an||a.an===b.an)return false;
  const lo=a.an<b.an?a.an:b.an,hi=a.an<b.an?b.an:a.an;
  const na=(lo===a.an)?(b.n||'friend'):(a.n||'friend');
  const nb=(hi===a.an)?(b.n||'friend'):(a.n||'friend');
  try{await env.ACCOUNTS.put('fr:'+lo+'_'+hi,JSON.stringify({n:na,at:stamp()}));}catch(e){}
  try{await env.ACCOUNTS.put('fr:'+hi+'_'+lo,JSON.stringify({n:nb,at:stamp()}));}catch(e){}
  a.friends=(a.friends||[]).filter(function(f){return f&&f.an!==b.an;});a.friends.push({an:b.an,n:b.n||'friend'});
  b.friends=(b.friends||[]).filter(function(f){return f&&f.an!==a.an;});b.friends.push({an:a.an,n:a.n||'friend'});
  return true;
}
async function friendViews(env,u){
  const an=u.an||'';
  const out={friends:(u.friends||[]).slice(),fin:(u.fin||[]).slice(),fout:(u.fout||[]).slice(),sin:(u.sin||[]).slice()};
  if(!an||!env.ACCOUNTS)return out;
  const have={},hq={},ho={},hs={};
  out.friends.forEach(function(f){have[f.an]=1;});
  out.fin.forEach(function(f){hq[f.an]=1;});
  out.fout.forEach(function(f){ho[f.an]=1;});
  out.sin.forEach(function(f){hs[f.an]=1;});
  try{
    const l=await env.ACCOUNTS.list({prefix:'fr:'+an+'_'});
    for(const k of l.keys){
      const nm=k.name;const i=nm.indexOf('_',3);if(i<0)continue;
      const me=nm.slice(3,i),other=nm.slice(i+1);
      if(me!==an||have[other])continue;
      let v={};try{v=JSON.parse(await env.ACCOUNTS.get(nm)||'{}');}catch(e){}
      out.friends.push({an:other,n:v.n||'friend'});have[other]=1;
    }
  }catch(e){}
  try{
    const l=await env.ACCOUNTS.list({prefix:'frq:'});
    for(const k of l.keys){
      const nm=k.name;const i=nm.indexOf('_',4);if(i<0)continue;
      const to=nm.slice(4,i),from=nm.slice(i+1);
      let v={};try{v=JSON.parse(await env.ACCOUNTS.get(nm)||'{}');}catch(e){}
      if(to===an&&!hq[from]){out.fin.push({an:from,n:v.n||'friend',at:v.at});hq[from]=1;}
      if(from===an&&!ho[to]){out.fout.push({an:to,n:v.n||'friend',at:v.at});ho[to]=1;}
    }
  }catch(e){}
  try{
    const l=await env.ACCOUNTS.list({prefix:'srq:'});
    for(const k of l.keys){
      const nm=k.name;const i=nm.indexOf('_',4);if(i<0)continue;
      const to=nm.slice(4,i),from=nm.slice(i+1);
      let v={};try{v=JSON.parse(await env.ACCOUNTS.get(nm)||'{}');}catch(e){}
      if(to===an&&!hs[from]){out.sin.push({an:from,n:v.n||'friend',from:v.from||'',amt:v.amt,note:v.note||'',at:v.at,kind:v.kind||'',rest:v.rest||'',totalC:v.totalC||0,mineC:v.mineC||0,theirsC:v.theirsC||0});hs[from]=1;}
    }
  }catch(e){}
  try{ if(env.ACCOUNTS&&out.friends.length){ const pfs=await Promise.all(out.friends.map(function(f){return env.ACCOUNTS.get('pfp:'+f.an).catch(function(){return null;});})); out.friends.forEach(function(f,i){f.pf=pfs[i]||'';}); } }catch(e){}
  return out;
}
/* ===== Drivers v1: 1099 applications, availability, order offers, delivery, comp cards ===== */
const DRV_HOURLY=20;
const DISPATCH_INBOX='dispatch.axxguard@gmail.com';
function hav3(la1,lo1,la2,lo2){var R=3958.8,rd=Math.PI/180;var a1=Math.sin((la2-la1)*rd/2);var a2=Math.sin((lo2-lo1)*rd/2);var c=a1*a1+Math.cos(la1*rd)*Math.cos(la2*rd)*a2*a2;return 2*R*Math.asin(Math.sqrt(c));}
async function getDrv(env,em){if(!env.ACCOUNTS||!em)return null;try{const r=await env.ACCOUNTS.get('drv:'+em);return r?JSON.parse(r):null;}catch(e){return null;}}
async function putDrv(env,d){try{await env.ACCOUNTS.put('drv:'+d.e,JSON.stringify(d));}catch(e){}}
async function getOff(env,oid){if(!env.ACCOUNTS||!oid)return null;try{const r=await env.ACCOUNTS.get('off:'+oid);return r?JSON.parse(r):null;}catch(e){return null;}}
async function putOff(env,o){try{await env.ACCOUNTS.put('off:'+o.oid,JSON.stringify(o));}catch(e){}}
async function drvHourly(env){try{const c=await env.ACCOUNTS.get('cfg:drvpay');if(c){const j=JSON.parse(c);if(Number(j.hourly)>0)return Number(j.hourly);}}catch(e){}return DRV_HOURLY;}
function weekStartMs(){var t=Date.now()-7*3600000;var d=new Date(t);var day=(d.getUTCDay()+6)%7;var base=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-day);return base-7*3600000;}
function weekMins(d){var s=0,r=(d&&d.runs)||[],w=weekStartMs();for(var i=0;i<r.length;i++){if((r[i].ms||0)>=w)s+=Number(r[i].mins)||0;}return s;}
const VAPID_D='BB4ReRrg5N-pZXxzTFZ94OaynlNUJsUBDWJkxzupYEc',VAPID_X='2Q7XKUKt4TxTWbWEwkaSDzTEE3-MNyYy_xP_JCkvIto',VAPID_Y='Wi_KqnrXr6Fts_1gELDfVJTuMP1t-nI6E2qpzi9e8kA',VAPID_PUB='BNkO1ylCreE8U1m1hMJGkg80xBN_jDcmMv8T_yQpLyLaWi_KqnrXr6Fts_1gELDfVJTuMP1t-nI6E2qpzi9e8kA';
function str2b64u(s){const u=new TextEncoder().encode(s);let b='';for(let i=0;i<u.length;i++)b+=String.fromCharCode(u[i]);return btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function ab2b64u(buf){const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
let VAPID_JWT={};
async function vapidJwt(aud){
 if(VAPID_JWT[aud]&&VAPID_JWT[aud].exp>Date.now()/1000+60)return VAPID_JWT[aud].t;
 const bh=str2b64u(JSON.stringify({typ:'JWT',alg:'ES256'}));
 const bp=str2b64u(JSON.stringify({aud:aud,exp:Math.floor(Date.now()/1000)+43200,sub:'mailto:dispatch@axxpoc.com'}));
 const key=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:VAPID_X,y:VAPID_Y,d:VAPID_D},{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(bh+'.'+bp));
 const t=bh+'.'+bp+'.'+ab2b64u(sig);
 VAPID_JWT[aud]={t:t,exp:Math.floor(Date.now()/1000)+43200};
 return t;
}
async function sendPush(env,sub){
 try{
  const u=new URL(sub.e);
  const jwt=await vapidJwt(u.origin);
  const r=await fetch(sub.e,{method:'POST',headers:{Authorization:'vapid t='+jwt+', k='+VAPID_PUB,TTL:'60'}});
  if((r.status===410||r.status===404)&&sub.k){try{await env.ACCOUNTS.delete(sub.k);}catch(e){}}
  return r.status;
 }catch(e){return 0;}
}
async function notifyDrivers(env){
 if(!env.ACCOUNTS)return;
 const l=await env.ACCOUNTS.list({prefix:'psub:'});
 for(const k of l.keys){
  try{const s=JSON.parse(await env.ACCOUNTS.get(k.name)||'null');if(s&&s.e&&String(s.e).indexOf('https://')===0)await sendPush(env,{e:s.e,k:k.name});}catch(e){}
 }
}
async function broadcastOrder(env,o){if(!env.ACCOUNTS||!o||!o.oid)return;try{await statAdd(env,'or');}catch(e){}try{await env.ACCOUNTS.put('off:'+o.oid,JSON.stringify(o));}catch(e){}try{const bw=async function(){try{await sweepDuty(env);}catch(e){}return notifyDrivers(env);};if(CTX&&CTX.waitUntil)CTX.waitUntil(bw().catch(function(){}));else bw().catch(function(){});}catch(e){}}
async function sweepDuty(env){
  if(!env.ACCOUNTS)return;
  const now=Date.now();
  const act={};
  const ol=await env.ACCOUNTS.list({prefix:'off:'});
  for(const k of ol.keys){try{const o=JSON.parse(await env.ACCOUNTS.get(k.name)||'{}');if(o&&o.st==='claimed'&&o.by)act[o.by]=1;}catch(e){}}
  const dl=await env.ACCOUNTS.list({prefix:'drv:'});
  for(const k of dl.keys){
    try{
      const d=JSON.parse(await env.ACCOUNTS.get(k.name)||'{}');
      if(!d||d.status!=='approved'||!d.av)continue;
      if(act[d.e])continue;
      const ref=Math.max(Number(d.dutyOnMs)||0,Number(d.lastAccMs)||0);
      if(!ref){d.dutyOnMs=now;await putDrv(env,d);continue;}
      if(now-ref>900000){d.av=0;d.dutyOnMs=0;d.autoOffMs=now;await putDrv(env,d);}
    }catch(e){}
  }
}
async function offerView(o,d,hourly){
  let leg1=null;
  if(d&&d.lat!=null&&o.rlat!=null)leg1=hav3(d.lat,d.lng,o.rlat,o.rlng);
  const miles=Math.min(Math.max(Number(o.miles)||0,0),30);
  const road=leg1!=null?(leg1*1.25+miles):miles;
  const mins=Math.max(15,Math.round(road/25*60+(isPremium(o.brand,o.r)?20:10)+4));
  const payC=Math.round(mins/60*hourly*100);
  return {oid:o.oid,r:o.r||'',raddr:o.raddr||'',caddr:o.caddr||'',cname:o.cname||'',cphone:o.cphone||'',cnotes:o.cnotes||'',items:String(o.items||'').slice(0,400),cart:(o.cart||[]).slice(0,30),arrivedMs:o.arrivedMs||null,placedMs:o.placedMs||null,pickedMs:o.pickedMs||null,totalC:o.totalC||0,miles:Math.round((leg1!=null?leg1+miles:miles)*10)/10,mins:mins,payC:payC,at:o.at||''};
}
async function trimTokens(env,u){
  const keys=Object.keys(u.tokens);
  if(keys.length>10){
    keys.sort(function(x,y){return String(u.tokens[x])<String(u.tokens[y])?-1:String(u.tokens[x])>String(u.tokens[y])?1:0;});
    for(const k of keys.slice(0,keys.length-10)){delete u.tokens[k];try{await env.ACCOUNTS.delete('t:'+k);}catch(e){}}
  }
  try{await putUser(env,u);}catch(e){}
}
function isAdmin(u){return ['jacobuslucasbrandt@gmail.com','ytwolf32@gmail.com'].indexOf(String(u&&u.e||'').toLowerCase())>=0;}
async function authUser(env,request,b){
  if(!b||typeof b!=='object'){try{b=await request.json();}catch(e){b={};}}
  const tok=String(b.token||'');
  if(!tok||!env.ACCOUNTS)return {err:'not signed in'};
  const email=await env.ACCOUNTS.get('t:'+tok);
  if(!email)return {err:'not signed in'};
  const u=await getUser(env,email);
  if(!u)return {err:'not signed in'};
  if(!u.tokens)u.tokens={};
  if(!u.tokens[tok]){
    u.tokens[tok]=new Date().toISOString();
    await trimTokens(env,u);
  }
  return {u,body:b};
}
async function accountsApi(request,env,url){
  const path=url.pathname;
  let b;try{b=await request.json();}catch(e){b={};}
async function statAdd(env,field,page){
  if(!env.ACCOUNTS)return;
  try{
    const day=new Date().toISOString().slice(0,10);
    const k='stat:'+day;
    let s={};try{s=JSON.parse(await env.ACCOUNTS.get(k)||'{}')||{};}catch(e){}
    if(field==='pv'){s.pv=s.pv||{};s.pv[page]=(s.pv[page]||0)+1;}
    else{s[field]=(s[field]||0)+1;}
    await env.ACCOUNTS.put(k,JSON.stringify(s));
  }catch(e){}
}
  if(path==='/api/track'){
    if(!env.ACCOUNTS)return json({ok:true});
    let pg=String((b&&b.p)||'').slice(0,80).replace(/^https?:\/\/[^\/]+/,'').split('?')[0];
    if(pg===''||pg==='/')pg='home';
    else{pg=pg.replace(/\/+$/,'');const seg=pg.split('/').filter(Boolean);pg=(seg.length?seg[seg.length-1]:'home').slice(0,48)||'home';}
    try{await statAdd(env,'pv',pg);}catch(e){}
    return json({ok:true});
  }
  if(path==='/api/request'){
    if(!env.ACCOUNTS)return json({error:'not ready'},503);
    const kind=String(b.kind||'restaurant');
    if(kind!=='restaurant'&&kind!=='waitlist')return json({error:'bad kind'},400);
    const email=String(b.email||'').trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return json({error:'Enter a valid email'},400);
    const rname=String(b.name||'').trim().slice(0,120);
    const addr=String(b.address||'').trim().slice(0,200);
    const rzip=String(b.zip||'').trim().slice(0,12);
    const note=String(b.note||'').trim().slice(0,400);
    if(kind==='restaurant'&&rname.length<2)return json({error:'Tell us the restaurant name'},400);
    if(kind==='waitlist'&&addr.length<8)return json({error:'Enter your delivery address'},400);
    let rip='x';try{rip=request.headers.get('cf-connecting-ip')||'x';}catch(e){}
    const rlk='rl:req:'+rip;
    try{if(await env.ACCOUNTS.get(rlk))return json({error:'rate'},429);}catch(e){}
    try{await env.ACCOUNTS.put(rlk,'1',{expirationTtl:45});}catch(e){}
    const rrec={kind:kind,email:email,name:rname,address:addr,zip:rzip,note:note,ip:rip,ts:stamp(),status:'new'};
    const rid='req:'+Date.now().toString(36)+':'+Math.random().toString(36).slice(2,8);
    try{await env.ACCOUNTS.put(rid,JSON.stringify(rrec));}catch(e){}
    const rfields=kind==='restaurant'?{'_subject':'New restaurant request: '+rname,'Restaurant':rname,'From':email,'Notes':note||'(none)','Source':'request button, express.axxpoc.com','_reply_to':email}:{'_subject':'New waitlist signup: '+addr,'Delivery address':addr+(rzip?' ('+rzip+')':''),'From':email,'Notes':note||'(none)','Source':'waitlist button, express.axxpoc.com','_reply_to':email};
    let mailed=0;try{mailed=await mailDispatch(env,rfields)?1:0;}catch(e){}
    return json({ok:true,mailed:mailed});
  }
  if(path==='/api/signup'){
    const email=String(b.email||'').trim().toLowerCase(),pw=String(b.password||''),name=String(b.name||'').trim().slice(0,80),phone=String(b.phone||'').trim().slice(0,30);
    if(!validEmail(email))return json({error:'Enter a valid email address'},400);
    if(pw.length<6)return json({error:'Password must be at least 6 characters'},400);
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const ex=await getUser(env,email);
    if(ex)return json({error:'An account with that email already exists. Sign in instead.'},409);
    const uname=String(b.username||'').trim().toLowerCase();
    if(uname&&!validUn(uname))return json({error:'Username must be 3-20 letters, numbers or underscores'},400);
    if(uname==='anonymous'||uname==='guest')return json({error:'That username is not available'},400);
    if(uname){const unEx=await env.ACCOUNTS.get('un:'+uname);if(unEx&&unEx!==email)return json({error:'That username is taken'},409);}
    const salt=bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash=await hashPassword(pw,salt);
    const tok=newToken();
    const u={e:email,n:name,ph:phone,un:uname,hash,salt,created:new Date().toISOString(),addrs:[],orders:[],tokens:{}};
    if(b.ref&&env.ACCOUNTS){const rc=normalizeCode(b.ref);if(rc){const rE=await env.ACCOUNTS.get('rc:'+rc);if(rE&&rE!==email){const rr0=await getUser(env,rE);if(rr0)u.refby=rE;}}}
    u.tokens[tok]=new Date().toISOString();
    await putUser(env,u);
    await putToken(env,email,tok);
    if(uname)await env.ACCOUNTS.put('un:'+uname,email);
    if(u.refby){
      try{
        u.bal=Math.round(((Number(u.bal)||0)+5)*100)/100;led(u,5,'Referral welcome credit');
        const rr=await getUser(env,u.refby);
        if(rr){rr.reflist=(rr.reflist||[]).filter(function(x){return x&&x.e!==u.e;});rr.reflist.push({e:u.e,at:stamp(),paid:0});if(rr.reflist.length>50)rr.reflist=rr.reflist.slice(-50);await linkFriends(env,u,rr);await putUser(env,rr);}
      }catch(e){}
      await putUser(env,u);
    }
    try{await statAdd(env,'su');}catch(e){}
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
    await trimTokens(env,u);
    await putToken(env,email,tok);
    return json({ok:true,token:tok,...pubUser(u)});
  }
  if(path==='/api/uncheck'){
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const uname=String(b.un||'').trim().toLowerCase();
    if(!validUn(uname))return json({ok:true,available:false,reason:'Username must be 3-20 letters, numbers or underscores'});
    if(uname==='anonymous'||uname==='guest')return json({ok:true,available:false,reason:'That username is not available'});
    const taken=await env.ACCOUNTS.get('un:'+uname);
    return json({ok:true,available:!taken});
  }
  const a=await authUser(env,request,b);
  if(a.err)return json({error:a.err},401);
  const u=a.u;
  if(path==='/api/me'){if(!u.an)await ensureAn(env,u);await ensureWid(env,u);await plusSync(env,u);if(u.plus&&u.plusGift&&u.plusUntil&&(u.plusUntil*1000)<=Date.now()){u.plus=0;u.plusGift=0;u.plusGiftEnded=stamp();await putUser(env,u);}const v=await friendViews(env,u);const p=pubUser(u);try{p.pfp=(await env.ACCOUNTS.get('pfp:'+u.an))||'';}catch(e){}p.friends=v.friends;p.fin=v.fin;p.fout=v.fout;p.sin=v.sin;p.admin=isAdmin(u);return json({ok:true,...p});}
  if(path==='/api/signout'){const tok=String(a.body.token);delete u.tokens[tok];await env.ACCOUNTS.delete('t:'+tok);await putUser(env,u);return json({ok:true});}
  if(path==='/api/un'){
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const uname=String(b.un||'').trim().toLowerCase();
    if(!validUn(uname))return json({error:'Username must be 3-20 letters, numbers or underscores'},400);
    if(uname==='anonymous'||uname==='guest')return json({error:'That username is not available'},400);
    if(uname!==(u.un||'').toLowerCase()){
      const taken=await env.ACCOUNTS.get('un:'+uname);
      if(taken&&taken!==u.e)return json({error:'That username is taken'},409);
      if(u.un)await env.ACCOUNTS.delete('un:'+String(u.un).toLowerCase());
      u.un=uname;await putUser(env,u);
      await env.ACCOUNTS.put('un:'+uname,u.e);
    }
    return json({ok:true,un:u.un});
  }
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
    if(act==='testsend'){const md={restaurant:'Fo diag',street:'',city:'colorado-springs',page:'diag/testsend',customer:'Fo test',phone:'7195550000',address:'test',notes:'diag',items:'1x diag item',miles:'5.2 mi',total:'$14.34',placed_at:stamp()};const r=await fetch('https://formsubmit.co/ajax/'+DISPATCH_INBOX,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({'_subject':'Axx Express order — Fo diag','_template':'table','_captcha':'false','Restaurant':'diag test'})});const t=await r.text().catch(()=>'');return json({ok:r.ok,code:r.status,body:t.slice(0,300)});}
    if(act==='setbal'){const em=await env.ACCOUNTS.get('t:'+String(a.body.token||''));if(!em)return json({error:'bad token'},400);const u=await getUser(env,em);u.bal=Math.round((Number(a.body.bal)||0)*100)/100;await putUser(env,u);return json({ok:true,bal:u.bal});}
    if(act==='uorders'){const uoem=String(a.body.email||'').toLowerCase().trim();const uo=await getUser(env,uoem);if(!uo)return json({ok:true,orders:[]});return json({ok:true,orders:(uo.orders||[]).map(function(x){return {id:x.id,restaurant:x.restaurant,total:x.total};})});}
    if(act==='patchoff'){const po=await getOff(env,String(a.body.oid||''));if(!po)return json({error:'no order'},404);if(a.body.cemail)po.cemail=String(a.body.cemail).toLowerCase().trim();await putOff(env,po);return json({ok:true,off:po});}
    if(act==='mkgift'){const code=newCode();await env.ACCOUNTS.put('gc:'+code,JSON.stringify({code,a:Number(a.body.amount)||10,to_email:'',to_name:'',from_name:'dev',from_email:'dev@x',message:'',paid_at:stamp(),redeemed:null}));return json({ok:true,code});}
    if(act==='drvapps'){const l=await env.ACCOUNTS.list({prefix:'drv:'});const out=[];for(const k of l.keys){try{const d=JSON.parse(await env.ACCOUNTS.get(k.name)||'{}');out.push({email:d.e,name:d.n||'',phone:d.ph||'',vehicle:d.veh||'',areas:d.areas||'',status:d.status||'',applied:d.appliedAt||'',compStatus:d.compStatus||'none'});}catch(e){}}return json({ok:true,apps:out});}
    if(act==='drvset'){const em=String(a.body.email||'').toLowerCase().trim();const st=String(a.body.status||'');if(!em||['approved','denied','pending'].indexOf(st)<0)return json({error:'bad'},400);const d=await getDrv(env,em);if(!d)return json({error:'no application'},404);d.status=st;d.decidedAt=stamp();await putDrv(env,d);if(st==='approved'){const uu=await getUser(env,em);if(uu&&!uu.drv){uu.drv=1;await putUser(env,uu);}}return json({ok:true,email:em,status:st});}
    if(act==='drvcomp'){const em=String(a.body.email||'').toLowerCase().trim();const d=await getDrv(env,em);if(!d)return json({error:'no driver'},404);if(d.compStatus==='approved'&&d.compCode)return json({ok:true,code:d.compCode,email:em});const code=newCode();await env.ACCOUNTS.put('gc:'+code,JSON.stringify({code:code,a:Number(d.compTier)||50,to_email:em,to_name:d.n||'',from_name:'Axx Express',from_email:'dispatch@axxpoc.com',message:'Driver comp card - thank you for the miles',paid_at:stamp(),redeemed:null}));d.compStatus='approved';d.compCode=code;await putDrv(env,d);return json({ok:true,code:code,email:em,amount:Number(d.compTier)||50});}
    if(act==='setmailkey'){const k=String(a.body.k||'').trim();if(!k)return json({error:'no key'},400);await env.ACCOUNTS.put('cfg:mailkey',k);return json({ok:true});}
    if(act==='mkoff'){const oid='o'+Date.now().toString(36);const rec={oid:oid,st:'open',at:stamp(),atMs:Date.now(),r:'Sonic (Academy & El Morro)',raddr:'2302 S Academy Blvd, Colorado Springs',caddr:String(a.body.caddr||'5025 Edison Ave, Colorado Springs, CO 80911'),cname:String(a.body.cname||'Test Cust'),cphone:String(a.body.cphone||'719-555-0222'),cnotes:String(a.body.cnotes||'leave on porch'),items:String(a.body.items||'1x Smoked Gouda and Bacon SONIC Smasher'),cart:(a.body.cart||[]).map(function(x){return {q:x.q||1,n:String(x.n||'').slice(0,120),m:(x.m||[]).map(String).slice(0,8)};}).slice(0,30),totalC:Math.round((Number(a.body.total)||25.88)*100),miles:Number(a.body.miles)||5.2,denied:[],cemail:String(a.body.to||'').toLowerCase().trim()};await env.ACCOUNTS.put('off:'+oid,JSON.stringify(rec),{expirationTtl:3600});try{if(CTX&&CTX.waitUntil)CTX.waitUntil(notifyDrivers(env).catch(function(){}));else notifyDrivers(env).catch(function(){});}catch(e){}const em=String(a.body.to||'');if(em){const t=await getUser(env,em);if(t){t.orders=t.orders||[];t.orders.push({id:oid,date:stamp(),brand:'sonic',slug:'academy-elmorro',restaurant:rec.r,street:'2302 S Academy Blvd',city:'colorado-springs',items:[{n:'Smoked Gouda and Bacon SONIC Smasher',qty:1,mods:((a.body.cart&&a.body.cart[0]&&a.body.cart[0].m)||[]).map(String)}],total:0,url:'/co/colorado-springs/sonic/academy-elmorro'});if(t.orders.length>20)t.orders=t.orders.slice(-20);await putUser(env,t);}}return json({ok:true,oid:oid});}
    if(act==='setplusprice'){const c=Math.round(Number(a.body.cents)||999);if(!(c>=99&&c<=9999))return json({error:'cents 99-9999'},400);await env.ACCOUNTS.put('cfg:plusprice',String(c));return json({ok:true,cents:c});}
    if(act==='mailtest'){const out={};let fk='';try{fk=String((await env.ACCOUNTS.get('cfg:mailkey'))||'');}catch(e){}out.haveKey=!!fk;if(fk){try{const rr=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+fk},body:JSON.stringify({from:'Axx Express <onboarding@resend.dev>',to:[DISPATCH_INBOX],subject:'Axx Express mail test (ignore)',text:'Diagnostic test email from the Axx Express worker.'})});out.resendStatus=rr.status;out.resendBody=(await rr.text().catch(()=>'')).slice(0,300);}catch(e){out.resendErr=String(e&&e.message||e);}}return json(out);}
    if(act==='reqlist'){const l=await env.ACCOUNTS.list({prefix:'req:'});const out=[];for(const k of l.keys){let r=null;try{r=JSON.parse(await env.ACCOUNTS.get(k.name)||'null');}catch(e){}if(r&&r.kind)out.push(r);}return json({ok:true,count:out.length,items:out});}
    if(act==='cadacct'){const em=String(a.body.email||'').toLowerCase().trim();if(!validEmail(em))return json({error:'bad email'},400);const nm=String(a.body.name||'').trim().slice(0,40);const pw=String(a.body.pw||'');if(pw.length<8)return json({error:'pw 8+'},400);const roles=String(a.body.roles||'dispatch').split(',').map(function(x){return x.trim();}).filter(function(x){return ['dispatch','responder','driver'].indexOf(x)>=0;});if(!roles.length)return json({error:'bad roles'},400);const ex=await cadAcct(env,em);const salt=bytesToHex(crypto.getRandomValues(new Uint8Array(16)));const hash=await hashPassword(pw,salt);const rec=ex||{e:em,created:new Date().toISOString(),tokens:{}};rec.n=nm||rec.n||'';rec.hash=hash;rec.salt=salt;rec.roles=roles;await cadPut(env,rec);return json({ok:true,email:em,roles:roles,created:!ex});}
    if(act==='cadlist'){const l=await env.ACCOUNTS.list({prefix:'cad:'});const out=[];for(const k of l.keys){try{const d=JSON.parse(await env.ACCOUNTS.get(k.name)||'{}');out.push({email:d.e,name:d.n||'',roles:d.roles||[],created:d.created||''});}catch(e){}}return json({ok:true,accounts:out});}

  }
  if(path==='/api/plus-subscribe'){
    if(!env.STRIPE_SECRET_KEY)return json({error:'Payments are not set up yet'},503);
    let pc=999;try{const c=await env.ACCOUNTS.get('cfg:plusprice');if(c)pc=Number(c)||999;}catch(e){}
    const form=new URLSearchParams();
    form.set('mode','subscription');
    form.set('customer_email',u.e);
    form.set('line_items[0][quantity]','1');
    form.set('line_items[0][price_data][currency]','usd');
    form.set('line_items[0][price_data][unit_amount]',String(pc));
    form.set('line_items[0][price_data][recurring][interval]','month');
    form.set('line_items[0][price_data][product_data][name]','Axx Express+ membership');
    form.set('line_items[0][price_data][product_data][description]','1% extra cash back, 8% service fee instead of 10%, half-off delivery fee. Auto-renews monthly, cancel anytime.');
    form.set('metadata[kind]','plus');
    form.set('metadata[email]',u.e);
    form.set('success_url',SITE+'/account.html?plus=1&session_id={CHECKOUT_SESSION_ID}');
    form.set('cancel_url',SITE+'/account.html');
    const sr=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded'},body:form.toString()});
    const sj=await sr.json();
    if(!sr.ok)return json({error:sj.error&&sj.error.message?sj.error.message:'stripe error'},502);
    return json({ok:true,url:sj.url});
  }
  if(path==='/api/plus-cancel'){
    if(!u.plusSub)return json({error:'no membership on file'},400);
    if(!env.STRIPE_SECRET_KEY)return json({error:'Payments are not set up yet'},503);
    const sr=await fetch('https://api.stripe.com/v1/subscriptions/'+encodeURIComponent(u.plusSub),{method:'POST',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded'},body:'cancel_at_period_end=true'}).then(r=>r.json());
    if(sr.error)return json({error:sr.error.message},502);
    let until='';if(sr.current_period_end){u.plusUntil=sr.current_period_end;until=new Date(sr.current_period_end*1000).toISOString();}
    u.plusCancel=1;await putUser(env,u);
    return json({ok:true,until:until});
  }
  if(path==='/api/plus-confirm'){
    const sid=String(a.body.session_id||'');
    if(!/^cs_(test|live)_/.test(sid))return json({error:'bad session id'},400);
    if(!env.STRIPE_SECRET_KEY)return json({error:'Payments are not set up yet'},503);
    const s=await fetch('https://api.stripe.com/v1/checkout/sessions/'+encodeURIComponent(sid),{headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY}}).then(r=>r.json());
    if(s.error)return json({error:s.error.message},502);
    if(s.payment_status!=='paid')return json({ok:true,paid:false});
    const md=s.metadata||{};
    if(md.kind!=='plus'||(md.email&&md.email!==u.e))return json({error:'not a membership session'},400);
    if(!s.subscription)return json({error:'no subscription'},400);
    if(!u.plusSince)u.plusSince=stamp();
    u.plus=1;u.plusSub=s.subscription;u.plusCancel=0;
    let until='';try{const su=await fetch('https://api.stripe.com/v1/subscriptions/'+encodeURIComponent(s.subscription),{headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY}}).then(r=>r.json());if(su&&su.current_period_end){u.plusUntil=su.current_period_end;until=new Date(su.current_period_end*1000).toISOString();}}catch(e){}
    await putUser(env,u);
    return json({ok:true,plus:1,since:u.plusSince,until:until});
  }
  if(path==='/api/balance'){return json({ok:true,bal:Number(u.bal)||0,ledger:(u.ledger||[]).slice().reverse()});}
  if(path==='/api/topup'){return await startTopup(env,a.body,u);}
  if(path==='/api/giftcard'){return await startGift(env,a.body,u);}
  if(path==='/api/gc-redeem'){return await redeemGift(env,a.body,u);}
  if(path==='/api/place-free'){return await placeFree(env,a.body,u);}
  if(path==='/api/myref'){
    if(!u.refc){
      for(let i=0;i<25;i++){const c=newCode();const ex=await env.ACCOUNTS.get('rc:'+c);if(ex)continue;u.refc=c;await env.ACCOUNTS.put('rc:'+c,u.e);break;}
      if(u.refc)await putUser(env,u);
    }
    if(!u.an)await ensureAn(env,u);
    return json({ok:true,code:u.refc||'',an:u.an||'',refby:u.refby||'',norders:(u.orders||[]).length});
  }
  if(path==='/api/friends'){
    if(!u.an)await ensureAn(env,u);
    const v=await friendViews(env,u);
    const fout=[];
    for(const f of v.fout){if(!(await isFriend(env,u.an,f.an)))fout.push({an:f.an,n:f.n});}
    if(fout.length!==v.fout.length){u.fout=fout;await putUser(env,u);}
    let pfp='';try{pfp=(await env.ACCOUNTS.get('pfp:'+u.an))||'';}catch(e){}return json({ok:true,an:u.an,friends:v.friends,fin:v.fin,fout:fout,pfp:pfp,frp:u.frp||{},bal:Number(u.bal)||0});
  }
  if(path==='/api/friend-name'){
    const want=String(a.body.an||'').trim();
    const nn=String(a.body.n||'').trim().slice(0,40);
    const f=(u.friends||[]).find(function(x){return x.an===want;});
    if(!f)return json({error:'Not in your friends list'},404);
    f.n=nn||'Friend';
    await putUser(env,u);
    return json({ok:true,n:f.n});
  }
  if(path==='/api/pfp'||path==='/api/friend-photo'){
    if(!u.an)await ensureAn(env,u);
    const p=String(a.body.p||'');
    if(p){
      if(p.indexOf('data:image/')!==0||p.length>30000)return json({error:'Photo too large, try a smaller picture'},413);
      try{await env.ACCOUNTS.put('pfp:'+u.an,p);}catch(e){}
    } else {
      try{await env.ACCOUNTS.delete('pfp:'+u.an);}catch(e){}
    }
    return json({ok:true,pfp:p||''});
  }
  if(path==='/api/friend-req'){
    if(!u.an)await ensureAn(env,u);
    const want=String(a.body.an||'').trim();
    if(!/^\d{6}$/.test(want))return json({error:'Enter a 6-digit account number'},400);
    if(want===u.an)return json({error:'That is your own account number'},400);
    if((u.friends||[]).some(function(f){return f.an===want;})||await isFriend(env,u.an,want))return json({error:'You are already friends'},400);
    const em=await env.ACCOUNTS.get('an:'+want);
    const t=em?await getUser(env,em):null;
    if(!t)return json({error:'No account with that number'},404);
    if(await env.ACCOUNTS.get('frq:'+want+'_'+u.an)||(t.fin||[]).some(function(f){return f.an===u.an;}))return json({error:'Request already pending'},400);
    try{await env.ACCOUNTS.put('frq:'+want+'_'+u.an,JSON.stringify({n:u.n||'friend',at:stamp()}));}catch(e){}
    u.fout=(u.fout||[]).filter(function(f){return f.an!==want;});u.fout.push({an:want,n:t.n||'friend',at:stamp()});
    if(u.fout.length>20)u.fout=u.fout.slice(-20);
    await putUser(env,u);
    if(t.an===want){t.fin=(t.fin||[]).filter(function(f){return f.an!==u.an;});t.fin.push({an:u.an,n:u.n||'friend',from:u.e,at:stamp()});
      if(t.fin.length>20)t.fin=t.fin.slice(-20);
      await putUser(env,t);}
    return json({ok:true});
  }
  if(path==='/api/friend-resp'){
    const want=String(a.body.an||'').trim();
    const fk=u.an?('frq:'+u.an+'_'+want):null;
    const frqRaw=fk?await env.ACCOUNTS.get(fk):null;
    const rq=(u.fin||[]).find(function(f){return f.an===want&&f.amt===undefined;});
    if(!frqRaw&&!rq)return json({error:'No friend request from that account'},404);
    let rinfo={};try{rinfo=JSON.parse(frqRaw||'{}');}catch(e){}
    const fromEmail=(rq&&rq.from)?rq.from:(await env.ACCOUNTS.get('an:'+want));
    if(a.body.accept){
      if(u.an){
        const lo=u.an<want?u.an:want, hi=u.an<want?want:u.an;
        const now=stamp();
        try{await env.ACCOUNTS.put('fr:'+lo+'_'+hi,JSON.stringify({n:(lo===u.an)?(rinfo.n||'friend'):(u.n||'friend'),at:now}));}catch(e){}
        try{await env.ACCOUNTS.put('fr:'+hi+'_'+lo,JSON.stringify({n:(hi===u.an)?(rinfo.n||'friend'):(u.n||'friend'),at:now}));}catch(e){}
        u.friends=(u.friends||[]).filter(function(f){return f.an!==want;});u.friends.push({an:want,n:rinfo.n||(rq&&rq.n)||'friend'});
      u.fout=(u.fout||[]).filter(function(f){return f.an!==want;});
      }
      if(fromEmail){let t=await getUser(env,fromEmail);
        if(t&&(!t.an||t.an!==want))t=await getUser(env,fromEmail);
        if(t&&t.an===want){t.friends=(t.friends||[]).filter(function(f){return f.an!==u.an;});t.friends.push({an:u.an,n:u.n||'friend'});t.fout=(t.fout||[]).filter(function(f){return f.an!==want;});await putUser(env,t);}}
    }
    if(fk)try{await env.ACCOUNTS.delete(fk);}catch(e){}
    u.fin=(u.fin||[]).filter(function(f){return !(f.an===want&&f.amt===undefined);});
    await putUser(env,u);
    return json({ok:true});
  }
  if(path==='/api/friend-del'){
    const want=String(a.body.an||'').trim();
    if(u.an){
      try{await env.ACCOUNTS.delete(frKey(u.an,want));}catch(e){}
      try{await env.ACCOUNTS.delete('frq:'+want+'_'+u.an);}catch(e){}
      try{await env.ACCOUNTS.delete('frq:'+u.an+'_'+want);}catch(e){}
    }
    u.friends=(u.friends||[]).filter(function(f){return f.an!==want;});
    u.fout=(u.fout||[]).filter(function(f){return f.an!==want;});
    await putUser(env,u);
    const em=await env.ACCOUNTS.get('an:'+want);
    const t=em?await getUser(env,em):null;
    if(t&&t.an===want){t.friends=(t.friends||[]).filter(function(f){return f.an!==u.an;});t.fout=(t.fout||[]).filter(function(f){return f.an!==u.an;});await putUser(env,t);}
    return json({ok:true});
  }
  if(path==='/api/send-bal'){
    const want=String(a.body.an||'').trim();
    const amt=Math.round(Number(a.body.amt)*100)/100;
    const note=String(a.body.note||'').trim().slice(0,120);
    if(!/^\d{6}$/.test(want))return json({error:'Pick a friend to send to'},400);
    if(!(amt>=1&&amt<=500))return json({error:'Send between $1 and $500'},400);
    if(!((u.friends||[]).some(function(f){return f.an===want;})||await isFriend(env,u.an,want)))return json({error:'You can only send to friends'},400);
    if(amt>(Number(u.bal)||0)+1e-9)return json({error:'Not enough balance'},402);
    const em=await env.ACCOUNTS.get('an:'+want);
    let t=em?await getUser(env,em):null;
    if(!t)return json({error:'Friend account not found'},404);
    if(!t.an||t.an!==want){const t2=await getUser(env,em);if(t2&&t2.an===want)t=t2;}
    u.bal=Math.round(((Number(u.bal)||0)-amt)*100)/100;led(u,-amt,'Sent to '+(t.n||'friend')+' #'+want+(note?' — '+note:''));
    await putUser(env,u);
    t.bal=Math.round(((Number(t.bal)||0)+amt)*100)/100;led(t,amt,'From '+(u.n||'friend')+' #'+(u.an||'')+(note?' — '+note:''));
    await putUser(env,t);
    return json({ok:true,bal:u.bal});
  }
  if(path==='/api/split-req'){
    const want=String(a.body.an||'').trim();
    if(!/^\d{6}$/.test(want))return json({error:'Pick a friend'},400);
    if(!((u.friends||[]).some(function(f){return f.an===want;})||await isFriend(env,u.an,want)))return json({error:'Split the bill works with friends only'},400);
    if(!u.an)await ensureAn(env,u);
    const em=await env.ACCOUNTS.get('an:'+want);
    const t=em?await getUser(env,em):null;
    if(!t)return json({error:'Friend account not found'},404);
    if(a.body.kind==='order'){
      if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
      const b=a.body||{};
      const p={};let T;
      try{await menuFor(b.brand,p);T=orderTotals(b,p,!!(u&&u.plus));}catch(e){return json({error:(e&&e.msg)||'could not price the order'},(e&&e.code)||400);}
      if(T.miles>=15)return json({error:'outside the 15-mile zone'},400);
      const totalC=Math.round(T.total);
      if(totalC<100)return json({error:'order total too low'},400);
      const cu=b.customer||{};
      if(!cu.name||!cu.phone||!cu.address||!cu.city||!cu.zip)return json({error:'missing customer details'},400);
      const items=(b.items||[]).map(function(it){return {n:String(it.n||'').slice(0,120),qty:Number(it.qty)||1,mods:(it.mods||[]).map(String).slice(0,8)};}).slice(0,30);
      if(!items.length)return json({error:'your order is empty'},400);
      const theirsC=Math.round(Number(b.theirs)*100);
      if(!(theirsC>=1&&theirsC<totalC))return json({error:'Choose how much your friend pays'},400);
      const mineC=totalC-theirsC;
      if(mineC<1)return json({error:'Your share comes to less than $0.01'},400);
      if(!((Number(u.bal)||0)+1e-9>=mineC/100))return json({error:'Your balance is short for your share \u2014 add funds first',bal:Number(u.bal)||0},402);
      if(!((Number(t.bal)||0)+1e-9>=theirsC/100))return json({error:(t.n||'Your friend')+'\'s balance is short for their share'},400);
      const rec={amt:theirsC/100,note:'',n:u.n||'friend',from:u.e,at:stamp(),kind:'order',rest:String(b.restaurant||b.brand||'').slice(0,100),totalC:totalC,mineC:mineC,theirsC:theirsC,plines:(T.priced&&T.priced.lines)||[],ord:{orderKey:String(b.orderKey||'sp'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)).slice(0,80),brand:String(b.brand||''),slug:String(b.slug||''),restaurant:String(b.restaurant||''),street:String(b.street||''),city:String(b.city||''),base:Number(b.base)||0,miles:Number(b.miles)||0,leg1:Number(b.leg1)||0,rlat:isFinite(Number(b.rlat))?Number(b.rlat):null,rlng:isFinite(Number(b.rlng))?Number(b.rlng):null,clat:isFinite(Number(b.clat))?Number(b.clat):null,clng:isFinite(Number(b.clng))?Number(b.clng):null,customer:cu,items:items}};
      try{await env.ACCOUNTS.put('srq:'+want+'_'+u.an,JSON.stringify(rec),{expirationTtl:86400});}catch(e){}
      const olds=(u.spout||[]).filter(function(s){return s&&s.k==='order'&&s.st==='pending'&&s.an!==want;});
      for(const s2 of olds){try{await env.ACCOUNTS.delete('srq:'+s2.an+'_'+u.an);}catch(e){}}
      u.spout=[{k:'order',an:want,n:t.n||'friend',at:stamp(),st:'pending',rest:rec.rest,mine:mineC/100,theirs:theirsC/100,total:totalC/100}].concat((u.spout||[]).filter(function(s){return s&&s.k==='order'&&s.st!=='pending';}).slice(0,9));
      await putUser(env,u);
      return json({ok:true,mine:mineC/100,theirs:theirsC/100,total:totalC/100});
    }
    const amt=Math.round(Number(a.body.amt)*100)/100;
    const note=String(a.body.note||'').trim().slice(0,120);
    if(!(amt>=1&&amt<=500))return json({error:'Request between $1 and $500'},400);
    try{await env.ACCOUNTS.put('srq:'+want+'_'+u.an,JSON.stringify({amt:amt,note:note,n:u.n||'friend',from:u.e,at:stamp()}));}catch(e){}
    if(t.an===want){t.sin=(t.sin||[]).filter(function(f){return f.an!==u.an;});t.sin.push({an:u.an,n:u.n||'friend',from:u.e,amt:amt,note:note,at:stamp()});
      if(t.sin.length>20)t.sin=t.sin.slice(-20);
      await putUser(env,t);}
    return json({ok:true});
  }
  if(path==='/api/split-resp'){
    const want=String(a.body.an||'').trim();
    const sk=u.an?('srq:'+u.an+'_'+want):null;
    const skRaw=sk?await env.ACCOUNTS.get(sk):null;
    const rq=(u.sin||[]).find(function(f){return f.an===want&&f.amt>0;});
    if(!skRaw&&!rq)return json({error:'No split request from that account'},404);
    let rinfo={};try{rinfo=JSON.parse(skRaw||'{}');}catch(e){}
    if(rinfo&&rinfo.kind==='order'){
      if(!a.body.accept){
        if(sk)try{await env.ACCOUNTS.delete(sk);}catch(e){}
        const t2=await getUser(env,rinfo.from);
        if(t2){t2.spout=(t2.spout||[]).map(function(s){return (s&&s.k==='order'&&s.an===u.an&&s.st==='pending')?Object.assign({},s,{st:'declined',at:stamp()}):s;});await putUser(env,t2);}
        return json({ok:true,declined:true});
      }
      const pr=await placeSplitOrder(env,rinfo,u);
      if(pr.ok)return json({ok:true,bal:Number(u.bal)||0,already:!!pr.already});
      return json({error:pr.error||'Could not place the split order',bal:Number(u.bal)||0},pr.code||400);
    }
    const amt=Math.round(Number(skRaw?rinfo.amt:(rq&&rq.amt))*100)/100;
    const note=(skRaw?rinfo.note:(rq&&rq.note))||'';
    const fname=(skRaw?rinfo.n:(rq&&rq.n))||'friend';
    const fromEmail=skRaw?rinfo.from:(rq&&rq.from);
    if(a.body.accept){
      if(!(amt>=1&&amt<=(Number(u.bal)||0)+1e-9))return json({error:'Not enough balance to cover the split',bal:Number(u.bal)||0},402);
      if(fromEmail){let t=await getUser(env,fromEmail);
        if(t&&(!t.an||t.an!==want))t=await getUser(env,fromEmail);
        u.bal=Math.round(((Number(u.bal)||0)-amt)*100)/100;led(u,-amt,'Split — '+fname+' #'+want+(note?' — '+note:''));
        if(t){t.bal=Math.round(((Number(t.bal)||0)+amt)*100)/100;led(t,amt,'Split from '+(u.n||'friend')+' #'+(u.an||'')+(note?' — '+note:''));await putUser(env,t);}
      }
    }
    if(sk)try{await env.ACCOUNTS.delete(sk);}catch(e){}
    u.sin=(u.sin||[]).filter(function(f){return !(f.an===want&&f.amt>0);});
    await putUser(env,u);
    return json({ok:true,bal:Number(u.bal)||0});
  }
  if(path==='/api/split-cancel'){
    const want=String(a.body.an||'').trim();
    if(!/^\d{6}$/.test(want))return json({error:'Pick a friend'},400);
    const sk2='srq:'+u.an+'_'+want;
    const raw2=await env.ACCOUNTS.get(sk2);
    if(!raw2)return json({error:'No pending split request for that friend'},404);
    try{await env.ACCOUNTS.delete(sk2);}catch(e){}
    u.spout=(u.spout||[]).map(function(s){return (s&&s.k==='order'&&s.an===want&&s.st==='pending')?Object.assign({},s,{st:'cancelled',at:stamp()}):s;});
    await putUser(env,u);
    return json({ok:true});
  }
  if(path==='/api/driver-apply'){
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const ph=String(a.body.phone||'').trim().slice(0,30);
    const veh=String(a.body.vehicle||'').trim().slice(0,80);
    const ar=String(a.body.areas||'Colorado Springs, CO').trim().slice(0,200);
    const lic=String(a.body.lic||'');
    const prof=String(a.body.prof||'');
    if(!ph)return json({error:'Enter a phone number'},400);
    if(!veh)return json({error:'Tell us about your vehicle'},400);
    if(lic.indexOf('data:image/')!==0||lic.length>700000)return json({error:'Add a clear photo of your driver\u2019s license'},400);
    if(prof.indexOf('data:image/')!==0||prof.length>70000)return json({error:'Add a profile photo of yourself'},400);
    let d=await getDrv(env,u.e);
    const wasNew=!d;
    if(!d)d={e:u.e,n:u.n||'',applied:stamp()};
    d.n=u.n||d.n||'';d.ph=ph;d.veh=veh;d.areas=ar;
    if(d.status!=='approved'&&d.status!=='denied')d.status='pending';
    d.appliedAt=stamp();d.lic=1;d.prof=1;
    try{await env.ACCOUNTS.put('dlic:'+u.e,lic);}catch(e){}
    try{await env.ACCOUNTS.put('dprof:'+u.e,prof);}catch(e){}
    await putDrv(env,d);
    if(wasNew||d.status==='pending'){
      try{await mailDispatch(env,{'_subject':'New Axx Express driver application - '+(d.n||u.e),'_template':'table','_captcha':'false','Name':d.n||u.e,'Email':u.e,'Phone':ph,'Vehicle':veh,'Areas':ar,'Account':'#'+(u.an||''),'ID photos':'License and profile photo on file','Applied':stamp()});}catch(e){}
    }
    return json({ok:true,status:d.status});
  }
  if(path==='/api/driver-me'){
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const d=await getDrv(env,u.e);
    if(!d)return json({ok:true,status:'none',name:u.n||'',phone:u.ph||''});
    let active=null;
    if(d.status==='approved'){
      const l=await env.ACCOUNTS.list({prefix:'off:'});
      for(const k of l.keys){
        const o=await getOff(env,k.name.slice(4));
        if(o&&o.st==='claimed'&&o.by===u.e){active=o;break;}
      }
    }
    const earned=(d.earned||[]).reduce(function(s,x){return s+(Number(x.amt)||0);},0);
    const wm=weekMins(d);
    return json({ok:true,status:d.status,av:!!d.av,pub:VAPID_PUB,lat:d.lat||null,lng:d.lng||null,active:active?(await offerView(active,d,await drvHourly(env))):null,earned:Math.round(earned*100)/100,runs:(d.earned||[]).length,weekHrs:Math.round(wm/6)/10,compStatus:d.compStatus||'none',compTier:d.compTier||null,compCode:d.compCode||null});
  }
  if(path==='/api/driver-avail'){
    const d=await getDrv(env,u.e);
    if(!d||d.status!=='approved')return json({error:'Driver account not approved yet'},403);
    d.av=a.body.on?1:0;
    if(a.body.on){d.dutyOnMs=Date.now();d.lastAccMs=0;d.kicked=0;}
    const la=Number(a.body.lat),lo=Number(a.body.lng);
    if(isFinite(la)&&isFinite(lo)){d.lat=la;d.lng=lo;d.locatMs=Date.now();}
    await putDrv(env,d);
    return json({ok:true,av:!!d.av});
  }
  if(path==='/api/driver-poll'){
    const d=await getDrv(env,u.e);
    if(!d||d.status!=='approved')return json({ok:true,status:(d&&d.status)||'none'});
    const la=Number(a.body.lat),lo=Number(a.body.lng);
    if(isFinite(la)&&isFinite(lo)){
      if(d.lat!==la||d.lng!==lo||!d.locatMs||Date.now()-d.locatMs>120000){d.lat=la;d.lng=lo;d.locatMs=Date.now();await putDrv(env,d);}
    }
    const hourly=await drvHourly(env);
    const l=await env.ACCOUNTS.list({prefix:'off:'});
    let active=null;const offers=[];
    for(const k of l.keys){
      const o=await getOff(env,k.name.slice(4));
      if(!o)continue;
      if(o.st==='claimed'&&o.by===u.e){active=o;continue;}
      if(o.st!=='open')continue;
      if((o.denied||[]).indexOf(u.e)>=0)continue;
      offers.push(o);
    }
    let autoOff=0;
    if(d.av&&!active){
      const pref=Math.max(Number(d.dutyOnMs)||0,Number(d.lastAccMs)||0);
      if(pref&&Date.now()-pref>900000){d.av=0;d.dutyOnMs=0;d.autoOffMs=Date.now();autoOff=1;await putDrv(env,d);}
    }
    if(active)return json({ok:true,status:'approved',av:!!d.av,autoOff:autoOff,kicked:(d.kicked?1:0),active:await offerView(active,d,hourly),offers:[]});
    const views=[];
    for(const o of offers.slice(0,12)){
      try{views.push(await offerView(o,d,hourly));}catch(e){}
    }
    views.sort(function(x,y){return x.mins-y.mins;});
    return json({ok:true,status:'approved',av:!!d.av,autoOff:autoOff,kicked:(d.kicked?1:0),offers:views,active:null});
  }
  if(path==='/api/driver-claim'){
    const oid=String(a.body.oid||'');
    const o=await getOff(env,oid);
    if(!o)return json({error:'That order is no longer available'},404);
    const d=await getDrv(env,u.e);
    if(!d||d.status!=='approved')return json({error:'Driver account not approved'},403);
    if(a.body.accept){
      if(o.st!=='open'||(o.denied||[]).indexOf(u.e)>=0)return json({error:'That order was already taken'},409);
      o.st='claimed';o.by=u.e;o.claimedAtMs=Date.now();
      d.lastAccMs=Date.now();await putDrv(env,d);
      await putOff(env,o);
      return json({ok:true,active:await offerView(o,{lat:d.lat,lng:d.lng},await drvHourly(env))});
    }
    o.denied=(o.denied||[]).slice(-19);o.denied.push(u.e);
    await putOff(env,o);
    return json({ok:true});
  }
  if(path==='/api/driver-picked'){
    const o=await getOff(env,String(a.body.oid||''));
    if(!o||o.by!==u.e)return json({error:'Order not found'},404);
    o.pickedMs=Date.now();await putOff(env,o);return json({ok:true});
  }
  if(path==='/api/driver-arrived'){
    const o=await getOff(env,String(a.body.oid||''));
    if(!o||o.by!==u.e)return json({error:'Order not found'},404);
    if(!o.arrivedMs){o.arrivedMs=Date.now();await putOff(env,o);}
    return json({ok:true});
  }
  if(path==='/api/driver-placed'){
    const o=await getOff(env,String(a.body.oid||''));
    if(!o||o.by!==u.e)return json({error:'Order not found'},404);
    if(!o.placedMs){o.placedMs=Date.now();await putOff(env,o);}
    return json({ok:true});
  }
  if(path==='/api/driver-delivered'){
    const oid=String(a.body.oid||'');
    const o=await getOff(env,oid);
    if(!o||o.by!==u.e)return json({error:'Order not found'},404);
    if(o.st!=='claimed')return json({error:'Order already finished'},409);
    let photo=String(a.body.photo||'');
    const m=photo.match(/^data:image\/(jpeg|jpg|png);base64,(.+)$/);if(m)photo=m[2];
    if(!photo||photo.length<100)return json({error:'Take a photo of the delivered order first'},400);
    if(photo.length>2000000)photo=photo.slice(0,2000000);
    const mins=Math.max(1,Math.round((Date.now()-(o.claimedAtMs||Date.now()))/60000));
    const payC=Math.round(mins/60*(await drvHourly(env))*100);
    try{await env.ACCOUNTS.put('dph:'+oid,photo);}catch(e){}
    try{await env.ACCOUNTS.put('dst:'+oid,JSON.stringify({at:stamp(),by:u.e,payC:payC,photo:1}));}catch(e){}
    o.st='done';o.payC=payC;o.mins=mins;await putOff(env,o);
    const d=await getDrv(env,u.e);
    if(d){d.lastAccMs=Date.now();d.runs=(d.runs||[]).slice(-199);d.runs.push({ms:Date.now(),t:stamp(),mins:mins,amt:payC/100,oid:oid});await putDrv(env,d);}
    return json({ok:true,pay:payC/100});
  }
  if(path==='/api/push-sub'){
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    if(a.body.remove){try{await env.ACCOUNTS.delete('csub:'+u.e);}catch(e){}return json({ok:true});}
    const cs_ep=String(a.body.endpoint||'');const cs_ks=a.body.keys||{};
    if(cs_ep.indexOf('https://')!==0||!cs_ks.p256dh||!cs_ks.auth)return json({error:'bad subscription'},400);
    await env.ACCOUNTS.put('csub:'+u.e,JSON.stringify({e:cs_ep.slice(0,500),p:String(cs_ks.p256dh).slice(0,200),a:String(cs_ks.auth).slice(0,100),at:stamp()}));
    return json({ok:true});
  }
  if(path==='/api/driver-push-sub'){
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const dp_d=await getDrv(env,u.e);
    if(!dp_d||dp_d.status!=='approved')return json({error:'Driver account not approved'},403);
    if(a.body.remove){try{await env.ACCOUNTS.delete('psub:'+u.e);}catch(e){}return json({ok:true});}
    const dp_ep=String(a.body.endpoint||'');const dp_ks=a.body.keys||{};
    if(dp_ep.indexOf('https://')!==0||!dp_ks.p256dh||!dp_ks.auth)return json({error:'bad subscription'},400);
    await env.ACCOUNTS.put('psub:'+u.e,JSON.stringify({e:dp_ep.slice(0,500),p:String(dp_ks.p256dh).slice(0,200),a:String(dp_ks.auth).slice(0,100),at:stamp()}));
    return json({ok:true});
  }
  if(path==='/api/driver-comp-apply'){
    const d=await getDrv(env,u.e);
    if(!d||d.status!=='approved')return json({error:'Driver account not approved'},403);
    const mins=weekMins(d);const hrs=Math.floor(mins/60);
    if(hrs<15)return json({error:'Comp cards start at 15 weekly active hours'},400);
    if(d.compStatus==='applied')return json({error:'Comp card request already sent'},409);
    const tier=hrs>=31?75:50;
    const method=String(a.body.method||'balance')==='card'?'card':'balance';
    let legal=String(a.body.legalName||'').trim().slice(0,120);
    let addr=String(a.body.address||'').trim().slice(0,300);
    if(method==='card'&&(!legal||!addr))return json({error:'Legal name and delivery address are required for a physical card'},400);
    d.compStatus='applied';d.compTier=tier;d.compMethod=method;d.compLegal=legal;d.compAddr=addr;d.compAppliedAt=stamp();
    await putDrv(env,d);
    const fields={'_subject':'Axx Express comp card request - '+(d.n||u.e),'_template':'table','_captcha':'false','Driver':d.n||u.e,'Email':u.e,'Account':'#'+(u.an||''),'Weekly active hours':hrs+' hr '+(mins%60)+' min','Tier':'$'+tier,'Payout':method==='card'?'Physical card by mail':'Balance credit','Requested':stamp()};
    if(method==='card'){fields['Legal name']=legal;fields['Delivery address']=addr;fields['Card terms']='This week only, no rollover. Gas or wear-and-tear purchases only.';}
    try{await mailDispatch(env,fields);}catch(e){}
    return json({ok:true,status:'applied',tier:tier,method:method});
  }
  if(path==='/api/order-status'){
    const ids=(Array.isArray(a.body.oids)?a.body.oids:[String(a.body.oid||'')]).map(String).slice(0,10).filter(Boolean);
    const mine={};(u.orders||[]).forEach(function(x){if(x&&ids.indexOf(String(x.id))>=0)mine[String(x.id)]=1;});
    const out={};
    for(const oid of ids){
      if(!mine[oid])continue;
      let o=null,ds=null;
      try{const r=await env.ACCOUNTS.get('off:'+oid);o=r?JSON.parse(r):null;}catch(e){}
      try{const r=await env.ACCOUNTS.get('dst:'+oid);ds=r?JSON.parse(r):null;}catch(e){}
      out[oid]={st:ds?'delivered':((o&&o.st==='claimed')?'on the way':(o?'finding a driver':'')),deliveredAt:ds?ds.at:null,photo:(ds&&ds.photo)?1:0};
    }
    return json({ok:true,status:out});
  }
  if(path==='/api/driver-photo'){
    const oid=String(a.body.oid||'');
    if(!oid)return json({error:'not found'},404);
    let ok=false;
    if((u.orders||[]).some(function(x){return x&&String(x.id)===oid;}))ok=true;
    if(!ok){const o=await getOff(env,oid);if(o&&o.by===u.e)ok=true;}
    if(!ok)return json({error:'not found'},404);
    const img=await env.ACCOUNTS.get('dph:'+oid);
    if(!img)return json({error:'not found'},404);
    return json({ok:true,photo:'data:image/jpeg;base64,'+img});
  }
  if(path==='/api/admin-overview'){
    if(!isAdmin(u))return json({error:'not found'},404);
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    try{await sweepDuty(env);}catch(e){}
    const out={apps:[],drivers:[],open:[],active:[],done:[],requests:{rest:[],wait:[],waitAll:[],restTotal:0,waitTotal:0}};
    const dl=await env.ACCOUNTS.list({prefix:'drv:'});
    for(const k of dl.keys){
      const d=await getDrv(env,k.name.slice(4));if(!d)continue;
      const rec={email:d.e,name:d.n||'',phone:d.ph||'',vehicle:d.veh||'',areas:d.areas||'',status:d.status||'pending',av:!!d.av,applied:d.appliedAt||'',lastSeen:d.locatMs?Math.round((Date.now()-d.locatMs)/60000)+'m ago':'',earned:Math.round((d.earned||[]).reduce(function(s,x){return s+(Number(x.amt)||0);},0)*100)/100,weekHrs:Math.round(weekMins(d)/6)/10,compStatus:d.compStatus||'none',compTier:d.compTier||null,compMethod:d.compMethod||'',compApplied:d.compAppliedAt||'',lic:d.lic?1:0,prof:d.prof?1:0};
      (d.status==='approved'?out.drivers:out.apps).push(rec);
    }
    const ol=await env.ACCOUNTS.list({prefix:'off:'});
    for(const k of ol.keys){
      const o=await getOff(env,k.name.slice(4));if(!o)continue;
      if(o.st==='open'){
        const age=o.atMs?Math.round((Date.now()-o.atMs)/60000):null;
        out.open.push({oid:o.oid,r:o.r,raddr:o.raddr,caddr:o.caddr,miles:o.miles,totalC:o.totalC,at:o.at,ageMin:age,cname:o.cname||'',cemail:o.cemail||''});
        if(age!=null&&age>=15&&!o.alerted){o.alerted=1;await putOff(env,o);try{await mailDispatch(env,{'_subject':'Axx Express order unclaimed '+age+' min - '+o.r,'_template':'table','_captcha':'false','Restaurant':o.r,'Pickup':o.raddr||'','Deliver to':o.caddr||'','Placed':o.at,'Age (min)':age});}catch(e){}}
      }else if(o.st==='claimed'){out.active.push({oid:o.oid,r:o.r,by:o.by,raddr:o.raddr,caddr:o.caddr,mins:Math.round((Date.now()-(o.claimedAtMs||Date.now()))/60000)});}
      else if(o.st==='done'){out.done.push({oid:o.oid,r:o.r,by:o.by,payC:o.payC||0,at:o.at,mins:o.mins||null});}
    }
    out.done.sort(function(a,b){return String(b.at).localeCompare(String(a.at));});out.done=out.done.slice(0,20);
    out.done.forEach(function(x){const dr=out.drivers.filter(function(d){return d.email===x.by;})[0];if(dr)x.byName=dr.name;});
    try{
      const rl=await env.ACCOUNTS.list({prefix:'req:'});
      const rest=[],byZip={};
      for(const k of rl.keys){
        let r=null;try{r=JSON.parse(await env.ACCOUNTS.get(k.name)||'null');}catch(e){}
        if(!r||!r.kind)continue;
        if(r.kind==='restaurant'){rest.push({id:k.name,name:r.name||'',email:r.email||'',note:r.note||'',ip:r.ip||'',ts:r.ts||''});}
        else{
          let z=(String(r.zip||'').match(/\d{5}/)||[])[0]||'';
          if(!z)z=(String(r.address||'').match(/\b\d{5}\b/)||[])[0]||'';
          if(!z)z='other';
          const g=byZip[z]||(byZip[z]={zip:z,count:0,last:'',emails:[]});
          g.count++;if(!g.last)g.last=r.ts||'';if(r.email&&g.emails.indexOf(r.email)<0&&g.emails.length<8)g.emails.push(r.email);
          out.requests.waitAll.push({id:k.name,email:r.email||'',address:r.address||'',zip:z,ip:r.ip||'',ts:r.ts||''});
        }
      }
      out.requests.wait=Object.keys(byZip).map(function(z){return byZip[z];}).sort(function(a,b){return b.count-a.count;});
      out.requests.waitTotal=out.requests.wait.reduce(function(s,g){return s+g.count;},0);
      out.requests.restTotal=rest.length;out.requests.rest=rest.slice(-40).reverse();out.requests.waitAll=out.requests.waitAll.slice(-100).reverse();
    }catch(e){}
    return json({ok:true,drivers:out.drivers,apps:out.apps,open:out.open,active:out.active,done:out.done,requests:out.requests});
  }
  if(path==='/api/admin-stats'){
    if(!isAdmin(u))return json({error:'not found'},404);
    if(!env.ACCOUNTS)return json({error:'not ready'},503);
    const now=Date.now();const days=[];let tpv=0,tsu=0,tor=0;const agg={};
    for(let i=13;i>=0;i--){
      const d=new Date(now-i*86400000).toISOString().slice(0,10);
      let s={};try{s=JSON.parse(await env.ACCOUNTS.get('stat:'+d)||'{}')||{};}catch(e){}
      const by=s.pv||{};let pvc=0;for(const pk in by)pvc+=by[pk];
      days.push({d:d,pv:pvc,su:s.su||0,or:s.or||0});
      tpv+=pvc;tsu+=(s.su||0);tor+=(s.or||0);
      for(const pk in by)agg[pk]=(agg[pk]||0)+by[pk];
    }
    const top=Object.keys(agg).map(function(k){return {p:k,n:agg[k]};}).sort(function(a,b){return b.n-a.n;}).slice(0,8);
    return json({ok:true,days:days,totals:{pv:tpv,su:tsu,or:tor},top:top});
  }
  if(path==='/api/admin-act'){
    if(!isAdmin(u))return json({error:'not found'},404);
    const op=String(a.body.op||'');const em=String(a.body.email||'').toLowerCase().trim();
    if(['approve','deny','pend'].indexOf(op)>=0){
      const d=await getDrv(env,em);if(!d)return json({error:'no application'},404);
      d.status=op==='approve'?'approved':(op==='deny'?'denied':'pending');d.decidedAt=stamp();await putDrv(env,d);
      if(op==='approve'){const uu=await getUser(env,em);if(uu&&!uu.drv){uu.drv=1;await putUser(env,uu);}}
      return json({ok:true,email:em,status:d.status});
    }
    if(op==='comp'){
      const d=await getDrv(env,em);if(!d)return json({error:'no driver'},404);
      if(d.compStatus==='approved'&&d.compCode)return json({ok:true,code:d.compCode,email:em});
      const tier=Number(d.compTier)||50;const code=newCode();
      await env.ACCOUNTS.put('gc:'+code,JSON.stringify({code:code,a:tier,to_email:em,to_name:d.n||'',from_name:'Axx Express',from_email:'dispatch@axxpoc.com',message:'Driver comp card - thank you for the miles',paid_at:stamp(),redeemed:null}));
      d.compStatus='approved';d.compCode=code;await putDrv(env,d);
      return json({ok:true,code:code,email:em,amount:tier});
    }
    if(op==='kick'){
      const d=await getDrv(env,em);if(!d)return json({error:'no driver'},404);
      if(d.status!=='approved')return json({error:'Only approved drivers can be kicked'},409);
      d.av=0;d.dutyOnMs=0;d.kicked=1;d.autoOffMs=Date.now();await putDrv(env,d);
      return json({ok:true,email:em,av:0});
    }
    if(op==='fire'){
      const d=await getDrv(env,em);if(!d)return json({error:'no driver'},404);
      if(d.status!=='approved')return json({error:'Only approved drivers can be fired'},409);
      const al=await env.ACCOUNTS.list({prefix:'off:'});
      for(const k of al.keys){
        const ao=await getOff(env,k.name.slice(4));
        if(ao&&ao.st==='claimed'&&ao.by===em)return json({error:'Driver has a delivery in progress - wait for it to finish or cancel the order first'},409);
      }
      d.status='fired';d.av=0;d.dutyOnMs=0;d.kicked=0;await putDrv(env,d);
      const uu=await getUser(env,em);
      if(uu){uu.drv=0;await putUser(env,uu);}
      return json({ok:true,email:em,status:'fired'});
    }
    if(op==='cancelorder'){
      const coid=String(a.body.oid||'');const co=await getOff(env,coid);
      if(!co)return json({error:'Order not found'},404);
      if(co.st!=='open')return json({error:'Order is no longer waiting on a driver'},409);
      const fullAmt=Math.round(Number(co.totalC)||0)/100;
      let ramt=fullAmt;const praw=String(a.body.amount==null?'':a.body.amount).trim();
      if(praw!==''){const pa=Number(praw.replace(/[$,]/g,''));if(!isFinite(pa)||pa<=0||pa>fullAmt+0.005)return json({error:'Refund amount must be more than 0 and at most the order total ($'+fullAmt.toFixed(2)+')'},400);ramt=Math.round(pa*100)/100;}
      co.st='cancelled';co.cancelledAt=stamp();co.cancelledBy=u.e;co.refundAmt=ramt;
      let crefund=null;const cem=String(co.cemail||'').toLowerCase().trim();
      if(cem&&env.ACCOUNTS){const cu=await getUser(env,cem);if(cu){if(ramt>0){cu.bal=Math.round(((Number(cu.bal)||0)+ramt)*100)/100;led(cu,ramt,'Refund - order at '+(co.r||''));await putUser(env,cu);crefund=ramt;}}}
      await putOff(env,co);
      return json({ok:true,oid:coid,refunded:crefund,refundAmt:ramt,email:cem||null});
    }
    if(op==='takeorder'){
      const toid=String(a.body.oid||'');const to=await getOff(env,toid);
      if(!to)return json({error:'Order not found'},404);
      if(to.st!=='open')return json({error:'Order is no longer waiting on a driver'},409);
      to.st='claimed';to.by=u.e;to.claimedAtMs=Date.now();to.takenBy='admin';
      await putOff(env,to);
      return json({ok:true,oid:toid,by:u.e});
    }
    if(op==='addfunds'){
      if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
      const fw=String(a.body.wid||'').trim().toUpperCase();
      if(!fw)return json({error:'missing wid'},400);
      const fem=await env.ACCOUNTS.get('wid:'+fw);
      if(!fem)return json({error:'No account found with that Wallet ID'},404);
      const fu=await getUser(env,fem);
      if(!fu)return json({error:'No account found with that Wallet ID'},404);
      const famt=Math.round((Number(String(a.body.amount==null?'':a.body.amount).replace(/[$,]/g,''))||0)*100)/100;
      if(!isFinite(famt)||famt<=0)return json({error:'Enter an amount greater than 0'},400);
      if(famt>100000)return json({error:'Amount too large'},400);
      fu.bal=Math.round(((Number(fu.bal)||0)+famt)*100)/100;
      led(fu,famt,'Admin add funds');
      await putUser(env,fu);
      return json({ok:true,wid:fw,email:fu.e,name:fu.n||'',bal:fu.bal,added:famt});
    }
    if(op==='giftplus'){
      if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
      const gw=String(a.body.wid||'').trim().toUpperCase();
      if(!gw)return json({error:'missing wid'},400);
      const gem=await env.ACCOUNTS.get('wid:'+gw);
      if(!gem)return json({error:'No account found with that Wallet ID'},404);
      const gu=await getUser(env,gem);
      if(!gu)return json({error:'No account found with that Wallet ID'},404);
      if(gu.plusSub&&!gu.plusCancel)return json({error:'That account already has an active paid Express+ membership'},409);
      let gmo=Math.floor(Number(a.body.months)||1);if(!(gmo>=1))gmo=1;if(gmo>12)gmo=12;
      const gnow=Math.floor(Date.now()/1000);
      const gbase=(gu.plus&&gu.plusUntil&&gu.plusUntil>gnow)?gu.plusUntil:gnow;
      gu.plus=1;if(!gu.plusSince)gu.plusSince=stamp();
      gu.plusGift=1;gu.plusCancel=0;gu.plusUntil=gbase+gmo*30*86400;
      await putUser(env,gu);
      return json({ok:true,wid:gw,email:gu.e,name:gu.n||'',months:gmo,until:new Date(gu.plusUntil*1000).toISOString()});
    }
    if(op==='cancelgift'){
      if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
      const cw=String(a.body.wid||'').trim().toUpperCase();
      if(!cw)return json({error:'missing wid'},400);
      const cem=await env.ACCOUNTS.get('wid:'+cw);
      if(!cem)return json({error:'No account found with that Wallet ID'},404);
      const cu=await getUser(env,cem);
      if(!cu)return json({error:'No account found with that Wallet ID'},404);
      if(!cu.plusGift)return json({error:'No gift membership on that account'},400);
      cu.plus=0;cu.plusGift=0;cu.plusGiftEnded=stamp();
      await putUser(env,cu);
      return json({ok:true,wid:cw,email:cu.e,name:cu.n||''});
    }
    if(op==='reqdel'){
      const rid=String(a.body.id||'');
      if(!/^req:[a-z0-9]+:[a-z0-9]+$/.test(rid))return json({error:'bad id'},400);
      let rr=null;try{rr=JSON.parse(await env.ACCOUNTS.get(rid)||'null');}catch(e){}
      if(!rr||!rr.kind)return json({error:'Request not found'},404);
      await env.ACCOUNTS.delete(rid);
      return json({ok:true,id:rid,kind:rr.kind});
    }
    return json({error:'unknown op'},400);
  }
  if(path==='/api/admin-widlookup'){
    if(!isAdmin(u))return json({error:'not found'},404);
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const w=String(a.body.wid||'').trim().toUpperCase();
    if(!w)return json({error:'missing wid'},400);
    let em=await env.ACCOUNTS.get('wid:'+w);
    if(!em&&/^[#0-9 ]+$/.test(String(a.body.wid||'').trim())) em=await env.ACCOUNTS.get('an:'+String(a.body.wid||'').trim().replace(/[^0-9]/g,''));
    if(!em)return json({ok:true,found:false});
    const c=await getUser(env,em);
    if(!c)return json({ok:true,found:false});
    if(c.plus&&c.plusGift&&c.plusUntil&&(c.plusUntil*1000)<=Date.now()){c.plus=0;c.plusGift=0;c.plusGiftEnded=stamp();await putUser(env,c);}
    let wo_pfp='';try{wo_pfp=(await env.ACCOUNTS.get('pfp:'+(c.an||'')))||'';}catch(e){}
    return json({ok:true,found:true,email:c.e,name:c.n||'',an:c.an||'',ph:c.ph||'',pfp:wo_pfp,bal:Number(c.bal)||0,plus:!!c.plus,plusGift:!!c.plusGift,plusUntil:c.plusUntil||0});
  }
  if(path==='/api/admin-orders'){
    if(!isAdmin(u))return json({error:'not found'},404);
    if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
    const wo_em=String(a.body.email||'').toLowerCase().trim();
    if(!wo_em)return json({error:'missing email'},400);
    const wo_c=await getUser(env,wo_em);
    if(!wo_c)return json({ok:true,orders:[]});
    const wo_orders=(wo_c.orders||[]).slice().reverse().map(function(o){return {id:o.id||'',date:o.date||'',restaurant:o.restaurant||'',street:o.street||'',city:o.city||'',items:(o.items||[]).map(function(x){return (x.qty||1)+'x '+x.n;}),url:o.url||''};});
    return json({ok:true,orders:wo_orders});
  }
  if(path==='/api/admin-dphoto'){
    if(!isAdmin(u))return json({error:'not found'},404);
    const em=String(a.body.email||'').toLowerCase().trim();
    const ty=String(a.body.type||'lic');
    if(!em||(ty!=='lic'&&ty!=='prof'))return json({error:'bad request'},400);
    let img=null;try{img=await env.ACCOUNTS.get((ty==='lic'?'dlic:':'dprof:')+em);}catch(e){}
    return json({ok:true,photo:img||''});
  }
  if(path==='/api/driver-help'){
    const msg=String(a.body.text||'').trim().slice(0,2000);
    if(!msg)return json({error:'Write your message first'},400);
    try{await mailDispatch(env,{'_subject':'Axx Express driver message - '+(u.n||u.e),'_template':'table','_captcha':'false','Driver':u.n||u.e,'Email':u.e,'Message':msg,'Sent':stamp()});}catch(e){return json({error:'Could not send, try again'},502);}
    return json({ok:true});
  }
  return json({error:'not found'},404);
}
async function savePending(env,sid,body,email,total,applied){
  if(!env.ACCOUNTS||!sid||!email)return;
  const items=(body.items||[]).map(function(it){return {n:it.n,qty:it.qty,mods:it.mods||[]};});
  const cu=body.customer||{};
  const p={email:email,brand:body.brand||'',slug:body.slug||'',restaurant:body.restaurant||body.brand||'',street:body.street||'',city:body.city||'',url:'/co/'+String(body.city||'co')+'/'+String(body.brand||'')+'/'+String(body.slug||''),items:items,total:total,applied:applied||0,placed:stamp(),cname:String(cu.name||'').slice(0,100),cphone:String(cu.phone||'').slice(0,30),caddr:((cu.address||'')+(cu.apt?', Apt '+cu.apt:'')+', '+String(cu.city||'')+' CO '+String(cu.zip||'')).replace(/^, /,'').slice(0,400),cnotes:String(cu.notes||'').slice(0,400),miles:Math.min(Math.max(Number(body.miles)||0,0),30),rlat:isFinite(Number(body.rlat))?Number(body.rlat):null,rlng:isFinite(Number(body.rlng))?Number(body.rlng):null,clat:isFinite(Number(body.clat))?Number(body.clat):null,clng:isFinite(Number(body.clng))?Number(body.clng):null};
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
  const oidFO=newId();
  u.orders.push({id:oidFO,date:stamp(),brand:p.brand,slug:p.slug,restaurant:p.restaurant,street:p.street,city:p.city,items:p.items,total:0,url:p.url});
  if(p.applied>0){u.bal=Math.round(((Number(u.bal)||0)-Number(p.applied))*100)/100;led(u,-Number(p.applied),'Order at '+(p.restaurant||''));}
  if(u.orders.length>20)u.orders=u.orders.slice(u.orders.length-20);
  await putUser(env,u);
  await env.ACCOUNTS.delete('p:'+sid);
  try{await broadcastOrder(env,{oid:oidFO,brand:p.brand,r:p.restaurant,raddr:(p.street?p.street+', ':'')+p.city,caddr:p.caddr||'',cname:p.cname||'',cphone:p.cphone||'',cnotes:p.cnotes||'',cart:(p.items||[]).map(function(x){return {q:x.qty||1,n:String(x.n||'').slice(0,120),m:(x.mods||[]).map(String).slice(0,8)};}).slice(0,30),items:(p.items||[]).map(function(x){return (x.qty||1)+'x '+x.n;}).join('; ').slice(0,980),miles:Number(p.miles)||0,rlat:p.rlat,rlng:p.rlng,clat:p.clat,clng:p.clng,totalC:Math.round(Number(p.total||0)*100),at:stamp(),atMs:Date.now(),st:'open',by:null,denied:[],claimedAtMs:null,cemail:p.email});}catch(e){}
}

/* ===== Wallet v3: balance, top-ups (+5% bonus), gift cards ===== */
const DEVK='ca144ae3211bd4f8c7db41c90e1a7d5e47970894';
function led(u,d,n){u.ledger=u.ledger||[];u.ledger.push({t:stamp(),d:Math.round(d*100)/100,n:String(n||'').slice(0,80)});if(u.ledger.length>30)u.ledger=u.ledger.slice(-30);}
async function refReward(env,u){
  try{
    if(!u.refby||u.refPaid)return;
    if(!((Number(u.spend)||0)>=15))return;
    u.refPaid=1;
    const r=await getUser(env,u.refby);
    if(r){r.bal=Math.round(((Number(r.bal)||0)+5)*100)/100;r.reflist=(r.reflist||[]).map(function(x){return (x&&x.e===u.e)?{e:x.e,at:x.at,paid:1}:x;});led(r,5,'Referral reward - a friend hit $15');await putUser(env,r);led(u,5,'Referral reward paid to your friend');}
  }catch(e){}
}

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
async function placeSplitOrder(env,rinfo,friendU){
  if(!env.ACCOUNTS)return {ok:false,error:'accounts storage not ready'};
  const o=rinfo.ord||{};
  const totalC=Math.round(Number(rinfo.totalC)||0),mineC=Math.round(Number(rinfo.mineC)||0),theirsC=Math.round(Number(rinfo.theirsC)||0);
  if(!o.orderKey||!(totalC>0)||!(mineC>0)||!(theirsC>0))return {ok:false,error:'That split request is incomplete'};
  const sender=await getUser(env,rinfo.from);
  if(!sender)return {ok:false,error:'Could not find the account that sent the request'};
  if(!((Number(sender.bal)||0)+1e-9>=mineC/100))return {ok:false,error:(sender.n||'They')+'\'s balance is short for their share now',code:402};
  if(!((Number(friendU.bal)||0)+1e-9>=theirsC/100))return {ok:false,error:'Not enough balance to cover the split',bal:Number(friendU.bal)||0,code:402};
  const dup=await env.ACCOUNTS.get('of:'+o.orderKey);
  if(dup){try{await env.ACCOUNTS.delete('srq:'+friendU.an+'_'+(sender.an||''));}catch(e){}
    sender.spout=(sender.spout||[]).map(function(s){return (s&&s.k==='order'&&s.an===friendU.an&&s.st==='pending')?Object.assign({},s,{st:'placed',at:stamp()}):s;});
    await putUser(env,sender);
    return {ok:true,already:true};}
  const cu=o.customer||{};
  const total=totalC/100,mine=mineC/100,theirs=theirsC/100;
  const md={restaurant:String(o.restaurant||o.brand||'').slice(0,100),
    street:String(o.street||'').slice(0,100),
    city:String(o.city||'').slice(0,60),
    page:String(o.brand||'')+'/'+String(o.slug||''),
    customer:String(cu.name||'').slice(0,100),
    phone:String(cu.phone||'').slice(0,30),
    address:(String(cu.address||'')+(cu.apt?', Apt '+cu.apt:'')+', '+cu.city+', CO '+cu.zip).slice(0,400),
    notes:String(cu.notes||'(none)').slice(0,400),
    items:((rinfo.plines||[]).join('; ')).slice(0,980),
    miles:(Number(o.miles)||0).toFixed(1)+' mi'+(Number(o.leg1)>0?' + '+Number(o.leg1).toFixed(1)+' mi to the restaurant':''),
    total:money(total),
    placed_at:stamp(),
    split:'sender '+(sender.n||'friend')+' $'+mine.toFixed(2)+' \u00b7 '+(friendU.n||'friend')+' #'+(friendU.an||'')+' $'+theirs.toFixed(2)};
  friendU.bal=Math.round(((Number(friendU.bal)||0)-theirs)*100)/100;
  led(friendU,-theirs,'Split order at '+(rinfo.rest||md.restaurant)+' with '+(sender.n||'friend')+' #'+(sender.an||''));
  sender.bal=Math.round(((Number(sender.bal)||0)-mine)*100)/100;
  led(sender,-mine,'Order at '+md.restaurant+' (split with '+(friendU.n||'friend')+' #'+(friendU.an||'')+')');
  sender.spend=Math.round(((Number(sender.spend)||0)+mine)*100)/100;
  sender.orders=sender.orders||[];
  const oidS=newId();
  sender.orders.push({id:oidS,date:stamp(),brand:String(o.brand||''),slug:String(o.slug||''),restaurant:md.restaurant,street:md.street||'',city:String(o.city||''),items:(o.items||[]).map(function(it){return {n:it.n,qty:it.qty,mods:it.mods||[]};}),total:0,url:'/co/'+String(o.city||'')+'/'+String(o.brand||'')+'/'+String(o.slug||'')});
  if(sender.orders.length>20)sender.orders=sender.orders.slice(sender.orders.length-20);
  await putUser(env,sender);
  await env.ACCOUNTS.put('of:'+o.orderKey,JSON.stringify({at:stamp(),email:sender.e,total:total,split:friendU.an}),{expirationTtl:86400});
  let ok=null;try{ok=await sendOrder(env,{id:'bal_'+o.orderKey,metadata:md},'PAID with account balance (split: '+(sender.n||'friend')+' $'+mine.toFixed(2)+' + '+(friendU.n||'friend')+' $'+theirs.toFixed(2)+')');}catch(e){ok=null;}
  const cbRate=isPremium(o.brand,md.restaurant)?(sender&&sender.plus?0.03:0.02):(sender&&sender.plus?0.02:0.01);
  const cb=Math.round(mine*cbRate*100)/100;
  if(cb>0){sender.bal=Math.round((sender.bal+cb)*100)/100;led(sender,cb,'Cash back \u2014 '+md.restaurant+' ('+Math.round(cbRate*100)+'%)');}
  await refReward(env,sender);
  sender.spout=(sender.spout||[]).map(function(s){return (s&&s.k==='order'&&s.an===friendU.an&&s.st==='pending')?Object.assign({},s,{st:'placed',at:stamp()}):s;});
  await putUser(env,sender);
  await putUser(env,friendU);
  try{await env.ACCOUNTS.delete('srq:'+friendU.an+'_'+(sender.an||''));}catch(e){}
  try{await broadcastOrder(env,{oid:oidS,brand:String(o.brand||''),r:md.restaurant,raddr:(md.street?md.street+', ':'')+md.city,caddr:md.address,cname:md.customer,cphone:md.phone,cnotes:md.notes,cart:(o.items||[]).map(function(x){return {q:x.qty||1,n:String(x.n||'').slice(0,120),m:(x.mods||[]).map(String).slice(0,8)};}).slice(0,30),items:md.items,miles:Number(o.miles)||0,rlat:isFinite(Number(o.rlat))?Number(o.rlat):null,rlng:isFinite(Number(o.rlng))?Number(o.rlng):null,clat:isFinite(Number(o.clat))?Number(o.clat):null,clng:isFinite(Number(o.clng))?Number(o.clng):null,totalC:totalC,at:stamp(),atMs:Date.now(),st:'open',by:null,denied:[],claimedAtMs:null,cemail:sender.e});}catch(e){}
  return {ok:true};
}
async function placeFree(env,b,u){
  if(!env.ACCOUNTS)return json({error:'accounts storage not ready'},503);
  const orderKey=String(b.orderKey||'');
  if(!orderKey||orderKey.length>80)return json({error:'missing order key'},400);
  const dup=await env.ACCOUNTS.get('of:'+orderKey);
  if(dup)return json({ok:true,dup:true});
  const p={};let T;
  try{await menuFor(b.brand,p);T=orderTotals(b,p,!!(u&&u.plus));}catch(e){return json({error:(e&&e.msg)||'could not price the order'},(e&&e.code)||400);}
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
  u.spend=Math.round(((Number(u.spend)||0)+total)*100)/100;
  u.orders=u.orders||[];
  const oidPF=newId();
  u.orders.push({id:oidPF,date:stamp(),brand:String(b.brand||''),slug:String(b.slug||''),restaurant:md.restaurant,street:md.street||'',city:String(b.city||''),items:(b.items||[]).map(function(it){return {n:it.n,qty:it.qty,mods:it.mods||[]};}),total:0,url:'/co/'+String(b.city||'co')+'/'+String(b.brand||'')+'/'+String(b.slug||'')});
  if(u.orders.length>20)u.orders=u.orders.slice(u.orders.length-20);
  await putUser(env,u);
  await env.ACCOUNTS.put('of:'+orderKey,JSON.stringify({at:stamp(),email:u.e,total:total}),{expirationTtl:86400});
  const ok=await sendOrder(env,{id:'bal_'+orderKey,metadata:md},'PAID with account balance');
  const cbRate=isPremium(b.brand,md.restaurant)?(u&&u.plus?0.03:0.02):(u&&u.plus?0.02:0.01);
  const cb=Math.round(total*cbRate*100)/100;
  if(cb>0){u.bal=Math.round((u.bal+cb)*100)/100;led(u,cb,'Cash back — '+(md.restaurant||'')+' ('+Math.round(cbRate*100)+'%)');await putUser(env,u);}
  await refReward(env,u);if(u.refPaid)await putUser(env,u);
  try{await broadcastOrder(env,{oid:oidPF,brand:String(b.brand||''),r:md.restaurant,raddr:(md.street?md.street+', ':'')+md.city,caddr:md.address,cname:md.customer,cphone:md.phone,cnotes:md.notes,cart:(b.items||[]).map(function(x){return {q:x.qty||1,n:String(x.n||'').slice(0,120),m:(x.mods||[]).map(String).slice(0,8)};}).slice(0,30),items:md.items,miles:T.miles,rlat:isFinite(Number(b.rlat))?Number(b.rlat):null,rlng:isFinite(Number(b.rlng))?Number(b.rlng):null,clat:isFinite(Number(b.clat))?Number(b.clat):null,clng:isFinite(Number(b.clng))?Number(b.clng):null,totalC:Math.round(total*100),at:stamp(),atMs:Date.now(),st:'open',by:null,denied:[],claimedAtMs:null,cemail:u.e});}catch(e){}
  return json({ok:true,total:0,cb:cb,emailed:ok?'yes':'pending'});
}

/* ===== AxxPOC site: public dispatch chat + donations ===== */
const CHAT_KEY = 'axxpoc:chat';
function chatHeaders(mo) {
  const ok = CORS_SITES.indexOf(mo) >= 0 || MAP_ORIGINS.indexOf(mo) >= 0;
  return { 'Access-Control-Allow-Origin': ok ? mo : 'https://axxpoc.com', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
}
function chatJson(obj, st, mo) { return new Response(JSON.stringify(obj), { status: st || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, chatHeaders(mo)) }); }
async function chatLoad(env) { try { const r = await env.ACCOUNTS.get(CHAT_KEY); const a = r ? JSON.parse(r) : []; return Array.isArray(a) ? a : []; } catch (e) { return []; } }
async function chatSave(env, a) { try { await env.ACCOUNTS.put(CHAT_KEY, JSON.stringify(a.slice(-400))); } catch (e) {} }
function chatId() { return 'm' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); }
async function chatApi(request, env, url) {
  const mo = request.headers.get('origin') || '';
  const path = url.pathname;
  if (!env.ACCOUNTS) return chatJson({ error: 'storage not ready' }, 503, mo);
  const b = request.method === 'POST' ? await request.json().catch(function () { return {}; }) : {};
  if (path === '/api/chat/send' && request.method === 'POST') {
    const text = String(b.text || '').trim().slice(0, 500);
    if (!text) return chatJson({ error: 'Type a message first.' }, 400, mo);
    const ip = request.headers.get('cf-connecting-ip') || 'x';
    const rlRaw = await env.ACCOUNTS.get('chat:rl:' + ip);
    const rlN = rlRaw ? (parseInt(rlRaw, 10) || 0) : 0;
    if (rlN >= 8) return chatJson({ error: 'Sending too fast, give it a few seconds.' }, 429, mo);
    const name = String(b.name || '').trim().slice(0, 40) || 'Website visitor';
    const cid = String(b.cid || '').slice(0, 24) || b64url(new Uint8Array(crypto.getRandomValues(new Uint8Array(9)))).slice(0, 12);
    const arr = await chatLoad(env);
    const msg = { id: chatId(), cid: cid, ts: Date.now(), from: 'visitor', name: name, text: text, status: 'new' };
    arr.push(msg);
    await chatSave(env, arr);
    await env.ACCOUNTS.put('chat:rl:' + ip, String(rlN + 1), { expirationTtl: 60 });
    try { if (CTX && CTX.waitUntil) CTX.waitUntil(aiThreadCall(env, cid, name, text)); } catch (eTC) {}
    try { if (CTX && CTX.waitUntil) CTX.waitUntil(aiDispatch(env, msg)); } catch (eAI) {}
    return chatJson({ ok: true, cid: cid, id: msg.id }, 200, mo);
  }
  if (path === '/api/chat/thread') {
    const cid = String(url.searchParams.get('cid') || '').slice(0, 24);
    if (!cid) return chatJson({ error: 'missing chat id' }, 400, mo);
    const arr = await chatLoad(env);
    return chatJson({ ok: true, messages: arr.filter(function (m) { return m.cid === cid; }).slice(-50) }, 200, mo);
  }
  if (path === '/api/portal/me') {
    const me = await cadAuth(env, String(url.searchParams.get('token') || ''));
    if (!me) return chatJson({ error: 'not signed in' }, 401, mo);
    return chatJson({ ok: true, name: me.n, email: me.e, roles: me.roles || [], agency: cadAg(me) }, 200, mo);
  }
  if (path === '/api/chat/oncall') {
    const r = aiRoster();
    return chatJson({ ok: true, name: (r && r[0]) || 'Dispatch', shift: aiIsDay() ? 'day' : 'night' }, 200, mo);
  }
  if (path === '/api/chat/end' && request.method === 'POST') {
    const cid = String(b.cid || '').slice(0, 24);
    if (!cid) return chatJson({ error: 'missing chat id' }, 400, mo);
    try { await env.ACCOUNTS.put('chat:end:' + cid, '1', { expirationTtl: 2592000 }); } catch (eEnd) {}
    const arr = await chatLoad(env);
    let chg = 0;
    for (const m of arr) { if (m.cid === cid && m.from === 'visitor' && m.status === 'new') { m.status = 'answered'; chg++; } }
    if (chg) await chatSave(env, arr);
    return chatJson({ ok: true }, 200, mo);
  }
  const acct = await cadAuth(env, String(b.token || url.searchParams.get('token') || ''));
  if (path === '/api/chat/recent') {
    if (!acct) return chatJson({ error: 'not signed in' }, 401, mo);
    const arr = await chatLoad(env);
    const calls = {};
    try { const l = await env.ACCOUNTS.list({ prefix: 'chat:call:' }); for (const k of l.keys) { const v = await env.ACCOUNTS.get(k.name); if (v) calls[k.name.slice(10)] = v; } } catch (e) {}
    return chatJson({ ok: true, messages: arr.slice(-200), unread: arr.filter(function (m) { return m.from === 'visitor' && m.status === 'new'; }).length, calls: calls }, 200, mo);
  }
  if (path === '/api/chat/clear' && request.method === 'POST') {
    if (!acct) return chatJson({ error: 'not signed in' }, 401, mo);
    const cid = String(b.cid || '').slice(0, 24);
    const all = b.all ? 1 : 0;
    if (!all && !cid) return chatJson({ error: 'missing chat id' }, 400, mo);
    let arr = await chatLoad(env);
    const before = arr.length;
    const keys = [];
    if (all) { try { const l = await env.ACCOUNTS.list({ prefix: 'chat:call:' }); for (const k of l.keys) keys.push(k.name); } catch (e) {} try { const l2 = await env.ACCOUNTS.list({ prefix: 'chat:ai:' }); for (const k of l2.keys) keys.push(k.name); } catch (e) {} try { const l3 = await env.ACCOUNTS.list({ prefix: 'chat:end:' }); for (const k of l3.keys) keys.push(k.name); } catch (e) {} }
    else { keys.push('chat:call:' + cid, 'chat:ai:' + cid, 'chat:end:' + cid); }
    if (all) arr = []; else arr = arr.filter(function (m) { return m.cid !== cid; });
    await chatSave(env, arr);
    const callIds = [];
    for (const k of keys) {
      if (k.indexOf('chat:call:') === 0) { const v = await env.ACCOUNTS.get(k); if (v) callIds.push(v); }
      try { await env.ACCOUNTS.delete(k); } catch (e) {}
    }
    let delCalls = 0;
    if (all) delCalls = await aiDelCall(env, '', 1);
    else for (const cId of callIds) delCalls += await aiDelCall(env, cId, 0);
    return chatJson({ ok: true, removed: before - arr.length, callsRemoved: delCalls }, 200, mo);
  }
  if (path === '/api/chat/read' && request.method === 'POST') {
    if (!acct) return chatJson({ error: 'not signed in' }, 401, mo);
    const arr = await chatLoad(env);
    for (const m of arr) { if (m.from === 'visitor' && m.status === 'new') m.status = 'read'; }
    await chatSave(env, arr);
    return chatJson({ ok: true }, 200, mo);
  }
  if (path === '/api/chat/reply' && request.method === 'POST') {
    if (!acct) return chatJson({ error: 'not signed in' }, 401, mo);
    const text = String(b.text || '').trim().slice(0, 500);
    const cid = String(b.cid || '').slice(0, 24);
    if (!text || !cid) return chatJson({ error: 'reply needs a chat id and text' }, 400, mo);
    try { const sAI = await aiGetState(env, cid); if (sAI) { sAI.human = 1; sAI.humanTs = Date.now(); await aiSetState(env, cid, sAI); } } catch (eAI) {}
    const arr = await chatLoad(env);
    arr.push({ id: chatId(), cid: cid, ts: Date.now(), from: 'dispatch', name: (acct.n || 'Dispatch').slice(0, 40), text: text, status: 'answered' });
    for (const m of arr) { if (m.cid === cid && m.from === 'visitor' && m.status === 'new') m.status = 'answered'; }
    await chatSave(env, arr);
    return chatJson({ ok: true }, 200, mo);
  }
  return chatJson({ error: 'not found' }, 404, mo);
}
// ===== AI dispatcher (AxxPOC web dispatch chat) =====
const AI_DAY_NAMES = ['Avery Morgan', 'Ethan Walker', 'Cody Tomheart'];
const AI_NIGHT_POOL = ['Marcus Reed', 'Tonya Blake', 'Derek Shaw', 'Elena Cortez', 'Ray Mendoza', 'Holly Barnes', 'Victor Lane', 'Grace Whitaker', 'Nate Coleman', 'Priya Nair', 'Cole Bennett', 'Sofia Grant', 'Wade Hutchins', 'Renee Aldridge', 'Tom Whitfield', 'Dana Okafor', 'Frank Delgado', 'June Calloway'];
function aiLocalNow() { return new Date(Date.now() - 7 * 3600000); }
function aiIsDay() { const h = aiLocalNow().getUTCHours(); return h >= 7 && h < 19; }
function aiHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; return h; }
function aiRoster() {
  const d = aiLocalNow();
  const h = d.getUTCHours();
  const isDay = h >= 7 && h < 19;
  if (isDay) return AI_DAY_NAMES.slice();
  let y = d.getUTCFullYear(), mo = d.getUTCMonth(), day = d.getUTCDate();
  if (h < 7) { const t = new Date(Date.UTC(y, mo, day - 1)); y = t.getUTCFullYear(); mo = t.getUTCMonth(); day = t.getUTCDate(); }
  const key = y + '-' + (mo + 1) + '-' + day + '-night';
  const pool = AI_NIGHT_POOL.slice();
  let hh = aiHash(key) || 7;
  const out = [];
  for (let i = 0; i < 3 && pool.length; i++) { hh = (Math.imul(hh, 1103515245) + 12345) >>> 0; out.push(pool.splice(hh % pool.length, 1)[0]); }
  return out.length ? out : AI_DAY_NAMES.slice();
}
function aiPickName(cid) { const r = aiRoster(); return r[aiHash(String(cid || 'x')) % r.length]; }
function aiGetState(env, cid) { return env.ACCOUNTS.get('chat:ai:' + cid).then(function (r) { try { return r ? JSON.parse(r) : null; } catch (e) { return null; } }); }
async function aiSetState(env, cid, s) { try { await env.ACCOUNTS.put('chat:ai:' + cid, JSON.stringify(s)); } catch (e) {} }
function aiPhone(t) { const m = String(t).match(/(?<!\d)(?:\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}(?!\d)/); if (!m) return ''; const d = m[0].replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') return d.slice(1); return d.length === 10 ? d : ''; }
function aiEmail(t) { const m = String(t).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/); return m ? m[0].toLowerCase() : ''; }
function aiNeed(t) { if (/flat tire|tire blew|tire is flat|blew out/.test(t)) return 'flat tire'; if (/jump ?start|jump it|dead battery|battery is dead/.test(t)) return 'jump start'; if (/\btow(ing)?\b/.test(t)) return 'tow'; if (/out of gas|no gas|out of fuel/.test(t)) return 'fuel delivery'; if (/locked (my |the )?keys (in|out of my) car|locked out of my car|car lockout/.test(t)) return 'vehicle lockout'; return ''; }
function aiJoin(a) { if (!a.length) return ''; if (a.length === 1) return a[0]; return a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1]; }
const AI_CAD_AG = 'axx-public-operations-center'; // Jacobus's production CAD agency; website chat calls must land there, not the test agency 'axx'
async function aiCreateCall(env, st, c) {
  try {
    const ag = AI_CAD_AG;
    const cst = await cadState(env, ag);
    const mapKey = c.cid ? 'chat:call:' + String(c.cid).slice(0, 24) : '';
    let call = null;
    if (mapKey) { const prev = await env.ACCOUNTS.get(mapKey); if (prev) call = (cst.calls || []).filter(function (x) { return x.id === prev; })[0] || null; }
    if (call) {
      call.type = String(c.type || call.type || 'other');
      call.prio = cadPrio(c.prio || call.prio || '3');
      if (c.addr) call.addr = String(c.addr).slice(0, 200);
      if (c.notes) call.notes = String(c.notes).slice(0, 600);
      if (c.cf) call.cf = String(c.cf).trim().slice(0, 40);
      if (c.cp) call.cp = String(c.cp).trim().slice(0, 30);
      await cadSave(env, cst, ag);
      return call.id;
    }
    cst.seq = cst.seq || {}; cst.seq.call = (cst.seq.call || 1000) + 1;
    call = { id: 'C-' + cst.seq.call, type: String(c.type || 'other'), prio: cadPrio(c.prio || '3'), addr: String(c.addr || '').slice(0, 200), notes: String(c.notes || '').slice(0, 600), cf: String(c.cf || '').trim().slice(0, 40), cl: '', cp: String(c.cp || '').trim().slice(0, 30), ce: String(c.ce || '').trim().toLowerCase().slice(0, 80), status: 'open', openedAt: Date.now(), by: st.n, assigned: [] };
    cst.calls.push(call);
    await cadSave(env, cst, ag);
    if (mapKey) { try { await env.ACCOUNTS.put(mapKey, call.id); } catch (eM) {} }
    return call.id;
  } catch (e) { return ''; }
}
async function aiThreadCall(env, cid, name, text) {
  try {
    const arr = await chatLoad(env);
    const c = { type: 'chat', prio: '3', addr: '', notes: ('Website chat: ' + String(text || '')).slice(0, 600), cf: String(name || '').trim().slice(0, 40), cp: '', cid: String(cid || '').slice(0, 24) };
    if (arr.filter(function (m) { return m.cid === c.cid; }).length === 1) { await aiCreateCall(env, { n: 'Website chat' }, c); return; }
    const mapKey = 'chat:call:' + c.cid;
    const prev = await env.ACCOUNTS.get(mapKey);
    if (!prev) return;
    const st = await cadState(env, AI_CAD_AG);
    const call = (st.calls || []).filter(function (x) { return x.id === prev; })[0];
    if (call && String(call.type || '') === 'chat') { call.notes = c.notes; if (c.cf) call.cf = c.cf; await cadSave(env, st, AI_CAD_AG); }
  } catch (e) {}
}
async function aiDelCall(env, callId, all) {
  try {
    const st = await cadState(env, AI_CAD_AG);
    const gone = [];
    st.calls = (st.calls || []).filter(function (c) {
      const hit = all ? true : c.id === callId;
      if (hit && String(c.type || '') === 'chat' && String(c.status || 'open') === 'open' && !(c.assigned || []).length) { gone.push(c.id); return false; }
      return true;
    });
    if (gone.length) await cadSave(env, st, AI_CAD_AG);
    return gone.length;
  } catch (e) { return 0; }
}
async function aiOrderLookup(env, email, oid) {
  if (!email) return null;
  let u = null; try { u = await getUser(env, email); } catch (e) {}
  if (!u || !(u.orders || []).length) return null;
  let list = (u.orders || []).slice();
  if (oid) { const f = list.filter(function (x) { return String(x.id).indexOf(oid) >= 0; }); if (f.length) list = f; }
  const o = list[list.length - 1];
  const id = String(o.id || '');
  let off = null, dst = null;
  try { const r = await env.ACCOUNTS.get('off:' + id); off = r ? JSON.parse(r) : null; } catch (e) {}
  try { const r = await env.ACCOUNTS.get('dst:' + id); dst = r ? JSON.parse(r) : null; } catch (e) {}
  return { id: id, restaurant: o.restaurant || '', st: dst ? 'delivered' : ((off && off.st === 'claimed') ? 'on the way' : 'finding a driver') };
}
async function aiDispatch(env, msg) {
  try {
    await new Promise(function (r) { setTimeout(r, 2800 + Math.floor(Math.random() * 4200)); });
    const arr = await chatLoad(env);
    const i = arr.map(function (m) { return m.id; }).lastIndexOf(msg.id);
    if (i < 0) return;
    for (let j = i + 1; j < arr.length; j++) { if (arr[j].cid === msg.cid && arr[j].from === 'dispatch') return; }
    let st = await aiGetState(env, msg.cid);
    if (!st) st = { n: aiPickName(msg.cid), slots: {}, flow: '', step: '', intro: 0, callId: '', hold: 0, tries: 0, created: Date.now() };
    st.cid = msg.cid;
    if (st.human || st.hold) { await aiSetState(env, msg.cid, st); return; }
    const rep = await aiHandle(env, st, msg);
    await aiSetState(env, msg.cid, st);
    if (rep) {
      const arr2 = await chatLoad(env);
      arr2.push({ id: chatId(), cid: msg.cid, ts: Date.now(), from: 'dispatch', name: st.n, text: rep, status: 'answered', ai: 1 });
      await chatSave(env, arr2);
    }
  } catch (e) {}
}
async function aiFinishRoadside(env, st, name, qn) {
  const s = st.slots;
  const isTow = s.need === 'tow' || /tow/i.test(String(s.veh || '')) || !!s.towto;
  const type = isTow ? 'towing' : 'roadside';
  let notes = 'Vehicle/need: ' + (isTow ? 'tow' : (s.veh || 'see chat')) + ' | Vehicle: ' + (s.veh || 'see chat');
  if (s.towto) notes += ' | Tow destination: ' + s.towto;
  if (s.gate) notes += ' | Gate/base access: yes (+$50)';
  if (s.roll === 'no') notes += ' | Does not roll: $60 fee, loaded tow';
  else if (s.roll === 'maybe') notes += ' | Roll status unconfirmed: $60 DNR fee included pending crew check';
  notes += ' | Callback: ' + (s.ph || 'via web chat') + (qn ? ' | ' + qn : '') + (s.miles ? ' | Trip: ' + s.miles + ' mi' : '') + ' | via website chat';
  notes = notes.slice(0, 600);
  const id = await aiCreateCall(env, st, { cid: st.cid, type: type, prio: '3', addr: s.loc || '', notes: notes, cf: name, cp: s.ph || '' });
  st.flow = ''; st.step = ''; st.callId = id;
  if (s.quote) st.invOffer = 1;
  return 'You are all set' + (name ? ', ' + name : '') + '. I am sending help your way now and they will be there as soon as they can. Your call for service number is ' + id + '.' + (s.loc ? ' We have it at ' + s.loc + '.' : '') + (s.ph ? ' We will reach you at ' + s.ph + '.' : '') + ' Stay somewhere safe and keep your phone close.' + (s.quote ? ' One more thing: if you want to settle this call online, I can put together your invoice and a secure payment link right now. Want me to put that together?' : '');
}
async function aiFinishLock(env, st, name) {
  const s = st.slots;
  const id = await aiCreateCall(env, st, { cid: st.cid, type: 'service', prio: '3', addr: s.loc || '', notes: ('Locksmith request: ' + (s.det || 'see chat') + ' | Callback: ' + (s.ph || 'via web chat') + ' | Quote: pending with dispatcher | via website chat').slice(0, 600), cf: name, cp: s.ph || '' });
  st.flow = ''; st.step = ''; st.callId = id;
  return 'The locksmith call is logged at ' + (s.loc || 'the address you gave') + (s.ph ? ', and we will reach you at ' + s.ph : '') + '. A dispatcher will reach out shortly with your quote and get the locksmith rolling. Nothing is scheduled until you approve it.' + (id ? ' Your call for service number is ' + id + '.' : '');
}
async function aiFinishSec(env, st, name) {
  const s = st.slots;
  const welfare = /welfare|check on|well ?being/.test(String(s.det || ''));
  const id = await aiCreateCall(env, st, { cid: st.cid, type: 'security', prio: welfare ? '2' : '3', addr: s.loc || '', notes: ('Security/check request: ' + (s.det || 'see chat') + ' | Callback: ' + (s.ph || 'via web chat') + ' | Quote: pending with dispatcher | via website chat').slice(0, 600), cf: name, cp: s.ph || '' });
  st.flow = ''; st.step = ''; st.callId = id;
  return 'The request is logged' + (id ? ' and your call for service number is ' + id : '') + '. A dispatcher will reach out shortly to walk you through the details and any cost. Nothing is scheduled until you approve it.';
}
async function aiFinishOrder(env, st) {
  const s = st.slots;
  const o = await aiOrderLookup(env, s.email || '', s.oid || '');
  st.flow = ''; st.step = '';
  if (o && o.id) {
    if (o.st === 'delivered') return 'Found it. Your order from ' + (o.restaurant || 'the restaurant') + ' shows delivered. If anything was missing or wrong, tell me here and we will make it right.';
    if (o.st === 'on the way') return 'Found it. Your driver is on the way with your order from ' + (o.restaurant || 'the restaurant') + ' right now.';
    return 'Found it. We are lining up a driver for your order from ' + (o.restaurant || 'the restaurant') + ' right now. You will see updates here as it moves.';
  }
  st.hold = 1;
  return 'I could not pull that up with what I have. I am flagging a dispatcher to trace it, and they will message you here shortly.';
}
async function aiFlow(env, st, raw, t, name) {
  const s = st.slots;
  if (/(911|life.?threat|shoot|shooting|gun|weapon|stab|bleed|overdose|heart attack|not breathing|unconscious|house.?fire|building.?fire|fire alarm|intruder|breaking in|robbery)/.test(t)) return 'If anyone is in immediate danger, hang up and dial 911 right now. If it is not an emergency, tell me exactly what is happening and where, and I will get it moving immediately.';
  if (st.flow === 'rs') {
    if (st.step === 'rs1') {
      const loc0 = raw.replace(/^(i think )?i'?m (at|near|on|in|by) /i, '').replace(/^(i am at|im at|we are at|we're at|near|on|at|by) /i, '').trim();
      if (loc0) s.loc = loc0.slice(0, 200);
      const p = aiPhone(raw); if (p && !s.ph) s.ph = p;
      if (!s.veh) { const vv = aiVeh(raw); if (vv) s.veh = vv; }
      if (!s.need) { const mn = aiNeed(t); if (mn) s.need = mn; }
      if (!s.loc) return 'What is the exact location or the nearest cross streets?';
      st.step = 'rs2';
      const parts = [];
      if (!s.need) parts.push('what does the vehicle need (flat tire, jump start, tow, and so on)');
      if (!s.veh) parts.push('what is the vehicle (color, make and model)');
      if (!s.ph) parts.push('what is the best phone number to reach you');
      if (!parts.length) return rsNext(env, st, name, raw, t);
      parts[0] = parts[0].charAt(0).toUpperCase() + parts[0].slice(1); return 'Got it. ' + aiJoin(parts) + '?';
    }
    if (st.step === 'rs2') {
      if (!s.veh) s.veh = raw.slice(0, 200);
      const p = aiPhone(raw); if (p && !s.ph) s.ph = p;
      if (!s.need) { const mn = aiNeed(t); if (mn) s.need = mn; }
      if (!s.ph) { st.step = 'rs3'; return 'And the best phone number to reach you on?'; }
      return rsNext(env, st, name, raw, t);
    }
    if (st.step === 'rs3') {
      const p = aiPhone(raw);
      if (p) { s.ph = p; return rsNext(env, st, name, raw, t); }
      st.tries = (st.tries || 0) + 1;
      if (st.tries >= 2) return rsNext(env, st, name, raw, t);
      return 'I still need a phone number for the driver to call when they are close. What number works best?';
    }
    if (st.step === 'rsS') {
      if (/\b(yes|yeah|yep|spare|have (a|one)|got (a|one)|in the trunk|with (the|me)|affirmative)\b/.test(t)) { s.spare = 'yes'; return rsQuote(env, st, name); }
      if (/\b(no|nope|don'?t|do not|none|negative)\b/.test(t)) { s.spare = 'no'; return rsNoQuoteTire(env, st, name); }
      return 'Do you have a spare tire with the vehicle, yes or no?';
    }
    if (st.step === 'rsG') {
      const gm = t.match(/(\d+(?:\.\d+)?)\s*(?:gallons?|gals?|gall?)/); if (gm && !s.gal) s.gal = gm[1];
      const fm = t.match(/(regular|midgrade|premium|diesel|unleaded|\b85\b|\b87\b|\b91\b|e85)/); if (fm && !s.fuel) s.fuel = fm[1];
      if (!s.gal) return 'How many gallons do you need?';
      if (!s.fuel) return 'What kind of fuel (85 regular, 87, 91 premium, diesel, E85)?';
      return rsQuote(env, st, name);
    }
    if (st.step === 'rsD') {
      s.towto = aiCleanDest(raw);
      if (/\b(gate|gated|base|installation|fort carson|peterson|schriever|academy)\b/.test(t) && !/\bno\b/.test(t)) s.gate = 'yes';
      if (!s.towto) return 'Where are we towing the vehicle to?';
      st.step = 'rsB';
      return 'Got it' + (s.towto ? ', tow to ' + s.towto : '') + '. Two quick checks so I can price the tow exactly: is the parking brake on or stuck, or can it be disengaged? And are all the wheels and the axle intact, or is anything missing or damaged?';
    }
    if (st.step === 'rsB') {
      const rb = aiRollCheck(t);
      if (rb === 'no') s.roll = 'no';
      else if (rb === 'yes') s.roll = 'yes';
      if (!s.roll) {
        st.tries = (st.tries || 0) + 1;
        if (st.tries >= 2) s.roll = 'maybe';
        else return 'I need that to price the tow right: can the parking brake be disengaged, and are all the wheels and the axle intact?';
      }
      return await rsTowQuote(env, st, name);
    }
    if (st.step === 'rsQ') {
      if (/\b(yes|yeah|yep|sure|ok|okay|sounds good|works|do it|approved|accept|go ahead|fine|correct)\b/.test(t)) return await aiFinishRoadside(env, st, name, s.quote ? 'Quote: ' + s.quote + ', accepted by customer' : '');
      if (/\b(no|nope|too much|expensive|pricey|never ?mind|cancel|not now|hold off|wait)\b/.test(t)) return rsNoQuoteDecline(env, st, name);
      return 'Just to confirm, does the quote work for you, yes or no?';
    }
  }
  if (st.flow === 'lk') {
    if (st.step === 'lk1') { s.loc = raw.slice(0, 200); const p = aiPhone(raw); if (p) s.ph = p; st.step = 'lk2'; return 'Understood. Is anyone inside or in any danger, and what does the locksmith need to handle (front door, rekey, lock change)?'; }
    if (st.step === 'lk2') { s.det = raw.slice(0, 400); const p = aiPhone(raw); if (p) s.ph = p; st.step = 'lk3'; return 'And the best phone number to reach you?'; }
    if (st.step === 'lk3') { const p = aiPhone(raw); if (p) s.ph = p; return await aiFinishLock(env, st, name); }
  }
  if (st.flow === 'sec') {
    if (st.step === 'sc1') { s.loc = raw.slice(0, 200); const p = aiPhone(raw); if (p) s.ph = p; st.step = 'sc2'; return 'On it. What exactly should the unit check or handle when they arrive?'; }
    if (st.step === 'sc2') { s.det = raw.slice(0, 400); const p = aiPhone(raw); if (p) s.ph = p; st.step = 'sc3'; return 'And the best phone number to reach you with what we find?'; }
    if (st.step === 'sc3') { const p = aiPhone(raw); if (p) s.ph = p; return await aiFinishSec(env, st, name); }
  }
  if (st.flow === 'ord') {
    if (st.step === 'ord1') {
      const e = aiEmail(raw); if (e) s.email = e;
      const om = raw.match(/\bo[a-z0-9]{9,}\b/i); if (om && /[0-9]/.test(om[0])) s.oid = om[0].toLowerCase();
      if (!s.email) { st.step = 'ord2'; return 'To pull that up I will need the email address the order was placed with. What is it?'; }
      return await aiFinishOrder(env, st);
    }
    if (st.step === 'ord2') { const e = aiEmail(raw); if (e) s.email = e; return await aiFinishOrder(env, st); }
  }
  if (st.flow === 'assist') {
    if (st.step === 'as1') {
      if (/(\bno\b|no thanks|not now|nope|just the (numbers?|info)|list is enough|that.?s all)/.test(t)) { st.flow = ''; st.step = ''; return 'Sounds good. Dispatch is here around the clock if anything changes.'; }
      st.slots.need = (st.slots.need ? st.slots.need + '; ' : '') + raw.slice(0, 200);
      st.step = 'as2';
      return 'On it. What is the best phone number to reach you on, and where are you located (city or cross streets)?';
    }
    if (st.step === 'as2') {
      const p = aiPhone(raw); if (p && !s.ph) s.ph = p;
      if (!s.loc) s.loc = (p ? raw.replace(/(\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}/g, '').replace(/\s{2,}/g, ' ').trim() : raw).slice(0, 200);
      if (!s.ph) { st.step = 'as3'; return 'And the best phone number to reach you on?'; }
      return await aiFinishAssist(env, st, name);
    }
    if (st.step === 'as3') { const p = aiPhone(raw); if (p) s.ph = p; return await aiFinishAssist(env, st, name); }
  }
  if (st.flow === 'inv') {
    if (/\b(never ?mind|forget it|cancel (that|the invoice|it)|stop)\b/.test(t) && st.step !== 'ivB') { st.flow = ''; st.step = ''; return 'No problem, that is dropped. Anything else we can help with?'; }
    if (st.step === 'iv1') {
      const nm = raw.replace(/^(my name is|i am|im|i'm|it is|this is)\s+/i, '').trim().slice(0, 60);
      if (!nm) return 'What is your full name, as it should appear on the invoice?';
      s.iname = nm; st.step = 'iv2';
      return 'Thank you, ' + nm.split(' ')[0] + '. What email address should the invoice go to?';
    }
    if (st.step === 'iv2') {
      const e = aiEmail(raw);
      if (!e) { st.tries = (st.tries || 0) + 1; if (st.tries >= 2) { st.flow = ''; st.step = ''; st.hold = 1; return 'I am having trouble catching the email address, so I am flagging a dispatcher to finish the invoice with you here. Dispatch is also direct at (719) 425-5297.'; } return 'That does not look like an email address yet. What email should the invoice go to?'; }
      s.iemail = e; st.tries = 0; st.step = 'iv3';
      return 'Got it. And the best phone number to put on the invoice?';
    }
    if (st.step === 'iv3') {
      const p = aiPhone(raw);
      if (!p) { st.tries = (st.tries || 0) + 1; if (st.tries >= 2) { s.iph = ''; st.step = 'iv4'; return 'No problem, we can leave the phone line off the invoice. What is the address of the incident?'; } return 'What is the best phone number to put on the invoice?'; }
      s.iph = p; st.step = 'iv4';
      return 'Perfect. And what is the address of the incident?';
    }
    if (st.step === 'iv4') {
      s.iloc = raw.trim().slice(0, 200);
      if (!s.iloc) return 'What is the address of the incident?';
      st.step = 'iv5';
      return 'And the billing address for the invoice: is it the same as the incident address, or different?';
    }
    if (st.step === 'iv5') {
      if (/\b(yes|yeah|yep|yup|same|correct|identical|that.?s it)\b/.test(t)) s.ibill = s.iloc; else s.ibill = raw.trim().slice(0, 200);
      if (s.quote) {
        const hits = String(s.quote).match(/\$\s*\d+(?:\.\d{1,2})?/g) || [];
        if (hits.length === 1) return await aiBuildInvoice(env, st);
        st.step = 'iv6';
        return 'The last piece: what final dollar amount should the invoice be for (it can land anywhere in the quoted range)?';
      }
      st.step = 'iv6';
      return 'Last piece: what service was provided, and what dollar amount should the invoice be for?';
    }
    if (st.step === 'iv6') {
      const am = aiAmount(raw);
      if (am) {
        s.iamount = am;
        s.idesc = raw.replace(/\$\s*\d+(?:\.\d{1,2})?/g, '').replace(/\d+(?:\.\d{1,2})?\s*(dollars?|usd|bucks)\b/gi, '').replace(/\b(amount|total|invoice|for)\b[\s:]*$/i, '').replace(/[,;:\s]+$/, '').trim().slice(0, 180) || 'Call for service';
        return await aiBuildInvoice(env, st);
      }
      st.step = 'iv7';
      return 'What dollar amount should the invoice be for (for example $75)?';
    }
    if (st.step === 'iv7') {
      const am = aiAmount(raw);
      if (!am) { st.tries = (st.tries || 0) + 1; if (st.tries >= 2) { st.flow = ''; st.step = ''; st.hold = 1; return 'I want the amount exactly right, so I am flagging a dispatcher to finish this with you. Dispatch is also direct at (719) 425-5297.'; } return 'I still need the dollar amount for the invoice (for example $75).'; }
      s.iamount = am;
      return await aiBuildInvoice(env, st);
    }
  }
  return 'Give me one more detail on that and I will get it logged. If it is easier, dispatch is direct at (719) 425-5297.';
}
async function devOpsApi(request, env, url) {
  const act = url.searchParams.get('act') || '';
  let a = {};
  try { a = await request.json(); } catch (e) {}
  if(act==='invlist'){const l=JSON.parse(await env.ACCOUNTS.get('axx:invlist')||'[]');const out=[];for(const n of l.slice(-20)){try{out.push(JSON.parse(await env.ACCOUNTS.get('axx:inv:'+n)||'null'));}catch(e){}}return json({ok:true,invoices:out.filter(Boolean)});}
  if(act==='invq'){const q=JSON.parse(await env.ACCOUNTS.get('axx:invq')||'[]');return json({ok:true,count:q.length,queue:q.map(function(x){return {num:x.num,to:x.to,at:x.at};})});}
  if(act==='invqclear'){await env.ACCOUNTS.put('axx:invq','[]');return json({ok:true});}
  if(act==='setmailfrom'){await env.ACCOUNTS.put('cfg:mailfrom',String(a.k||'').trim());return json({ok:true});}
  if(act==='mailcheck'){const to=String(a.to||'').trim();if(!validEmail(to))return json({error:'bad to'},400);const fk=String(await env.ACCOUNTS.get('cfg:mailkey')||'');if(!fk)return json({error:'no mailkey'},400);const from=String(await env.ACCOUNTS.get('cfg:mailfrom')||'')||'AxxPOC Dispatch <onboarding@resend.dev>';const rr=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+fk},body:JSON.stringify({from:from,to:[to],subject:'AxxPOC mail check (ignore)',text:'Diagnostic test email from the AxxPOC worker.'})});return json({status:rr.status,body:(await rr.text().catch(()=>'')).slice(0,300)});}
  if(act==='resenddomains'){const fk=String(await env.ACCOUNTS.get('cfg:mailkey')||'');if(!fk)return json({error:'no mailkey'},400);const rr=await fetch('https://api.resend.com/domains',{headers:{Authorization:'Bearer '+fk}});return json({status:rr.status,body:(await rr.text().catch(()=>'')).slice(0,800)});}
  if(act==='resendadd'){const fk=String(await env.ACCOUNTS.get('cfg:mailkey')||'');if(!fk)return json({error:'no mailkey'},400);const rr=await fetch('https://api.resend.com/domains',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+fk},body:JSON.stringify({name:String(a.domain||'axxpoc.com')})});return json({status:rr.status,body:(await rr.text().catch(()=>'')).slice(0,1200)});}
  if(act==='resendverify'){const fk=String(await env.ACCOUNTS.get('cfg:mailkey')||'');const id=String(a.id||'');if(!fk||!id)return json({error:'need id'},400);const rr=await fetch('https://api.resend.com/domains/'+id+'/verify',{method:'POST',headers:{Authorization:'Bearer '+fk}});return json({status:rr.status,body:(await rr.text().catch(()=>'')).slice(0,400)});}
  return json({error:'unknown act'},400);
}
function aiAmount(t) {
  const s0 = String(t || '').replace(/,/g, '');
  const m = s0.match(/\$\s*(\d+(?:\.\d{1,2})?)/) || s0.match(/(\d+(?:\.\d{1,2})?)\s*(?:dollars?|usd|bucks)\b/i);
  return m ? Math.round(parseFloat(m[1]) * 100) / 100 : 0;
}
function escA(x) { return String(x || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
async function aiMailInvoice(env, inv) {
  const amtS = '$' + (inv.total % 1 ? inv.total.toFixed(2) : String(inv.total));
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#111">' +
    '<div style="background:#0b0f14;color:#fff;padding:18px 22px"><strong style="font-size:18px">Axx Public Operations Center</strong><br><span style="color:#9aa3b2;font-size:12px">24/7 dispatch · (719) 425-5297 · axxpoc.com</span></div>' +
    '<div style="padding:22px;border:1px solid #e4e7ec;border-top:0">' +
    '<h2 style="margin:0 0 4px">Invoice ' + escA(inv.num) + '</h2>' +
    '<p style="margin:0 0 14px;color:#555">Issued ' + escA(inv.at) + (inv.call ? ' · Call for service ' + escA(inv.call) : '') + '</p>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td style="padding:8px 0;vertical-align:top"><strong>Billed to</strong><br>' + escA(inv.name) + '<br>' + escA(inv.billing || inv.incident || '') + '<br>' + escA(inv.email) + (inv.phone ? '<br>' + escA(inv.phone) : '') + '</td>' +
    '<td style="padding:8px 0;vertical-align:top;text-align:right"><strong>Service location</strong><br>' + escA(inv.incident || '') + '</td></tr></table>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:12px"><tr style="background:#f5f7fa"><th style="text-align:left;padding:8px">Service</th><th style="text-align:right;padding:8px">Amount</th></tr>' +
    '<tr><td style="padding:8px;border-bottom:1px solid #eee">' + escA(inv.desc || 'Call for service') + '</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right">' + amtS + '</td></tr>' +
    '<tr><td style="padding:10px 8px;text-align:right"><strong>Total due</strong></td><td style="padding:10px 8px;text-align:right"><strong>' + amtS + '</strong></td></tr></table>' +
    '<p style="margin:18px 0 6px"><a href="' + inv.url + '" style="background:#7cb518;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block;font-weight:bold">Pay invoice online</a></p>' +
    '<p style="color:#666;font-size:13px">Secure card payment through Stripe (Apple Pay, Google Pay and pay-later options available at checkout). AxxPOC never takes card payments over the phone.</p>' +
    '</div><p style="color:#888;font-size:12px;text-align:center">Axx Public Operations Center is a private dispatch service, not a government agency. In an emergency always dial 911.</p></div>';
  let fk = ''; try { fk = String(await env.ACCOUNTS.get('cfg:mailkey') || ''); } catch (e) {}
  let from = ''; try { from = String(await env.ACCOUNTS.get('cfg:mailfrom') || ''); } catch (e) {}
  if (fk) {
    try {
      const rr = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + fk }, body: JSON.stringify({ from: from || 'AxxPOC Dispatch <onboarding@resend.dev>', to: [inv.email], subject: 'AxxPOC invoice ' + inv.num + ' — ' + amtS, html: html }) });
      if (rr.ok) return { sent: true };
    } catch (e) {}
  }
  try { const q = JSON.parse(await env.ACCOUNTS.get('axx:invq') || '[]'); q.push({ num: inv.num, to: inv.email, at: stamp(), html: html }); await env.ACCOUNTS.put('axx:invq', JSON.stringify(q.slice(-50))); } catch (e) {}
  try { await mailDispatch(env, { '_subject': 'AxxPOC invoice ' + inv.num + ' — email copy needed', 'Invoice': inv.num, 'Total': amtS, 'Client email': inv.email, 'Payment link': inv.url, 'Note': 'The send to the client email failed; the invoice copy is queued. Forward the copy or the pay link to the client.' }); } catch (e) {}
  return { sent: false };
}
async function aiBuildInvoice(env, st) {
  const s = st.slots;
  let amt = Math.round((Number(s.iamount) || 0) * 100) / 100;
  let desc = String(s.idesc || '').slice(0, 180);
  if (!amt && s.quote) {
    const hits = String(s.quote).match(/\$\s*\d+(?:\.\d{1,2})?/g) || [];
    if (hits.length === 1) { amt = aiAmount(s.quote); if (!desc) desc = String(s.quote).replace(/^\$[\d.]+\s*/, '').trim(); }
  }
  if (!desc) desc = 'Call for service';
  st.flow = ''; st.step = '';
  if (!(amt >= 1 && amt <= 10000)) { st.hold = 1; return 'I want the invoice amount exactly right, so I am flagging a dispatcher to finish this with you. Dispatch is also direct at (719) 425-5297.'; }
  let url = '';
  try {
    const form = new URLSearchParams();
    form.set('mode', 'payment');
    form.set('success_url', 'https://axxpoc.com/paid.html');
    form.set('cancel_url', 'https://axxpoc.com/');
    if (s.iemail && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.iemail)) form.set('customer_email', s.iemail);
    form.set('billing_address_collection', 'auto');
    form.set('line_items[0][quantity]', '1');
    form.set('line_items[0][price_data][currency]', 'usd');
    form.set('line_items[0][price_data][unit_amount]', String(Math.round(amt * 100)));
    form.set('line_items[0][price_data][product_data][name]', 'AxxPOC invoice');
    form.set('line_items[0][price_data][product_data][description]', ((st.callId ? 'Call for service ' + st.callId + ' — ' : '') + desc).slice(0, 200));
    form.set('metadata[kind]', 'invoice');
    form.set('metadata[ref]', 'INV-' + Date.now() + (st.callId ? ' / ' + st.callId : ''));
    const sr = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
    const sj = await sr.json();
    if (sr.ok && sj.url) url = sj.url;
  } catch (e) {}
  if (!url) { st.hold = 1; return 'I hit a snag creating the payment link, so a dispatcher will finish the invoice with you shortly. Dispatch is also direct at (719) 425-5297.'; }
  let seq = 1000;
  try { seq = (parseInt(await env.ACCOUNTS.get('axx:invseq'), 10) || 1000) + 1; } catch (e) {}
  try { await env.ACCOUNTS.put('axx:invseq', String(seq)); } catch (e) {}
  const num = 'INV-' + seq;
  const inv = { num: num, at: stamp(), call: st.callId || '', name: s.iname || '', email: s.iemail || '', phone: s.iph || '', incident: s.iloc || '', billing: s.ibill || '', desc: desc, total: amt, url: url, status: 'sent' };
  try { await env.ACCOUNTS.put('axx:inv:' + num, JSON.stringify(inv)); } catch (e) {}
  try { const l = JSON.parse(await env.ACCOUNTS.get('axx:invlist') || '[]'); l.push(num); await env.ACCOUNTS.put('axx:invlist', JSON.stringify(l.slice(-200))); } catch (e) {}
  if (st.callId) {
    try {
      const cst = await cadState(env, 'axx');
      const call = (cst.calls || []).filter(function (c) { return c.id === st.callId; })[0];
      if (call) { call.notes = ((call.notes || '') + ' | Invoice ' + num + ' $' + (amt % 1 ? amt.toFixed(2) : String(amt)) + ', pay link sent, billed to ' + (s.ibill || 'see chat')).slice(0, 600); await cadSave(env, cst, 'axx'); }
    } catch (e2) {}
  }
  const mail = await aiMailInvoice(env, inv);
  const amtS = '$' + (amt % 1 ? amt.toFixed(2) : String(amt));
  let rep = 'Your invoice ' + num + ' is ready for ' + amtS + '. You can pay online here whenever you are ready: ' + url;
  if (mail.sent) rep += ' A copy is headed to ' + s.iemail + ' by email right now.';
  else rep += ' I am getting your email copy of the invoice sent over as well.';
  return rep;
}
function aiCleanDest(raw) {
  let d = String(raw || '').trim();
  const m = d.match(/tow(?:ing)?(?:\s+it)?\s+to\s+(.{2,140}?)(?=\?|!|,|;|$|\s+also\b|\s+but\b)/i);
  if (m) d = m[1];
  d = d.replace(/^(?:can you |could you |can u |please |plz )/i, '').replace(/^(?:to |towing to |tow it to |towing it to |tow to |heading to |heading over to |take it to |bring it to |go to )/i, '').trim();
  d = d.split(/\?|!|\s+also\b|\s+but\b/i)[0].trim();
  d = d.replace(/^(?:the |a )/i, '').trim();
  return d.slice(0, 120);
}
function aiRollCheck(t) {
  t = String(t || '').replace(/nothing[^.]{0,40}(missing|damaged|bent|broken|wrong|gone)/gi, ' fine ').replace(/no (missing|damaged|bent|broken|damage|problems?|issues?)[^.]{0,10}/gi, ' fine ').replace(/not (missing|damaged|bent|broken|stuck)/gi, ' fine ');
  const bad = /(can'?t roll|won'?t roll|does not roll|doesn'?t roll|not roll(ing)?|no roll)|(park(ing)? ?brake|brake)[^.]{0,40}(stuck|frozen|seized|jammed|locked|won'?t|can'?t|can not|not (release|disengage))|can'?t (disengage|release)|cannot (disengage|release)|(stuck|frozen|seized|jammed) (parking )?brake|(missing|damaged|bent|broken|gone|wobbl|sheared)[^.]{0,40}(wheel|tire|tyre|axle|axel|lug)|(wheel|tire|tyre|axle|axel|lug)[^.]{0,40}(missing|damaged|bent|broken|gone|wobbl|sheared)|(no|missing|lost) (wheels?|tires?|tyres?|axles?|axels?|lug nuts?)\b/.test(t);
  const good = /(all (good|fine|intact|set|there)|everything( is)? (good|fine|intact|ok|okay)|no( problem| problems| issues| damage| missing)|nothing( is)? (wrong|missing|broken|damaged)|rolls?( fine| free| just| ok)|it (can|will|does)? ?roll|^yes|(^|\W)(yes|yeah|yep|correct|right)\b|brake (is )?(off|fine|released|works|down|not stuck|disengaged?)|disengages? (fine|just)|wheels (are )?(all|fine|intact|good)|intact)/.test(t);
  if (bad) return 'no';
  if (good) return 'yes';
  return '';
}
function aiFetchT(u, o, ms) { return Promise.race([fetch(u, o || {}), new Promise(function (res) { setTimeout(function () { res(null); }, ms || 7000); })]); }
async function aiGeocode(addr) {
  try {
    const q = String(addr || '').trim();
    if (!q) return null;
    const full = /colorado|\bco\b|\b80\d{3}\b|\b81\d{3}\b/i.test(q) ? q : q + ', Colorado';
    let r = await aiFetchT('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=' + encodeURIComponent(full), { headers: { 'User-Agent': 'AxxPOC-dispatch/1.0 (axxpoc.com)', 'Accept': 'application/json' } });
    if (r) {
      const j = await r.json();
      if (Array.isArray(j) && j.length) return [parseFloat(j[0].lat), parseFloat(j[0].lon)];
    }
    r = await aiFetchT('https://photon.komoot.io/api/?limit=1&lang=en&q=' + encodeURIComponent(full), { headers: { 'Accept': 'application/json' } });
    if (r) {
      const p = await r.json();
      const f = p && Array.isArray(p.features) && p.features[0];
      const c = f && f.geometry && f.geometry.coordinates;
      if (c && c.length >= 2) return [parseFloat(c[1]), parseFloat(c[0])];
    }
    return null;
  } catch (e) { return null; }
}
async function aiTowMiles(env, fromAddr, toAddr) {
  try {
    const a = await aiGeocode(fromAddr), b = await aiGeocode(toAddr);
    if (!a || !b) return 0;
    let r = await aiFetchT('https://router.project-osrm.org/route/v1/driving/' + a[1] + ',' + a[0] + ';' + b[1] + ',' + b[0] + '?overview=false&alternatives=false&steps=false', { headers: { 'User-Agent': 'AxxPOC-dispatch/1.0 (axxpoc.com)' } });
    if (r) {
      const j = await r.json();
      const d = j && j.routes && j.routes[0] && j.routes[0].distance;
      if (d) {
        const mi = d / 1609.344;
        if (mi > 250 || mi < 0.2) return 0;
        return mi;
      }
    }
    const R = 3958.8, toRad = function (x) { return x * Math.PI / 180; };
    const dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const mi2 = 2 * R * Math.asin(Math.sqrt(h)) * 1.25;
    if (mi2 > 250 || mi2 < 0.2) return 0;
    return mi2;
  } catch (e) { return 0; }
}
async function rsTowQuote(env, st, name) {
  const s = st.slots;
  const mi0 = await aiTowMiles(env, s.loc || '', s.towto || '');
  if (!mi0) return rsTowHandoff(env, st, name);
  const mi = Math.max(0.1, Math.round(mi0 * 10) / 10);
  s.miles = mi;
  const haz = /(highway|freeway|interstate|middle lane|median)/.test(String(s.loc || ''));
  const gate = s.gate === 'yes';
  let extra = '';
  if (s.roll === 'no') {
    let lo = 150 + 60 + 5 * mi, hi = 150 + 60 + 10 * mi;
    if (gate) { lo += 50; hi += 50; }
    if (haz) { lo += 50; hi += 50; }
    s.quote = '$' + Math.ceil(lo) + ' to $' + Math.ceil(hi) + ' tow (loaded, does not roll)';
    extra = ' That is the $150 base, the $60 does-not-roll fee since the vehicle cannot roll on its own, and $5 to $10 a mile for the ' + mi + ' miles because loaded towing has no free miles' + (gate ? ', plus the $50 gate or base access fee' : '') + (haz ? ', plus the $50 hazardous-location fee' : '') + '.';
  } else {
    let amt = 150 + 4 * Math.max(0, mi - 10);
    if (gate) amt += 50;
    if (haz) amt += 50;
    if (s.roll === 'maybe') amt += 60;
    s.quote = '$' + Math.ceil(amt) + ' tow';
    extra = ' That is the $150 base' + (mi > 10 ? ' plus $4 a mile for the ' + (Math.round((mi - 10) * 10) / 10) + ' miles past your first 10 free miles' : ' since the trip stays within your first 10 free miles');
    if (s.roll === 'maybe') extra += ", plus the $60 does-not-roll fee if the crew finds the parking brake will not release or a wheel or axle is missing or damaged (they will check on arrival and I will take it off if it does not apply)";
    if (gate) extra += ', plus the $50 gate or base access fee';
    if (haz) extra += ', plus the $50 hazardous-location fee';
    extra += '.';
  }
  st.step = 'rsQ';
  return 'Here is your tow quote: ' + s.quote + '. That is our listed rate.' + extra + ' Does that work for you?';
}
function aiVeh(raw) {
  const m = String(raw || '').match(/\b(red|blue|green|black|white|silver|gray|grey|gold|orange|purple|brown|maroon|tan|yellow)\b[\s,]+(.{2,60})/i);
  if (!m) return '';
  let v = m[0].replace(/(\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}/g, '').replace(/[\s,;]+$/, '').trim();
  v = v.split(/\s(?:and|&)\s/i)[0].trim();
  if (!/(ford|chev|toyota|honda|nissan|jeep|dodge|ram|gmc|hyundai|kia|subaru|volkswagen|vw|bmw|mercedes|audi|lexus|mazda|cadillac|buick|acura|tesla|car|truck|suv|van|pickup|\bcivic\b|\bcamry\b|\bcorolla\b|\bf-?150\b)/i.test(v)) return '';
  return v.slice(0, 120);
}
function aiStartIntent(st, t, name) {
  if (/\b(tow|towing)\b/.test(t) || /(flat tire|tire blew|tire is flat|blew out|jump ?start|jump it|dead battery|battery is dead|won'?t start|will not start|out of gas|no gas|out of fuel|stranded|broke down|break(ed)? down|break ?down|stalled|overheated|locked (my |the )?keys (in|out of my) car|locked out of my car|car lockout)/.test(t)) {
    st.flow = 'rs'; st.step = 'rs1';
    const s0 = st.slots || (st.slots = {});
    const mn = aiNeed(t); if (mn && !s0.need) s0.need = mn;
    const p0 = aiPhone(t); if (p0 && !s0.ph) s0.ph = p0;
    return 'Copy that' + (name ? ', ' + name : '') + '. What is the exact location or the nearest cross streets?';
  }
  if (/(locksmith|lock smith|locked out of (my|the|our) (house|home|apartment|business|shop|store|office|garage)|locked my keys in the house|re ?key|change (the )?locks|key holding|lock ?box)/.test(t)) {
    st.flow = 'lk'; st.step = 'lk1';
    return 'Understood. What is the address for the locksmith call?';
  }
  if (/(welfare check|security check|patrol|check on my (house|home|business|property|mom|dad|grandma|grandpa|neighbor|friend|relative)|vacation watch|watch (my|the) (house|home|property|business)|alarm went off|alarm response|broke into|someone (is )?at my (door|house|business|car))/.test(t)) {
    st.flow = 'sec'; st.step = 'sc1';
    return 'I can get a unit on that. What is the address or location we should check?';
  }
  if (/(where is my|where.?s my|order status|track my|eta|how long|still waiting|never came|never arrived|never showed|hasn'?t (come|arrived|showed)|not here yet|refund)/.test(t) && /(order|deliver|food|driver)/.test(t)) {
    st.flow = 'ord'; st.step = 'ord1';
    return 'I can check on that. What is the order number, or the email address you ordered with?';
  }
  if (/\b(invoice|bill me|billing|payment link|pay (online|by card|with card|my bill)|charge me|send me (an invoice|a bill|a payment link)|need to pay|want to pay online)\b/.test(t) && !/(order|food|deliver)/.test(t)) {
    st.flow = 'inv'; st.step = 'iv1';
    return 'I can put that invoice together for you right now. What is your full name, as it should appear on the invoice?';
  }
  return '';
}

function aiCrisis(t) {
  if (/(suicid|kill myself|end (my life|it all)|want to die|self.?harm|hurt myself|no reason to live|can.?t go on|hopeless|panic attack|anxiety attack|mental health|depressed|need someone to talk to|feeling (really|very) (low|down))/.test(t)) return 'I am connecting you with crisis support now. Tap the crisis bar in this chat to reach a real counselor by call or text, any hour. I am really glad you reached out, and you deserve support right now. If you are in immediate danger, please call 911. For free, confidential support 24/7, call or text 988. You can also text HOME to 741741. I can stay right here with you, or have a dispatcher check on you: tell me what would help.';
  return null;
}
function aiCommunity(t) {
  if (/(ice cream|icecream|gelato|sundae)/.test(t) && !/(deliver|order|bring me)/.test(t)) return 'Happy to help with that. Around town the favorites are Josh & John\'s downtown at 329 N Tejon St, BJ\'s Velvet Freez on N Union Blvd, Rizuto\'s on Barnes Rd and The Ice Cream Mill on E Woodmen Rd. Tell me your cross streets and I will point you to the closest one.';
  if (/(bored|nothing to do|something to do|what should i do|things to do|what is there to do|entertain)/.test(t)) return 'I can help with that. Garden of the Gods is free and always worth the trip, Cheyenne Mountain Zoo is a great half day at 4250 Cheyenne Mountain Zoo Rd, and downtown has the museums and Josh & John\'s for a walk and a cone. Tell me what you are in the mood for and where you are and I will narrow it down. And if it is food you want, Axx Express delivers 24/7.';
  if (/(recommend|any suggestion|where should i|best place|good spot|near me|around here|what.?s good)/.test(t) && !/(tow|roadside|lock|tire|battery|gas|fuel)/.test(t)) return 'Happy to be your local guide. Tell me what you are looking for (food, coffee, ice cream, something outdoors, anything) and roughly where you are, and I will point you somewhere good.';
  return null;
}
function rsNext(env, st, name, raw, t) {
  const s = st.slots;
  if (s.need === 'tow' || /\btow/.test(String(s.veh || '') + t)) { s.need = s.need || 'tow'; st.step = 'rsD'; return 'On it. Where are we towing the vehicle to? Also, is it in a gated community or on a military base? A gate or base adds a $50 access fee.'; }
  if (s.need === 'flat tire') { if (!s.spare) { st.step = 'rsS'; return 'Do you have a spare tire with the vehicle? A tire change with your spare is a flat $75.'; } return rsQuote(env, st, name); }
  if (s.need === 'fuel delivery') { if (!s.gal || !s.fuel) { st.step = 'rsG'; return 'How many gallons do you need, and what kind (85 regular, 87, 91 premium, diesel, E85)?'; } return rsQuote(env, st, name); }
  if (s.need) return rsQuote(env, st, name);
  return rsNoQuoteGeneric(env, st, name);
}
function rsQuote(env, st, name) {
  const s = st.slots; let amt = 0, label = '', extra = '';
  if (s.need === 'flat tire') { amt = 75; label = 'tire change with your spare'; }
  else if (s.need === 'jump start') { amt = 75; label = 'battery jump start'; }
  else if (s.need === 'vehicle lockout') { amt = 75; label = 'lockout assistance'; }
  else if (s.need === 'fuel delivery') {
    const g = parseFloat(s.gal); const fm = String(s.fuel).toLowerCase();
    const price = ({ '85': 16, 'regular': 16, 'unleaded': 16, '87': 17, 'midgrade': 17, 'e85': 17, 'unl88': 17, '91': 18, 'premium': 18, 'diesel': 20 })[fm] || 16;
    let total = 75 + g * price; if (g > 2) { total += 20; extra = ' That includes the $75 service call, ' + s.gal + ' gallons at $' + price + ' a gallon, and the $20 larger-order refill trip.'; } else { extra = ' That is the $75 service call plus ' + s.gal + ' gallon' + (g === 1 ? '' : 's') + ' at $' + price + ' a gallon.'; }
    amt = Math.round(total * 100) / 100; label = 'fuel delivery, ' + s.gal + ' gallon' + (g === 1 ? '' : 's') + ' of ' + s.fuel;
  } else return rsNoQuoteGeneric(env, st, name);
  if (/(highway|freeway|interstate|middle lane|median)/.test(String(s.loc || ''))) { amt += 50; extra += ' Your location on a busy highway adds the $50 hazardous-location fee.'; }
  s.quote = '$' + (amt % 1 ? amt.toFixed(2) : amt) + ' ' + label;
  st.step = 'rsQ';
  return 'Here is your quote: ' + s.quote + '. That is our listed rate.' + extra + ' Does that work for you?';
}
function rsNoQuoteDecline(env, st, name) {
  const s = st.slots; const qn = s.quote ? 'Quote: offered ' + s.quote + ', not accepted' : 'Quote: not accepted';
  return aiCreateCall(env, st, { cid: st.cid, type: 'roadside', prio: '3', addr: s.loc || '', notes: ('Vehicle/need: ' + (s.veh || 'see chat') + ' | Callback: ' + (s.ph || 'via web chat') + ' | ' + qn + ' | via website chat').slice(0, 600), cf: name, cp: s.ph || '' }).then(function (id) {
    st.flow = ''; st.step = ''; st.callId = id;
    return 'Understood, no problem. I have everything a dispatcher needs and they will reach out shortly' + (s.ph ? ' at ' + s.ph : ' here') + ' to talk through the quote. Nothing rolls until you approve a price.' + (id ? ' Your call for service number is ' + id + '.' : '');
  });
}
function rsNoQuoteGeneric(env, st, name) {
  const s = st.slots;
  return aiCreateCall(env, st, { cid: st.cid, type: 'roadside', prio: '3', addr: s.loc || '', notes: ('Vehicle/need: ' + (s.veh || (s.need || 'see chat')) + ' | Callback: ' + (s.ph || 'via web chat') + ' | Quote: pending with dispatcher | via website chat').slice(0, 600), cf: name, cp: s.ph || '' }).then(function (id) {
    st.flow = ''; st.step = ''; st.callId = id;
    return 'Thanks. That need is priced case by case, so I have logged everything and a dispatcher will reach out shortly' + (s.ph ? ' at ' + s.ph : ' here') + ' with your quote. Nothing rolls until you approve it.' + (id ? ' Your call for service number is ' + id + '.' : '');
  });
}
function rsNoQuoteTire(env, st, name) {
  const s = st.slots;
  return aiCreateCall(env, st, { cid: st.cid, type: 'roadside', prio: '3', addr: s.loc || '', notes: ('Vehicle/need: tire change, no spare available, tow or repair needed | Vehicle: ' + (s.veh || 'see chat') + ' | Callback: ' + (s.ph || 'via web chat') + ' | Quote: pending with dispatcher | via website chat').slice(0, 600), cf: name, cp: s.ph || '' }).then(function (id) {
    st.flow = ''; st.step = ''; st.callId = id;
    return 'Thanks for letting me know. Without a spare this becomes a tow or a roadside repair, and pricing depends on the situation. A dispatcher will reach out shortly' + (s.ph ? ' at ' + s.ph : ' here') + ' with your quote. Nothing rolls until you approve it.' + (id ? ' Your call for service number is ' + id + '.' : '');
  });
}
function rsTowHandoff(env, st, name) {
  const s = st.slots;
  return aiCreateCall(env, st, { cid: st.cid, type: 'towing', prio: '3', addr: s.loc || '', notes: ('Vehicle/need: tow | Vehicle: ' + (s.veh || 'see chat') + (s.towto ? ' | Tow destination: ' + s.towto : '') + (s.gate ? ' | Gate/base access: yes' : '') + ' | Callback: ' + (s.ph || 'via web chat') + ' | Quote: pending with dispatcher | via website chat').slice(0, 600), cf: name, cp: s.ph || '' }).then(function (id) {
    st.flow = ''; st.step = ''; st.callId = id;
    return 'You are all set' + (name ? ', ' + name : '') + (id ? ', and your call for service number is ' + id + '.' : '.') + ' Towing is $150 base plus per-mile charges after the first 10 unloaded miles, and it varies by vehicle size, so a dispatcher will reach out shortly' + (s.ph ? ' at ' + s.ph : ' here') + ' with your exact quote for the tow to ' + s.towto + '. Nothing rolls until you approve that quote.';
  });
}
function aiAssist(t) {
  if (/(food (bank|pantry|stamps)|snap benefits|need food|no food|feed my|nothing to eat|hungry and|free groceries|groceries.{0,40}(help|free|afford|stamp)|can'?t afford (food|groceries)|food for my)/.test(t)) return { need: 'food', msg: 'Here is who can help with food right now: dial 2-1-1 and Pikes Peak United Way will connect you to the closest food programs. Care and Share Food Bank runs food distribution, (719) 528-1247. The Marian House serves hot meals at 14 W Bijou St, (719) 475-7314. Want me to log this so a dispatcher can follow up and help connect you?' };
  if (/(shelter|homeless|place to stay|sleep tonight|sleeping (in my car|outside|rough))/.test(t)) return { need: 'shelter', msg: 'Here is who can help with shelter right now: Springs Rescue Mission at 5 W Las Vegas St takes people in 24 hours a day, (719) 632-1822. The Salvation Army Colorado Springs also helps with housing, (719) 636-3891. Dialing 2-1-1 reaches everything else open right now. Want me to log this so a dispatcher can follow up and help connect you?' };
  if (/(clothes|clothing|winter coat|warm jacket|coat for)/.test(t)) return { need: 'clothing', msg: 'Here is who can help with clothing right now: The Salvation Army Family Hope Center helps with clothing vouchers, (719) 578-9190. Springs Rescue Mission gives out clothing and meals at 5 W Las Vegas St, (719) 632-1822. Dialing 2-1-1 reaches everything else open right now. Want me to log this so a dispatcher can follow up and help connect you?' };
  if (/((rent|utilit|electric bill|gas bill|water bill|power bill|evict|shut ?off).{0,40}(help|assist|afford|behind|pay)|(help|assist|afford|behind|can.?t pay).{0,40}(rent|utilit|bill))/.test(t)) return { need: 'rent/utilities', msg: 'Here is who can help with rent and utilities right now: The Salvation Army Family Hope Center assists with rent and utility bills, (719) 578-9190. El Paso County Human Services runs the assistance programs, (719) 636-0000. Dialing 2-1-1 reaches the countywide help line. Want me to log this so a dispatcher can follow up and help connect you?' };
  if (/(assistance|financial help|benefits|medicaid|welfare|public aid|help paying)/.test(t)) return { need: 'public assistance', msg: 'Here is where to start for assistance right now: dial 2-1-1 and Pikes Peak United Way will connect you to local programs for food, housing, bills and benefits. El Paso County Human Services runs the main assistance programs, (719) 636-0000. The Salvation Army Family Hope Center helps with emergency needs, (719) 578-9190. Want me to log this so a dispatcher can follow up and help connect you?' };
  return null;
}
async function aiFinishAssist(env, st, name) {
  const s = st.slots;
  const id = await aiCreateCall(env, st, { cid: st.cid, type: 'service', prio: '3', addr: s.loc || '', notes: ('Public assistance referral: ' + (s.need || 'see chat') + ' | Callback: ' + (s.ph || 'via web chat') + ' | via website chat').slice(0, 600), cf: name, cp: s.ph || '' });
  st.flow = ''; st.step = ''; st.callId = id;
  return 'You are all set' + (name ? ', ' + name : '') + '. I logged the request' + (id ? ' and your call for service number is ' + id + '.' : '.') + ' A dispatcher will follow up' + (s.ph ? ' at ' + s.ph : ' here') + ' to help connect you.';
}
async function aiHandle(env, st, msg) {
  const raw = String(msg.text || '');
  const t = raw.toLowerCase();
  const name = (msg.name && msg.name !== 'Website visitor') ? String(msg.name).trim().split(' ')[0] : '';
  if (!st.intro) {
    st.intro = 1; const qI = aiStartIntent(st, t, name); const pre = 'Thank you for contacting the AxxPOC dispatch center, my name is ' + st.n.split(' ')[0] + '. ';
    if (!qI) { const K0 = aiCrisis(t); if (K0) return pre + K0; const A0 = aiAssist(t); if (A0) { st.flow = 'assist'; st.step = 'as1'; st.slots.need = A0.need; return pre + A0.msg; } const C0 = aiCommunity(t); if (C0) return pre + C0; }
    return 'Thank you for contacting the AxxPOC dispatch center, my name is ' + st.n.split(' ')[0] + (qI ? '.' : ', how can I help you today?') + (qI ? ' ' + qI : ''); }
  if (st.flow) return await aiFlow(env, st, raw, t, name);
  if (st.invOffer) {
    st.invOffer = 0;
    if (/\b(yes|yeah|yep|yup|sure|ok|okay|please|go ahead|sounds good|that works|do it|set it up|put it together|fine)\b/.test(t)) { st.flow = 'inv'; st.step = 'iv1'; return 'Let us get that sorted. What is your full name, as it should appear on the invoice?'; }
    if (/\b(no|nope|not now|no thanks|not right now|later)\b/.test(t)) return 'No problem at all. Dispatch is here around the clock if you change your mind.';
  }
  const q0 = aiStartIntent(st, t, name); if (q0) return q0;
  if (/(911|life.?threat|shoot|shooting|gun|weapon|stab|bleed|overdose|heart attack|not breathing|unconscious|house.?fire|building.?fire|fire alarm|intruder|breaking in|robbery)/.test(t)) return 'If anyone is in immediate danger, hang up and dial 911 right now. If it is not an emergency, tell me exactly what is happening and where, and I will get it moving immediately.';
  if (/(human|real person|actual person|talk to (someone|a person)|speak to (someone|a person)|speak with (someone|a person)|manager|supervisor|complain|complaint)/.test(t)) { st.hold = 1; return 'Absolutely. I am flagging a dispatcher into this conversation now. If it is urgent in the meantime, dispatch is direct at (719) 425-5297.'; }
  const K0 = aiCrisis(t); if (K0) return K0;
  const AS = aiAssist(t);
  if (AS && !st.flow) { st.flow = 'assist'; st.step = 'as1'; st.slots.need = AS.need; return AS.msg; }
  const C0 = aiCommunity(t); if (C0 && !st.flow) return C0;
  if (/(deliver|delivery|order|food|groceries|express|restaurant|hungry|dinner|lunch)/.test(t)) {
    return 'Delivery runs 24/7 across Colorado Springs. You can order at https://express.axxpoc.com and delivery is $9.99 plus $2 per mile, up to 15 miles. If you already have an order going, give me the order number or the email you ordered with and I will check it.';
  }
  if (/(how much|price|pricing|cost|rate|rates|fee|fees|charge)/.test(t)) {
    return 'Roadside and towing rates are listed at https://axxpoc.com/roadside.html. Tell me exactly what you need and I can give you the specifics for your situation.';
  }
  if (/(service area|do you cover|which areas|what areas|counties|where do you (operate|serve|deliver)|do you go to)/.test(t)) {
    return 'We cover Colorado Springs and the surrounding Front Range: El Paso, Teller, Elbert, Douglas, Pueblo and Fremont counties. If you are outside the service area, call dispatch at (719) 425-5297 and we will see what we can work out.';
  }
  if (/(hours|open|when are you|24\/7|what time do)/.test(t)) {
    return 'Dispatch is staffed 24 hours a day, every day of the year, and Axx Express delivery runs around the clock as well.';
  }
  if (/(weather|alert|warning|advisory|wind|snow|red flag|road condition|closure|closed road)/.test(t)) {
    return 'The live warnings and advisories are on our alerts page at https://axxpoc.com/alerts.html. If something is happening where you are right now, tell me and I will get a call started.';
  }
  if (/^(hi|hey|hello|yo|good (morning|afternoon|evening))\b/.test(t) && raw.length < 40) {
    return 'Hello' + (name ? ', ' + name : '') + '. What can we help you with?';
  }
  if (/(thank|thanks|thx|appreciate)/.test(t) && raw.length < 60) {
    return 'You are welcome. Anything else we can help with?';
  }
  return 'I can help with that. Tell me a bit more about what you need and I will get it moving. If it is easier, dispatch is direct at (719) 425-5297.';
}

async function donateApi(request, env, url) {
  const mo = request.headers.get('origin') || '';
  if (!env.STRIPE_SECRET_KEY) return chatJson({ error: 'Payments are not set up yet' }, 503, mo);
  if (url.pathname === '/api/donate/session' && request.method === 'POST') {
    const b = await request.json().catch(function () { return {}; });
    const amt = Math.round(Number(b.amount) * 100);
    if (!isFinite(amt) || amt < 100) return chatJson({ error: 'Choose a donation of $1 or more.' }, 400, mo);
    if (amt > 1000000) return chatJson({ error: 'For gifts over $10,000, please call dispatch.' }, 400, mo);
    const monthly = !!b.monthly;
    const form = new URLSearchParams();
    form.set('mode', monthly ? 'subscription' : 'payment');
    form.set('line_items[0][quantity]', '1');
    form.set('line_items[0][price_data][currency]', 'usd');
    form.set('line_items[0][price_data][unit_amount]', String(amt));
    if (monthly) form.set('line_items[0][price_data][recurring][interval]', 'month');
    form.set('line_items[0][price_data][product_data][name]', monthly ? 'AxxPOC monthly donation' : 'Donation to Axx Public Operations Center');
    form.set('success_url', 'https://axxpoc.com/donate.html?thanks=1&session_id={CHECKOUT_SESSION_ID}');
    form.set('cancel_url', 'https://axxpoc.com/donate.html?canceled=1');
    const sr = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
    const sj = await sr.json();
    if (!sr.ok) return chatJson({ error: sj.error && sj.error.message ? sj.error.message : 'stripe error' }, 502, mo);
    return chatJson({ ok: true, url: sj.url }, 200, mo);
  }
  return chatJson({ error: 'not found' }, 404, mo);
}

/* ===== AxxPOC Newsroom engagement: reactions, views, comments ===== */
const ENG_SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/;
const ENG_BAD_RE = /\b(fuck|shit|bitch|cunt|nigger|nigga|faggot|rape|molest|penis|vagina|dildo|asshole|whore|slut|kill yourself|kys)\b/i;
function engSKey(slug){ return 'eng:s:' + slug; }
function engCKey(slug){ return 'eng:c:' + slug; }
async function engageApi(request, env, url) {
  const path = url.pathname.slice('/api/engage/'.length);
  if (path === 'stats' && request.method === 'GET') {
    const list = (url.searchParams.get('slugs') || url.searchParams.get('slug') || '').split(',').map(s => s.trim()).filter(s => ENG_SLUG.test(s)).slice(0, 60);
    const stats = {};
    await Promise.all(list.map(async (s) => {
      let st = null; try { st = JSON.parse(await env.ACCOUNTS.get(engSKey(s)) || 'null'); } catch (e) {}
      let nc = 0; try { const c = JSON.parse(await env.ACCOUNTS.get(engCKey(s)) || '[]'); nc = Array.isArray(c) ? c.length : 0; } catch (e) {}
      stats[s] = { l: (st && st.l) || 0, d: (st && st.d) || 0, v: (st && st.v) || 0, nc: nc };
    }));
    return json({ ok: true, stats: stats });
  }
  if (path === 'view' && request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const s = String(b.slug || '');
    if (!ENG_SLUG.test(s)) return json({ ok: false, error: 'bad slug' }, 400);
    let st = null; try { st = JSON.parse(await env.ACCOUNTS.get(engSKey(s)) || 'null'); } catch (e) {}
    st = st || { l: 0, d: 0, v: 0 };
    st.v = (st.v || 0) + 1;
    try { await env.ACCOUNTS.put(engSKey(s), JSON.stringify(st)); } catch (e) {}
    return json({ ok: true, stats: { l: st.l, d: st.d, v: st.v } });
  }
  if (path === 'react' && request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const s = String(b.slug || '');
    if (!ENG_SLUG.test(s)) return json({ ok: false, error: 'bad slug' }, 400);
    const r = (b.r === 'like' || b.r === 'dislike') ? b.r : '';
    const pv = (b.prev === 'like' || b.prev === 'dislike') ? b.prev : '';
    if (!r && !pv) return json({ ok: false, error: 'bad reaction' }, 400);
    let st = null; try { st = JSON.parse(await env.ACCOUNTS.get(engSKey(s)) || 'null'); } catch (e) {}
    st = st || { l: 0, d: 0, v: 0 };
    if (r === 'like') st.l = (st.l || 0) + 1;
    if (r === 'dislike') st.d = (st.d || 0) + 1;
    if (pv === 'like') st.l = Math.max(0, (st.l || 0) - 1);
    if (pv === 'dislike') st.d = Math.max(0, (st.d || 0) - 1);
    try { await env.ACCOUNTS.put(engSKey(s), JSON.stringify(st)); } catch (e) {}
    return json({ ok: true, stats: { l: st.l, d: st.d, v: st.v } });
  }
  if (path === 'comments' && request.method === 'GET') {
    const s = String(url.searchParams.get('slug') || '');
    if (!ENG_SLUG.test(s)) return json({ ok: false, error: 'bad slug' }, 400);
    let cs = []; try { cs = JSON.parse(await env.ACCOUNTS.get(engCKey(s)) || '[]'); } catch (e) {}
    if (!Array.isArray(cs)) cs = [];
    return json({ ok: true, cs: cs.slice(0, 100) });
  }
  if (path === 'comment' && request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const s = String(b.slug || '');
    if (!ENG_SLUG.test(s)) return json({ ok: false, error: 'bad slug' }, 400);
    const name = String(b.name || '').replace(/[\r\n\t]+/g, ' ').slice(0, 40).trim() || 'Anonymous';
    const text = String(b.text || '').replace(/[\r\n\t]+/g, ' ').slice(0, 500).trim();
    if (text.length < 2) return json({ ok: false, error: 'Write a little more before posting.' }, 400);
    const low = (text + ' ' + name).toLowerCase();
    if (/https?:|www\.|[a-z0-9-]+\.(com|net|org|info|xyz|ru|link|me|io)(\/|$|\s)/.test(low)) return json({ ok: false, error: 'Links are not allowed in comments.' }, 400);
    if (ENG_BAD_RE.test(low)) return json({ ok: false, error: 'That comment was not allowed.' }, 400);
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    let ih = 0; for (let i = 0; i < ip.length; i++) ih = (ih * 31 + ip.charCodeAt(i)) >>> 0;
    const rl = 'eng:rl:' + ih;
    let busy = false; try { busy = !!(await env.ACCOUNTS.get(rl)); } catch (e) {}
    if (busy) return json({ ok: false, error: 'One moment: you just posted. Try again in a minute.' }, 429);
    try { await env.ACCOUNTS.put(rl, '1', { expirationTtl: 60 }); } catch (e) {}
    let cs = []; try { cs = JSON.parse(await env.ACCOUNTS.get(engCKey(s)) || '[]'); } catch (e) {}
    if (!Array.isArray(cs)) cs = [];
    cs.unshift({ n: name, t: text, ts: new Date().toISOString() });
    cs = cs.slice(0, 200);
    try { await env.ACCOUNTS.put(engCKey(s), JSON.stringify(cs)); } catch (e) {}
    return json({ ok: true, cs: cs.slice(0, 100) });
  }
  return json({ ok: false, error: 'not found' }, 404);
}
