/* Demo backend, used until Firebase is set up in shared/firebase-config.js.
   Everything lives in this browser only. The sign-in session is per tab, so two tabs can be two players. */
(function(){
var K={users:'mg.local.users',names:'mg.local.names',rooms:'mg.local.rooms',sess:'mg.local.session'};
var ALPHABET='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function rd(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return {}}}
function wr(k,v){localStorage.setItem(k,JSON.stringify(v))}
function copy(o){return JSON.parse(JSON.stringify(o))}
function uidOf(email){var s=email.toLowerCase(),h=5381;for(var i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return 'demo'+h.toString(36)}
function session(){try{return JSON.parse(sessionStorage.getItem(K.sess))}catch(e){return null}}
function view(uid,u){var p=copy(u);p.uid=uid;return p}
function mutate(uid,fn){
  var users=rd(K.users),p=users[uid];
  if(!p)throw new Error('noprofile');
  p.games=p.games||{};
  fn(p);
  wr(K.users,users);
  return view(uid,p)
}
function rmutate(code,fn){
  var rs=rd(K.rooms),r=rs[code];
  if(!r)throw new Error('noroom');
  fn(r);
  r.updatedAt=Date.now();
  wr(K.rooms,rs);
  return copy(r)
}
function symOf(r,uid){return r.host.uid===uid?'X':(r.guest&&r.guest.uid===uid?'O':null)}
function newCode(rs){var s;do{s='';for(var i=0;i<5;i++)s+=ALPHABET[Math.floor(Math.random()*ALPHABET.length)]}while(rs[s]);return s}
var listeners=[];
var B={
  mode:'local',
  TIMEOUT:60000,
  onAuth:function(cb){listeners.push(cb);Promise.resolve().then(function(){cb(session())})},
  signIn:async function(email){
    email=String(email||'').trim();
    if(!/^\S+@\S+\.\S+$/.test(email))throw new Error('email');
    var u={uid:uidOf(email),email:email};
    sessionStorage.setItem(K.sess,JSON.stringify(u));
    listeners.forEach(function(f){f(u)});
    return u
  },
  signOut:async function(){
    sessionStorage.removeItem(K.sess);
    listeners.forEach(function(f){f(null)})
  },
  getProfile:async function(uid){var u=rd(K.users)[uid];return u?view(uid,u):null},
  nameTaken:async function(lower){return !!rd(K.names)[lower]},
  createProfile:async function(uid,d){
    var names=rd(K.names),users=rd(K.users),lower=d.username.toLowerCase();
    if(names[lower])throw new Error('taken');
    names[lower]=uid;
    users[uid]={username:d.username,usernameLower:lower,displayName:d.displayName,ageGroup:d.ageGroup,coins:100,gems:0,freeBets:0,daily:null,pending:null,games:{},createdAt:Date.now()};
    wr(K.names,names);wr(K.users,users);
    return view(uid,users[uid])
  },
  /* Takes the bet (or a free-bet token) off the player. A bet left over from an abandoned game counts as a loss. */
  stake:async function(uid,game,bet,room,free){return mutate(uid,function(p){MGRules.stake(p,game,bet,room,free)})},
  settle:async function(uid,result){return mutate(uid,function(p){MGRules.settle(p,result)})},
  refund:async function(uid){return mutate(uid,function(p){MGRules.refund(p)})},
  award:async function(uid,game,coins){return mutate(uid,function(p){MGRules.award(p,game,coins)})},
  claimDaily:async function(uid){return mutate(uid,function(p){MGRules.claimDaily(p)})},
  rescue:async function(uid){return mutate(uid,function(p){if(p.coins<1&&!p.pending)p.coins=50})},
  leaderboard:async function(game){
    var users=rd(K.users),rows=[];
    Object.keys(users).forEach(function(id){
      var p=users[id],row={uid:id,name:p.displayName,username:p.username,coins:p.coins};
      if(game){
        var g=(p.games||{})[game];
        if(!g)return;
        row.w=g.w;row.l=g.l;row.d=g.d;row.net=g.net
      }
      rows.push(row)
    });
    rows.sort(function(a,b){return game?(b.net-a.net||b.w-a.w):(b.coins-a.coins)});
    return rows.slice(0,10)
  },
  createRoom:async function(uid,name,game,bet){
    var rs=rd(K.rooms),c=newCode(rs);
    rs[c]={code:c,game:game,bet:bet,host:{uid:uid,name:name},guest:null,board:'.........',turn:'X',status:'waiting',winner:null,line:null,updatedAt:Date.now()};
    wr(K.rooms,rs);
    return c
  },
  getRoom:async function(c){var r=rd(K.rooms)[c];return r?copy(r):null},
  watchRoom:function(c,cb){
    var last;
    function tick(){
      var r=rd(K.rooms)[c]||null,s=JSON.stringify(r);
      if(s!==last){last=s;cb(r?JSON.parse(s):null)}
    }
    tick();
    var id=setInterval(tick,400);
    return function(){clearInterval(id)}
  },
  joinRoom:async function(c,uid,name){
    return rmutate(c,function(r){
      if(r.status!=='waiting'||r.guest)throw new Error('started');
      if(r.host.uid===uid)throw new Error('self');
      r.guest={uid:uid,name:name};r.status='playing'
    })
  },
  moveRoom:async function(c,uid,i){
    return rmutate(c,function(r){
      if(r.status!=='playing')throw new Error('over');
      var s=symOf(r,uid);
      if(!s||s!==r.turn)throw new Error('turn');
      if(r.board[i]!=='.')throw new Error('taken');
      r.board=r.board.slice(0,i)+s+r.board.slice(i+1);
      var res=MGRules.tttResult(r.board);
      if(res){r.status='done';r.winner=res.winner;r.line=res.line}
      else r.turn=s==='X'?'O':'X'
    })
  },
  /* The player waiting on an opponent who has gone quiet for TIMEOUT can take the win. */
  claimTimeout:async function(c,uid){
    return rmutate(c,function(r){
      var s=symOf(r,uid);
      if(r.status!=='playing'||!s||r.turn===s)throw new Error('turn');
      if(Date.now()-r.updatedAt<B.TIMEOUT)throw new Error('early');
      r.status='done';r.winner=s;r.line=null
    })
  },
  cancelRoom:async function(c,uid){
    var rs=rd(K.rooms),r=rs[c];
    if(r&&r.host.uid===uid&&r.status==='waiting'){delete rs[c];wr(K.rooms,rs)}
  }
};
window.MG_BACKENDS=window.MG_BACKENDS||{};
window.MG_BACKENDS.local=function(){return B};
})();
