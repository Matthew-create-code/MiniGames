/* Accounts for every MiniGame. Include this after rules.js and the two backend files.
   It shows a sign-in / profile screen over the page until the player is signed in with a finished profile,
   then exposes the MG object: MG.ready, MG.me(), MG.coins(), MG.stake(), MG.settle(), MG.rooms, MG.mountLeaderboard() ... */
(function(){
var cfg=window.MG_FIREBASE;
var useFb=!!(cfg&&cfg.apiKey&&window.MG_BACKENDS&&window.MG_BACKENDS.firebase);
var backend=useFb?window.MG_BACKENDS.firebase(cfg):window.MG_BACKENDS.local();
var pendingNote='',user=null,profile=null,subs=[],blocked=false,gateEl=null,readyDone=false,resolveReady,authRun=0;
var MG=window.MG={backend:backend,demo:!useFb,TIMEOUT:backend.TIMEOUT};
MG.ready=new Promise(function(r){resolveReady=r});

/* ---------- small helpers ---------- */
function h(tag,props){
  var e=document.createElement(tag);
  props=props||{};
  for(var k in props){
    if(k==='text')e.textContent=props[k];
    else if(k==='on'){for(var ev in props.on)e.addEventListener(ev,props.on[ev])}
    else e.setAttribute(k,props[k])
  }
  for(var i=2;i<arguments.length;i++){
    var c=arguments[i];
    if(c===null||c===undefined)continue;
    e.appendChild(typeof c==='string'?document.createTextNode(c):c)
  }
  return e
}
function emit(){subs.forEach(function(f){try{f(profile)}catch(e){}})}
function setP(p){profile=p;emit();return p}

var css=document.createElement('style');
css.textContent=
'.gate{position:fixed;inset:0;z-index:1000;background:var(--blue);overflow:auto}'+
'.msg{min-height:1.4em;margin-top:6px;font-weight:600;font-size:.95rem}'+
'.msg.bad{color:#B3261E}.msg.good{color:#0B7A4B}'+
'.demo{background:rgba(255,201,51,.35);border-radius:12px;padding:10px 12px;font-weight:600}'+
'.acct{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:2px 0 6px}'+
'.acct .who2{display:flex;flex-direction:column;line-height:1.2;margin-right:auto;min-width:0}'+
'.acct .who2 small{opacity:.8;font-weight:600}'+
'.acct .out{border:2px solid currentColor;border-radius:999px;padding:7px 14px;font-weight:700;font-size:.9rem}'+
'.lbname small{opacity:.6;font-weight:600;margin-left:4px}'+
'tr.me td{background:rgba(35,64,224,.08)}';
document.head.appendChild(css);

/* ---------- player actions used by the games ---------- */
MG.onChange=function(fn){subs.push(fn)};
MG.me=function(){return profile};
MG.coins=function(){return profile?profile.coins:0};
MG.refresh=async function(){return setP(await backend.getProfile(user.uid))};
MG.stake=async function(game,bet,room){return setP(await backend.stake(user.uid,game,bet,room))};
MG.settle=async function(result){return setP(await backend.settle(user.uid,result))};
MG.refund=async function(){return setP(await backend.refund(user.uid))};
MG.rescue=async function(){return setP(await backend.rescue(user.uid))};
MG.leaderboard=function(game){return backend.leaderboard(game)};
MG.signOut=function(){return backend.signOut().then(function(){location.reload()})};
MG.rooms={
  /* Makes a room and puts the host's bet on the table. */
  create:async function(game,bet){
    if(profile.coins<bet)throw new Error('funds');
    var code=await backend.createRoom(user.uid,profile.displayName,game,bet);
    try{await MG.stake(game,bet,code)}
    catch(e){await backend.cancelRoom(code,user.uid).catch(function(){});throw e}
    return code
  },
  /* Checks the room, puts the guest's bet on the table, then sits down. Gives the bet back if sitting down fails. */
  join:async function(code){
    code=String(code||'').trim().toUpperCase();
    var r=await backend.getRoom(code);
    if(!r)throw new Error('noroom');
    if(r.status!=='waiting'||r.guest)throw new Error('started');
    if(r.host.uid===user.uid)throw new Error('self');
    if(profile.coins<r.bet)throw new Error('funds');
    await MG.stake(r.game,r.bet,code);
    try{return await backend.joinRoom(code,user.uid,profile.displayName)}
    catch(e){await MG.refund();throw e}
  },
  get:function(code){return backend.getRoom(code)},
  watch:function(code,cb){return backend.watchRoom(code,cb)},
  move:function(code,i){return backend.moveRoom(code,user.uid,i)},
  claim:function(code){return backend.claimTimeout(code,user.uid)},
  cancel:async function(code){await backend.cancelRoom(code,user.uid);await MG.refund()}
};

/* ---------- screens shown over the page ---------- */
function openGate(){
  if(!gateEl){gateEl=h('div',{class:'gate'});document.body.appendChild(gateEl)}
  gateEl.innerHTML='';
  var w=h('div',{class:'wrap'},h('h1',{text:'MiniGames'}));
  gateEl.appendChild(w);
  return w
}
function closeGate(){if(gateEl){gateEl.remove();gateEl=null}}
function showMessage(title,text,btnText,onClick){
  var w=openGate();
  var p=h('section',{class:'panel'},h('h2',{text:title}),h('p',{text:text}));
  if(btnText)p.appendChild(h('div',{class:'actions'},h('button',{type:'button',class:'btn',text:btnText,on:{click:onClick}})));
  w.appendChild(p)
}
function showBlocked(){
  showMessage('MiniGames is for ages 9 and up','No account was made. Come back when you are 9.','Back to sign in',function(){location.reload()})
}
function showSignIn(note){
  var w=openGate();
  var err=h('p',{class:'err',role:'alert',text:note||''});
  var p=h('section',{class:'panel'},h('h2',{text:'Welcome to MiniGames'}),h('p',{class:'muted',text:'Log in to pick up where you left off, or create an account. Your coins, wins and leaderboard spot are saved to it.'}));
  var email=null;
  if(MG.demo){
    p.appendChild(h('p',{class:'note demo',text:'Demo mode: online accounts are not switched on yet, so this sign-in only exists in this browser.'}));
    email=h('input',{type:'email',id:'mg-email',placeholder:'you@example.com',autocomplete:'email'});
    p.appendChild(h('label',{for:'mg-email'},'Email'));
    p.appendChild(email)
  }
  var login=h('button',{type:'button',class:'btn',id:'mg-login',text:MG.demo?'Log in':'Log in with Google'});
  var signup=h('button',{type:'button',class:'btn alt',id:'mg-signup',text:MG.demo?'Create account':'Create account with Google'});
  function go(intent){
    err.textContent='';login.disabled=true;signup.disabled=true;
    try{sessionStorage.setItem('mg.intent',intent)}catch(e){}
    backend.signIn(email?email.value:undefined).catch(function(e){
      var c=e&&(e.code||e.message);
      if(c==='email')err.textContent='Enter a valid email address.';
      else if(c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request')err.textContent='';
      else err.textContent='Sign-in failed. Try again.'
    }).then(function(){login.disabled=false;signup.disabled=false})
  }
  login.addEventListener('click',function(){go('login')});
  signup.addEventListener('click',function(){go('signup')});
  if(email)email.addEventListener('keydown',function(e){if(e.key==='Enter')go('login')});
  p.appendChild(err);
  p.appendChild(h('div',{class:'actions'},login));
  p.appendChild(h('div',{class:'actions'},signup));
  w.appendChild(p)
}
function showProfileSetup(){
  if(blocked){showBlocked();return}
  var w=openGate();
  var dn=h('input',{id:'mg-dn',maxlength:'20',autocomplete:'nickname',placeholder:'Shown on leaderboards'});
  var un=h('input',{id:'mg-un',maxlength:'16',autocapitalize:'none',autocomplete:'off',spellcheck:'false',placeholder:'Pick a username'});
  var dob=h('input',{id:'mg-dob',type:'date',max:new Date().toISOString().slice(0,10)});
  var unMsg=h('p',{class:'msg'});
  var err=h('p',{class:'err',role:'alert'});
  var btn=h('button',{type:'button',class:'btn',text:'Create account'});
  var timer=null,seq=0;
  function say(text,cls){unMsg.textContent=text;unMsg.className='msg'+(cls?' '+cls:'')}
  function checkName(){
    var v=un.value.trim();
    clearTimeout(timer);
    if(!v){say('');return}
    if(!MGRules.validUsername(v)){say('Use 3 to 16 letters, numbers or underscores.','bad');return}
    var mine=++seq;
    timer=setTimeout(function(){
      backend.nameTaken(v.toLowerCase()).then(function(t){
        if(mine!==seq)return;
        if(t)say('Username already exists','bad');else say('Username is available','good')
      }).catch(function(){if(mine===seq)say('')})
    },350)
  }
  un.addEventListener('input',checkName);
  btn.addEventListener('click',async function(){
    err.textContent='';
    var name=dn.value.trim().replace(/\s+/g,' '),uname=un.value.trim();
    if(!name){err.textContent='Enter a display name.';return}
    if(!MGRules.validUsername(uname)){err.textContent='Use 3 to 16 letters, numbers or underscores for the username.';return}
    var age=MGRules.ageOf(dob.value);
    if(age===null){err.textContent='Enter your birthdate.';return}
    var group=MGRules.ageGroup(age);
    if(!group){blocked=true;backend.signOut().then(showBlocked);return}
    btn.disabled=true;
    try{
      profile=await backend.createProfile(user.uid,{username:uname,displayName:name,ageGroup:group});
      finish()
    }catch(e){
      if(e&&e.message==='taken'){say('Username already exists','bad');err.textContent='That username is taken. Pick another one.'}
      else err.textContent='Could not create your account. Check your connection and try again.'
    }
    btn.disabled=false
  });
  w.appendChild(h('section',{class:'panel'},
    h('h2',{text:'Set up your account'}),
    h('label',{for:'mg-dn'},'Display name'),dn,
    h('label',{for:'mg-un'},'Username'),un,unMsg,
    h('label',{for:'mg-dob'},'Birthdate'),dob,
    h('p',{class:'note muted',text:'MiniGames is for ages 9 and up. We use your birthdate once to check your age and only keep your age group.'}),
    err,
    h('div',{class:'actions'},btn),
    h('div',{class:'actions'},h('button',{type:'button',class:'btn alt',text:'Use a different account',on:{click:function(){MG.signOut()}}}))
  ))
}
function finish(){
  closeGate();
  if(!readyDone){readyDone=true;resolveReady(profile)}
  emit()
}

/* ---------- sign-in state ---------- */
backend.onAuth(async function(u){
  var run=++authRun;
  user=u;
  if(!u){profile=null;var n=pendingNote;pendingNote='';if(blocked)showBlocked();else showSignIn(n);return}
  showMessage('Loading your account','One moment.');
  var p;
  try{p=await backend.getProfile(u.uid)}
  catch(e){
    if(run===authRun)showMessage('Could not load your account','Check your connection and try again.','Try again',function(){location.reload()});
    return
  }
  if(run!==authRun)return;
  var intent=null;
  try{intent=sessionStorage.getItem('mg.intent');sessionStorage.removeItem('mg.intent')}catch(e){}
  if(p){profile=p;finish()}
  else if(intent==='login'){pendingNote='No account found for that sign-in. Choose Create account to make one.';backend.signOut()}
  else showProfileSetup()
});

/* ---------- pieces games can drop into a page ---------- */
MG.mountAccount=function(el){
  function draw(){
    el.innerHTML='';
    if(!profile)return;
    el.className='acct';
    el.appendChild(h('span',{class:'who2'},h('b',{text:profile.displayName}),h('small',{text:'@'+profile.username})));
    el.appendChild(h('span',{class:'bal'},h('i',{class:'coin'}),String(profile.coins)));
    el.appendChild(h('button',{type:'button',class:'out',text:'Sign out',on:{click:function(){MG.signOut()}}}))
  }
  MG.onChange(draw);
  MG.ready.then(draw)
};
/* game is a game id for that game's board, or null for the richest-players board. */
MG.mountLeaderboard=function(el,game){
  var tab=game?'game':'rich',token=0;
  function draw(){
    var mine=++token;
    el.innerHTML='';
    if(game){
      var tabs=h('div',{class:'tabs'});
      [['game','This game'],['rich','Richest']].forEach(function(t){
        tabs.appendChild(h('button',{type:'button',text:t[1],class:tab===t[0]?'':'ghost',on:{click:function(){tab=t[0];draw()}}}))
      });
      el.appendChild(tabs)
    }
    var body=h('div',{},h('p',{class:'muted',text:'Loading...'}));
    el.appendChild(body);
    MG.leaderboard(tab==='game'?game:null).then(function(rows){
      if(mine!==token)return;
      body.innerHTML='';
      if(!rows.length){body.appendChild(h('p',{class:'muted',text:'Nobody has played yet. Win a game to take the top spot.'}));return}
      var t=h('table',{}),hr=h('tr',{});
      (tab==='game'?['#','Player','W','L','D','Net']:['#','Player','Coins']).forEach(function(x){hr.appendChild(h('th',{text:x}))});
      t.appendChild(hr);
      rows.forEach(function(r,i){
        var tr=h('tr',{class:profile&&r.uid===profile.uid?'me':''});
        tr.appendChild(h('td',{text:String(i+1)}));
        tr.appendChild(h('td',{class:'lbname'},r.name||r.username,h('small',{text:'@'+r.username})));
        if(tab==='game'){
          tr.appendChild(h('td',{text:String(r.w)}));tr.appendChild(h('td',{text:String(r.l)}));tr.appendChild(h('td',{text:String(r.d)}));
          tr.appendChild(h('td',{class:r.net>0?'pos':r.net<0?'neg':'',text:(r.net>0?'+':'')+r.net}))
        }else tr.appendChild(h('td',{class:'coins',text:String(r.coins)}));
        t.appendChild(tr)
      });
      body.appendChild(t)
    }).catch(function(){
      if(mine===token){body.innerHTML='';body.appendChild(h('p',{class:'muted',text:'The leaderboard could not load. Try again in a moment.'}))}
    })
  }
  el.redraw=draw;
  MG.ready.then(draw)
};
})();
