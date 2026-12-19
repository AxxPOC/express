/* Axx Express per-location ordering app */
(function(){
'use strict';
var $=function(s){return document.querySelector(s);};
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function money(n){return '$'+n.toFixed(2);}
function toMin(h,m,ap){var v=(h%12)*60+m;if(/pm/i.test(ap))v+=720;return v;}
function fmt(min){var h=Math.floor((min%1440)/60),m=min%60,ap=h<12?'AM':'PM';h=h%12;if(h===0)h=12;return h+':'+(m<10?'0':'')+m+' '+ap;}
function parseHours(str){
 var days={};for(var i=0;i<7;i++)days[i]=null;
 var dmap={sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
 var bare=null,over={},closeOver={},closedDays={};
 var parts=String(str).split(',');
 for(var p=0;p<parts.length;p++){
  var s=parts[p].trim();if(!s)continue;
  var dm=s.match(/^(sun|mon|tue|wed|thu|fri|sat)(?:[-\u2013]([a-z]{3}))?\s*/i);
  var list=null,rest=s;
  if(dm){var a=dmap[dm[1].toLowerCase()],b=dm[2]?dmap[dm[2].toLowerCase()]:a;list=[a];var d=a;while(d!==b){d=(d+1)%7;list.push(d);}rest=s.slice(dm[0].length);}
  if(/24\s?h|24\s*\/\s*7/i.test(rest)){if(list){for(var q=0;q<list.length;q++)over[list[q]]={o:0,c:1440};}else if(!bare)bare={o:0,c:1440};continue;}
  var m=rest.match(/^\s*(\d{1,2}):(\d{2})\s*(am|pm)\s*[-\u2013]\s*(\d{1,2}):(\d{2})\s*(am|pm)/i);
  if(m){var toMin=function(h,mi,ap){h=+h;mi=+mi;if(ap&&/p/i.test(ap)&&h!==12)h+=12;if(ap&&/a/i.test(ap)&&h===12)h=0;return h*60+mi;};var o=toMin(m[1],m[2],m[3]),c=toMin(m[4],m[5],m[6]);if(c<=o)c+=1440;if(list){for(var q2=0;q2<list.length;q2++)over[list[q2]]={o:o,c:c};}else if(!bare)bare={o:o,c:c};continue;}
  var mc=rest.match(/^\s*(\d{1,2}):(\d{2})\s*(am|pm)\s*$/i);
  if(mc){var toMin2=function(h,mi,ap){h=+h;mi=+mi;if(/p/i.test(ap)&&h!==12)h+=12;if(/a/i.test(ap)&&h===12)h=0;return h*60+mi;};var c2=toMin2(mc[1],mc[2],mc[3]);if(list){for(var q3=0;q3<list.length;q3++)closeOver[list[q3]]=c2;}else if(bare)bare.c=c2;continue;}
  if(/^closed/i.test(rest)){if(list){for(var q4=0;q4<list.length;q4++)closedDays[list[q4]]=true;}continue;}
 }
 for(var i2=0;i2<7;i2++){if(over[i2])days[i2]=over[i2];else if(bare&&!closedDays[i2]&&closeOver[i2]===undefined)days[i2]={o:bare.o,c:bare.c};}
 for(var i3=0;i3<7;i3++){if(closeOver[i3]!==undefined&&!closedDays[i3]){var src=over[i3]||bare;if(src){var c3=closeOver[i3];if(c3<=src.o)c3+=1440;days[i3]={o:src.o,c:c3};}}if(closedDays[i3])days[i3]=null;}
 return days;
}
function statusFor(hours,now){
 var days=parseHours(hours),d=now.getDay(),t=now.getHours()*60+now.getMinutes();
 for(var k=0;k<2;k++){
  var dd=(d-k+7)%7,s=days[dd];if(!s)continue;
  var start=s.o-k*1440,end=s.c-k*1440;
  if(t>=start&&t<end){if(!(s.o===0&&s.c===1440)&&end-t<=30)return{st:'closing'};return{st:'open'};}
  if(t>=start-30&&t<start)return{st:'soon',at:fmt(s.o)};
 }
 var openAt=null;
 for(var add=15;add<=1560&&!openAt;add+=15){
  var t2=t+add,dd2=(d+Math.floor(t2/1440))%7;t2=t2%1440;
  var s2=days[dd2];if(s2&&t2>=s2.o&&t2<s2.o+30)openAt=fmt(s2.o);
 }
 return{st:'closed',at:openAt};
}
function haversine(lat1,lng1,lat2,lng2){
 function rad(x){return x*Math.PI/180;}
 var R=3958.8,dLat=rad(lat2-lat1),dLng=rad(lng2-lng1);
 var a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLng/2)*Math.sin(dLng/2);
 return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}

var BASE_ZIPS=['80913','80914','80840','80950','80902'];
var BASE_RE=/fort carson|usafa|u\.s\. air force academy|air force academy|schriever|peterson s\.?f\.?b\.?|peterson space force|peterson air force base|peterson afb|space force base|butts army/i;
function isOnBase(txt,zip){zip=(zip||'').trim();if(BASE_ZIPS.indexOf(zip)>=0)return true;return BASE_RE.test(String(txt||'').toLowerCase());}
var BASE_FEE=3.99, PER_MI=1.00, PLUS_FEE=6.99, PREMIUM_FEE=9.99, SERVICE_PCT=0.10, SMALL_ORDER_FEE=5.00, SMALL_ORDER_MIN=15, MAX_MI=15, ROAD=1.25, TAX=0.082;
function baseFee(){if(LOC&&LOC.tier==='premium')return PREMIUM_FEE;if(LOC&&LOC.tier==='plus')return PLUS_FEE;return BASE_FEE;}
var HUB={lat:38.9402,lng:-104.7201};
var LEG1=0;
var ORDER_INBOX='dispatch.axxguard@gmail.com';
var ORDER_KEY='bc0a3f87-df25-4a97-9532-0fd807411ddf';
var FORMSPREE_ENDPOINT='';
var ORDER_PHONE='+1 719-425-5297';
var PAY_API='https://axx-express-pay.jacobuslucasbrandt.workers.dev';
(function(){var t=document.createElement('script');t.src='/accounts.js?v=2';t.defer=true;document.head.appendChild(t);})();

var LOC=null, MENU=null, CART=[], tab=0, modal=null, geo=null, geoBusy=false, geoErr=null, geoSeq=0;
var LS=function(){try{return window.localStorage;}catch(e){return {getItem:function(){return null;},setItem:function(){},removeItem:function(){}};}};

function cartKey(){return 'axxcart:'+LOC.slug;}
function loadCart(){var raw=LS().getItem(cartKey());try{CART=raw?JSON.parse(raw):[];}catch(e){CART=[];}if(!CART.length)CART=[];}
function saveCart(){try{LS().setItem(cartKey(),JSON.stringify(CART));}catch(e){}}
function cartCount(){var n=0;for(var i=0;i<CART.length;i++)n+=CART[i].qty;return n;}
function cartSub(){var s=0;for(var i=0;i<CART.length;i++)s+=CART[i].qty*CART[i].unit;return Math.round(s*100)/100;}

function distanceAndFee(addr){
 if(!addr||addr.trim().length<8)return{need:true};
 if(geo&&geo.addr===addr.trim()){
  if(geo.err)return{err:geo.err};
  var cust=geo.miles;
  if(cust>MAX_MI)return{out:cust};
  var base=baseFee();
  var fee=Math.round((base+PER_MI*cust)*100)/100;
  return{miles:cust,cust:cust,fee:fee,base:base};
 }
 return{pending:true};
}
function geocode(addr,key){
 var a=addr.trim(),k=(key!=null?key:a);var sq=++geoSeq;geoBusy=true;geoErr=null;renderFee();
 var url='https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=0&countrycodes=us&q='+encodeURIComponent(a);
 var go=function(tries){
  var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
  var to=ctl?setTimeout(function(){ctl.abort();},12000):null;
  fetch(url,ctl?{signal:ctl.signal}:{}).then(function(r){return r.json();}).then(function(js){
   if(sq!==geoSeq)return;
   if(to){clearTimeout(to);to=null;}
   geoBusy=false;
   if(!js||!js.length){geo={addr:k,err:true};}
   else{
    var lat=parseFloat(js[0].lat),lng=parseFloat(js[0].lon);
    var dLat2=(LOC.lat!=null?LOC.lat:HUB.lat),dLng2=(LOC.lng!=null?LOC.lng:HUB.lng);
    var miles=Math.round(haversine(lat,lng,dLat2,dLng2)*ROAD*10)/10;
    geo={addr:k,miles:miles,lat:lat,lng:lng};
   }
   renderFee();
  }).catch(function(){
   if(sq!==geoSeq)return;
   if(to){clearTimeout(to);to=null;}
   if(tries>0){setTimeout(function(){if(sq===geoSeq)go(tries-1);},1500);return;}
   geoBusy=false;geo={addr:k,err:true};renderFee();
   var pb=document.getElementById('c-place');if(pb&&pb.disabled){pb.disabled=false;pb.textContent='Place order';}
  });
 };
 go(1);
}

function modLabel(mods){
 var parts=[];
 for(var i=0;i<mods.length;i++){
  for(var j=0;j<mods[i].sel.length;j++){var o=mods[i].sel[j];parts.push(o.n+(o.p>0?' +'+money(o.p):''));}
 }
 return parts.join(', ');
}
function addToCart(item,mods,qty){
 var key=item.n+'|'+mods.map(function(m){return m.sel.map(function(o){return o.n;}).sort().join(';');}).join('|');
 var unit=item.p;
 var lbl=[];
 for(var i=0;i<mods.length;i++)for(var j=0;j<mods[i].sel.length;j++){var o=mods[i].sel[j];unit+=o.p;lbl.push(o.n+(o.p>0?' +'+money(o.p):''));}
 unit=Math.round(unit*100)/100;
 for(var k=0;k<CART.length;k++){if(CART[k].key===key){CART[k].qty+=qty;saveCart();return;}}
 CART.push({key:key,n:item.n,img:item.img||'',unit:unit,mods:lbl.join(', '),sel:mods.map(function(m){return m.sel.map(function(o){return o.n;});}),qty:qty});
 saveCart();
}
function setQty(idx,d){
 if(!CART[idx])return;
 CART[idx].qty+=d;
 if(CART[idx].qty<=0)CART.splice(idx,1);
 saveCart();
}

function orderLines(){
 var lines=[];
 for(var i=0;i<CART.length;i++){
  var c=CART[i];
  lines.push((c.qty)+'x '+c.n+(c.mods?' ('+c.mods+')':'')+' - '+money(c.qty*c.unit));
 }
 return lines;
}
function totals(){
 var sub=cartSub();
 var d=distanceAndFee(($('#f-addr')&&$('#f-addr').value)||'');
 var fee=d.fee!=null?d.fee:null;
 var PLUS=(window.AXA&&AXA.me&&AXA.me.plus)?1:0;
 if(fee!=null&&PLUS&&d.base!=null)fee=Math.round((Math.floor(d.base*50)/100+PER_MI*(d.cust||0))*100)/100;
 var tax=sub>0?Math.round(sub*TAX*100)/100:0;
 var svc=sub>0?Math.round(sub*(PLUS?0.08:SERVICE_PCT)*100)/100:0;
 var small=(sub>0&&sub<SMALL_ORDER_MIN)?SMALL_ORDER_FEE:0;
 var total=sub+tax+(fee!=null?fee:0)+svc+small;
 return{sub:sub,fee:fee,tax:tax,svc:svc,small:small,total:Math.round(total*100)/100,d:d,PLUS:PLUS};
}

function chip(st){
 if(st.st==='open')return '<span class="chip open">Open</span>';
 if(st.st==='closing')return '<span class="chip soon">Closing Soon</span>';
 if(st.st==='soon')return '<span class="chip shut">Opens for orders '+st.at+'</span>';
 return '<span class="chip shut">Closed'+(st.at?' \u00b7 opens '+st.at:'')+'</span>';
}

var VIEW='menu'; // menu | cart | done
var SAVED_ADS=[],SAVED_ME=null,SPLIT={on:false,theirs:null,mine:0,fn:''},SPLIT_SENT=null;

var BF={s:6*60,eWd:10*60+30,eWe:11*60};function bftext(){var f=function(m){var h=Math.floor(m/60),mm=m%60,ap=h<12?'AM':'PM';return (h%12||12)+':'+(mm<10?'0':'')+mm+' '+ap;};return f(BF.s)+' \u2013 '+f(Math.min(BF.eWd,BF.eWe));}function bfastWindow(now){var q=/[?&]bf=(\d)/.exec(window.location.search);if(q)return q[1]==='1';var d=now.getDay(),mn=now.getHours()*60+now.getMinutes();var end=(d===0||d===6)?BF.eWe:BF.eWd;return mn>=BF.s&&mn<end;}
function catAvail(c,bf){return c.bf?bf:!bf;}

function render(){
 var root=$('#app');
 if(!LOC){root.innerHTML='';return;}
 var st=statusFor(LOC.hours,new Date());
 var fromOpen=!(LOC.from&&new Date(LOC.from+'T05:00:00-07:00')>new Date());
 if(LOC.from&&!fromOpen)st={st:'soon',at:'Mon, Dec 21'};
 var logo='/'+LOC.brand+'.svg';
 var open=st.st==='open'||st.st==='closing';
 var h='<div class="bar"><div class="brand"><a href="/">AXX<span>EXPRESS</span></a></div><a class="back" href="/">All locations</a></div>';
 h+='<div class="wrap">';
 h+='<div class="rhead"><div class="lgo"><img src="'+logo+'" alt="" onerror="this.style.display=\'none\'"></div>'
   +'<div class="rh"><h1>'+esc(LOC.name)+'</h1><div class="chiprow">'+chip(st)+'</div>'
   +'<div class="addr">'+esc(LOC.street)+', '+esc(LOC.city.replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase();}))+', CO '+esc(LOC.zip)+'</div>'
   +(LOC.phone?'<div class="sub">'+esc(LOC.phone)+' \u00b7 Delivered by Axx Express</div>':'<div class="sub">Delivered by Axx Express</div>')
   +'<div class="sub">Hours: '+esc(LOC.hours)+'</div></div></div>';
 if(!open&&LOC.from&&!fromOpen){
  h+='<div class="notice">Grand opening Monday, December 21. You can browse the menu now \u2014 ordering opens that day.</div>';
 }
 if(!open){
  h+='<div class="notice">This location is closed right now'+(st.at?' \u2014 orders open at '+st.at+'.':'')+' You can browse the menu, but ordering opens when the location opens.</div>';
 }
 if(VIEW==='menu'){
  h+='<div class="tabs" id="tabs"></div>'+'<div id="items"></div>';
 } else if(VIEW==='cart'){
  h+=renderCart(st,open);
 } else {
  h+=renderDone();
 }
 h+='</div>';
 if(VIEW==='menu'&&open&&cartCount()>0){
  h+='<div class="cartbar" id="cartbar"><span class="cb-n">'+cartCount()+' item'+(cartCount()>1?'s':'')+' \u00b7 '+money(cartSub())+'</span><span class="cb-go">View order \u2192</span></div>';
 }
 if(VIEW==='cart'&&!$('#cartbar')){}
 h+='<footer>Delivered by Axx Express, an Axx Public Operations Center partner \u00b7 <a href="https://www.axxpoc.com">axxpoc.com</a></footer>';
 root.innerHTML=h;
 if(VIEW==='menu'){renderTabs();bindMenu();var cb=$('#cartbar');if(cb)cb.onclick=function(){VIEW='cart';window.scrollTo(0,0);render();};}
 else if(VIEW==='cart'){bindCart(st,open);}
}
function renderTabs(){
 var bf=bfastWindow(new Date());
 var order=[];for(var i=0;i<MENU.cats.length;i++)order.push(i);
 order.sort(function(a,b){return (MENU.cats[a].bf?0:1)-(MENU.cats[b].bf?0:1);});
 var t='';for(var oi=0;oi<order.length;oi++){
  var i=order[oi];
  var c=MENU.cats[i],av=catAvail(c,bf);
  var tip=av?'':(c.bf?' title="Breakfast served '+bftext()+'"':' title="Opens after breakfast ends"');
  t+='<button class="tab'+(i===tab?' on':'')+(av?'':' off')+'" data-i="'+i+'"'+tip+'>'+esc(c.name)+'</button>';
 }
 var el=$('#tabs');el.innerHTML=t;
 var btns=el.querySelectorAll('.tab');
 for(var k=0;k<btns.length;k++)(function(b,idx){var c=MENU.cats[idx],av=catAvail(c,bf);b.onclick=function(){if(!av)return;tab=idx;render();window.scrollTo(0,0);};})(btns[k],k);
}
function bindMenu(){
 var cat=MENU.cats[tab];var h='';
 for(var i=0;i<cat.items.length;i++){
  var it=cat.items[i];
  h+='<div class="item" data-i="'+i+'">'
    +'<div class="ithumb">'+(it.img?'<img loading="lazy" src="'+esc(it.img)+'" alt="'+esc(it.n)+'">':'')+'</div>'
    +'<div class="ib"><div class="inm">'+esc(it.n)+'</div><div class="ipr">'+money(it.p)+'</div>'
    +(it.d?'<div class="idsc">'+esc(it.d.length>110?it.d.slice(0,110)+'\u2026':it.d)+'</div>':'')
    +'<div class="iadd">Customize +</div></div></div>';
 }
 $('#items').innerHTML=h;
 var rows=$('#items').querySelectorAll('.item');
 for(var k=0;k<rows.length;k++)(function(r,idx){r.onclick=function(){openModal(cat.items[idx]);};})(rows[k],k);
}
function openModal(item){
 modal={item:item,mods:[],qty:1};
 for(var i=0;i<(item.mods||[]).length;i++){
  var g=item.mods[i];
  var single=g.max===1;
  var sel=[];
  if(single&&g.req&&g.opts.length)sel=[{n:g.opts[0].n,p:g.opts[0].p}];
  modal.mods.push({name:g.name,req:!!g.req,max:g.max||99,single:single,sel:sel,opts:g.opts});
 }
 drawModal();
}
function drawModal(){
 closeModalSilent();
 var it=modal.item;var h='<div class="overlay" id="overlay"></div><div class="sheet" id="sheet">';
 h+='<div class="mimg">'+(it.img?'<img src="'+esc(it.img)+'" alt="'+esc(it.n)+'">':'')+'</div>';
 h+='<div class="mtop"><div class="inm big">'+esc(it.n)+'</div><div class="ipr big">'+money(it.p)+'</div></div>';
 if(it.d)h+='<div class="mdsc">'+esc(it.d)+'</div>';
 for(var i=0;i<modal.mods.length;i++){
  var g=modal.mods[i];
  h+='<div class="mgrp"><div class="gname">'+esc(g.name)+(g.req?' <span class="reqtag">Required</span>':'')+'</div><div class="gopts">';
  for(var j=0;j<g.opts.length;j++){
   var o=g.opts[j];
   var on=!!g.sel.filter(function(s){return s.n===o.n;}).length;
   h+='<label class="opt"><input type="'+(g.single?'radio':'checkbox')+'" name="g'+i+'" data-g="'+i+'" data-j="'+j+'" '+(on?'checked':'')+'>'
     +'<span>'+esc(o.n)+(o.p>0?' <em>+'+money(o.p)+'</em>':'')+'</span></label>';
  }
  h+='</div></div>';
 }
 h+='<div class="mrow"><div class="stepper"><button id="m-dec">\u2212</button><span id="m-qty">'+modal.qty+'</span><button id="m-inc">+</button></div>'
  +'<button class="primary" id="m-add">Add to order \u00b7 '+money(lineUnit(it,modal)*modal.qty)+'</button></div>';
 h+='<button class="ghost" id="m-close">Cancel</button></div>';
 var wrap=document.createElement('div');wrap.innerHTML=h;while(wrap.firstChild)document.body.appendChild(wrap.firstChild);
 var inputs=$('#sheet').querySelectorAll('input[type=radio],input[type=checkbox]');
 for(var k=0;k<inputs.length;k++)(function(inp){
  inp.onchange=function(){
   var gi=+inp.getAttribute('data-g'),oj=+inp.getAttribute('data-j');
   var g=modal.mods[gi],o=g.opts[oj];
   if(g.single){g.sel=inp.checked?[{n:o.n,p:o.p}]:[];}
   else{
    if(inp.checked){if(g.sel.length>=g.max){inp.checked=false;return;}g.sel.push({n:o.n,p:o.p});}
    else g.sel=g.sel.filter(function(s){return s.n!==o.n;});
   }
   var add=$('#m-add');if(add)add.textContent='Add to order \u00b7 '+money(lineUnit(it,modal)*modal.qty);
  };
 })(inputs[k]);
 $('#m-dec').onclick=function(){if(modal.qty>1){modal.qty--;$('#m-qty').textContent=modal.qty;$('#m-add').textContent='Add to order \u00b7 '+money(lineUnit(it,modal)*modal.qty);}};
 $('#m-inc').onclick=function(){if(modal.qty<20){modal.qty++;$('#m-qty').textContent=modal.qty;$('#m-add').textContent='Add to order \u00b7 '+money(lineUnit(it,modal)*modal.qty);}};
 $('#m-close').onclick=closeModal;
 $('#overlay').onclick=closeModal;
 $('#m-add').onclick=function(){
  var missing=null;
  for(var q=0;q<modal.mods.length;q++){var g=modal.mods[q];if(g.req&&g.sel.length<g.min){missing=g.name;break;}}
  if(missing){$('#m-add').textContent='Choose '+missing;return;}
  addToCart(it,modal.mods.map(function(m){return{sel:m.sel};}),modal.qty);
  closeModal();
  render();
};
}
function lineUnit(it,mm){
 var u=it.p;
 for(var i=0;i<mm.mods.length;i++)for(var j=0;j<mm.mods[i].sel.length;j++)u+=mm.mods[i].sel[j].p;
 return Math.round(u*100)/100;
}
function closeModalSilent(){var s=document.getElementById('sheet'),o=document.getElementById('overlay');if(s)s.remove();if(o)o.remove();}
function closeModal(){modal=null;closeModalSilent();}
function renderCart(st,open){
 var t=totals();
 var h='<h2 class="sect">Your order</h2>';
 if(!CART.length){h+='<div class="notice">Your order is empty.</div><a class="primary ghosted" href="#" id="c-back">Back to menu</a>';}
 else{
  h+='<div class="lines">';
  for(var i=0;i<CART.length;i++){
   var c=CART[i];
   h+='<div class="line"><div class="lmain"><div class="lnm">'+esc(c.n)+(c.mods?'<div class="lmods">'+esc(c.mods)+'</div>':'')+'</div>'
    +'<div class="lpr">'+money(c.unit*c.qty)+'</div></div>'
    +'<div class="stepper sm"><button data-q="-1" data-i="'+i+'">\u2212</button><span>'+c.qty+'</span><button data-q="1" data-i="'+i+'">+</button></div></div>';
  }
  h+='</div>';
  h+='<div class="form" id="ckform">';
  h+='<h3 class="sect">Delivery details</h3>';
  var ME=(window.AXA&&AXA.me)||null;var ADS=ME?((ME.addresses)||[]):[];
  SAVED_ADS=ADS;SAVED_ME=ME;
  if(ADS.length){h+='<div class="frow"><label>Saved addresses</label><select id="f-saved" style="width:100%;background:#1d211b;border:1px solid #333b2b;color:#e7eae3;border-radius:10px;padding:10px 12px;font-size:15px"><option value="">Choose a saved address…</option>';
   for(var ai=0;ai<ADS.length;ai++){var A0=ADS[ai];h+='<option value="'+ai+'">'+(A0.label?A0.label+' · ':'')+A0.street+', '+A0.city+' '+A0.zip+'</option>';}
   h+='</select></div>';}
  h+='<div class="frow"><label>Name</label><input id="f-name" autocomplete="name" placeholder="Your name"></div>';
  h+='<div class="frow"><label>Phone</label><input id="f-phone" type="tel" autocomplete="tel" placeholder="(719) 555-0123"></div>';
  h+='<div class="frow"><label>Street address</label><input id="f-addr" autocomplete="street-address" placeholder="123 Example St"></div>';
  h+='<div class="frow2"><div><label>Apt / unit</label><input id="f-apt" placeholder="Optional"></div><div><label>City</label><input id="f-city" value="Colorado Springs"></div><div><label>ZIP</label><input id="f-zip" inputmode="numeric" placeholder="80900"></div></div>';
  h+='<div class="frow"><label>Food requests / delivery instructions</label><textarea id="f-notes" rows="2" placeholder="Orders are left at the provided address\u2019s front porch unless specified."></textarea></div>';
  if(ME)h+='<label style="display:flex;gap:8px;align-items:center;font-size:13px;color:#9aa39a;margin:2px 0 8px"><input type="checkbox" id="f-saveaddr" style="width:auto"> Save this address to my account</label>';
  else h+='<div style="font-size:13px;color:#9aa39a;margin:2px 0 8px"><a href="#" id="f-signin" style="color:#a3e635">Sign in</a> to save addresses and reorder in one tap.</div>';
  h+='<div id="feeline">'+feeLineHtml(t)+'</div>';
  h+='<div class="sum">'+sumRows(t)+'</div>';
  if(window.AXA&&AXA.tok)h+='<label id="balrow" style="display:none;gap:8px;align-items:center;font-size:13px;color:#9aa39a;margin:2px 0 8px"><input type="checkbox" id="f-usebal" style="width:auto"> <span id="baltext">Use my account balance</span></label>';
  var FR=(window.AXA&&AXA.me&&AXA.me.friends)||[];
  if(window.AXA&&AXA.tok&&FR.length){
   h+='<button id="spbtn" class="ghost" style="width:100%;margin:8px 0 2px">Split this order with a friend</button>';
   h+='<div id="sppanel" style="display:none;margin:6px 0 10px;padding:12px;border:1px solid #333b2b;border-radius:12px;background:#181b15">';
   h+='<label style="display:block;font-size:12px;color:#9aa39a;margin:0 0 4px;font-weight:600">Split with</label>';
   h+='<select id="sp-friend" style="width:100%;background:#1d211b;border:1px solid #333b2b;color:#e7eae3;border-radius:10px;padding:10px 12px;font-size:15px;margin:0 0 10px"><option value="">Choose a friend\u2026</option>';
   for(var fi=0;fi<FR.length;fi++)h+='<option value="'+esc(FR[fi].an)+'">'+esc(FR[fi].n||'friend')+' #'+esc(FR[fi].an)+'</option>';
   h+='</select>';
   h+='<label style="display:flex;gap:8px;align-items:center;font-size:13px;color:#cfd6cb;margin:0 0 4px"><input type="radio" name="spmode" value="even" checked style="width:auto"> Split it evenly</label>';
   h+='<label style="display:flex;gap:8px;align-items:center;font-size:13px;color:#cfd6cb;margin:0 0 8px"><input type="radio" name="spmode" value="custom" style="width:auto"> Choose the amounts</label>';
   h+='<div id="sp-custom" style="display:none"><label style="display:block;font-size:12px;color:#9aa39a;margin:0 0 4px;font-weight:600">Friend pays ($)</label><input id="sp-theirs" inputmode="decimal" placeholder="0.00" style="width:100%;background:#1d211b;border:1px solid #333b2b;color:#e7eae3;border-radius:10px;padding:10px 12px;font-size:15px;margin:0 0 4px"></div>';
   h+='<div id="sp-sum" style="font-size:13px;color:#9aa39a;margin:2px 0 2px"></div>';
   h+='</div>';
  }
  h+='<button class="primary big" id="c-place">Place order</button>';
  h+='<a class="ghost" href="#" id="c-back">Back to menu</a></div>';
 }
 return h;
}
function feeLineHtml(t){
 var fa=document.getElementById('f-addr'),fz=document.getElementById('f-zip');
 if(fa&&fz&&isOnBase(fa.value+' '+(document.getElementById('f-city')?document.getElementById('f-city').value:''),fz.value))return '<div class="feenote warn">We\u2019re sorry for the inconvenience \u2014 Axx Express can\u2019t get on base at this time.</div>';
 if(t.d.need)return '';
 if(t.d.pending)return '<div class="feenote">Checking your address\u2026</div>';
 if(t.d.err)return '<div class="feenote warn">Couldn\u2019t verify that address. Check it and try again.</div>';
 if(t.d.out){var wla=document.getElementById('f-addr'),wlz=document.getElementById('f-zip');var wladdr=((wla&&wla.value)||'')+((wlz&&wlz.value)?', '+wlz.value:'');return '<div class="feenote warn">That address is about '+t.d.out.toFixed(1)+' miles away \u2014 outside the '+MAX_MI+'-mile delivery zone.</div><div style="margin:10px 0 2px"><button type="button" class="axx-wlbtn" data-addr="'+esc(wladdr)+'">Join the waitlist for your area</button></div>';}
 return '<div class="feenote ok">About '+t.d.cust.toFixed(1)+' miles to you \u00b7 delivery '+money(t.fee!=null?t.fee:t.d.fee)+' ('+money(t.PLUS?Math.floor(t.d.base*50)/100:t.d.base)+' + '+money(PER_MI)+'/mile'+(t.PLUS?', half off with Express+':'')+(LOC&&LOC.noloc?' from our Woodmen & Powers hub':'')+').</div>';
}
function renderFee(){var el=$('#feeline');if(el){var t=totals();el.innerHTML=feeLineHtml(t);var s=$('.sum');if(s)s.outerHTML='<div class="sum">'+sumRows(t)+'</div>';if(SPLIT.on)computeSplit();}}
function sumRows(t){
 var pf=t.PLUS?Math.floor(t.d.base*50)/100:t.d.base;
 return '<div><span>Items</span><span>'+money(t.sub)+'</span></div>'
  +'<div><span>Sales tax</span><span>'+(t.tax?money(t.tax):'\u2014')+'</span></div>'
  +'<div><span>Delivery Fee'+(t.PLUS?' (Express+ half off)':'')+'</span><span>'+(t.fee!=null?money(pf):'\u2014')+'</span></div><div><span>Mileage</span><span>'+(t.fee!=null?money(t.fee-pf):'\u2014')+'</span></div>'
  +'<div><span>'+(t.PLUS?'Service fee (8%)':'Service fee (10%)')+'</span><span>'+(t.svc?money(t.svc):'\u2014')+'</span></div>'
  +(t.small?'<div><span>Small order fee</span><span>'+money(t.small)+'</span></div>':'')
  +'<div class="tot"><span>Total</span><span>'+(t.fee!=null?money(t.total):'\u2014')+'</span></div>';
}
function computeSplit(){
 var el=document.getElementById('sp-sum');if(!el)return;
 var t=totals();
 if(t.fee==null){el.textContent='Pick your delivery address first \u2014 the total is needed to split it.';SPLIT.theirs=null;return;}
 var f=document.getElementById('sp-friend');var fn=(f&&f.value&&f.selectedIndex>-1&&f.options[f.selectedIndex])?f.options[f.selectedIndex].text.split(' #')[0]:'';
 if(!f||!f.value){el.textContent='Order total '+money(t.total)+'. Choose the friend to split with.';SPLIT.theirs=null;SPLIT.fn='';return;}
 var mode='even',rs=document.querySelectorAll('input[name=spmode]');for(var i=0;i<rs.length;i++)if(rs[i].checked)mode=rs[i].value;
 var c=Math.round(t.total*100),theirsC,mineC;
 if(mode==='even'){theirsC=Math.floor(c/2);mineC=c-theirsC;}
 else{theirsC=Math.round(Number((document.getElementById('sp-theirs')||{value:''}).value||0)*100);mineC=c-theirsC;}
 if(!(theirsC>=1)||!(mineC>=1)){el.textContent='Order total '+money(t.total)+'. Both shares must be at least $0.01.';SPLIT.theirs=null;SPLIT.fn=fn;return;}
 SPLIT.theirs=theirsC/100;SPLIT.mine=mineC/100;SPLIT.fn=fn;
 el.textContent='Total '+money(t.total)+': you pay '+money(mineC/100)+', '+fn+' pays '+money(theirsC/100)+'. The order places when they approve.';
}
function bindCart(st,open){
 var back=document.getElementById('c-back');if(back)back.onclick=function(e){e.preventDefault();VIEW='menu';render();};
 var rows=document.getElementById('ckform');if(!rows)return;
 var steppers=rows.querySelectorAll('button[data-q]');
 for(var k=0;k<steppers.length;k++)(function(b){b.onclick=function(){setQty(+b.getAttribute('data-i'),+b.getAttribute('data-q'));VIEW='cart';render();};})(steppers[k]);
 var addr=$('#f-addr');var last=LS().getItem('axxaddr:'+LOC.slug);
 if(last){addr.value=last;geocode(last);}
 var tm=null;
 addr.addEventListener('input',function(){
  var sc2=document.getElementById('f-saveaddr');if(sc2)sc2.parentNode.style.display='';
  clearTimeout(tm);var v=addr.value;geo=null;
  tm=setTimeout(function(){if(v.trim().length>=8){geocode(v);}},700);
 });
 var sv=document.getElementById('f-saved');
 if(sv)sv.onchange=function(){var A=SAVED_ADS[+sv.value];if(!A)return;
  var n=document.getElementById('f-name'),p2=document.getElementById('f-phone'),a2=document.getElementById('f-addr'),ap2=document.getElementById('f-apt'),c2=document.getElementById('f-city'),z2=document.getElementById('f-zip'),nt=document.getElementById('f-notes');
  if(n&&!n.value&&SAVED_ME&&SAVED_ME.name)n.value=SAVED_ME.name;if(p2&&!p2.value&&SAVED_ME&&SAVED_ME.phone)p2.value=SAVED_ME.phone;
  if(a2){a2.value=A.street;geocode(A.street+', '+(A.city||'Colorado Springs')+' '+(A.zip||''),A.street);var sc=document.getElementById('f-saveaddr');if(sc)sc.parentNode.style.display='none';}if(ap2)ap2.value=A.apt||'';if(c2)c2.value=A.city||'Colorado Springs';if(z2)z2.value=A.zip||'';if(nt&&!nt.value)nt.value=A.notes||'';
 };
 var sl=document.getElementById('f-signin');if(sl)sl.onclick=function(e){e.preventDefault();if(window.AXA&&AXA.openModal)AXA.openModal();};
 $('#c-place').onclick=function(){placeOrder();};
 var sb=document.getElementById('spbtn');
 if(sb){var panel=document.getElementById('sppanel');
  var balFix=function(on){
   var bal=document.getElementById('f-usebal'),tx=document.getElementById('baltext');
   if(bal){if(on){bal.checked=false;bal.disabled=true;}else{bal.disabled=false;}
    if(tx&&bal.getAttribute('data-bal'))tx.textContent=on?'Splitting with a friend':'Use my account balance ('+money(Number(bal.getAttribute('data-bal')))+' available)';}
  };
  sb.onclick=function(){if(!panel)return;var show=panel.style.display==='none';panel.style.display=show?'block':'none';balFix(show);SPLIT.on=show;computeSplit();};
  var rs2=panel?panel.querySelectorAll('input[name=spmode]'):[];
  for(var r2=0;r2<rs2.length;r2++)(function(rd){rd.onchange=function(){var c2=document.getElementById('sp-custom');if(c2)c2.style.display=(rd.value==='custom'&&rd.checked)?'block':'none';computeSplit();};})(rs2[r2]);
  var sth=document.getElementById('sp-theirs');if(sth)sth.addEventListener('input',computeSplit);
  var sf=document.getElementById('sp-friend');if(sf)sf.onchange=computeSplit;
  if(SPLIT.on&&panel){panel.style.display='block';balFix(true);computeSplit();}
 }
 if(window.AXA&&AXA.tok){AXA.api('/api/balance').then(function(r){var row=document.getElementById('balrow'),el=document.getElementById('f-usebal');if(!row||!el)return;if(r.ok&&r.j&&r.j.ok){var b=Number(r.j.bal)||0;if(b>0){row.style.display='flex';el.setAttribute('data-bal',b);var tx=document.getElementById('baltext');if(tx)tx.textContent='Use my account balance ('+money(b)+' available)';}}}).catch(function(){});}
}
function placeOrder(){
 var name=$('#f-name').value.trim(),phone=$('#f-phone').value.trim(),
     addr=$('#f-addr').value.trim(),apt=$('#f-apt').value.trim(),
     city=$('#f-city').value.trim(),zip=$('#f-zip').value.trim(),notes=$('#f-notes').value.trim();
 var bad=null;
 if(!name)bad='name';if(!bad&&!phone)bad='phone';if(!bad&&addr.length<8)bad='address';if(!bad&&!city)bad='city';if(!bad&&!/^\d{5}$/.test(zip))bad='ZIP';
 if(bad){$('#c-place').textContent='Please enter your '+bad;return;}
 if(isOnBase(addr+' '+apt+' '+city,zip)){var bb=$('#c-place');bb.textContent='Sorry \u2014 we can\u2019t get on base at this time';var fe=document.getElementById('feeline');if(fe)fe.innerHTML='<div class="feenote warn">We\u2019re sorry for the inconvenience \u2014 Axx Express can\u2019t get on base at this time.</div>';return;}
 var d=distanceAndFee(addr);
 if(d.need){$('#c-place').textContent='Enter your delivery address';return;}
 if(d.pending){$('#c-place').textContent='Checking your address\u2026';return;}
 if(d.err){$('#c-place').textContent='Check your address and try again';return;}
 if(d.out){$('#c-place').textContent='Outside the '+MAX_MI+'-mile zone';return;}
 var t=totals();
 if(SPLIT.on){
  if(!window.AXA||!AXA.tok){$('#c-place').textContent='Sign in to split with a friend';return;}
  var fAn=(document.getElementById('sp-friend')||{value:''}).value||'';
  if(!fAn||!SPLIT.theirs){$('#c-place').textContent='Choose a friend and the split amounts';return;}
  var btn=$('#c-place');btn.textContent='Sending split request\u2026';btn.disabled=true;
  try{LS().setItem('axxaddr:'+LOC.slug,addr);}catch(e){}
  var spItems=[];
  for(var ci2=0;ci2<CART.length;ci2++){var cc2=CART[ci2],mods2=[];
   if(cc2.sel){for(var gi2=0;gi2<cc2.sel.length;gi2++)if(cc2.sel[gi2]&&cc2.sel[gi2].length)mods2.push({sel:cc2.sel[gi2]});}
   spItems.push({n:cc2.n,qty:cc2.qty,mods:mods2});}
  AXA.api('/api/split-req',{kind:'order',an:fAn,theirs:SPLIT.theirs,orderKey:'ck'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),brand:LOC.brand,slug:LOC.slug,restaurant:LOC.name,street:LOC.street,city:LOC.city,base:d.base,miles:d.cust,leg1:0,rlat:(LOC.lat!=null?LOC.lat:null),rlng:(LOC.lng!=null?LOC.lng:null),clat:(geo&&geo.lat!=null?geo.lat:null),clng:(geo&&geo.lng!=null?geo.lng:null),customer:{name:name,phone:phone,address:addr,apt:apt,city:city,zip:zip,notes:notes},items:spItems}).then(function(res){
   if(res.ok&&res.j&&res.j.ok){
    SPLIT_SENT={fn:SPLIT.fn,mine:(res.j.mine!=null?res.j.mine:SPLIT.mine),theirs:(res.j.theirs!=null?res.j.theirs:SPLIT.theirs),total:(res.j.total!=null?res.j.total:t.total)};
    SPLIT.on=false;SPLIT.theirs=null;
    try{var cb2=document.getElementById('f-saveaddr');if(cb2&&cb2.checked&&window.AXA&&AXA.tok){AXA.api('/api/addr',{a:{label:'',street:addr,apt:apt,city:city,zip:zip,notes:notes}}).then(function(r2){if(r2.ok&&r2.j&&r2.j.ok){AXA.me.addresses=r2.j.addresses;AXA.save();}});}}catch(e){}
    VIEW='done';window.scrollTo(0,0);render();
   } else {btn.disabled=false;btn.textContent=(res.j&&res.j.error)?String(res.j.error).slice(0,60):'Could not send the split request. Try again.';}
  }).catch(function(){btn.disabled=false;btn.textContent='Could not send the split request. Try again.';});
  return;
 }
 var balChk=document.getElementById('f-usebal'),wantBal=balChk&&balChk.checked?Number(balChk.getAttribute('data-bal')||0):0;
 var btn=$('#c-place');btn.textContent='Placing order\u2026';btn.disabled=true;
 try{LS().setItem('axxaddr:'+LOC.slug,addr);}catch(e){}
 var fields={
  'Restaurant':LOC.name+' \u2014 '+LOC.street+', '+LOC.city.replace(/-/g,' ')+', CO '+zip+' (page: '+LOC.brand+'/'+LOC.slug+')',
  'Customer name':name,'Customer phone':phone,
  'Delivery address':addr+(apt?', Apt '+apt:'')+', '+city+', CO '+zip,
  'Delivery notes':notes||'(none)',
  'Delivery distance':'~'+d.cust.toFixed(1)+' miles'+(LOC&&LOC.noloc?' (from our Woodmen & Powers hub)':' (from the restaurant)'),
  'Items':orderLines().join('\n'),
  'Subtotal':money(t.sub),'Sales tax (est. 8.2%)':money(t.tax),[t.PLUS?'Delivery fee (Express+ half off)':'Delivery fee']:money(t.fee),[t.PLUS?'Service fee (8%)':'Service fee (10%)']:money(t.svc),'Small order fee':t.small?money(t.small):'(none)','TOTAL':money(t.total),
  'Placed at':new Date().toLocaleString('en-US',{timeZone:'America/Denver'})+' MT'
 };
 var subj='Axx Express order \u2014 '+LOC.name+', '+LOC.street+' ('+LOC.city+')';
 function ofinish(){try{var cb=document.getElementById('f-saveaddr');if(cb&&cb.checked&&window.AXA&&AXA.tok){AXA.api('/api/addr',{a:{label:'',street:addr,apt:apt,city:city,zip:zip,notes:notes}}).then(function(r2){if(r2.ok&&r2.j&&r2.j.ok){AXA.me.addresses=r2.j.addresses;AXA.save();}});}}catch(e){}VIEW='done';window.scrollTo(0,0);render();}
 function ofail(msg){btn.disabled=false;btn.textContent=msg;}
 function opost(url,body){
  var req=fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(body)});
  return Promise.race([req,new Promise(function(_,rej){setTimeout(function(){rej(new Error('timeout'));},25000);})])
   .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j};});});
 }
 var forcePay=/[?&]pay=stripe/.test(location.search);
 var items=[],stale=false;
 for(var ci=0;ci<CART.length;ci++){var cc=CART[ci],mods=[];
  if(cc.sel){for(var gi=0;gi<cc.sel.length;gi++)if(cc.sel[gi]&&cc.sel[gi].length)mods.push({sel:cc.sel[gi]});}
  else if(cc.mods)stale=true;
  items.push({n:cc.n,qty:cc.qty,mods:mods});}
 if(wantBal>0&&wantBal>=t.total){
  btn.textContent='Placing with your balance\u2026';
  opost(PAY_API+'/api/place-free',{orderKey:'ck'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),brand:LOC.brand,slug:LOC.slug,restaurant:LOC.name,street:LOC.street,city:LOC.city,leg1:0,base:d.base,miles:d.cust,rlat:(LOC.lat!=null?LOC.lat:null),rlng:(LOC.lng!=null?LOC.lng:null),clat:(geo&&geo.lat!=null?geo.lat:null),clng:(geo&&geo.lng!=null?geo.lng:null),customer:{name:name,phone:phone,address:addr,apt:apt,city:city,zip:zip,notes:notes},items:items}).then(function(res){
   if(res.ok&&res.j&&res.j.ok){try{sessionStorage.setItem('axxpaidwith','balance');}catch(e){}ofinish();return;}
   btn.disabled=false;
   btn.textContent=(res.j&&res.j.error)?String(res.j.error).slice(0,60):'Could not pay with your balance. Try again.';
  });
  return;
 }
 var tries=[];
 if(!stale)tries.push(function(){
  return opost(PAY_API+'/create-session'+(forcePay?'?mode=test':''),{
   brand:LOC.brand,slug:LOC.slug,restaurant:LOC.name,street:LOC.street,city:LOC.city,
   base:d.base,miles:d.cust,leg1:0,rlat:(LOC.lat!=null?LOC.lat:null),rlng:(LOC.lng!=null?LOC.lng:null),clat:(geo&&geo.lat!=null?geo.lat:null),clng:(geo&&geo.lng!=null?geo.lng:null),
   customer:{name:name,phone:phone,address:addr,apt:apt,city:city,zip:zip,notes:notes},
   items:items,
   acct:(window.AXA&&AXA.tok)?AXA.tok:undefined,
   useBal:(wantBal>0&&wantBal<t.total)?wantBal:undefined
  }).then(function(res){
   if(res.ok&&res.j&&res.j.url){btn.textContent='Opening secure checkout\u2026';location.href=res.j.url;return new Promise(function(){});}
   throw new Error('pay');
  });
 });
 if(FORMSPREE_ENDPOINT){var f0={'_subject':subj};for(var k0 in fields)f0[k0]=fields[k0];tries.push(function(){return opost(FORMSPREE_ENDPOINT,f0).then(function(res){if(res.ok&&res.j&&res.j.ok)return;throw new Error('formspree');});});}
 if(ORDER_KEY){tries.push(function(){var w3={access_key:ORDER_KEY,subject:subj,from_name:'Axx Express Orders',email_cc:'jacobuslucasbrandt@fo.wajo.ai',botcheck:''};for(var k in fields)w3[k]=fields[k];return opost('https://api.web3forms.com/submit',w3).then(function(res){if(res.ok&&res.j.success===true)return;throw new Error('web3forms');});});}
 tries.push(function(){var f2={'_subject':subj,'_template':'table','_captcha':'false','_honey':''};for(var k2 in fields)f2[k2]=fields[k2];return opost('https://formsubmit.co/ajax/'+ORDER_INBOX,f2).then(function(res2){if(res2.ok&&(res2.j.success==='true'||res2.j.success===true))return;throw new Error('formsubmit');});});
 var run=function(i){if(i>=tries.length){ofail('Something went wrong \u2014 call or text '+ORDER_PHONE);return;}tries[i]().then(ofinish,function(){run(i+1);});};run(0);
}
function renderDone(){
 if(SPLIT_SENT){
  var s2=SPLIT_SENT;
  try{LS().removeItem(cartKey());}catch(e){}
  CART=[];
  return '<div class="done"><div class="done-ic">\u2705</div><h2>Split request sent</h2>'
   +'<p>We asked '+esc(s2.fn)+' to chip in '+money(s2.theirs)+' of your '+money(s2.total)+' order from '+esc(LOC.name)+'.</p>'
   +'<p>You pay '+money(s2.mine)+' and '+esc(s2.fn)+' pays '+money(s2.theirs)+', straight from your account balances. The order places as soon as they approve it in their account. If they decline, nothing is charged.</p>'
   +'<p class="sub">Questions? Call or text '+ORDER_PHONE+'.</p>'
   +'<a class="primary ghosted" href="/">Order from somewhere else</a></div>';
 }
 var paidBal=false;try{paidBal=sessionStorage.getItem('axxpaidwith')==='balance';if(paidBal)sessionStorage.removeItem('axxpaidwith');}catch(e){}
 var h='<div class="done"><div class="done-ic">\u2705</div><h2>Order placed!</h2>'
  +'<p>We\u2019ve got your order for '+esc(LOC.name)+' ('+esc(LOC.street)+').</p>'
  +'<p>'+(paidBal?'Paid in full with your account balance. Your driver is being dispatched to pick up and place your order.':'Watch your texts: a secure payment link arrives shortly from a no-reply number. Once payment is received, your driver is dispatched to pick up and place the order.')+'</p>'
  +'<p class="sub">Questions? Call or text '+ORDER_PHONE+'.</p>'
  +'<a class="primary ghosted" href="/">Order from somewhere else</a></div>';
 try{LS().removeItem(cartKey());}catch(e){}
 CART=[];
 return h;
}

function applyReorder(ord){
 if(!ord||!MENU||!MENU.cats)return;
 var added=0;
 for(var i=0;i<(ord.items||[]).length;i++){
  var it=ord.items[i],mi=null;
  for(var c=0;c<MENU.cats.length&&!mi;c++){var arr=MENU.cats[c].items||[];for(var x=0;x<arr.length;x++)if(arr[x].n===it.n){mi=arr[x];break;}}
  if(!mi)continue;
  var mods=[];
  for(var g=0;g<(it.mods||[]).length;g++){
   var names=it.mods[g].sel||[];if(!names.length)continue;
   var sel=[];
   for(var y=0;y<names.length;y++){
    var on=names[y],found=null;
    for(var m2=0;m2<(mi.mods||[]).length&&!found;m2++){var opts=mi.mods[m2].opts||[];for(var o2=0;o2<opts.length;o2++)if(opts[o2].n===on){found={n:opts[o2].n,p:opts[o2].p};break;}}
    if(found)sel.push(found);
   }
   if(sel.length)mods.push({sel:sel});
  }
  try{addToCart(mi,mods,it.qty||1);added++;}catch(e){}
 }
 if(added){VIEW='cart';}
}
function boot(locs){
 var path=window.location.pathname.replace(/\/+$/,'');
 if(/[?&]canceled=1/.test(location.search)){
  try{history.replaceState(null,'',location.pathname);}catch(e){}
  var cb=document.createElement('div');cb.className='feenote';
  cb.style.cssText='border:1px solid #ffb703;color:#ffb703;margin:10px 16px 0;border-radius:8px;padding:8px 12px;font-size:13px';
  cb.textContent='Checkout was canceled \u2014 your cart is saved. Finish it when you\u2019re ready.';
  document.body.insertBefore(cb,document.body.firstChild);
 }
 var mm=path.match(/^\/([a-z]{2})\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)$/i);
 if(!mm){notFound();return;}
 var state=mm[1].toLowerCase(),city=mm[2].toLowerCase(),brand=mm[3].toLowerCase(),slug=mm[4].toLowerCase();
 for(var i=0;i<locs.length;i++){
  var L=locs[i];
  if(L.city.toLowerCase()===city&&L.brand.toLowerCase()===brand&&L.slug.toLowerCase()===slug){LOC=L;break;}
 }
 if(!LOC){notFound();return;}
 document.title='Axx Express | '+LOC.name+' \u2014 '+LOC.street;
 loadCart();
 fetch('/menu-'+(LOC.menu||brand)+'.json?t='+Date.now()).then(function(r){if(!r.ok)throw new Error('menu');return r.json();}).then(function(mj){if(mj.brand==='taco-bell'){BF={s:7*60+30,eWd:11*60,eWe:11*60};}
if(mj.brand==='wendys'){BF={s:9*60,eWd:10*60+30,eWe:10*60+30};}
  MENU=mj;VIEW='menu';
  try{
    var ro=null;
    try{ro=JSON.parse(sessionStorage.getItem('axxreorder')||'null');}catch(e){}
    if(ro){sessionStorage.removeItem('axxreorder');}
    document.addEventListener('axx:reorder',function(ev){if(ev&&ev.detail)applyReorder(ev.detail);});
    if(ro)applyReorder(ro);
  }catch(e){}
  var bf0=bfastWindow(new Date());
  for(var ti=0;ti<MENU.cats.length;ti++){if(catAvail(MENU.cats[ti],bf0)){tab=ti;break;}}
  render();
 }).catch(function(){var root=$('#app');root.innerHTML='<div class="bar"><div class="brand"><a href="/">AXX<span>EXPRESS</span></a></div></div><div class="nf"><h1>Menu unavailable</h1><p>The menu for this location is being updated. Check back in a few minutes.</p><p><a href="/">Back to all locations</a></p></div>';});
}
function notFound(){
 var root=$('#app');
 root.innerHTML='<div class="bar"><div class="brand"><a href="/">AXX<span>EXPRESS</span></a></div></div>'
  +'<div class="nf"><h1>Page not found</h1><p>That page doesn\u2019t exist. Head back to the directory to pick a restaurant.</p><p><a href="/">Axx Express directory \u2192</a></p></div>';
}
window.addEventListener('error',function(e){if(e&&e.target&&e.target!==window&&e.target.tagName)return;try{var d=document.createElement('div');d.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#5b1010;color:#fff;font:11px monospace;padding:6px 8px;z-index:9999;white-space:pre-wrap';d.textContent='ERR '+(e.message||'')+' @'+(e.filename||'')+':'+(e.lineno||'');document.body.appendChild(d);}catch(_){}},true);
window.addEventListener('unhandledrejection',function(ev){try{var r=ev.reason,d=document.createElement('div');d.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#5b1010;color:#fff;font:11px monospace;padding:6px 8px;z-index:9999;white-space:pre-wrap';d.textContent='REJ '+(r&&(r.message||r));document.body.appendChild(d);}catch(_){}},true);
fetch('/locations.json?t='+Date.now()).then(function(r){return r.json();}).then(boot).catch(function(e){var root=$('#app');root.innerHTML='<div class="nf"><h1>Loading\u2026</h1><p>Refresh the page in a moment.</p><p style="color:#ff7b7b;font-size:11px">'+((e&&e.message)?e.message:String(e))+'</p></div>';});
try{fetch(PAY_API+'/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p:location.pathname||'/'})}).catch(function(){});}catch(e){}
})();
