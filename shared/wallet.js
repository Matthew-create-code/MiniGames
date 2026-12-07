/* Shared coin wallet + leaderboard for every MiniGame. Data lives in localStorage on this device. */
(function(){
var KEY='minigames.v1',START=100;
function load(){try{var d=JSON.parse(localStorage.getItem(KEY));if(d&&d.players)return d}catch(e){}return {players:{}}}
function save(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
function clean(n){return String(n||'').trim().slice(0,16)}
function player(d,name){return d.players[name]||(d.players[name]={coins:START,games:{}})}
function stats(p,game){return p.games[game]||(p.games[game]={w:0,l:0,d:0,net:0})}
function cell(tr,text,cls){var td=document.createElement('td');td.textContent=text;if(cls)td.className=cls;tr.appendChild(td)}
var MG={
START:START,
clean:clean,
get:function(name){name=clean(name);if(!name)return null;var d=load();var had=!!d.players[name];var p=player(d,name);if(!had)save(d);return p},
coins:function(name){var p=load().players[clean(name)];return p?p.coins:START},
/* Call when a round starts: takes the bet out of the wallet. Quitting mid-game forfeits it. */
stake:function(game,name,bet){
  name=clean(name);var d=load();var p=player(d,name);
  if(p.pending){var s0=stats(p,p.pending.game);s0.l++;s0.net-=p.pending.bet;p.pending=null}
  if(p.coins<bet){save(d);return false}
  p.coins-=bet;p.pending={game:game,bet:bet};save(d);return true
},
/* Call when a round ends. result: 'win' | 'loss' | 'draw'. Win pays double the bet, draw returns it. */
settle:function(game,name,result,bet){
  name=clean(name);var d=load();var p=player(d,name);var g=stats(p,game);
  var staked=!!p.pending;p.pending=null;
  if(result==='win'){p.coins+=staked?bet*2:bet;g.w++;g.net+=bet}
  else if(result==='loss'){if(!staked)p.coins=Math.max(0,p.coins-bet);g.l++;g.net-=bet}
  else{if(staked)p.coins+=bet;g.d++}
  save(d);return p.coins
},
/* Broke players (0 coins) can claim 50 coins to keep playing. */
rescue:function(name){name=clean(name);var d=load();var p=d.players[name];if(p&&p.coins<1&&!p.pending){p.coins=50;save(d);return true}return false},
leaderboard:function(game){
  var d=load(),rows=[];
  Object.keys(d.players).forEach(function(n){
    var p=d.players[n];
    if(game){var g=p.games[game];if(!g)return;rows.push({name:n,coins:p.coins,w:g.w,l:g.l,d:g.d,net:g.net})}
    else rows.push({name:n,coins:p.coins})
  });
  rows.sort(function(a,b){return game?(b.net-a.net||b.w-a.w):(b.coins-a.coins)});
  return rows.slice(0,10)
},
/* Call MG.mountLeaderboard(element,'game-id') in every game. Pass null for a global coins board. */
mountLeaderboard:function(el,game){
  var tab=game?'game':'rich';
  function draw(){
    el.innerHTML='';
    if(game){
      var tabs=document.createElement('div');tabs.className='tabs';
      [['game','This game'],['rich','Richest']].forEach(function(t){
        var b=document.createElement('button');b.type='button';b.textContent=t[1];b.className=tab===t[0]?'':'ghost';
        b.onclick=function(){tab=t[0];draw()};tabs.appendChild(b)
      });
      el.appendChild(tabs)
    }
    var rows=MG.leaderboard(tab==='game'?game:null);
    if(!rows.length){var p=document.createElement('p');p.className='muted';p.textContent='Nobody has played yet. Win a game to take the top spot.';el.appendChild(p);return}
    var t=document.createElement('table'),hr=document.createElement('tr');
    (tab==='game'?['#','Player','W','L','D','Net']:['#','Player','Coins']).forEach(function(h){var th=document.createElement('th');th.textContent=h;hr.appendChild(th)});
    t.appendChild(hr);
    rows.forEach(function(r,i){
      var tr=document.createElement('tr');cell(tr,String(i+1));cell(tr,r.name);
      if(tab==='game'){cell(tr,r.w);cell(tr,r.l);cell(tr,r.d);cell(tr,(r.net>0?'+':'')+r.net,r.net>0?'pos':r.net<0?'neg':'')}
      else cell(tr,r.coins,'coins');
      t.appendChild(tr)
    });
    el.appendChild(t)
  }
  draw();el.redraw=draw
}
};
window.MG=MG;
/* Every game that includes wallet.js also becomes an installable app. */
try{var cs=document.currentScript;if(cs&&cs.src){var ps=document.createElement('script');ps.src=cs.src.replace('wallet.js','pwa.js');document.head.appendChild(ps)}}catch(e){}
})();
