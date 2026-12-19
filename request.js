/* Axx Express: request-a-restaurant + area waitlist (no account needed). */
(function(){
 if(window.__axxreq)return;window.__axxreq=1;
 var API='https://axx-express-pay.jacobuslucasbrandt.workers.dev';
 var css=document.createElement('style');
 css.textContent='.axxbar{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:10px 16px 2px}'
 +'.axx-rqbtn,.axx-wlbtn{background:var(--panel,#151a21);border:1px solid var(--line,#232a33);color:inherit;border-radius:999px;padding:8px 15px;font-size:13px;cursor:pointer;font-family:inherit}'
 +'.axx-rqbtn:active,.axx-wlbtn:active{border-color:#9ADB0A}'
 +'.axxov{position:fixed;inset:0;background:rgba(8,10,14,.72);z-index:80;display:flex;align-items:flex-end;justify-content:center}'
 +'.axxov[hidden]{display:none}'
 +'.axxsheet{background:var(--panel,#151a21);border:1px solid var(--line,#232a33);border-bottom:0;border-radius:16px 16px 0 0;width:100%;max-width:640px;max-height:85vh;overflow:auto;padding:14px 16px 20px}'
 +'.axxhead{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}'
 +'.axxhead b{font-size:15px}'
 +'.axxbtn{background:var(--bg,#0e1116);border:1px solid var(--line,#232a33);color:inherit;border-radius:999px;padding:6px 13px;font-size:12.5px;cursor:pointer;font-family:inherit}'
 +'.axxbtn.go{background:#9ADB0A;border-color:#9ADB0A;color:#0e1116;font-weight:700}'
 +'.axxinp{width:100%;background:var(--bg,#0e1116);border:1px solid var(--line,#232a33);border-radius:9px;color:inherit;padding:10px 12px;font-size:14px;margin:0 0 10px;font-family:inherit}'
 +'.axxnote{margin:0 0 10px;color:#9aa4b0;font-size:13px}'
 +'.axxmsg{margin:10px 0 0;color:#9ADB0A;font-size:13px}'
 +'.axxmsg.err{color:#e06c5a}';
 document.head.appendChild(css);
 var ov=null,kind='restaurant',busy=false;
 function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
 function build(){
  ov=document.createElement('div');ov.className='axxov';ov.hidden=true;
  ov.innerHTML='<div class="axxsheet"><div class="axxhead"><b id="axxrt"></b><button type="button" class="axxbtn" id="axxrc">Close</button></div>'
   +'<p class="axxnote" id="axxrs"></p><div id="axxrf"></div>'
   +'<button type="button" class="axxbtn go" id="axxgo">Send request</button>'
   +'<p class="axxmsg" id="axxm" hidden></p></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click',function(e){if(e.target===ov)closeIt();});
  document.getElementById('axxrc').addEventListener('click',closeIt);
  document.getElementById('axxgo').addEventListener('click',send);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!ov.hidden)closeIt();});
 }
 function closeIt(){if(ov)ov.hidden=true;}
 function field(id,ph,val,ta){
  var v=esc(val);
  return ta?'<textarea id="'+id+'" class="axxinp" rows="3" placeholder="'+esc(ph)+'">'+v+'</textarea>'
   :'<input id="'+id+'" class="axxinp" '+(id==='axxe'?'type="email" ':'type="text" ')+'placeholder="'+esc(ph)+'" value="'+v+'">';
 }
 function openReq(k,src){
  kind=k;if(!ov)build();
  var addr='',zip='';
  if(src&&src.getAttribute){addr=src.getAttribute('data-addr')||'';zip=src.getAttribute('data-zip')||'';}
  var f=document.getElementById('axxrf'),t=document.getElementById('axxrt'),s=document.getElementById('axxrs'),m=document.getElementById('axxm');
  m.hidden=true;m.className='axxmsg';m.textContent='';
  if(kind==='restaurant'){
   t.textContent='Request a restaurant';
   s.textContent='Missing a favorite spot? Tell us which restaurant you want on Axx Express and we will look into adding it.';
   f.innerHTML=field('axxn','','','Restaurant name (required)')+field('axxe','','','Your email (required)')+field('axxnote','','','Anything else? (optional)',1);
  }else{
   t.textContent='Join the waitlist for your area';
   s.textContent='Not delivering to you yet? Leave your delivery address and email, and we will email you the day Axx Express starts serving it.';
   f.innerHTML=field('axxa',addr,'','Delivery address (required)')+field('axxe','','','Your email (required)');
  }
  ov.hidden=false;
 }
 function send(){
  if(busy)return;busy=true;
  var g=function(i){var e=document.getElementById(i);return e?String(e.value).trim():'';};
  var body={kind:kind,email:g('axxe')};
  if(kind==='restaurant'){body.name=g('axxn');body.note=g('axxnote');}
  else{body.address=g('axxa');}
  var m=document.getElementById('axxm');
  var btn=document.getElementById('axxgo');btn.textContent='Sending\u2026';
  fetch(API+'/api/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  .then(function(r){return r.json().then(function(j){return {s:r.status,j:j};},function(){return {s:r.status,j:{}};});})
  .then(function(res){
   busy=false;btn.textContent='Send request';
   if(res.s===200&&res.j&&res.j.ok){
    m.hidden=false;m.className='axxmsg';
    m.textContent=kind==='restaurant'
     ?('Thanks! Request received \u2014 we will look into adding '+body.name+'.')
     :'You are on the list. We will email you when Axx Express starts delivering to your address.';
    var n=document.getElementById('axxn'),e2=document.getElementById('axxe'),nt=document.getElementById('axxnote'),ad=document.getElementById('axxa');
    if(n)n.value='';if(e2)e2.value='';if(nt)nt.value='';if(ad)ad.value='';
   }else if(res.s===429){
    m.hidden=false;m.className='axxmsg err';m.textContent='Just sent one from this device \u2014 try again in about a minute.';
   }else{
    m.hidden=false;m.className='axxmsg err';
    m.textContent=(res.j&&res.j.error)?res.j.error:'Couldn\u2019t send just now. Try again in a minute.';
   }
  })
  .catch(function(){busy=false;btn.textContent='Send request';m.hidden=false;m.className='axxmsg err';m.textContent='Couldn\u2019t send just now. Try again in a minute.';});
 }
 document.addEventListener('click',function(e){
  var t=e.target;
  if(t&&t.classList){
   if(t.classList.contains('axx-rqbtn'))openReq('restaurant',t);
   else if(t.classList.contains('axx-wlbtn'))openReq('waitlist',t);
  }
 },true);
})();
