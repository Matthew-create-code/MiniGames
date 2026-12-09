/* Offline support. Network first (so updates show up), cache as fallback. Bump CACHE to force a refresh. */
var CACHE='minigames-v6';
var ASSETS=['./','index.html','manifest.webmanifest','shared/style.css','shared/firebase-config.js','shared/rules.js','shared/backend-local.js','shared/backend-firebase.js','shared/account.js','shared/pwa.js','games/tictactoe/index.html','games/memory/index.html','icons/icon-192.webp','icons/apple-touch.jpg'];
var FONT_HOSTS=['fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(ASSETS)}).then(function(){return self.skipWaiting()}))
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))
  }).then(function(){return self.clients.claim()}))
});
self.addEventListener('fetch',function(e){
  var req=e.request,u=new URL(req.url);
  var same=u.origin===self.location.origin,font=FONT_HOSTS.indexOf(u.hostname)>=0;
  if(req.method!=='GET'||(!same&&!font))return;
  e.respondWith(
    fetch(req).then(function(res){
      var copy=res.clone();
      caches.open(CACHE).then(function(c){c.put(req,copy)});
      return res
    }).catch(function(){
      return caches.match(req).then(function(m){return m||(same?caches.match('index.html'):Response.error())})
    })
  )
});
