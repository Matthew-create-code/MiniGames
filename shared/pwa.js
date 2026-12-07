/* Makes any page that includes wallet.js installable as an app. Loaded automatically by wallet.js. */
(function(){
var s=document.currentScript,base=s&&s.src?s.src.replace('shared/pwa.js',''):'./';
function add(tag,attrs){var e=document.createElement(tag);for(var k in attrs)e.setAttribute(k,attrs[k]);document.head.appendChild(e)}
if(!document.querySelector('link[rel=manifest]'))add('link',{rel:'manifest',href:base+'manifest.webmanifest'});
if(!document.querySelector('meta[name=theme-color]'))add('meta',{name:'theme-color',content:'#2340E0'});
if(!document.querySelector('link[rel=apple-touch-icon]'))add('link',{rel:'apple-touch-icon',href:base+'icons/apple-touch.jpg'});
if(!document.querySelector('link[rel=icon]'))add('link',{rel:'icon',type:'image/webp',href:base+'icons/icon-192.webp'});
add('meta',{name:'apple-mobile-web-app-capable',content:'yes'});
add('meta',{name:'mobile-web-app-capable',content:'yes'});
add('meta',{name:'apple-mobile-web-app-title',content:'MiniGames'});
add('meta',{name:'apple-mobile-web-app-status-bar-style',content:'black-translucent'});

if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){
  window.addEventListener('load',function(){navigator.serviceWorker.register(base+'sw.js').catch(function(){})})
}

var standalone=(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone;
if(standalone)return;
var dismissed=false;try{dismissed=localStorage.getItem('minigames.installdismissed')==='1'}catch(e){}
if(dismissed)return;
var deferred=null;
function remove(){var d=document.getElementById('mg-install');if(d)d.remove()}
function bar(text,btnText,onClick){
  if(document.getElementById('mg-install'))return;
  var d=document.createElement('div');d.id='mg-install';
  d.style.cssText='position:fixed;left:14px;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));max-width:492px;margin:0 auto;background:#F7F4EC;color:#0B1033;border-radius:22px;padding:12px 14px 12px 18px;display:flex;gap:10px;align-items:center;z-index:99;font:600 15px/1.3 system-ui,sans-serif;box-shadow:0 5px 0 #0B1033';
  var t=document.createElement('span');t.style.flex='1';t.textContent=text;d.appendChild(t);
  if(btnText){var b=document.createElement('button');b.textContent=btnText;b.style.cssText='background:#FFC933;color:#0B1033;border:0;border-radius:999px;padding:10px 16px;font:800 15px system-ui,sans-serif;box-shadow:0 3px 0 #0B1033';b.onclick=onClick;d.appendChild(b)}
  var x=document.createElement('button');x.textContent='Not now';x.style.cssText='background:transparent;color:#0B1033;opacity:.65;border:0;padding:8px;font:600 14px system-ui,sans-serif';
  x.onclick=function(){try{localStorage.setItem('minigames.installdismissed','1')}catch(e){}remove()};
  d.appendChild(x);document.body.appendChild(d)
}
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();deferred=e;
  bar('Install MiniGames as an app','Install',function(){deferred.prompt();deferred.userChoice.then(remove)})
});
window.addEventListener('appinstalled',remove);
if(/iphone|ipad|ipod/i.test(navigator.userAgent)){
  window.addEventListener('load',function(){bar('Install: tap Share, then Add to Home Screen.',null)})
}
})();
