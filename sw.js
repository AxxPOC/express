/* Axx Express driver service worker: instant new-order push */
/* network-first fetch handler: home-screen app always gets the latest page + scripts */
self.addEventListener('fetch',function(ev){
 var req=ev.request;
 try{
  if(req.method!=='GET')return;
  var url=new URL(req.url);
  if(url.origin!==location.origin)return;
  ev.respondWith(
   fetch(req).then(function(res){
    try{
     if(res&&res.ok&&req.mode==='navigate'){
      var cl=res.clone();
      caches.open('axx-pages-v2').then(function(c){c.put(req,cl);});
     }
    }catch(e){}
    return res;
   }).catch(function(){
    if(req.mode==='navigate'){
     return caches.match(req).then(function(hit){return hit||caches.match('/index.html');});
    }
    return caches.match(req).then(function(hit){return hit||Response.error();});
   })
  );
 }catch(e){}
});

var API='https://axx-express-pay.jacobuslucasbrandt.workers.dev';
self.addEventListener('install',function(e){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim());});
self.addEventListener('push',function(ev){
 ev.waitUntil((async function(){
  var n=0;
  try{
   var c=await caches.open('axx-tok');
   var r=await c.match('/axx-token');
   if(r){var t=await r.text();
    if(t){var resp=await fetch(API+'/api/driver-poll',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:t})});
     var j=await resp.json();n=(j&&j.offers&&j.offers.length)||0;}}
  }catch(e){}
  var cl=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(var i=0;i<cl.length;i++){try{cl[i].postMessage({t:'axx-neworders',n:n});}catch(e){}}
  try{
   await self.registration.showNotification(n>0?('New Axx Express order'+(n>1?'s':'')+' available'):'Axx Express delivery',
    {body:n>0?(n+(n>1?' orders are':' order is')+' waiting to be claimed'):'Tap to check new delivery offers',
     icon:'/favicon.png',badge:'/favicon.png',tag:'axx-offer',renotify:true,vibrate:[300,120,300],data:{u:'/driver.html'}});
  }catch(e){}
 })());
});
self.addEventListener('notificationclick',function(ev){
 ev.notification.close();
 ev.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cl){
  for(var i=0;i<cl.length;i++){if(cl[i].url&&cl[i].url.indexOf('driver.html')>=0)return cl[i].focus();}
  return self.clients.openWindow('/driver.html');
 }));
});
