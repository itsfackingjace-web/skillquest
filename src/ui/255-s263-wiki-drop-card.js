// ---- 263. Wiki > Drop Card (Nov 20, Jace: "Make sure there's a Drop Card tab in the wiki as well") ----
// The guide's pages (254's SQBINDER.GP), then every card by group with its picture, stats and where it drops (each links to its
// item page), then every pet card's cost, stats and power. Search finds the cards by name like any item (they're in INAME).
(()=>{const W=window.SQWK,B=window.SQBINDER,D=window.SQDROPCARD;if(!W||!W.h||!B||!D)return;const H=W.h,E=H.E,WK2=H.WK2,TABS=H.tabs;
 const card=(t,h)=>'<div class="c"><div class="tx">'+(t?'<b>'+t+'</b><br>':'')+h+'</div></div>';
 const C=(t,h)=>({t:t+' '+h.replace(/<[^>]+>/g,' '),h:card(E(t),h)}),HD=t=>({t:'',h:'<h3>'+E(t)+'</h3>',head:1});
 if(!TABS.some(t=>t[0]==='dropcard')){const i=TABS.findIndex(t=>t[0]==='brew');TABS.splice(i<0?TABS.length:i+1,0,['dropcard','Drop Card'])}
 const ico=k=>{try{return H.icon(k)}catch(e){return''}};
 const short=n=>String(n||'').replace(/^(Drop|Pet) Card: /,'');
 const FROM={reg:'Beat that monster: 1%',tree:'Chop that tree: 1%',world:'Beat it (everyone who fought rolls): 1%',dungeon:'Beat it: 1%',island:'Beat it (everyone who fought rolls): 1%',
  guild:'Beat it (everyone who fought rolls): 1%',potion:'Brew that potion: 1%',forage:'Pick it: 1%'};
 const GROUPS=[['reg','Monster cards'],['tree','Tree cards (Mana)'],['world','World boss cards'],['dungeon','Dungeon boss cards'],['island','Island boss cards'],['guild','Guild boss cards'],['potion','Potion cards (spells)'],['forage','Forage cards (spells)']];
 const row=(k,n,d,from)=>'<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><img alt="" src="'+ico(k)+'" style="width:28px;height:28px;image-rendering:pixelated;flex-shrink:0"><span><span class="lk" data-wkp="item:'+E(k)+'">'+E(short(n))+'</span> <small>'+E(d)+(from?' · '+E(from):'')+'</small></span></div>';
 // Nov 28 (Jace: "boss cards' full abilities should be listed but aren't"): monster and boss cards show their cost, and boss cards
 // their power in full (261's SQDCE.POW, keywords spelled out); Poison and Freeze are explained with the other keywords
 const KW=t=>{t=String(t||'').trim();if(!t)return'';
  t=t.replace(/^Charge$/,'Charge: it can attack the turn it\'s played').replace(/^Guard$/,'Guard: it must be attacked first').replace(/^Guard\. /,'Guard: it must be attacked first. ')
   .replace(/^Last word: /,'Last word (when it falls): ').replace(/^Arrival: /,'Arrival (when it\'s played): ')
   .replace(/^Poisons what it damages$/,'Poisons what it damages: a poisoned monster takes 1 damage at the start of each of its turns')
   .replace(/^Freezes what it hits$/,'Freezes what it hits: a frozen monster can\'t attack on its next turn').replace(/while it's here$/,'while it\'s on the table')
   .replace(/^(Guard: it must be attacked first\. )Attackers take 1 damage$/,'$1Monsters that attack it take 1 damage').replace(/^Takes 1 less damage$/,'It takes 1 less damage from every hit')
   .replace(/^Grows \+1\/\+1 at the end of your turn$/,'At the end of your turn it grows +1 HP and +1 ATK').replace(/^End of your turn: heal your hero 2$/,'At the end of your turn, heal your hero 2 HP');
  return t.replace(/\.?$/,'.')};
 const monRow=c=>{let cd=null;try{cd=window.SQDCE&&SQDCE.card(c.key)}catch(e){self.SQERR&&SQERR(e,'255-1')}
  const st=cd&&cd.kind==='mon'?'Cost '+cd.cost+' · '+cd.hp+' HP '+cd.atk+' ATK':c.d;let pw='';try{pw=window.SQDCE&&SQDCE.POW&&SQDCE.POW[c.k]||''}catch(e){self.SQERR&&SQERR(e,'255-2')}
  return'<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><img alt="" src="'+ico(c.key)+'" style="width:28px;height:28px;image-rendering:pixelated;flex-shrink:0"><span><span class="lk" data-wkp="item:'+E(c.key)+'">'+E(short(c.n))+'</span> <small>'+E(st)+' · '+E(FROM[c.g]||'')+'</small>'+(pw?'<br><small><b>Power:</b> '+E(KW(pw))+'</small>':'')+'</span></div>'};
 WK2.dropcard=()=>{const out=[C('Drop Card','A card game played with cards you find all over SkillQuest. Every card goes into your <b>Card Binder</b> (the CARDS tab in your bag; cards stay with you when you fall), where you build up to 3 decks. Buy <b>Drop Card for Dummies</b> at the General Store in Hollow Village (1 gold) to read this guide in your bag. Play your deck against <b>Ace the Card Sharp</b> next to the chess table in Hollow Village (Easy, Normal or Hard; a win pays 50 / 150 / 400 gold, a tenth after the first win of the day). Play other players too: stand next to someone, tap their name and choose PLAY DROP CARD.')];
  for(const[t,h]of B.GP)out.push(C(t,h));
  const all=Object.values(D.CARDS),own=all.filter(c=>(inv[c.key]|0)>0).length;
  out.push(HD('Every card'));out.push(C('Your collection','You have found <b>'+own+'</b> of '+all.length+' cards (plus a Pet Card for every pet).'));
  out.push(C('More keywords','<b>Poison</b>: a poisoned monster takes 1 damage at the start of each of its turns, until it falls. <b>Freeze</b>: a frozen monster can\'t attack on its next turn. Boss cards cost 1 more than a monster with the same HP and ATK, and each has a power of its own (listed with every boss card below).'));
  out.push(C('Shiny cards','1 in 50 cards that drop is <b>shiny</b>: the same card in inverted colours. It plays exactly like the normal one and sells for 10 times as much.'));
  for(const[g,t]of GROUPS){const L=all.filter(c=>c.g===g);if(L.length)out.push(C(t,L.map(c=>['potion','forage','tree'].includes(g)?row(c.key,c.n,c.d,FROM[g]):monRow(c)).join('')))}
  const pets=Object.keys(B.PET).sort((a,b)=>String(INAME[a]).localeCompare(String(INAME[b])));
  out.push(C('Pet cards','Release a pet from your bag (tap RELEASE twice) and you always get its card. Put pet cards in your deck; when you draw one, pay its cost to summon it beside your hero (up to 3). It fights like a monster and its power works while it\'s out.'+pets.map(k=>row(k,INAME[k],String(IDESC[k]||'').replace(/^Pet card · /,''),'')).join('')));
  return out};
 // Nov 28 (Jace's screenshot: "Drop Card: Demon · 7HP 7ATK · How to get it: Not found anywhere yet"): a card's own wiki page says what the
 // card does (cost, HP and ATK, its power or spell) and where it drops, at the card's real rate (253's rateOf), with the shiny and
 // bad-luck rules; pet cards say to release the pet
 const an=w=>(/^[aeiou]/i.test(w)?'an ':'a ')+w;
 const WHERE={reg:n=>'beat '+an(n)+' (any you fight)',tree:n=>'chop '+an(n.toLowerCase()+' tree'),world:n=>'beat the '+n+' (world boss; everyone who fought gets a roll)',dungeon:n=>'beat the '+n+' at the bottom of its dungeon',
  island:n=>'beat '+n+' (island boss; everyone who fought gets a roll)',guild:n=>'beat the '+n+' (guild boss; everyone who fought gets a roll)',potion:n=>'brew '+an(n.toLowerCase()),forage:n=>'pick '+n.toLowerCase()};
 const pctT=r=>{const v=(+r||0)*100;return(v>=1?Math.round(v*10)/10:Math.round(v*100)/100)+'%'};
 function cardInfo(k){const C=D.ITEM&&D.ITEM[k];if(!C)return null;let cd=null;try{cd=window.SQDCE&&SQDCE.card(C.key)}catch(e){self.SQERR&&SQERR(e,'255-3')}
  const n=short(C.n),sh=k===C.sh;let what='';
  if(cd&&cd.kind==='mon'){let pw='';try{pw=SQDCE.POW&&SQDCE.POW[C.k]||''}catch(e){self.SQERR&&SQERR(e,'255-4')}
   what='<b>'+(cd.boss?'Boss':'Monster')+' card</b> · Cost '+cd.cost+' · '+cd.hp+' HP · '+cd.atk+' ATK'+(pw?'<br><b>Power:</b> '+E(KW(pw)):'')+(cd.boss?'<br><small>Boss cards cost 1 more than a monster with the same HP and ATK.</small>':'')}
  else if(cd&&cd.kind==='spell')what='<b>Spell card</b> · Cost '+cd.cost+'<br>'+E(KW(String(C.d||'').replace(/^Cost\s*\d+\s*·?\s*/i,'')))+'<br><small>Play it from your hand, then it\'s gone.</small>';
  else if(cd&&cd.kind==='tree')what='<b>Tree card</b> · '+cd.mana+' Mana<br><small>Plant it in your Grove (one tree a turn) and chop it to pay for your cards; its stump grows back next turn.</small>';
  let r=.01;try{r=D.rateOf(C.k)}catch(e){self.SQERR&&SQERR(e,'255-5')}
  const get=[];if(WHERE[C.g])get.push('<b>Card drop</b>: '+E(WHERE[C.g](n))+': '+pctT(r)+(sh?', and 1 in '+(D.SHINY||50)+' of those is this shiny one':'')+'.');
  if(!sh)get.push('<small>1 in '+(D.SHINY||50)+' cards that drop is the shiny version. Bad luck is capped: after '+(D.PITYN||200)+' card rolls in a row without a card, the next roll always gives one.</small>');
  return{what,get,sh,base:C.key}}
 {const _pi=W.pages&&W.pages.item;if(_pi)W.pages.item=k=>{let info=null;try{info=cardInfo(k)}catch(e){self.SQERR&&SQERR(e,'255-6')}
   if(info){const G=window.SQWIKIGET=window.SQWIKIGET||{};G[k]=info.get}
   else if(/^pc_/.test(k)&&B.PET&&B.PET[k]){const G=window.SQWIKIGET=window.SQWIKIGET||{};G[k]=['<b>Release a pet</b>: release '+E(an(String(INAME[B.PET[k].pk]||short(INAME[k])).replace(/\s*\(pet\)$/i,'').toLowerCase()))+' from your bag (tap RELEASE twice) and you always get its card.']}
   let h=_pi(k);if(info&&info.what){const i=h.indexOf('</div></div>');if(i>=0)h=h.slice(0,i+12)+card('The card',info.what+(info.sh?'<br><small>A shiny card plays exactly like '+E(short(INAME[info.base]||''))+' and sells for 10 times as much.</small>':''))+h.slice(i+12)}
   return h}}
 window.SQWKDROPCARD=true})();
