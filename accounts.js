/* Axx Express accounts v1: email sign in / sign up, saved addresses, order history + reorder */
(function(){
'use strict';
var PAY_API='https://axx-express-pay.jacobuslucasbrandt.workers.dev';
var LS=window.localStorage;
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function money(n){n=Number(n)||0;return '$'+n.toFixed(2);}
var AXA={tok:null,me:null,view:'signin'};
try{AXA.tok=LS.getItem('axxtok')||null;AXA.me=JSON.parse(LS.getItem('axxme')||'null');}catch(e){}
function save(){try{if(AXA.tok)LS.setItem('axxtok',AXA.tok);else LS.removeItem('axxtok');if(AXA.me)LS.setItem('axxme',JSON.stringify(AXA.me));else LS.removeItem('axxme');}catch(e){}}
function fire(){try{document.dispatchEvent(new CustomEvent('axx:auth'));}catch(e){}}
function api(path,body){
  body=body||{};if(AXA.tok)body.token=AXA.tok;
  return fetch(PAY_API+path,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(body)})
    .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j};},function(){return{ok:r.ok,j:{}};});});
}
function refresh(){
  if(!AXA.tok)return Promise.resolve();
  return api('/api/me').then(function(res){
    if(res.ok&&res.j&&res.j.ok){AXA.me=res.j;save();fire();}
    else if(res.j&&res.j.error==='not signed in'){AXA.tok=null;AXA.me=null;save();fire();}
    else{fire();}
  }).catch(function(){});
}
AXA.api=api;AXA.refresh=refresh;AXA.save=save;AXA.fire=fire;window.AXA=AXA;
AXA.isFav=function(id){var f=(AXA.me&&AXA.me.favs)||[];for(var i=0;i<f.length;i++){if(f[i]&&f[i].id===id)return true;}return false;};
AXA.setFav=function(id,on,name){if(!AXA.tok)return Promise.resolve(false);return api('/api/fav',{id:id,on:on!==false,name:name||''}).then(function(res){if(res.ok&&res.j&&res.j.ok){AXA.me=AXA.me||{};AXA.me.favs=res.j.favs;save();fire();return true;}return false;});};

/* styles */
var css='@media(max-width:640px){.axx-acctbtn{padding:8px 12px!important}}'
+'.axx-acctbtn{background:#181b17;border:1px solid #3a4a1f;color:#a3e635;border-radius:20px;padding:8px 16px;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}'
+'.axx-ov{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:1000}'
+'.axx-sheet{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:min(520px,100%);max-height:86vh;overflow-y:auto;background:#141712;color:#e7eae3;border-radius:18px 18px 0 0;padding:18px 18px 26px;z-index:1001;font-family:inherit;box-shadow:0 -8px 40px rgba(0,0,0,.6)}'
+'.axx-h{font-size:18px;font-weight:700;margin:0 0 4px}.axx-sub{color:#9aa39a;font-size:13px;margin:0 0 14px}'
+'.axx-x{position:absolute;top:12px;right:14px;background:none;border:0;color:#9aa39a;font-size:20px;cursor:pointer}'
+'.axx-tabs{display:flex;gap:8px;margin:0 0 12px}.axx-tabs button{flex:1;background:#1d211b;border:1px solid #333b2b;color:#cfd6cb;border-radius:10px;padding:9px;font-size:13px;font-weight:600;cursor:pointer}.axx-tabs button.on{background:#a3e635;color:#141712;border-color:#a3e635}'
+'.axx-f{margin:0 0 10px}.axx-f label{display:block;font-size:12px;color:#9aa39a;margin:0 0 4px;font-weight:600}'
+'.axx-f input{width:100%;box-sizing:border-box;background:#1d211b;border:1px solid #333b2b;color:#e7eae3;border-radius:10px;padding:10px 12px;font-size:15px}'
+'.axx-go{width:100%;background:#a3e635;color:#141712;border:0;border-radius:12px;padding:12px;font-size:15px;font-weight:700;cursor:pointer;margin:6px 0 8px}'
+'.axx-ghost{width:100%;background:none;border:1px solid #333b2b;color:#cfd6cb;border-radius:12px;padding:11px;font-size:14px;cursor:pointer;margin:0 0 6px}'
+'.axx-err{color:#ff8a80;font-size:13px;min-height:18px;margin:0 0 6px}'
+'.axx-sec{border-top:1px solid #2a2f27;margin:14px 0 0;padding-top:12px}'
+'.axx-sec h4{margin:0 0 8px;font-size:13px;letter-spacing:.4px;color:#9aa39a;text-transform:uppercase}'
+'.axx-ad{background:#1d211b;border:1px solid #333b2b;border-radius:12px;padding:10px 12px;margin:0 0 8px;font-size:14px;display:flex;justify-content:space-between;gap:10px;align-items:flex-start}'
+'.axx-ad .del{background:none;border:0;color:#ff8a80;font-size:13px;cursor:pointer;padding:2px 4px}'
+'.axx-or{background:#1d211b;border:1px solid #333b2b;border-radius:12px;padding:10px 12px;margin:0 0 8px;font-size:13px}'
+'.axx-or .rt{background:#a3e635;color:#141712;border:0;border-radius:10px;padding:7px 14px;font-size:13px;font-weight:700;cursor:pointer;margin-top:6px}'
+'.axx-out{color:#9aa39a;background:none;border:0;font-size:13px;cursor:pointer;margin-top:10px;text-decoration:underline}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* button */
function drawBtn(){
  var bar=document.querySelector('.bar');
  if(!bar)return;
  var old=document.getElementById('axx-acctbtn');if(old)old.remove();
  var b=document.createElement('button');
  b.id='axx-acctbtn';b.className='axx-acctbtn';
  b.textContent=AXA.me&&AXA.me.email?('Account'):'Sign in';
  b.onclick=function(){if(AXA.me&&AXA.me.email){location.href='/account.html';}else{openModal();}};
  var btns=bar.querySelector('.bbtns');
  if(btns)btns.appendChild(b);else bar.appendChild(b);
}
AXA.drawBtn=drawBtn;

/* modal */
function close(){} 
var ov=null,sh=null;
function closeModal(){if(ov)ov.remove();if(sh)sh.remove();ov=null;sh=null;}
AXA.closeModal=closeModal;
function openModal(msg){build('signin',msg);}
AXA.openModal=openModal;
function build(view,msg){
  closeModal();
  ov=document.createElement('div');ov.className='axx-ov';ov.onclick=closeModal;document.body.appendChild(ov);
  sh=document.createElement('div');sh.className='axx-sheet';
  var h='<button class="axx-x" data-c="1">\u00d7</button>';
  if(!AXA.me){
    h+='<h3 class="axx-h">'+(view==='signup'?'Create your account':'Welcome back')+'</h3>';
    h+='<p class="axx-sub">'+(msg?esc(msg):'Save your addresses, keep favorites and reorder in one tap.')+'</p>';
    h+='<div class="axx-tabs"><button data-v="signin" class="'+(view==='signin'?'on':'')+'">Sign in</button><button data-v="signup" class="'+(view==='signup'?'on':'')+'">Create account</button></div>';
    h+='<div class="axx-f"><label>Email</label><input id="axx-em" type="email" autocomplete="email" placeholder="you@example.com"></div>';
    h+='<div class="axx-f"><label>Password</label><input id="axx-pw" type="password" autocomplete="current-password" placeholder="'+(view==='signup'?'At least 6 characters':'Your password')+'"></div>';
    if(view==='signup'){
      h+='<div class="axx-f"><label>Name (optional)</label><input id="axx-nm" autocomplete="name" placeholder="Your name"></div>';
      h+='<div class="axx-f"><label>Phone (optional)</label><input id="axx-ph" type="tel" autocomplete="tel" placeholder="(719) 555-0123"></div>';
      h+='<div class="axx-f"><label>Username (optional)</label><input id="axx-un" autocomplete="off" maxlength="20" placeholder="Shows on your map reports"></div><div class="axx-sub" id="axx-unstat" style="margin:-4px 0 0"></div>';
    }
    h+='<div class="axx-err" id="axx-err">'+(msg?esc(msg):'')+'</div>';
    h+='<button class="axx-go" id="axx-go">'+(view==='signup'?'Create account':'Sign in')+'</button>';
  } else {
    h+='<h3 class="axx-h">'+(AXA.me.name?esc(AXA.me.name):'Your account')+'</h3>';
    h+='<p class="axx-sub">'+esc(AXA.me.email)+'</p>';
    h+='<div class="axx-sec"><h4>Saved addresses</h4><div id="axx-ads">';
    var ads=AXA.me.addresses||[];
    if(!ads.length)h+='<div class="axx-sub">No saved addresses yet. Add one below or save one at checkout.</div>';
    for(var i=0;i<ads.length;i++){var a=ads[i];
      h+='<div class="axx-ad"><div>'+(a.label?'<b>'+esc(a.label)+'</b> \u00b7 ':'')+esc(a.street)+(a.apt?', '+esc(a.apt):'')+'<br>'+esc(a.city)+', CO '+esc(a.zip)+'</div><button class="del" data-del="'+esc(a.id)+'">Delete</button></div>';}
    h+='</div><button class="axx-ghost" id="axx-adda">Add an address</button></div>';
    h+='<div class="axx-sec"><h4>Order history</h4><div id="axx-ors">';
    var ors=(AXA.me.orders||[]).slice().reverse();
    if(!ors.length)h+='<div class="axx-sub">Orders you place while signed in show up here with one-tap reorder.</div>';
    for(var k=0;k<ors.length&&k<10;k++){var o=ors[k];
      var n=0;for(var q=0;q<(o.items||[]).length;q++)n+=o.items[q].qty;
      h+='<div class="axx-or"><b>'+esc(o.restaurant)+'</b>'+(o.street?' \u00b7 '+esc(o.street):'')+'<br>'+esc(o.date)+' \u00b7 '+n+(n===1?' item':' items')+(o.total?' \u00b7 '+money(o.total):'')+'<br><button class="rt" data-reorder="'+esc(o.id)+'">Reorder</button></div>';}
    h+='</div></div>';
    h+='<button class="axx-out" id="axx-out">Sign out</button>';
  }
  sh.innerHTML=h;document.body.appendChild(sh);
  sh.querySelector('[data-c]').onclick=closeModal;
  var tab1=sh.querySelector('[data-v="signin"]'),tab2=sh.querySelector('[data-v="signup"]');
  if(tab1)tab1.onclick=function(){build('signin');};
  if(tab2)tab2.onclick=function(){build('signup');};
  var go=sh.querySelector('#axx-go');
  if(go)go.onclick=function(){
    var em=sh.querySelector('#axx-em').value.trim(),pw=sh.querySelector('#axx-pw').value;
    if(!em||!pw){err('Enter your email and password');return;}
    go.disabled=true;go.textContent='One moment\u2026';
    var call=view==='signup'?'/api/signup':'/api/login';
    var body={email:em,password:pw};
    if(view==='signup'){body.name=(sh.querySelector('#axx-nm')||{}).value||'';body.phone=(sh.querySelector('#axx-ph')||{}).value||'';var unEl=sh.querySelector('#axx-un');if(unEl&&unEl.value.trim())body.username=unEl.value.trim();}
    api(call,body).then(function(res){
      if(res.ok&&res.j&&res.j.ok){AXA.tok=res.j.token;AXA.me=res.j;save();build('acct');fire();}
      else{go.disabled=false;go.textContent=view==='signup'?'Create account':'Sign in';err((res.j&&res.j.error)||'Something went wrong. Try again.');}
    }).catch(function(){go.disabled=false;go.textContent=view==='signup'?'Create account':'Sign in';err('Connection problem. Try again.');});
  };
  var unEl=sh.querySelector('#axx-un');
  if(unEl){var ubt=null;unEl.addEventListener('input',function(){clearTimeout(ubt);var v=unEl.value.trim(),st=sh.querySelector('#axx-unstat');if(!v){st.textContent='';return;}ubt=setTimeout(function(){api('/api/uncheck',{un:v}).then(function(res){if(!(res.ok&&res.j))return;if(res.j.ok&&res.j.available){st.textContent='@'+v+' is available';st.style.color='#b6ff2e';}else{st.textContent=(res.j&&res.j.reason)?res.j.reason:('@'+v+' is taken');st.style.color='#ff8a8a';}});},450);});}
  var ad=sh.querySelector('#axx-adda');
  if(ad)ad.onclick=function(){addrForm();};
  var outs=sh.querySelector('#axx-out');
  if(outs)outs.onclick=function(){api('/api/signout').finally(function(){AXA.tok=null;AXA.me=null;save();closeModal();fire();});};
  var dels=sh.querySelectorAll('[data-del]');
  for(var d=0;d<dels.length;d++)(function(btn){btn.onclick=function(){api('/api/addr-del',{id:btn.getAttribute('data-del')}).then(function(res){if(res.ok&&res.j&&res.j.ok){AXA.me.addresses=res.j.addresses;save();build('acct');fire();}});};})(dels[d]);
  var ros=sh.querySelectorAll('[data-reorder]');
  for(var r=0;r<ros.length;r++)(function(btn){btn.onclick=function(){
    var id=btn.getAttribute('data-reorder');
    var found=null;var ors2=(AXA.me.orders||[]).slice().reverse();
    for(var z=0;z<ors2.length;z++)if(ors2[z].id===id)found=ors2[z];
    if(!found)return;
    try{sessionStorage.setItem('axxreorder',JSON.stringify(found));}catch(e){}
    closeModal();
    var url=found.url||('/co/'+found.city+'/'+found.brand+'/'+found.slug);
    if(typeof LOC!=='undefined'&&LOC&&LOC.brand===found.brand&&LOC.slug===found.slug){document.dispatchEvent(new CustomEvent('axx:reorder',{detail:found}));}
    else location.href=url;
  };})(ros[r]);
}
function err(m){var e=document.getElementById('axx-err');if(e)e.textContent=m;}
function addrForm(){
  var box=sh.querySelector('#axx-ads');
  box.innerHTML='<div class="axx-f"><label>Label (Home, Work\u2026)</label><input id="axx-al" placeholder="Home"></div>'
   +'<div class="axx-f"><label>Street address</label><input id="axx-ast" placeholder="123 Example St"></div>'
   +'<div class="axx-f"><label>Apt / unit</label><input id="axx-aap" placeholder="Optional"></div>'
   +'<div class="axx-f" style="display:flex;gap:8px"><div style="flex:2"><label>City</label><input id="axx-aci" value="Colorado Springs"></div><div style="flex:1"><label>ZIP</label><input id="axx-az" inputmode="numeric" placeholder="80900"></div></div>'
   +'<div class="axx-f"><label>Delivery notes</label><input id="axx-an" placeholder="Optional"></div>'
   +'<div class="axx-err" id="axx-err2"></div>'
   +'<button class="axx-go" id="axx-asave">Save address</button>';
  var sv=document.getElementById('axx-asave');
  sv.onclick=function(){
    var a={label:document.getElementById('axx-al').value,street:document.getElementById('axx-ast').value,apt:document.getElementById('axx-aap').value,city:document.getElementById('axx-aci').value,zip:document.getElementById('axx-az').value,notes:document.getElementById('axx-an').value};
    if(!a.street||a.street.trim().length<6||!/^\d{5}$/.test(a.zip)){document.getElementById('axx-err2').textContent='Enter a street address and a 5-digit ZIP';return;}
    api('/api/addr',{a:a}).then(function(res){
      if(res.ok&&res.j&&res.j.ok){AXA.me.addresses=res.j.addresses;save();build('acct');fire();}
      else document.getElementById('axx-err2').textContent=(res.j&&res.j.error)||'Could not save. Try again.';
    });
  };
}
/* boot: draw button once DOM ready, refresh session */
function start(){drawBtn();if(AXA.tok)refresh();else drawBtn();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
document.addEventListener('axx:auth',function(){drawBtn();});
})();
