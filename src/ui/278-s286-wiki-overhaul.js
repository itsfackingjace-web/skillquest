// ---- 286. The wiki, Nov 24 (Jace: "the wiki is in need of some serious work") ----
// 075 now groups the tabs into sections (WK_SECT), draws them as a list on the left (a row on phones, with the section's pages under
// it), puts a title over each tab and has the new look. This section adds:
//  - Home: what's new, your next steps, what you unlock next, what you unlocked lately, skills you haven't tried, every section.
//  - Getting started > Controls: the controls table and tips that used to sit on Home.
//  - Items: groups (weapons, armour, tools, ...) with counts; +1/+2/+3 and worn copies are no longer listed on their own (an item's
//    page lists its upgrades). Search still finds every item.
//  - Item pages: a Gear card (slot, stats, what it needs, how long it lasts, the upgrades), and for axes the time each tree takes.
//  - Skills: Woodcutting's training list has void trees and the seconds each tree takes (277's axe power and toughness).
//  - Descriptions fixed where the game changed: axes (277), the furnace and anvil, iron ore, cores (274 upgrades boss gear now);
//    "Your block chance now" (084, right for tooltips) is left out of wiki pages.
(()=>{const W=window.SQWK;if(!W||!W.h)return;const H=W.h,E=H.E,WK2=H.WK2,TABS=H.tabs,PG=W.pages;
 const st=()=>W.state;
 const nm=k=>H.name(k),ico=k=>{try{return H.icon(k)}catch(e){return''}},lnk=k=>H.link(k);
 const card=(t,h,cls)=>'<div class="c'+(cls?' '+cls:'')+'"><div class="tx">'+(t?'<b>'+t+'</b><br>':'')+h+'</div></div>';
 const fmt=v=>(Math.round((+v||0)*10)/10).toLocaleString('en-US');
 const css=document.createElement('style');css.textContent=`
#sqwk .wkhome{display:grid;grid-template-columns:1fr;gap:12px}
@media(min-width:1000px){#sqwk .wkhome{grid-template-columns:1.25fr 1fr}#sqwk .wkhome .wide{grid-column:1/-1}}
#sqwk .wkhome .c{margin:0}#sqwk .wkhome>div:not(.wide):not(.wkhero){display:flex;flex-direction:column;gap:12px}#sqwk .wkhome .nx{margin:0}
#sqwk .wkhero{display:flex;flex-wrap:wrap;gap:12px;align-items:stretch;justify-content:space-between;background:#26324e;color:#fff;padding:14px 16px;border:2px solid #141c32;box-shadow:0 3px 0 #141c32}
#sqwk .wkhero h2{margin:0;color:#ffd86a;font-size:24px;letter-spacing:.04em;text-shadow:2px 2px 0 #10182c}#sqwk .wkhero p{margin:6px 0 0;color:#d8e2f6;font-size:14px;max-width:560px}
#sqwk .wkhero button{text-align:left;font-family:inherit;font-weight:600;font-size:12px;padding:8px 12px;border:2px solid #ffd86a;background:#33426a;color:#ffd86a;cursor:pointer;max-width:340px}
#sqwk .wkhero button b{display:block;color:#fff;font-size:14px;margin-top:2px}#sqwk .wkhero button:hover{background:#3c4e7c}
#sqwk .wkup td{padding:6px 8px}#sqwk .wkup .lv{white-space:nowrap;font-weight:700;color:#1c2848}
#sqwk .wkpbar{height:8px;background:#e3e9f3;border:1px solid #c9d3e4;margin-top:3px}#sqwk .wkpbar i{display:block;height:100%;background:#5878b8}
#sqwk .wkchips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
#sqwk .wkchips button{font-family:inherit;font-weight:700;font-size:12px;padding:5px 9px;border:2px solid #b8c4da;background:#fff;color:#2c3a5c;cursor:pointer}#sqwk .wkchips button:hover{border-color:#3c5898}
#sqwk .wkchips button.on{background:#26324e;color:#fff;border-color:#26324e}#sqwk .wkchips button small{opacity:.7;margin-left:4px}
#sqwk .wkil{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-top:6px}
#sqwk .wkil .c{margin:0;padding:8px 10px;align-items:center}#sqwk .wkil .c small{display:block;line-height:1.35;margin-top:2px}
#sqwk .wkgear td:first-child{width:120px;color:#5a6680;font-weight:700}`;document.head.appendChild(css);
 const addTab=(k,n,after)=>{if(TABS.some(t=>t[0]===k))return;const i=TABS.findIndex(t=>t[0]===after);TABS.splice(i<0?TABS.length:i+1,0,[k,n])};
 // ---------------- descriptions that no longer match the game ----------------
 const setDesc=(k,v)=>{try{Object.defineProperty(IDESC,k,{configurable:true,enumerable:true,writable:true,value:v});if(window.SQUPGRADE&&SQUPGRADE.rewrap)SQUPGRADE.rewrap(k)/* keeps 274's upgrade levels at the end */}catch(e){self.SQERR&&SQERR(e,'278-2')}};
 function fixDescs(){try{const C=window.SQCHOP;if(C){const AX={eq_axe1:1,eq_axe2:2,eq_axe3:3,eq_axe4:4,eq_axe6:6,eq_axe7:7,eq_axe9:9};
    for(const k in AX){if(!EQ[k])continue;const p=C.POW[AX[k]]||1,W2=window.SQWC,ch=t=>W2&&W2.chops?+W2.fmtC(W2.chops(t,p)):Math.ceil(t/p),yew=ch(C.TOUGH.yew),tree=ch(C.TOUGH.tree);/* Nov 29: the felling chop is shorter, so chops can be 6.7 */const q=EQ[k].rq2||EQ[k].req;
     setDesc(k,'Chopping power '+p+': every chop takes '+p+' off a tree\'s toughness, so a plain tree falls in '+tree+' chop'+(tree!==1?'s':'')+' and a yew in '+yew+'. '+(q&&q.l?'Needs '+SKN[q.s]+' '+q.l+'. ':'')+'A tool for your tool belt: equip it from your Bag or the equipment screen.')}}
   const IR={furnace:'Smelt ore into bars (iron, steel, gold, mithril, adamant and meteorite), like the blacksmith\'s furnace. Place it in your house, castle or backyard, then face it and press HIT.',
    anvil:'Forge weapons, armour, tools, bows, arrows and wands from bars, like the blacksmith\'s anvil. Place it in your house, castle or backyard, then face it and press HIT.',
    iron:'From iron veins (Mining 5), with a stone pickaxe or better. Smelt it into iron bars at a furnace.',
    ibar:'Smelted iron. Forge it into daggers, armour, tools, arrows and bows at an anvil.'};
   for(const k in IR)if(INAME[k])setDesc(k,IR[k]);
   const CO={core_briar:'the Flame crown and the Spider hood and robe',core_ember:'the Warlord\'s blade',core_frost:'the Stone sledgehammer',core_silver:'the Outlaw\'s hat',core_void:'the Void wand'};
   for(const k in CO)if(INAME[k]){const d=String(IDESC[k]||'');setDesc(k,d.replace(/ Boss gear from that island will be upgraded with cores at the Blacksmith's bench\.?/,'')+' Upgrade '+CO[k]+' with these at a Blacksmith\'s bench: 1 core makes a +1, 10 a +2 and 100 a +3.')}
  }catch(e){self.SQERR&&SQERR(e,'278-3')}}
 fixDescs();
 const clean=d=>String(d||'').replace(/ ?Upgrades at a Blacksmith's bench[,:][^.]*\./g,'').replace(/ · Your block chance now: [\d.]+%?/g,'').replace(/Your block chance now: [\d.]+%?( · )?/g,'');
 // ---------------- Getting started > Controls ----------------
 addTab('controls','Controls','guides');
 WK2.controls=()=>[{t:'controls keys touch controller',h:'<table><tr><th>Do this</th><th>PC</th><th>Phone</th><th>Controller</th></tr>'+
   [['Move','WASD / arrows','Drag anywhere','Left stick'],['Hit, chop, mine, fish','Space / left-click','HIT','R2'],['Talk, use, read','T / Enter','TALK','✕'],['Bow or wand','Right-click','BOW / CAST','R1'],
    ['Ultimate','V','ULT','L1 + R1'],['Dodge roll','R','ROLL','○'],['Eat','E','EAT','□'],['Campfire','F','FIRE','△'],['Emotes','G','MENU → Emotes',''],['Menu','Esc','MENU','Options']]
   .map(r=>'<tr>'+r.map((x,i)=>i?'<td>'+E(x)+'</td>':'<td><b>'+E(x)+'</b></td>').join('')+'</tr>').join('')+'</table><p><small>Keys and controller buttons can be changed in Options → Controls.</small></p>'},
  {t:'tips',h:'<h3>Tips</h3>'},
  ...[['Night','Night brings monsters. A campfire keeps them away and cooks your food.'],['Food','Food keeps your hunger up; cooked food heals more.'],['Quests','Talk to Elder Rowan in Hollow Village for your first quests, and to townsfolk for daily jobs.'],
   ['Boats','Buy a sailboat from Captain Ida in Saltmere. Sera, the Navigator in Tidewatch, gives the voyages that chart routes to new islands and fits your boat upgrades. Harbor posts then sail you anywhere you\'ve charted.'],
   ['Online','Sign in to play online: chat, trade, visit friends\' houses, fight world bosses together and climb the leaderboards.']].map(([t,h])=>({t:t+' '+h,h:card(E(t),E(h))}))];
 // ---------------- Getting started: guides for what changed lately (gear wear, the Blacksmith's bench, trees) ----------------
 {const _g=WK2.guides;if(_g)WK2.guides=srch=>{const out=_g(srch)||[];const G=(t,h)=>out.push({t:t+' '+h.replace(/<[^>]+>/g,' '),h:card(E(t),h)});
   G('Gear wears out','Swords, daggers, bows, wands, armour, axes, pickaxes and fishing rods wear a little with every use: a hit, an arrow, a spell, a hit you take, a log, an ore or a fish. '+
    'Better gear lasts longer (an item\'s page says how long). When it runs out the piece comes off and is <b>worn out</b>; worn and used pieces show a bar on their icon. '+
    'Repair them at a <b>Blacksmith\'s bench</b> (Craft menu, then place it at home): it costs about half the bars it was made from for a full repair, gives Smithing or Crafting XP, and leaves bar shards you can use next time or fuse back into a bar at a furnace.');
   G('Upgrading gear','At a Blacksmith\'s bench, 10 of the same item make a +1, 10 of those a +2 and 10 of those a +3. Swords, bows and wands hit 5% harder for each level, pickaxes give +1 extra ore limit (more ore when a rock breaks), axes give +1 extra log limit (more logs when a tree falls), armour blocks more. A +1 lasts 10 times as long as the plain item, a +2 100 times, and a +3 <b>never wears out</b>. '+
    'Each level needs the level that makes the item + 10 (+1), + 20 (+2) and + 30 (+3), in Smithing for anvil gear or Crafting for crafted gear; every item\'s description and wiki page lists them. '+
    'Boss gear (the Warlord\'s blade, the Stone sledgehammer, the Flame crown, the Void wand, the Outlaw\'s hat) is upgraded with its island\'s <b>cores</b> instead: 1, 10 and 100, at level 70, 80 and 90. Cores are smithed at the bench from 100 sigil shards.');
   {const C=window.SQCHOP,W2=window.SQWC,T=C?C.TOUGH:{},ch=(t,a)=>W2&&W2.chops&&C?W2.fmtC(W2.chops(t,C.POW[a]||1)):'?';
   // Nov 29: the numbers come from the game (Dev Suite > Balance > Woodcutting can change them), and the rebalance's promise is spelled out
   G('Trees and axes','Every tree has a toughness and every axe a chopping power, so higher trees take longer and a better axe is quicker: a plain tree takes '+ch(T.tree,1)+' chops with a wooden axe, a yew '+ch(T.yew,7)+' with an adamant axe, and the chop that fells a tree only takes as long as the wood it had left. '+
    (C?'Toughness: plain tree and pine '+T.tree+', oak '+T.oak+', willow '+T.willow+', maple '+T.maple+', yew '+T.yew+', void tree '+C.VOID.t+'. Chopping power: wooden axe '+C.POW[1]+', stone '+C.POW[2]+', iron '+C.POW[3]+', steel '+C.POW[4]+', mithril '+C.POW[6]+', adamant '+C.POW[7]+', meteorite '+C.POW[9]+'. ':'')+
    '<b>The best tree you can cut, with the best axe you have, always gives the most XP and the most gold for your time.</b> '+
    'Every chop takes 1 second at level 1 and 0.0025 s less for every level; each <b>Quick Chop</b> perk (one can be picked every 10 levels) takes 0.05 s more off. A tree pays as it goes down: each quarter gives 1 log and a quarter of its XP, '+
    'and when it falls you get 1 log up to your <b>extra log limit</b>: 1 to start, +1 for each <b>Bigger Haul</b> perk and +1, +2 or +3 for a +1, +2 or +3 axe. '+
    'Oak needs Woodcutting 15, willow 30, maple 45 and yew 60. <b>Void trees</b> (the purple-leaved trees of the Shattered Expanse and guild void saplings) need Woodcutting 75 and an adamant axe or better. '+
    'Skills → Woodcutting lists how long each tree takes and its XP a minute.');}
   {const M=window.SQMINE;if(M){const T=M.T,ch=(t,a)=>String(Math.round(M.chops(t,M.powOf(a))*10)/10),G2=M.G,X2=M.X,TI=window.SQTIER||{};
   // Dec 1 (302): Mining works like Woodcutting now; the numbers come from the game (Dev Suite > Balance > Mining)
   G('Rocks and pickaxes','Every rock has a toughness and every pickaxe a mining power, so higher ores take longer and a better pickaxe is quicker: a plain rock takes '+ch(T.rock,1)+' swings with a wooden pickaxe, adamant ore '+ch(T.adam,7)+' with an adamant pickaxe, and the swing that breaks a rock only takes as long as the rock had left. '+
    'Toughness: rock '+T.rock+', iron ore '+T.ore+', gold ore '+T.gold+', mithril ore '+T.mith+', adamant ore '+T.adam+'. Mining power: wooden pickaxe '+M.powOf(1)+', stone '+M.powOf(2)+', iron '+M.powOf(3)+', steel '+M.powOf(4)+', mithril '+M.powOf(6)+', adamant '+M.powOf(7)+', meteorite '+M.powOf(9)+'. '+
    '<b>The best ore you can mine, with the best pickaxe you have, always gives the most XP and the most gold for your time.</b> '+
    'Every swing takes 1 second at level 1 and 0.0025 s less for every level; each <b>Quick Pick</b> perk takes 0.05 s more off. A rock pays as it breaks: each quarter gives 1 ore (stone from plain rocks) and a quarter of its XP ('+X2.rock+' for a rock, '+X2.ore+' iron, '+((TI.gold||{}).xp|0)+' gold, '+((TI.mith||{}).xp|0)+' mithril, '+((TI.adam||{}).xp|0)+' adamant), '+
    'and when it breaks you get 1 ore up to your <b>extra ore limit</b>: 1 to start, +2 for each <b>Rich Vein</b> perk and +1, +2 or +3 for a +1, +2 or +3 pickaxe. '+
    '<b>Gems</b> only come from ore veins: '+G2.ore+'% from iron, '+G2.gold+'% gold, '+G2.mith+'% mithril and '+G2.adam+'% adamant when one breaks, up to double by Mining 99, and better ores give rarer gems (sapphire, then emerald, ruby and diamond). A <b>Prospector</b> perk (a third choice at Mining 20, 40, 60 and 80) adds 3% for its gem on every vein. '+
    '<b>Boulders</b> need the Stone Sledgehammer: each is four rocks of its ore in one, and Ground Slam hits every rock around you as hard as four sledgehammer swings. '+
    'Skills → Mining lists how long each ore takes and its XP a minute.')}}
   G('Smithing XP and time','Every material has its own XP and time, and a furnace or anvil recipe gives the XP and takes the time of everything that goes into it. So bigger gear takes longer and gives more. '+
    'Each recipe at the furnace and anvil shows its time at your level and its XP; Skills → Smithing lists them all.');
   // Nov 28 (Jace: what's missing from the wiki): meteor strikes and buffs
   {const M=window.SQMETEOR,C=M&&M.CFG||{hp:20000,vlv:70,vhp:40,rew:[[750,75],[500,50],[300,30],[100,10]]},R=C.rew||[],n=v=>(+v||0).toLocaleString('en-US');
    G('Meteor strikes','Most days a meteor falls somewhere outdoors: on Hollow Island or one of the big islands (Briarwood, Ashfall, Ironcrest and the Shattered Expanse). A streak across the sky and a chat message warn everyone a minute before it lands, and a banner at the top of the screen says where it is and how long it stays hot (15 minutes). Everyone online can race there. '+
     '<br><b>The core</b>: anyone can mine it, with any pickaxe. Each hit does 1 + your pickaxe\'s tier + a tenth of your Mining level, and everyone\'s hits count together against its '+n(C.hp)+' health. When it breaks, the three who did the most damage get '+(R[0]?n(R[0][0])+', '+n(R[1]&&R[1][0])+' and '+n(R[2]&&R[2][0]):'the most')+' of the best ore their Mining level can mine (iron, then gold at 30, mithril at 45 and adamant at 60), plus a tenth of that in meteorite ore; everyone else who hit it gets '+(R[3]?n(R[3][0])+' and '+n(R[3][1])+' meteorite ore':'some')+'. '+
     '<br><b>Veins</b> around the crater need Mining '+C.vlv+' and a steel pickaxe or better. They take '+C.vhp+' hits from everyone together, and the hit that breaks one gives 1 to 3 meteorite ore. <b>Stardust</b> sparkles on the rim: HIT one for 1 or 2 stardust. '+
     '<br>15 meteorite ore, 15 adamant ore and 3 stardust make a <b>meteorite bar</b> at a furnace (Smithing 80); meteorite gear is made from those bars at the anvil.')}
   {let meals='';try{const FB=window.SQFOODBUFF||{},NM={str:'strength',iron:'iron skin',swift:'swiftness',wis:'wisdom',regen:'regeneration'};const L=Object.keys(FB).filter(k=>INAME[k]&&NM[FB[k].b]).map(k=>E(INAME[k])+' ('+NM[FB[k].b]+', '+(FB[k].s>=120?Math.round(FB[k].s/60)+' min':FB[k].s+' s')+')');if(L.length)meals=' Meals that give one: '+L.join(', ')+'.'}catch(e){self.SQERR&&SQERR(e,'278-9')}
    G('Buffs','A buff gives you something extra for a while; it shows as a small pill on your screen, and the time left is saved when you refresh or log out, so it waits for you. '+
     '<b>Strength</b>: +2 melee damage. <b>Iron skin</b>: +15% block. <b>Swiftness</b>: sprint without spending extra food. <b>Wisdom</b>: +20% XP. <b>Regeneration</b>: heal 1 heart every 10 seconds. '+
     'Potions (from Marlo\'s Emporium, Vessa\'s stall in Emberwatch, or your own cauldron) give strength, iron skin and swiftness; drink them from your bag (EAT never drinks a potion).'+meals+
     ' Your guild\'s <b>shrine</b> (guild level 4) gives wisdom and regeneration for 20 minutes once a day. At <b>Cooking 99</b> you unlock <b>Gluttony</b>: you eat on your own when you\'re down to half health (turn it off in Options).')}
   return out}}
 // ---------------- what each skill unlocks next ----------------
 const xpFor=l=>XT[Math.max(0,Math.min(98,l-1))]|0;
 function unlockLines(i,l){let a=[];try{a=treeGains(i,l)||[]}catch(e){self.SQERR&&SQERR(e,'278-4')}return a.map(String).filter(s=>!/^\+[\d.]+% /.test(s)&&!/^Base /.test(s)&&!/^\+\d+% chance/.test(s))}
 function nextUnlocks(){const out=[];for(let i=0;i<SKN.length;i++){const L=lvOf(i);if(L>=99)continue;
   for(let l=L+1;l<=Math.min(99,L+15);l++){const a=unlockLines(i,l);if(a.length){const pref=a.find(s=>!/^(Forge|Smelt|Make:|Cook) /.test(s))||a[0];out.push({i,L,l,t:pref,more:a.length-1,xp:Math.max(0,xpFor(l)-(XPS[i]||0)),tried:XPS[i]>0});break}}}
  return out.sort((a,b)=>(b.tried-a.tried)||(a.l-a.L)-(b.l-b.L)||a.xp-b.xp)}
 // ---------------- Home ----------------
 WK2.start=()=>{const pn=(window.SQPATCH||[{t:"",d:"",n:[]}])[0],tot=SKN.reduce((s,_,i)=>s+lvOf(i),0);let h='<div class="wkhome">';
  h+='<div class="wkhero wide"><div><h2>SkillQuest Wiki</h2><p>Everything about the game, read from the game itself, so it\'s always up to date. Search at the top, or pick a section.</p></div>'+
   '<button data-wkt="patch"><small>WHAT\'S NEW · '+E(pn.d)+'</small><b>'+E(pn.t)+'</b></button></div>';
  // your next steps: the main quest, the voyage you're on or can start next, a boat upgrade
  let nx='';try{const q=QS[Q.i];if(q)nx+='<p><b>Elder Rowan:</b> '+E(q.n)+(q.d?' · '+E(q.d):'')+'</p>'}catch(e){self.SQERR&&SQERR(e,'278-5')}
  try{const V=VQ(),act=VOYS.find(v=>V[v.id]&&V[v.id]!==99),nxt=VOYS.find(v=>!V[v.id]&&vNeedsOK(v));
   if(act)nx+='<p><b>Voyage:</b> '+E(act.name)+' · '+E(act.steps[V[act.id]-1])+'</p>';else if(nxt)nx+='<p><b>Voyage:</b> Sera, the Navigator in Tidewatch, has a new voyage for you: '+E(nxt.name)+'</p>';
   else{const up=UPGRADES.find(u=>!TRAVEL_UNLOCKS[u.id]&&u.needs.every(vDone));if(up)nx+='<p><b>Boat:</b> Sera can fit the '+E(up.name)+' ('+H.cost(up.cost)+')</p>'}}catch(e){self.SQERR&&SQERR(e,'278-6')}
  h+='<div>';
  if(nx)h+='<div class="nx"><b>Your next steps</b>'+nx+'</div>';
  if(tot<45)h+=card('New here? Start like this','<ol style="margin:4px 0 0;padding-left:20px"><li>Chop trees (HIT) for wood and pick berries to eat.</li><li>Before night, build a campfire (F: 3 wood + 1 stone): monsters keep away from it and you can cook on it.</li>'+
   '<li>Talk to Elder Rowan in Hollow Village for your first quests.</li><li>Craft better tools, then save up 250 gold for a sailboat from Captain Ida in Saltmere.</li></ol><p><span class="lk" data-wkt="guides">More in Getting started →</span> · <span class="lk" data-wkt="controls">Controls</span></p>');
  // what you unlock next
  const U=nextUnlocks().slice(0,7);
  if(U.length)h+=card('Coming up next','<table class="wkup">'+U.map(u=>{const need=Math.max(1,xpFor(u.l)-xpFor(u.L)),done=Math.max(0,Math.min(1,1-(u.xp/need)));
    return'<tr><td><span class="lk" data-wksk="'+u.i+'">'+E(SKN[u.i])+'</span> <span class="lv">'+u.l+'</span><div class="wkpbar"><i style="width:'+Math.round(done*100)+'%"></i></div></td><td>'+E(u.t)+(u.more>0?' <small>+'+u.more+' more</small>':'')+'<br><small>'+u.xp.toLocaleString('en-US')+' XP to go</small></td></tr>'}).join('')+'</table>');
  h+='</div><div>';
  // what you unlocked lately (recipes in the last few levels)
  try{const R=window.SQWKPAGES?SQWKPAGES.recipes():H.recipes(),lv=n=>{const i=SKN.indexOf(n);return i<0?0:lvOf(i)};
   const fresh=R.filter(r=>{const L=lv(r.sk);return L&&r.lv<=L&&r.lv>L-6&&r.lv>1}).sort((a,b)=>b.lv-a.lv).slice(0,8);
   if(fresh.length)h+=card('Unlocked lately',fresh.map(r=>(r.out&&INAME[r.out]?lnk(r.out):E(r.n))+' <small>('+E(r.sk)+' '+r.lv+', '+E(r.at)+')</small>').join('<br>'))}catch(e){self.SQERR&&SQERR(e,'278-7')}
  // the latest update, in short
  h+=card('Latest update: '+E(pn.t),'<ul style="margin:4px 0 0;padding-left:18px">'+pn.n.slice(0,3).map(x=>'<li style="margin:3px 0">'+E(x.length>180?x.slice(0,177).replace(/\s+\S*$/,'')+'…':x)+'</li>').join('')+'</ul><p><span class="lk" data-wkt="patch">All updates →</span></p>');
  const no=SKN.map((n,i)=>[n,i]).filter(([,i])=>!(XPS[i]>0));
  if(no.length)h+=card('Not tried yet','<div class="wkchips">'+no.map(([n,i])=>'<button data-wksk="'+i+'">'+E(n)+'</button>').join('')+'</div><small>Tap a skill to see how to start it.</small>');
  h+='</div>';
  // every section
  let S=[];try{S=W.sections?W.sections():[]}catch(e){self.SQERR&&SQERR(e,'278-8')}
  const SD={begin:'Your first day, boats, voyages, controls',skills:'Every skill: training, perks, unlocks, XP',items:'Every item and every shop',make:'Recipes: furnace, anvil, crafting, cooking, brewing',
   fight:'Monsters, bosses, dungeons, rare drops',world:'Islands, towns, maps, people',quests:'Quests and achievements',together:'Chat, trading, guilds, Drop Card, Patrons',news:'Every update'};
  h+='<div class="wide"><h3>Browse</h3><div class="hub">'+S.filter(g=>g.k!=='home').map(g=>'<button '+(g.t.length===1?'data-wkt="'+g.t[0]+'"':'data-wkg="'+g.k+'"')+'><b><i>'+g.i+'</i>'+E(g.n)+'</b>'+E(SD[g.k]||g.t.map(k=>(TABS.find(x=>x[0]===k)||[0,k])[1]).join(', '))+'</button>').join('')+'</div></div>';
  return[{t:'start',h:h+'</div>'}]};
 // ---------------- Items: groups ----------------
 const CATS=[['all','All'],['weapon','Weapons'],['armour','Armour'],['tool','Tools'],['jewel','Jewelry'],['ammo','Arrows'],['mat','Materials'],['food','Food & fish'],['potion','Potions'],['farm','Farming'],['home','Home & building'],['pet','Pets'],['card','Cards'],['other','Other']];
 const isCopy=k=>/^u[123]_|^w\d+_/.test(k);
 const set=a=>new Set(a);
 function catOf(k){const e=EQ[k];
  if(/^(dc_|pc_)/.test(k))return'card';
  if(/^pet_/.test(k)||e&&e.slot==='pet')return'pet';
  if(e){if(e.slot==='main'||(e.slot==='off'&&/^(sword|dagger|bow|wand)$/.test(e.kind||'')))return'weapon';if(/^(helm|body|legs|cape|feet|hands)$/.test(e.slot))return'armour';
   if(/^(axe|pick|rod)$/.test(e.slot)||/^(hoe|can)$/.test(e.kind||''))return'tool';if(/^(neck|ring)$/.test(e.slot))return'jewel';return'other'}
  if(/^j[ra]_/.test(k))return'jewel';if(/arrow$/.test(k))return'ammo';if(/^pot_/.test(k)||k==='elixir')return'potion';
  try{if(FOODS.some(f=>f.k===k&&!f.pot))return'food'}catch(e){/*quiet*/}
  try{if(COOKS.some(c=>c.raw===k||c.ck===k))return'food'}catch(e){/*quiet*/}
  try{if(FISH_T.some(f=>f.k===k)||(window.SQFISHX||[]).some(f=>f.k===k))return'food'}catch(e){/*quiet*/}
  if(set(['berry','meat','nuts','shroom','cfruit','honey','carrot','pumpkin','wheat']).has(k))return k==='wheat'||k==='pumpkin'?'farm':'food';
  if(/seed$/.test(k)||(typeof CROPS!=='undefined'&&CROPS[k])||k==='goldcrop')return'farm';
  try{if(BREC.some(r=>r.k===k))return'home'}catch(e){/*quiet*/}
  if(/^f[a-z]+$/.test(k)&&/Furniture/.test(String(IDESC[k]||'')))return'home';if(set(['house','castle','statue','lantern']).has(k))return'home';
  if(/log$|ore$|bar$/.test(k)||/^(wood|stone|iron|stardust|turtfrag|pelt|bone|heartwood|nails|brick|coin|ruby|sapphire|emerald|diamond|bowl|jam)$/.test(k)||/^(shd_|ibs_|core_)/.test(k))return'mat';
  return'other'}
 function listed(){const keys=Object.keys(INAME).filter(k=>INAME[k]&&!/^_/.test(k)&&!isCopy(k)&&(EQ[k]||(typeof INVK!=='undefined'&&INVK.includes(k))||IDESC[k]));
  return keys.sort((a,b)=>String(INAME[a]).localeCompare(String(INAME[b])))}
 function sub(k){const d=clean(IDESC[k]||''),sp=typeof SELLP!=='undefined'&&SELLP[k];let s=d.split(/(?<=[.!])\s/)[0]||'';if(s.length>110)s=s.slice(0,107).replace(/\s+\S*$/,'')+'…';
  return E(s)+(sp?' <span style="white-space:nowrap">· '+Number(sp).toLocaleString('en-US')+' gold</span>':'')}
 const row=k=>'<div class="c"><img alt="" src="'+ico(k)+'"><div class="tx"><b><span class="lk" data-wki="'+E(k)+'">'+E(INAME[k])+'</span></b><small>'+sub(k)+'</small></div></div>';
 WK2.items=srch=>{const L=listed();
  if(srch)return L.map(k=>({t:INAME[k]+' '+k+' '+clean(IDESC[k]||''),h:row(k)}));
  const S=st(),cat=S.icat||'all',cnt={all:0};for(const k of L){const c=catOf(k);cnt[c]=(cnt[c]||0)+1;if(c!=='card')cnt.all++}
  const sel=L.filter(k=>{const c=catOf(k);return cat==='all'?c!=='card':c===cat});
  return[{t:'',head:1,h:'<div class="wkchips" style="margin:0 0 10px">'+CATS.filter(([c])=>cnt[c]).map(([c,n])=>'<button data-wkic="'+c+'" class="'+(c===cat?'on':'')+'">'+E(n)+'<small>'+cnt[c]+'</small></button>').join('')+'</div>'+
   (cat==='all'?'<p><small>Cards are under <span class="lk" data-wkic="card">Cards</span> (and in Together → Drop Card). Upgraded +1/+2/+3 gear is on each item\'s page.</small></p>':'')+
   '<div class="wkil">'+sel.map(row).join('')+'</div>'}]};
 // ---------------- item pages: the gear card ----------------
 const SLOTN={main:'Main hand',off:'Off hand',helm:'Head',body:'Body',legs:'Legs',axe:'Tool belt (axe)',pick:'Tool belt (pickaxe)',rod:'Tool belt (fishing rod)',neck:'Neck',ring:'Ring',cape:'Cape',pet:'Pet slot'};
 function reqOf(k){const e=EQ[k];if(!e)return null;try{if(e.rq2&&e.rq2.l>0)return e.rq2;if(e.tt)return{s:8,l:50};const q=window.SQGEAR&&SQGEAR.defReq?SQGEAR.defReq(k):null;if(q&&q.l>0)return q;if(e.req&&e.req.l>0)return e.req}catch(e2){self.SQERR&&SQERR(e2,'278-9')}return null}
 function gearCard(k){const e=EQ[k];if(!e||e.slot==='pet')return'';const rows=[];
  rows.push(['Slot',E(SLOTN[e.slot]||e.slot)+(e.kind&&e.slot!=='main'?' · '+E(e.kind):'')]);
  try{const s=window.SQGEAR&&SQGEAR.statLine?SQGEAR.statLine(k):'';if(s)rows.push(['Stats',E(s.replace(/ · Needs [A-Za-z]+ \d+/,''))])}catch(e2){self.SQERR&&SQERR(e2,'278-10')}
  const q=reqOf(k);rows.push(['Needs',q?E(SKN[q.s]+' '+q.l):'Nothing: anyone can use it']);
  try{const d=window.SQREPAIR?SQREPAIR.maxD(k):0;if(d>0)rows.push(['Lasts',d.toLocaleString('en-US')+' uses, then it wears out. Repair it at a Blacksmith\'s bench.'])}catch(e2){self.SQERR&&SQERR(e2,'278-11')}
  if(e.slot==='axe'&&window.SQCHOP){const C=SQCHOP,a=e.tier|0,p=C.POW[a]||1,L=[['tree','Tree',1],['oak','Oak',15],['willow','Willow',30],['maple','Maple',45],['yew','Yew',60]];
   const secs=(t,l)=>window.SQWC?SQWC.secs(t,a,0,l):Math.ceil(t/p);// 287: chop time by level, before Quick Chop
   const q2=reqOf(k),lmin=q2?q2.l:1;
   rows.push(['Chopping power',p+' <small>(wooden 1 · iron 1.5 · adamant 2.5 · meteorite 3)</small>']);
   rows.push(['Time per tree',L.map(([t,n,l])=>{const lv=Math.max(l,lmin);return n+' '+fmt(secs(C.TOUGH[t],lv))+' s'}).join(' · ')+(a>=C.VOID.axe?' · Void '+fmt(secs(C.VOID.t,Math.max(75,lmin)))+' s':'')+' <small>(at each tree\'s level, before Quick Chop perks)</small>'])}
  // the upgrades made from it (274)
  const ups=[1,2,3].map(L=>'u'+L+'_'+k).filter(u=>INAME[u]);
  if(ups.length){const UG=window.SQUPGRADE,info=UG&&UG.UP()[k];
   rows.push(['Upgrades',ups.map(u=>{const L=+u[1];let d='',lv='';try{d=UG?UG.eff(k,L):(String(IDESC[u]||'').match(/^Upgraded to \+\d at a Blacksmith's bench: ([^.]*)\./)||[])[1]||''}catch(e2){self.SQERR&&SQERR(e2,'278-12')}
     try{if(info)lv=SKN[info.sk]+' '+UG.need(k,L)}catch(e2){self.SQERR&&SQERR(e2,'278-15')}
     return'<b>+'+L+'</b>'+(lv?' <small>('+E(lv)+')</small>':'')+' '+E(d)+(SELLP[u]?' <small>(sells for '+Number(SELLP[u]).toLocaleString('en-US')+')</small>':'')}).join('<br>')+
    '<br><small>At a Blacksmith\'s bench: '+(info&&info.core?'this and 1 '+E(String(INAME[info.core]||'core').toLowerCase())+' make a +1, 10 cores a +2 and 100 a +3.':'10 of the same make a +1, 10 of those a +2 and 10 of those a +3.')+'</small>'])}
  return'<div class="c"><div class="tx"><b>Gear</b><table class="wkgear" style="margin:6px 0 0">'+rows.map(([a,b])=>'<tr><td>'+a+'</td><td>'+b+'</td></tr>').join('')+'</table></div></div>'}
 {const _it=PG.item;PG.item=k=>{let h=_it(k);try{h=h.replace(/ · Your block chance now: [\d.]+%?/g,'').replace(/Your block chance now: [\d.]+%?( · )?/g,'');if(EQ[k])h=h.replace(/ ?Upgrades at a Blacksmith(?:'|&#39;|&#x27;)s bench[,:][^.<]*\./g,'');/* the gear card lists them */
   const base=String(k).replace(/^u[123]_/,'').replace(/^w\d+_/,''),g=gearCard(EQ[k]?k:base);
   if(g){const i=h.indexOf('<div class="c"><div class="tx"><b>How to get it');h=i>0?h.slice(0,i)+g+h.slice(i):h+g}}catch(e){self.SQERR&&SQERR(e,'278-13')}return h}}
 // ---------------- training lists: void trees, and how long each tree takes ----------------
 (window.SQWKACT=window.SQWKACT||[]).push((skill,A)=>{if(skill!=='Woodcutting'||!window.SQCHOP)return;const C=SQCHOP;
  const HAVE={tree:1,pine:1,oak:3,willow:4,maple:6,yew:7,void:7}/* the axe you'd have by then (void trees: the adamant axe they need) */,secs=(t,ax,l)=>window.SQWC?SQWC.secs(t,ax,0,l):Math.ceil(t/(C.POW[ax]||1));
  const KN={Tree:'tree',Pine:'pine','Oak tree':'oak','Willow tree':'willow','Maple tree':'maple','Yew tree':'yew'};
  for(const a of A){const t=KN[a.n];if(t&&C.TOUGH[t]!=null)a.t=secs(C.TOUGH[t],HAVE[t],a.lv);else{const T=window.SQTIER&&Object.values(SQTIER).find(q=>q.sk===1&&q.xp===a.xp&&q.lv===a.lv);if(T&&T.hp)a.t=secs(T.hp*.6,Math.max(1,T.axe|0),a.lv)}}
  A.push({n:'Void tree (Shattered Expanse, guild void saplings; adamant axe or better)',xp:C.VOID.xp,lv:C.VOID.lv,t:secs(C.VOID.t,HAVE.void,C.VOID.lv)});
  for(const a of A)if(a.t>0&&a.xp>0)a.r=a.xp/a.t*60/* Nov 29: XP a minute, shown by 075 */});
 // Dec 1 (302): the same for Mining, with the pickaxe you'd have by then; boulders (the Stone Sledgehammer) too
 (window.SQWKACT=window.SQWKACT||[]).push((skill,A)=>{if(skill!=='Mining'||!window.SQMINE)return;const M=SQMINE,HAVE={rock:1,ore:2,gold:4,mith:6,adam:7},TI=window.SQTIER||{};
  const KN={'Rock (stone)':'rock','Iron rock':'ore'};for(const k of['gold','mith','adam'])if(TI[k])KN[(INAME[TI[k].item]||k).replace(/ (logs|ore)$/,'')+' rock']=k;
  for(const a of A){const k=KN[a.n];if(!k)continue;if(k==='ore')a.lv=5;a.t=M.chops(M.T[k],M.powOf(HAVE[k]))*M.mineTime(0,a.lv);a.r=a.xp/a.t*60}
  const B=window.SQBOUL||{};for(const b in M.BORE){if(!B[b])continue;const K=M.kind({t:b});if(!K)continue;const t=M.chops(K.t,M.MN.sledge)*M.mineTime(0,B[b].lv);
   A.push({n:(b==='boulder'?'Boulder':(B[b].n[0].toUpperCase()+B[b].n.slice(1)))+' (Stone Sledgehammer: '+M.MN.boul+' rocks in one)',xp:K.xp,lv:B[b].lv||1,t,r:K.xp/t*60})}});
 // ---------------- clicks: item groups, a skill from Home ----------------
 {const el=document.getElementById('sqwk');if(el)el.addEventListener('click',e=>{const b=e.target.closest('[data-wkic],[data-wksk]');if(!b)return;const S=st();
   if(b.dataset.wkic){S.icat=b.dataset.wkic;if(S.tab!=='items'){S.tab='items';S.pg=null;S.q='';const q=document.getElementById('wkq');if(q)q.value=''}W.render();const bd=document.getElementById('wkb');if(bd)bd.scrollTop=0;return}
   if(b.dataset.wksk!=null){S.sk=+b.dataset.wksk;S.tab='skills';S.pg=null;S.q='';const q=document.getElementById('wkq');if(q)q.value='';W.render();const bd=document.getElementById('wkb');if(bd)bd.scrollTop=0}},true)}
 // ---- Fishing: every fish, where it bites and what it needs (Nov 24, Jace: "the fishing portion of the wiki doesn't have all of the
 // fish and their requirements"). Before, Training listed only FISH_T (shrimp, trout, salmon, swordfish). fishList() reads every place
 // the game catches from: FISH_T (any water), the rainbow fish (026 Gull Rock, 038's rare bonus), 093's island fish (SQRFISH), 221's
 // deep fish (SQDEEPFISH), 222's guild ponds (SQPONDS.FISHOF) and Dev Suite fish (SQGFISH). Rows carry w (where) and ck/h (cooking
 // level, hearts healed), which 075's Training table shows as Where and Cooked columns.
 const isleN0=id=>{let n=id;try{n=(WORLD_REGIONS[id]&&WORLD_REGIONS[id].name)||id}catch(e){/*quiet*/}return n},isleN=id=>{const n=isleN0(id);return/ (Isle|Island)$/.test(n)?n:'the '+n};// "the Ashfall Coast", "Briarwood Isle"
 const cookOf=k=>{const c=(typeof COOKS!=='undefined'?COOKS:[]).find(q=>q.raw===k),f=c&&(typeof FOODS!=='undefined'?FOODS:[]).find(q=>q.k===c.ck);return{ck:c?c.lv:0,h:f?f.heal:0}};
 const pctT=p=>Math.round(p*100)+'% of bites';
 function fishList(){const L=[],seen=new Set(),ponds=new Set();try{const F=window.SQPONDS&&SQPONDS.FISHOF;if(F)for(const key in F)ponds.add(F[key][0])}catch(e){self.SQERR&&SQERR(e,'278-30')}
  const add=(k,n,lv,xp,w)=>{if(!k||seen.has(k))return;seen.add(k);const c=cookOf(k);L.push({k,n,lv:lv||1,xp:xp||0,w:w+(ponds.has(k)?'; guild ponds':''),...c})};
  for(const f of(typeof FISH_T!=='undefined'?FISH_T:[]))add(f.k,f.n,f.lv,f.xp,'Any water');
  if(INAME.rainbow)add('rainbow','Rainbow fish',1,150,'Gull Rock (3 in 10 bites); rarely in any water from Fishing 15');
  const R=window.SQRFISH||{};for(const id in R)for(const f of R[id])add(f.k,f.n,f.lv,f.xp,isleN0(id)+' only');
  for(const f of(window.SQDEEPFISH||[])){const w=String(f.w||'any water').replace(/^in the /,'').replace(/, in /,', ');add(f.k,f.n,f.lv,f.xp,w.charAt(0).toUpperCase()+w.slice(1)+(f.p<.2?' ('+pctT(f.p)+')':''))}
  for(const f of(window.SQGFISH||[]))add(f.k,f.n,f.lv,f.xp,(f.where&&f.where.length?f.where.map(isleN0).join(', ')+' only':'Any water')+' ('+pctT(f.p)+')');
  return L.sort((a,b)=>a.lv-b.lv||a.xp-b.xp)}
 (window.SQWKACT=window.SQWKACT||[]).push((skill,A)=>{if(skill!=='Fishing')return;const L=fishList(),names=new Set(L.map(f=>f.n));
  for(let i=A.length-1;i>=0;i--)if(names.has(A[i].n))A.splice(i,1);// 075's own FISH_T rows
  for(const f of L)A.push({n:f.n,k:f.k,lv:f.lv,xp:f.xp,w:f.w,ck:f.ck,h:f.h})});
 try{if(typeof WK_SKILL!=='undefined')WK_SKILL.Fishing='Catch fish with a fishing rod: make one in the Craft tab (4 wood and 1 iron ore, Crafting 3) or buy one for 10 gold at the general store, Saltmere or Tidewatch. Face water, press HIT to cast and wait for a bite. '+
  'A fish\'s level is the Fishing level it needs, and you cook it at the same Cooking level (the rainbow fish at 25). Shrimp, trout, salmon and swordfish bite in any water; '+
  'each island\'s own fish bite only in its waters (about half your bites there, once you have the level). '+
  'Bait (Saltmere and Tidewatch, 10 for 15 gold) makes fish bite much faster and sometimes gives a double catch. Now and then you reel in sunken treasure instead.'}catch(e){self.SQERR&&SQERR(e,'278-31')}
 // the Skills screen's Fishing tree names the island fish too (221 already lists the deep fish)
 try{const _tg=treeGains;treeGains=function(sk,l){const a=_tg.apply(this,arguments);try{if(sk===9){const R=window.SQRFISH||{},add=[];for(const id in R)for(const f of R[id])if(f.lv===l)add.push('Catch the '+f.n.toLowerCase()+' in the waters of '+isleN(id)+' ('+f.xp+' XP)');if(add.length)return[...a,...add]}}catch(e){self.SQERR&&SQERR(e,'278-32')}return a}}catch(e){self.SQERR&&SQERR(e,'278-33')}
 window.SQWIKI2={catOf,listed,nextUnlocks,gearCard,fixDescs,fishList};
})();
