/* Rules shared by all the browser code: game results, usernames, ages and how a bet is settled. */
(function(){
var LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function stat(p,g){p.games=p.games||{};return p.games[g]||(p.games[g]={w:0,l:0,d:0,net:0})}
window.MGRules={
  LINES:LINES,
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
  /* Ends the bet on the table. 'win' pays double the bet, 'draw' returns it, 'loss' keeps it. Safe to call twice. */
  settle:function(p,result){
    var pe=p.pending;
    if(!pe)return p;
    var g=stat(p,pe.game);
    if(result==='win'){p.coins+=pe.bet*2;g.w++;g.net+=pe.bet}
    else if(result==='loss'){g.l++;g.net-=pe.bet}
    else{p.coins+=pe.bet;g.d++}
    p.pending=null;
    return p
  }
};
})();
