/* Makes any page that includes wallet.js installable as an app. Loaded automatically by wallet.js. */
(function(){
var s=document.currentScript,base=s&&s.src?s.src.replace('shared/pwa.js',''):'./';
function add(tag,attrs){var e=document.createElement(tag);for(var k in attrs)e.setAttribute(k,attrs[k]);document.head.appendChild(e)}
if(!document.querySelector('link[rel=manifest]'))add('link',{rel:'manifest',href:base+'manifest.webmanifest'});
if(!document.querySelector('meta[name=theme-color]'))add('meta',{name:'theme-color',content:'#0f1220'});
add('link',{rel:'apple-touch-icon',href:base+'icons/icon-192.png'});
add('meta',{name:'apple-mobile-web-app-capable',content:'yes'});
add('meta',{name:'mobile-web-app-capable',content:'yes'});
add('meta',{name:'apple-mobile-web-app-title',content:'MiniGames'});
add('meta',{name:'apple-mobile-web-app-status-bar-style',content:'black'});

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
  d.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));background:#181c30;border:1px solid #7c5cff;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;z-index:99;color:#eef0ff;font:14px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.5)';
  var t=document.createElement('span');t.style.flex='1';t.textContent=text;d.appendChild(t);
  if(btnText){var b=document.createElement('button');b.textContent=btnText;b.style.cssText='background:#7c5cff;color:#fff;border:0;border-radius:8px;padding:8px 12px;font-size:14px';b.onclick=onClick;d.appendChild(b)}
  var x=document.createElement('button');x.textContent='Not now';x.style.cssText='background:transparent;color:#9aa3c7;border:0;padding:8px;font-size:13px';
  x.onclick=function(){try{localStorage.setItem('minigames.installdismissed','1')}catch(e){}remove()};
  d.appendChild(x);document.body.appendChild(d)
}
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();deferred=e;
  bar('Install MiniGames as an app','Install',function(){deferred.prompt();deferred.userChoice.then(remove)})
});
window.addEventListener('appinstalled',remove);
if(/iphone|ipad|ipod/i.test(navigator.userAgent)){
  window.addEventListener('load',function(){bar('Install: tap the Share button, then Add to Home Screen.',null)})
}
})();
