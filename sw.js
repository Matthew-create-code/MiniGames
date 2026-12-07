/* Offline support. Network first (so updates show up), cache as fallback. Bump CACHE to force a refresh. */
var CACHE='minigames-v1';
var ASSETS=['./','index.html','manifest.webmanifest','shared/style.css','shared/wallet.js','shared/pwa.js','games/tictactoe/index.html','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(ASSETS)}).then(function(){return self.skipWaiting()}))
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))
  }).then(function(){return self.clients.claim()}))
});
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  e.respondWith(
    fetch(req).then(function(res){
      var copy=res.clone();
      caches.open(CACHE).then(function(c){c.put(req,copy)});
      return res
    }).catch(function(){
      return caches.match(req).then(function(m){return m||caches.match('index.html')})
    })
  )
});
