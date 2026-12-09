/* Rules shared by all the browser code: game results, usernames, ages, bets, prizes and daily rewards. */
(function(){
var LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
var DAY=86400000;
/* Memory game prizes. p is the chance in percent. Inside a tier the amount is spread on a log scale,
   so small amounts in a tier are more likely than big ones. The Jackpot is always exactly 100,000,000. */
var TIERS=[
  {name:'Common',    p:60,  lo:1,         hi:100},
  {name:'Uncommon',  p:25,  lo:101,       hi:1000},
  {name:'Rare',      p:10,  lo:1001,      hi:10000},
  {name:'Epic',      p:3.5, lo:10001,     hi:100000},
  {name:'Legendary', p:1.2, lo:100001,    hi:9999999},
  {name:'Mythic',    p:0.2, lo:10000000,  hi:99999999},
  {name:'Jackpot',   p:0.1, lo:100000000, hi:100000000}
];
/* Seven days, then it starts again at day 1. */
var DAILY=[
  {coins:50},
  {freeBets:1},
  {gems:10},
  {coins:100},
  {freeBets:2},
  {gems:25},
  {coins:200,gems:25,freeBets:2}
];
function rand(){var a=new Uint32Array(1);(window.crypto||window.msCrypto).getRandomValues(a);return a[0]/4294967296}
function stat(p,g){p.games=p.games||{};return p.games[g]||(p.games[g]={w:0,l:0,d:0,net:0})}
window.MGRules={
  LINES:LINES,DAY:DAY,TIERS:TIERS,DAILY:DAILY,
  /* board is a 9-character string of X, O and '.'. Returns null while the game is still going. */
  tttResult:function(b){
    for(var i=0;i<LINES.length;i++){
      var l=LINES[i];
      if(b[l[0]]!=='.'&&b[l[0]]===b[l[1]]&&b[l[0]]===b[l[2]])return {winner:b[l[0]],line:l}
    }
    return b.indexOf('.')<0?{winner:'draw',line:null}:null
  },
  validUsername:function(s){return /^[A-Za-z0-9_]{3,16}$/.test(s)},
  /* iso is a yyyy-mm-dd date. Returns the age in years, or null when the date makes no sense. */
  ageOf:function(iso,now){
    var p=String(iso||'').split('-').map(Number);
    if(p.length!==3||!p[0]||!p[1]||!p[2])return null;
    now=now||new Date();
    var a=now.getFullYear()-p[0],m=now.getMonth()+1-p[1];
    if(m<0||(m===0&&now.getDate()<p[2]))a--;
    return a>=0&&a<=110?a:null
  },
  /* Only the group is ever stored, never the birthdate. Under 9 returns null (not allowed). */
  ageGroup:function(a){return a>=18?'18+':a>=13?'13-17':a>=9?'9-12':null},

  /* Puts a bet on the table. A free bet costs a token instead of coins. A bet left over from an abandoned game counts as a loss. */
  stake:function(p,game,bet,room,free){
    if(p.pending)MGRules.settle(p,'loss');
    if(free){
      if((p.freeBets||0)<1)throw new Error('nofree');
      p.freeBets--
    }else{
      if(p.coins<bet)throw new Error('funds');
      p.coins-=bet
    }
    p.pending={game:game,bet:bet,room:room||null,free:!!free};
    return p
  },
  /* Ends the bet on the table. Normal bet: 'win' pays double, 'draw' returns it, 'loss' keeps it.
     Free bet: 'win' pays the bet once (no stake to give back), 'draw' and 'loss' cost nothing. Safe to call twice. */
  settle:function(p,result){
    var pe=p.pending;
    if(!pe)return p;
    var g=stat(p,pe.game);
    if(result==='win'){p.coins+=pe.free?pe.bet:pe.bet*2;g.w++;g.net+=pe.bet}
    else if(result==='loss'){g.l++;if(!pe.free)g.net-=pe.bet}
    else{if(!pe.free)p.coins+=pe.bet;g.d++}
    p.pending=null;
    return p
  },
  /* Gives the bet (or the free-bet token) back. */
  refund:function(p){
    var pe=p.pending;
    if(!pe)return p;
    if(pe.free)p.freeBets=(p.freeBets||0)+1;else p.coins+=pe.bet;
    p.pending=null;
    return p
  },

  /* Picks a prize. r1 and r2 are random numbers from 0 up to (not including) 1; leave them out for real random. */
  rollPrize:function(r1,r2){
    if(r1===undefined)r1=rand();
    if(r2===undefined)r2=rand();
    var x=r1*100,acc=0,t=TIERS[0];
    for(var i=0;i<TIERS.length;i++){
      acc+=TIERS[i].p;
      if(x<acc||i===TIERS.length-1){t=TIERS[i];break}
    }
    var v=t.lo===t.hi?t.lo:Math.floor(Math.exp(Math.log(t.lo)+r2*(Math.log(t.hi+1)-Math.log(t.lo))));
    return {tier:t.name,coins:Math.max(t.lo,Math.min(t.hi,v))}
  },
  /* Adds a game prize to the wallet. lastPrizeAt lets the database rules see this was a prize. */
  award:function(p,game,coins,now){
    var g=stat(p,game);
    p.coins+=coins;g.w++;g.net+=coins;
    p.lastPrizeAt=now||Date.now();
    return p
  },

  /* Daily rewards. daily is {day, at}: the last day claimed (1-7) and when. */
  dailyState:function(p,now){
    now=now||Date.now();
    var d=p.daily,last=d&&d.day?d.day:0,at=d&&d.at?d.at:0;
    var next=last>=7?1:last+1,ready=!at||now>=at+DAY;
    return {next:next,last:last,ready:ready,msLeft:ready?0:at+DAY-now,reward:DAILY[next-1]}
  },
  claimDaily:function(p,now){
    now=now||Date.now();
    var s=MGRules.dailyState(p,now);
    if(!s.ready)throw new Error('early');
    var r=s.reward;
    p.coins+=r.coins||0;p.gems=(p.gems||0)+(r.gems||0);p.freeBets=(p.freeBets||0)+(r.freeBets||0);
    p.daily={day:s.next,at:now};
    return p
  }
};
})();
