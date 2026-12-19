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
  if(/24\s?h/i.test(rest)){if(list){for(var q=0;q<list.length;q++)over[list[q]]={o:0,c:1440};}else if(!bare)bare={o:0,c:1440};continue;}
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
  var start=s.o+k*1440,end=s.c+k*1440,wo=start+30,wc=end-60;
  if(t>=wo&&t<wc)return{st:'open'};
  if(t>=start&&t<wo)return{st:'soon',at:fmt(wo)};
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
var BASE_FEE=3.99, PER_MI=1.00, PREMIUM_FEE=9.99, SERVICE_PCT=0.10, SMALL_ORDER_FEE=5.00, SMALL_ORDER_MIN=15, MAX_MI=15, ROAD=1.25, TAX=0.082;
function baseFee(){return (LOC&&LOC.tier==='premium')?PREMIUM_FEE:BASE_FEE;}
var ORDER_INBOX='dispatch.axxguard@gmail.com';
var ORDER_PHONE='+1 719-425-5297';

var LOC=null, MENU=null, CART=[], tab=0, modal=null, geo=null, geoBusy=false, geoErr=null, geoVal='';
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
  var miles=geo.miles;
  if(miles>MAX_MI)return{out:miles};
  var base=baseFee();
  var fee=Math.round((base+PER_MI*miles)*100)/100;
  return{miles:miles,cust:miles,fee:fee,base:base};
 }
 return{pending:true};
}
function geocode(addr){
 var a=addr.trim();geoVal=a;geoBusy=true;geoErr=null;renderFee();
 var url='https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=0&countrycodes=us&q='+encodeURIComponent(a);
 fetch(url).then(function(r){return r.json();}).then(function(js){
  geoBusy=false;
  if(geoVal!==a)return;
  if(!js||!js.length){geo={addr:a,err:true};}
  else{
   var lat=parseFloat(js[0].lat),lng=parseFloat(js[0].lon);
   var miles=Math.round(haversine(lat,lng,LOC.lat,LOC.lng)*ROAD*10)/10;
   geo={addr:a,miles:miles};
  }
  renderFee();
 }).catch(function(){geoBusy=false;if(geoVal===a){geo={addr:a,err:true};renderFee();}
  var pb=document.getElementById('c-place');if(pb&&pb.disabled){pb.disabled=false;pb.textContent='Place order';}});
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
 CART.push({key:key,n:item.n,img:item.img||'',unit:unit,mods:lbl.join(', '),qty:qty});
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
 var tax=sub>0?Math.round(sub*TAX*100)/100:0;
 var svc=sub>0?Math.round(sub*SERVICE_PCT*100)/100:0;
 var small=(sub>0&&sub<SMALL_ORDER_MIN)?SMALL_ORDER_FEE:0;
 var total=sub+tax+(fee!=null?fee:0)+svc+small;
 return{sub:sub,fee:fee,tax:tax,svc:svc,small:small,total:Math.round(total*100)/100,d:d};
}

function chip(st){
 if(st.st==='open')return '<span class="chip open">Open</span>';
 if(st.st==='soon')return '<span class="chip soon">Opens for orders '+st.at+'</span>';
 return '<span class="chip shut">Closed'+(st.at?' \u00b7 opens '+st.at:'')+'</span>';
}

var VIEW='menu'; // menu | cart | done

function bfastWindow(now){var q=/[?&]bf=(\d)/.exec(window.location.search);if(q)return q[1]==='1';var d=now.getDay(),mn=now.getHours()*60+now.getMinutes();var end=(d===0||d===6)?11*60:10*60+30;return mn>=6*60&&mn<end;}
function catAvail(c,bf){return c.bf?bf:!bf;}

function render(){
 var root=$('#app');
 if(!LOC){root.innerHTML='';return;}
 var st=statusFor(LOC.hours,new Date());
 var logo='/'+LOC.brand+'.svg';
 var open=st.st==='open'||st.st==='closing';
 var h='<div class="bar"><div class="brand"><a href="/">AXX<span>EXPRESS</span></a></div><a class="back" href="/">All locations</a></div>';
 h+='<div class="wrap">';
 h+='<div class="rhead"><div class="lgo"><img src="'+logo+'" alt="" onerror="this.style.display=\'none\'"></div>'
   +'<div class="rh"><h1>'+esc(LOC.name)+'</h1>'+chip(st)
   +'<div class="addr">'+esc(LOC.street)+', '+esc(LOC.city.replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase();}))+', CO '+esc(LOC.zip)+'</div>'
   +(LOC.phone?'<div class="sub">'+esc(LOC.phone)+' \u00b7 Delivered by Axx Express</div>':'<div class="sub">Delivered by Axx Express</div>')
   +'<div class="sub">Hours: '+esc(LOC.hours)+'</div></div></div>';
 if(!open){
  h+='<div class="notice">This location is closed right now'+(st.at?' \u2014 orders open at '+st.at+'.':'')+' You can browse the menu, but ordering opens when the location opens.</div>';
 }
 if(VIEW==='menu'){
  h+='<div class="tabs" id="tabs"></div><div id="items"></div>';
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
 h+='<footer>Delivered by Axx Express \u00b7 <a href="https://www.axxpoc.com/axx-express">axxpoc.com/axx-express</a></footer>';
 root.innerHTML=h;
 if(VIEW==='menu'){renderTabs();bindMenu();var cb=$('#cartbar');if(cb)cb.onclick=function(){VIEW='cart';window.scrollTo(0,0);render();};}
 else if(VIEW==='cart'){bindCart(st,open);}
}
function renderTabs(){
 var bf=bfastWindow(new Date());
 var t='';for(var i=0;i<MENU.cats.length;i++){
  var c=MENU.cats[i],av=catAvail(c,bf);
  var tip=av?'':(c.bf?' title="Breakfast served 6:00 AM \u2013 10:30 AM weekdays, until 11:00 AM weekends"':' title="Opens after breakfast ends"');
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
  if(single&&g.opts.length)sel=[{n:g.opts[0].n,p:g.opts[0].p}];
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
  h+='<div class="frow"><label>Name</label><input id="f-name" autocomplete="name" placeholder="Your name"></div>';
  h+='<div class="frow"><label>Phone</label><input id="f-phone" type="tel" autocomplete="tel" placeholder="(719) 555-0123"></div>';
  h+='<div class="frow"><label>Street address</label><input id="f-addr" autocomplete="street-address" placeholder="123 Example St"></div>';
  h+='<div class="frow2"><div><label>Apt / unit</label><input id="f-apt" placeholder="Optional"></div><div><label>City</label><input id="f-city" value="Colorado Springs"></div><div><label>ZIP</label><input id="f-zip" inputmode="numeric" placeholder="80900"></div></div>';
  h+='<div class="frow"><label>Food requests / delivery instructions</label><textarea id="f-notes" rows="2" placeholder="Orders are left at the provided address\u2019s front porch unless specified."></textarea></div>';
  h+='<div id="feeline">'+feeLineHtml(t)+'</div>';
  h+='<div class="sum"><div><span>Items</span><span>'+money(t.sub)+'</span></div>'
   +'<div><span>Sales tax</span><span>'+(t.tax?money(t.tax):'\u2014')+'</span></div>'
   +'<div><span>Delivery</span><span>'+(t.fee!=null?money(t.fee):'\u2014')+'</span></div>'
   +'<div class="tot"><span>Total</span><span>'+(t.fee!=null?money(t.total):'\u2014')+'</span></div></div>';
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
 if(t.d.out)return '<div class="feenote warn">That address is about '+t.d.out.toFixed(1)+' miles away \u2014 outside the '+MAX_MI+'-mile delivery zone.</div>';
 return '<div class="feenote ok">About '+t.d.miles.toFixed(1)+' miles \u00b7 delivery '+money(t.d.fee)+' ('+money(BASE_FEE)+' + '+money(PER_MI)+'/mile).</div>';
}
function renderFee(){var el=$('#feeline');if(el){var t=totals();el.innerHTML=feeLineHtml(t);var s=$('.sum');if(s)s.outerHTML='<div class="sum">'+sumRows(t)+'</div>';}}
function sumRows(t){
 return '<div><span>Items</span><span>'+money(t.sub)+'</span></div>'
  +'<div><span>Sales tax</span><span>'+(t.tax?money(t.tax):'\u2014')+'</span></div>'
  +'<div><span>Delivery</span><span>'+(t.fee!=null?money(t.fee):'\u2014')+'</span></div>'
  +'<div><span>Service fee (10%)</span><span>'+(t.svc?money(t.svc):'\u2014')+'</span></div>'
  +(t.small?'<div><span>Small order fee</span><span>'+money(t.small)+'</span></div>':'')
  +'<div class="tot"><span>Total</span><span>'+(t.fee!=null?money(t.total):'\u2014')+'</span></div>';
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
  clearTimeout(tm);var v=addr.value;geo=null;
  tm=setTimeout(function(){if(v.trim().length>=8){geocode(v);}},700);
 });
 $('#c-place').onclick=function(){placeOrder();};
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
 var btn=$('#c-place');btn.textContent='Placing order\u2026';btn.disabled=true;
 try{LS().setItem('axxaddr:'+LOC.slug,addr);}catch(e){}
 var body={
  '_subject':'Axx Express order \u2014 '+LOC.name+', '+LOC.street+' ('+LOC.city+')',
  '_template':'table','_captcha':'false',
  'Restaurant':LOC.name+' \u2014 '+LOC.street+', '+LOC.city.replace(/-/g,' ')+', CO '+zip+' (page: '+LOC.brand+'/'+LOC.slug+')',
  'Customer name':name,'Customer phone':phone,
  'Delivery address':addr+(apt?', Apt '+apt:'')+', '+city+', CO '+zip,
  'Delivery notes':notes||'(none)',
  'Delivery distance':'~'+d.miles.toFixed(1)+' miles',
  'Items':orderLines().join('\n'),
  'Subtotal':money(t.sub),'Sales tax (est. 8.2%)':money(t.tax),'Delivery fee':money(t.fee),'TOTAL':money(t.total),
  'Placed at':new Date().toLocaleString('en-US',{timeZone:'America/Denver'})+' MT',
  '_honey':''
 };
 fetch('https://formsubmit.co/ajax/'+ORDER_INBOX,{
  method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
  body:JSON.stringify(body)
 }).then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j};});}).then(function(res){
  if(res.ok&&(res.j.success==='true'||res.j.success===true)){VIEW='done';window.scrollTo(0,0);render();}
  else{btn.disabled=false;btn.textContent='Something went wrong \u2014 call or text '+ORDER_PHONE;}
 }).catch(function(){btn.disabled=false;btn.textContent='Network issue \u2014 call or text '+ORDER_PHONE;});
}
function renderDone(){
 var h='<div class="done"><div class="done-ic">\u2705</div><h2>Order placed!</h2>'
  +'<p>We\u2019ve got your order for '+esc(LOC.name)+' ('+esc(LOC.street)+').</p>'
  +'<p>Watch your texts: a secure payment link arrives shortly from a no-reply number. Once payment is received, your driver is dispatched to pick up and place the order.</p>'
  +'<p class="sub">Questions? Call or text '+ORDER_PHONE+'.</p>'
  +'<a class="primary ghosted" href="/">Order from somewhere else</a></div>';
 try{LS().removeItem(cartKey());}catch(e){}
 CART=[];
 return h;
}

function boot(locs){
 var path=window.location.pathname.replace(/\/+$/,'');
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
 fetch('/menu-'+(LOC.menu||brand)+'.json?t='+Date.now()).then(function(r){if(!r.ok)throw new Error('menu');return r.json();}).then(function(mj){
  MENU=mj;VIEW='menu';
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
window.addEventListener('error',function(e){try{var d=document.createElement('div');d.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#5b1010;color:#fff;font:11px monospace;padding:6px 8px;z-index:9999;white-space:pre-wrap';d.textContent='ERR '+(e.message||'')+' @'+(e.filename||'')+':'+(e.lineno||'');document.body.appendChild(d);}catch(_){}},true);
window.addEventListener('unhandledrejection',function(ev){try{var r=ev.reason,d=document.createElement('div');d.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#5b1010;color:#fff;font:11px monospace;padding:6px 8px;z-index:9999;white-space:pre-wrap';d.textContent='REJ '+(r&&(r.message||r));document.body.appendChild(d);}catch(_){}},true);
fetch('/locations.json').then(function(r){return r.json();}).then(boot).catch(function(e){var root=$('#app');root.innerHTML='<div class="nf"><h1>Loading\u2026</h1><p>Refresh the page in a moment.</p><p style="color:#ff7b7b;font-size:11px">'+((e&&e.message)?e.message:String(e))+'</p></div>';});
})();
