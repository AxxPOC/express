/* Axx Express: settings gear on the directory page - notifications, sound, volume, location, feedback */
(function(){
 if(window.__axxset)return;window.__axxset=1;
 var API='https://axx-express-pay.jacobuslucasbrandt.workers.dev';
 var VAPIDPUB='BNkO1ylCreE8U1m1hMJGkg80xBN_jDcmMv8T_yQpLyLaWi_KqnrXr6Fts_1gELDfVJTuMP1t-nI6E2qpzi9e8kA';
 try{fetch(API+'/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p:'/'})}).catch(function(){});}catch(e){}
 try{if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js');}catch(e){}
 var st=document.createElement('style');st.textContent='.axxs-ov{position:fixed;inset:0;background:rgba(4,6,8,.72);z-index:80;display:none;align-items:flex-end;justify-content:center}.axxs-sheet{background:#12161c;border:1px solid #232b34;border-radius:16px 16px 0 0;padding:16px;width:100%;max-width:560px;max-height:86vh;overflow:auto;color:#e7edf3}.axxs-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.axxs-head strong{font-size:17px}.axxs-sec{border-top:1px solid #232b34;padding:12px 0}.axxs-sec strong{display:block;margin-bottom:8px;font-size:14px}.axxs-sub{color:#9aa4b0;font-size:13px;line-height:1.45;margin:0 0 8px}.axxs-btn{background:#1b222b;border:1px solid #2d3742;color:#e7edf3;border-radius:10px;padding:8px 12px;font:inherit;cursor:pointer}.axxs-btn.on{background:#9ADB0A;border-color:#9ADB0A;color:#0e1116;font-weight:700}.axxs-row{display:flex;gap:8px;flex-wrap:wrap}';
 document.head.appendChild(st);
 function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
 function b64u2u8(s2){s2=String(s2).replace(/-/g,'+').replace(/_/g,'/');while(s2.length%4)s2+='=';var b=atob(s2),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
 /* --- push --- */
 function pushState(){try{if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window))return 'na';return Notification.permission;}catch(e){return 'na';}}
 function signedIn(){try{return !!(window.AXA&&AXA.tok);}catch(e){return false;}}
 function subPushCust(){return navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription().then(function(s){var sp=s?Promise.resolve(s):reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u2u8(VAPIDPUB)});return sp.then(function(sub){var j=sub.toJSON();var ks=j.keys||{};if(!(j.endpoint&&ks.p256dh&&ks.auth))throw new Error('sub');return fetch(API+'/api/push-sub',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:j.endpoint,keys:{p256dh:String(ks.p256dh),auth:String(ks.auth)}})}).then(function(r){return r.json();}).then(function(r){if(r&&r.ok)return true;throw new Error('save');});});});});}
 function pushRowHtml(){
  var st=pushState();
  if(st==='na')return '<p class="axxs-sub">Notifications aren\'t supported in this browser.</p>';
  if(!signedIn())return '<p class="axxs-sub">Sign in on your <a href="/account.html">account page</a> to turn on order alerts.</p>';
  if(st==='granted')return '<p class="axxs-sub">Order alerts are on for this device.</p><div class="axxs-row"><button class="axxs-btn" id="setpushoff">Turn off</button></div>';
  if(st==='denied')return '<p class="axxs-sub">Your browser blocked notifications for this site. Turn them on in the browser\'s site settings to get order alerts.</p>';
  return '<p class="axxs-sub">Get order updates and alerts on this device.</p><div class="axxs-row"><button class="axxs-btn on" id="setpushon">Turn on order alerts</button></div>';
 }
 function bindPushRow(){
  var on=document.getElementById('setpushon');
  if(on)on.onclick=function(){on.disabled=true;Notification.requestPermission().then(function(p){if(p!=='granted'){drawPushRow();return;}subPushCust().then(drawPushRow,drawPushRow);});};
  var off=document.getElementById('setpushoff');
  if(off)off.onclick=function(){off.disabled=true;fetch(API+'/api/push-sub',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({remove:true})}).then(function(){try{navigator.serviceWorker.ready.then(function(reg){reg.pushManager.getSubscription().then(function(s){if(s)s.unsubscribe().catch(function(){});});});}catch(e){}drawPushRow();}).catch(drawPushRow);};
 }
 function drawPushRow(){var el=document.getElementById('setpushrow');if(el){el.innerHTML=pushRowHtml();bindPushRow();}}
 /* --- sound --- */
 function sndKind(){try{return localStorage.getItem('axxsnd')||'classic';}catch(e){return 'classic';}}
 function sndVol(){try{return localStorage.getItem('axxvol')||'normal';}catch(e){return 'normal';}}
 var VOLMAP={low:0.12,normal:0.35,high:0.6,max:1};
 function toneAt(ac,t0,f,when,dur){var o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;o.connect(g);g.connect(ac.destination);var v=VOLMAP[sndVol()]||0.35;g.gain.setValueAtTime(0.0001,t0+when);g.gain.exponentialRampToValueAtTime(v,t0+when+0.03);g.gain.exponentialRampToValueAtTime(0.0001,t0+when+dur);o.start(t0+when);o.stop(t0+when+dur+0.05);}
 function ding(){try{var k=sndKind();if(k==='silent')return;var C=window.AudioContext||window.webkitAudioContext;if(!C)return;var ac=ding.ac||(ding.ac=new C());if(ac.state==='suspended')ac.resume();var t0=ac.currentTime;if(k==='chime'){toneAt(ac,t0,1318,0,0.9);toneAt(ac,t0,1760,0.12,0.8);}else if(k==='double'){toneAt(ac,t0,1000,0,0.12);toneAt(ac,t0,1000,0.22,0.12);}else{toneAt(ac,t0,880,0,0.4);toneAt(ac,t0,1175,0.18,0.4);}}catch(e){}}
 var unlockSnd=function(){try{var C=window.AudioContext||window.webkitAudioContext;if(C){var ac=ding.ac||(ding.ac=new C());if(ac.state==='suspended')ac.resume();}}catch(e){}document.removeEventListener('touchstart',unlockSnd);document.removeEventListener('click',unlockSnd);};
 try{document.addEventListener('touchstart',unlockSnd,{passive:true});document.addEventListener('click',unlockSnd);}catch(e){}
 function pickSnd(k){try{localStorage.setItem('axxsnd',k);}catch(e){}unlockSnd();ding();drawSnd();}
 function pickVol(k){try{localStorage.setItem('axxvol',k);}catch(e){}unlockSnd();ding();drawSnd();}
 var SK=[['classic','Classic ding'],['chime','Chime'],['double','Double beep'],['silent','Silent']];
 var VK=[['low','Low'],['normal','Normal'],['high','High'],['max','Max']];
 function drawSnd(){var el=document.getElementById('setsnd');if(!el)return;var h='';
  h+='<div class="axxs-sub" style="margin-bottom:6px">Alert sound</div><div class="axxs-row">';
  for(var i=0;i<SK.length;i++){var sel=SK[i][0]===sndKind();h+='<button class="axxs-btn'+(sel?' on':'')+'" data-k="'+SK[i][0]+'">'+(sel?'\u2713 ':'')+SK[i][1]+'</button>';}
  h+='</div><div class="axxs-sub" style="margin:10px 0 6px">Volume</div><div class="axxs-row">';
  for(var j=0;j<VK.length;j++){var vsel=VK[j][0]===sndVol();h+='<button class="axxs-btn'+(vsel?' on':'')+'" data-v="'+VK[j][0]+'">'+(vsel?'\u2713 ':'')+VK[j][1]+'</button>';}
  h+='</div><div class="axxs-sub" style="margin-top:8px">Tap a sound or volume to hear a preview.</div>';
  el.innerHTML=h;
  var bs=el.querySelectorAll('[data-k]');for(var a=0;a<bs.length;a++)bs[a].addEventListener('click',function(){pickSnd(this.getAttribute('data-k'));});
  var bv=el.querySelectorAll('[data-v]');for(var b2=0;b2<bv.length;b2++)bv[b2].addEventListener('click',function(){pickVol(this.getAttribute('data-v'));});
 }
 /* --- location --- */
 function locPerm(){return (navigator.permissions&&navigator.permissions.query)?navigator.permissions.query({name:'geolocation'}).then(function(r){return r.state;},function(){return 'unknown';}):Promise.resolve('unknown');}
 function drawLoc(){var el=document.getElementById('setloc');if(!el)return;el.innerHTML='<p class="axxs-sub">Checking…</p>';
  locPerm().then(function(st){
   var h='';
   if(st==='granted')h='<p class="axxs-sub">Location is on. The directory can sort restaurants by distance.</p><div class="axxs-row"><button class="axxs-btn" id="setlocbtn">Check again</button></div>';
   else if(st==='denied')h='<p class="axxs-sub">Your browser blocked location for this site. Turn it on in the browser\'s site settings to sort by distance. You can still order without it.</p>';
   else h='<p class="axxs-sub">Letting the app use your location sorts restaurants by distance. Optional.</p><div class="axxs-row"><button class="axxs-btn on" id="setlocbtn">Allow location</button></div>';
   el.innerHTML=h;
   var btn=document.getElementById('setlocbtn');
   if(btn)btn.onclick=function(){btn.disabled=true;if(navigator.geolocation){navigator.geolocation.getCurrentPosition(function(){drawLoc();},function(){drawLoc();},{timeout:10000,maximumAge:60000});}else drawLoc();};
  });
 }
 /* --- overlay --- */
 var ov=null;
 function build(){
  ov=document.createElement('div');ov.className='axxs-ov';ov.id='setov';
  ov.innerHTML='<div class="axxs-sheet"><div class="axxs-head"><strong>Settings</strong><button class="axxs-btn" id="setdone">Done</button></div>'
   +'<div class="axxs-sec"><strong>Notifications</strong><div id="setpushrow"></div></div>'
   +'<div class="axxs-sec"><strong>Alert sound &amp; volume</strong><div id="setsnd"></div></div>'
   +'<div class="axxs-sec"><strong>Location</strong><div id="setloc"></div></div>'
   +'<div class="axxs-sec"><strong>Help us grow</strong><div class="axxs-row"><button type="button" class="axx-rqbtn">Request a restaurant</button><button type="button" class="axx-wlbtn">Join your area\'s waitlist</button></div></div>'
   +'</div>';
  document.body.appendChild(ov);
  ov.addEventListener('click',function(e){if(e.target===ov)close();});
  document.getElementById('setdone').addEventListener('click',close);
  document.getElementById('setbtn').addEventListener('click',open);
 }
 function open(){if(!ov)build();ov.style.display='flex';drawPushRow();drawSnd();drawLoc();}
 function close(){if(ov)ov.style.display='none';}
 // close the settings sheet when a request/waitlist sheet opens instead
 document.addEventListener('click',function(e){
  var t=e.target;
  if(t&&t.classList&&(t.classList.contains('axx-rqbtn')||t.classList.contains('axx-wlbtn'))&&ov&&ov.style.display==='flex'){setTimeout(close,0);}
 },false);
 function boot(){if(document.getElementById('setbtn')&&!ov)build();}
 if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else boot();
})();
