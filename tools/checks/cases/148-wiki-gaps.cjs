// Nov 28 (Jace: "what isn't in the wiki that should be? boss cards' full abilities should be listed but aren't"): boss cards show
// their cost and power, Poison/Freeze/shiny are explained, the Bosses tab lists the guild bosses, People has Ace, Iris and Penny in
// Hollow Village and the island towns' people, the guides explain meteor strikes and buffs, the quest log's daily challenges and
// weekly event are explained, Social lists the chat commands, Cooking 99 names Gluttony, and the shard drop rate is right.
module.exports={name:'the wiki covers boss card powers, guild bosses, island people, meteors, buffs, dailies and chat commands',async run(p,t){
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));await W(1200);SQWK.open();await W(300);const out={};
  const tab=async k=>{const b=document.querySelector('#sqwk [data-wkt="'+k+'"]');if(b)b.click();await W(300);return((document.querySelector('#sqwk .wb')||document.querySelector('#sqwk')).innerText||'').replace(/\s+/g,' ')};
  const dc=await tab('dropcard');out.dc=[/Flame Wisp Cost 6 · 4 HP 6 ATK/.test(dc),/Power: Charge: it can attack the turn it's played/.test(dc),/Giant Turtle Cost 8 .{0,80}Power: Guard: it must be attacked first\. Your hero takes no damage/.test(dc),/Poison: a poisoned monster/.test(dc),/Freeze: a frozen monster/.test(dc),/1 in 50 cards that drop is shiny/.test(dc),/Slime Cost 1 · 1 HP 1 ATK/.test(dc)];
  const bo=await tab('bosses');out.bo=[/GUILD BOSSES/i.test(bo),/The Void Treant guild boss/.test(bo),/The Giant Turtle guild boss/.test(bo),/about 1 in 12/.test(bo),!/1 in 25/.test(bo)];
  const np=await tab('npcs');const hv=np.slice(np.indexOf('HOLLOW VILLAGE'),np.indexOf('SALTMERE'));out.np=[/Ace the Card Sharp/.test(hv),/Iris Patron Art Gallery/.test(hv),/Penny the Banker The bank/.test(hv),!/cardsharp/.test(np),/THORNBROOK \(BRIARWOOD ISLE\) Ranger Wren/.test(np),/Vessa Potion stall/.test(np),/Quests: Iron for the Forge/.test(np)];
  const gu=await tab('guides');out.gu=[/Meteor strikes Most days a meteor falls/.test(gu),/Veins around the crater need Mining 70/.test(gu),/Buffs A buff gives you something extra/.test(gu),/Gluttony/.test(gu)];
  const qu=await tab('quests');out.qu=[/DAILY CHALLENGES Every day you get three small tasks/i.test(qu),/WEEKLY EVENT Every week/i.test(qu)];
  const so=await tab('social');out.so=[/Chat commands/.test(so),/\/stuck/.test(so),/\/w name message/.test(so)];
  // a card's own page (Jace's screenshot: the Demon card said "Not found anywhere yet")
  const pg=async k=>{SQWK.go('item',k);await W(250);return((document.querySelector('#sqwk .wb')||document.querySelector('#sqwk')).innerText||'').replace(/\s+/g,' ')};const DC=SQDROPCARD;
  const dm=await pg(DC.CARDS['wb:demon'].key),oak=await pg(DC.CARDS.oak.key),pet=await pg(Object.keys(SQBINDER.PET).find(k=>/cat/i.test(INAME[k]||''))||Object.keys(SQBINDER.PET)[0]);
  out.pg=[/The card Boss card · Cost 8 · 7 HP · 7 ATK/.test(dm),/Power: Last word \(when it falls\): 3 damage to the enemy hero/.test(dm),/Card drop: beat the Demon \(world boss/.test(dm),!/Not found anywhere yet/.test(dm),/chop an oak tree: 1%/.test(oak),/Release a pet: release a /.test(pet)];
  out.glut=(treeGains(4,99)||[]).some(s=>/Gluttony/.test(s));SQWK.close();return out});
 t.eq(r.dc,[true,true,true,true,true,true,true],'Drop Card [boss cost, Charge spelled out, the turtle\'s Guard power, Poison, Freeze, shiny cards, monster cost]');
 t.eq(r.bo,[true,true,true,true,true],'Bosses [guild bosses heading, Void Treant, Giant Turtle, shards about 1 in 12, no 1 in 25]');
 t.eq(r.np,[true,true,true,true,true,true,true],'People [Ace, Iris and Penny in Hollow Village, no raw "cardsharp", Thornbrook\'s people, Vessa, island quests]');
 t.eq(r.gu,[true,true,true,true],'Guides [meteor strikes, veins, buffs, Gluttony]');t.eq(r.qu,[true,true],'Quests [daily challenges, weekly event]');
 t.eq(r.so,[true,true,true],'Social [chat commands, /stuck, /w]');t.eq(r.pg,[true,true,true,true,true,true],'a card\'s page [what the card is, its power, where it drops, no "not found", tree article, pet cards from releasing]');t(r.glut,'Cooking 99 names Gluttony')}};
