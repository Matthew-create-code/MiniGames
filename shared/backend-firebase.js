/* Real backend: Google sign-in plus Firestore. Only used once shared/firebase-config.js has a config.
   Same methods as backend-local.js, so the rest of the site does not care which one it gets. */
(function(){
window.MG_BACKENDS=window.MG_BACKENDS||{};
window.MG_BACKENDS.firebase=function(cfg){
  var BASE='https://www.gstatic.com/firebasejs/10.14.1/',M=null;
  var ALPHABET='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function load(){
    if(!M){
      M=Promise.all([import(BASE+'firebase-app.js'),import(BASE+'firebase-auth.js'),import(BASE+'firebase-firestore.js')]).then(function(a){
        var app=a[0].initializeApp(cfg);
        return {auth:a[1],fs:a[2],A:a[1].getAuth(app),db:a[2].getFirestore(app)}
      })
    }
    return M
  }
  function newCode(){var s='';for(var i=0;i<5;i++)s+=ALPHABET[Math.floor(Math.random()*ALPHABET.length)];return s}
  function symOf(r,uid){return r.host.uid===uid?'X':(r.guest&&r.guest.uid===uid?'O':null)}
  /* Runs fn on the player's profile inside a transaction and saves coins, pending and games. */
  async function userTx(uid,fn){
    var m=await load(),f=m.fs,ref=f.doc(m.db,'users',uid),out=null;
    await f.runTransaction(m.db,async function(t){
      var s=await t.get(ref);
      if(!s.exists())throw new Error('noprofile');
      var p=s.data();
      p.games=p.games||{};
      fn(p);
      t.update(ref,{coins:p.coins,pending:p.pending||null,games:p.games,gems:p.gems||0,freeBets:p.freeBets||0,daily:p.daily||null,lastPrizeAt:p.lastPrizeAt||0});
      out=p
    });
    out.uid=uid;
    return out
  }
  async function roomTx(code,fn){
    var m=await load(),f=m.fs,ref=f.doc(m.db,'rooms',code),out=null;
    await f.runTransaction(m.db,async function(t){
      var s=await t.get(ref);
      if(!s.exists())throw new Error('noroom');
      var r=s.data();
      var patch=fn(r);
      patch.updatedAt=Date.now();
      t.update(ref,patch);
      out=Object.assign({},r,patch)
    });
    return out
  }
  var B={
    mode:'firebase',
    TIMEOUT:60000,
    onAuth:function(cb){
      load().then(function(m){
        m.auth.onAuthStateChanged(m.A,function(u){cb(u?{uid:u.uid,email:u.email}:null)})
      }).catch(function(){cb(null)})
    },
    signIn:async function(){
      var m=await load(),prov=new m.auth.GoogleAuthProvider();
      prov.setCustomParameters({prompt:'select_account'});
      try{await m.auth.signInWithPopup(m.A,prov)}
      catch(e){
        if(e&&(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'))return m.auth.signInWithRedirect(m.A,prov);
        throw e
      }
    },
    signOut:async function(){var m=await load();await m.auth.signOut(m.A)},
    getProfile:async function(uid){
      var m=await load(),f=m.fs,s=await f.getDoc(f.doc(m.db,'users',uid));
      if(!s.exists())return null;
      var p=s.data();p.uid=uid;p.games=p.games||{};
      return p
    },
    nameTaken:async function(lower){
      var m=await load(),f=m.fs,s=await f.getDoc(f.doc(m.db,'usernames',lower));
      return s.exists()
    },
    /* The username claim and the profile are written together, so two people can never end up with the same name. */
    createProfile:async function(uid,d){
      var m=await load(),f=m.fs,lower=d.username.toLowerCase(),nref=f.doc(m.db,'usernames',lower);
      await f.runTransaction(m.db,async function(t){
        var s=await t.get(nref);
        if(s.exists())throw new Error('taken');
        t.set(nref,{uid:uid});
        t.set(f.doc(m.db,'users',uid),{username:d.username,usernameLower:lower,displayName:d.displayName,coins:100,gems:0,freeBets:0,daily:null,lastPrizeAt:0,pending:null,games:{},createdAt:f.serverTimestamp()});
        t.set(f.doc(m.db,'private',uid),{ageGroup:d.ageGroup,createdAt:f.serverTimestamp()})
      });
      return B.getProfile(uid)
    },
    stake:function(uid,game,bet,room,free){return userTx(uid,function(p){MGRules.stake(p,game,bet,room,free)})},
    settle:function(uid,result){return userTx(uid,function(p){MGRules.settle(p,result)})},
    refund:function(uid){return userTx(uid,function(p){MGRules.refund(p)})},
    award:function(uid,game,coins){return userTx(uid,function(p){MGRules.award(p,game,coins)})},
    claimDaily:function(uid){return userTx(uid,function(p){MGRules.claimDaily(p)})},
    rescue:function(uid){return userTx(uid,function(p){if(p.coins<1&&!p.pending)p.coins=50})},
    leaderboard:async function(game){
      var m=await load(),f=m.fs;
      var q=f.query(f.collection(m.db,'users'),f.orderBy(game?'games.'+game+'.net':'coins','desc'),f.limit(10));
      var snap=await f.getDocs(q),rows=[];
      snap.forEach(function(d){
        var p=d.data(),row={uid:d.id,name:p.displayName,username:p.username,coins:p.coins};
        if(game){
          var g=(p.games||{})[game];
          if(!g)return;
          row.w=g.w;row.l=g.l;row.d=g.d;row.net=g.net
        }
        rows.push(row)
      });
      return rows
    },
    createRoom:async function(uid,name,game,bet){
      var m=await load(),f=m.fs;
      for(var i=0;i<6;i++){
        var c=newCode(),ref=f.doc(m.db,'rooms',c);
        try{
          await f.runTransaction(m.db,async function(t){
            var s=await t.get(ref);
            if(s.exists())throw new Error('exists');
            t.set(ref,{code:c,game:game,bet:bet,host:{uid:uid,name:name},guest:null,board:'.........',turn:'X',status:'waiting',winner:null,line:null,updatedAt:Date.now()})
          });
          return c
        }catch(e){if(e.message!=='exists')throw e}
      }
      throw new Error('code')
    },
    getRoom:async function(c){
      var m=await load(),f=m.fs,s=await f.getDoc(f.doc(m.db,'rooms',c));
      return s.exists()?s.data():null
    },
    watchRoom:function(c,cb){
      var off=null,dead=false;
      load().then(function(m){
        if(dead)return;
        off=m.fs.onSnapshot(m.fs.doc(m.db,'rooms',c),function(s){cb(s.exists()?s.data():null)},function(){})
      });
      return function(){dead=true;if(off)off()}
    },
    joinRoom:function(c,uid,name){
      return roomTx(c,function(r){
        if(r.status!=='waiting'||r.guest)throw new Error('started');
        if(r.host.uid===uid)throw new Error('self');
        return {guest:{uid:uid,name:name},status:'playing'}
      })
    },
    moveRoom:function(c,uid,i){
      return roomTx(c,function(r){
        if(r.status!=='playing')throw new Error('over');
        var s=symOf(r,uid);
        if(!s||s!==r.turn)throw new Error('turn');
        if(r.board[i]!=='.')throw new Error('taken');
        var b=r.board.slice(0,i)+s+r.board.slice(i+1),res=MGRules.tttResult(b);
        return res?{board:b,status:'done',winner:res.winner,line:res.line}:{board:b,turn:s==='X'?'O':'X'}
      })
    },
    claimTimeout:function(c,uid){
      return roomTx(c,function(r){
        var s=symOf(r,uid);
        if(r.status!=='playing'||!s||r.turn===s)throw new Error('turn');
        if(Date.now()-r.updatedAt<B.TIMEOUT)throw new Error('early');
        return {status:'done',winner:s,line:null}
      })
    },
    cancelRoom:async function(c,uid){
      var m=await load(),f=m.fs,ref=f.doc(m.db,'rooms',c);
      await f.runTransaction(m.db,async function(t){
        var s=await t.get(ref);
        if(s.exists()&&s.data().host.uid===uid&&s.data().status==='waiting')t.delete(ref)
      })
    }
  };
  return B
};
})();
