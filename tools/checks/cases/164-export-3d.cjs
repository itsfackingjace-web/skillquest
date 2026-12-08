// Dec 3 (Jace: "build the read-only export to the import format doc"): Dev Suite > Export turns account saves into the records
// SkillQuest 3D imports (305). Each save is loaded by the game's own loader in a hidden copy of the game that can't write anywhere
// (305a), worn gear comes back as item keys with its upgrade level and durability, and what lives outside the save (badges, name,
// friends, gifts, market offers, guild) is read from the database; what the rules don't let a developer read is listed, not guessed.
// Nothing in the database or the developer's own game changes. Dec 3 (Jace: "yes"): the rules let developers read guilds, guild
// membership, the dev list, shared chests and market boxes (ordinary players still can't), so the record is complete.
// Dec 8 (Jace: "yes" to the audit's export fixes): island bosses beaten are `progress.islandBosses` (`books` kept, its first name),
// and each guild record carries its cape design (`info.cp`, which the guild sails use too).
module.exports={name:'Dev Suite > Export: read-only records for SkillQuest 3D',async run(p,t){
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));await W(400);
  for(let k=0;k<30;k++){try{if(pnOpen)closePanel()}catch(e){/*quiet*/}if(!pnOpen&&!menuOpen)break;await W(100)}
  const o={},me=SQMP.user.uid,D=window.__db;
  // another player, Bob: a +2 mithril sword in hand, a worn-down mithril pickaxe, a ruby ring, a house with a chest
  const S=snap();S.name='BOB';S.gold=777;S.xp=S.xp.map(()=>0);S.xp[0]=XT[49];S.tl={...S.tl,sword:6,pick:6};S.upe={main:['eq_sword6',2]};S.dur={pick:['eq_pick6',734]};
  S.jw={ring:'jr_ruby',neck:null};S.inv={...S.inv,wood:9,dc_slime:2};S.houses=[{id:'h9',x:30,y:30,w:5,f:[[3,'chest',{stone:4},null],[5,'bed',null,null]]}];S.home='h9';S.rh=[];
  S.qdone=[QS[0].n];S.q={i:1,on:true,k:2,qp:3};S.oddField={x:1};S.ibk=['briarwood','ashfall'];const tile=40*220+50;S.str=[[tile,'chest',{wood:1}]];
  await D.set('devs/'+me,true);await D.set('saves/bob',{json:JSON.stringify(S),savedAt:1700000000000});
  await D.set('lb/bob',{n:'BOB',t:1,gid:'g1'});await D.set('og/bob',1764000000000);await D.set('patron/bob',{s:1,u:9e12,c:true});await D.set('pcred/bob',{n:'Bobby',t:1});
  await D.set('chests/bob/h_h9_3',{i:{stone:6},v:2});await D.set('chests/bob/s_'+tile,{i:{wood:5},v:1});await D.set('devs/bob',true);
  await D.set('age/bob',{b:'t',t:1});await D.set('names/bob','bob');await D.set('friends/bob/'+me,true);await D.set('gifts/bob/g1',{t:1,k:'ruby',n:2,g:50,m:'thanks'});
  // guild and market paths live in the checks' rules database (only reachable through the rules, or forced like this)
  await __dbForce({['devs/'+me]:true,'gmem/bob':'g1','market/box/bob/b1':{k:'gold',n:60,o:'x1',b:'cat'},'market/offers/x1':{u:'bob',n:'BOB',k:'iron',s:'s',p:12,q:5,f:1,t:Date.now()},'guilds/g1':{info:{n:'Rockers',tag:'RK',col:'#fff',lead:'bob',t:1,cp:{c:3,s:5,p:1,t:2,e:4,x:8}},m:{bob:{r:'l',n:'BOB',j:5}},bank:{i:{wood:3}}}});
  const watch=['saves/bob','gifts/bob','og/bob','patron/bob','pcred/bob','age/bob','names/bob','friends/bob','lb/bob','chests/bob','devs/bob'];/* Bob's records (the developer's own game keeps writing its own) */
  const snapT=async()=>JSON.stringify([watch.map(k=>k.split('/').reduce((a,b)=>a&&a[b],D.T)),...await Promise.all(['guilds/g1','gmem/bob','market/box/bob'].map(async q=>(await __dbGet('bob',q)).v)),(await __dbGet(me,'market/offers')).v]);
  // the rules: a developer may read these five, another player may not
  const five=['guilds/g1','gmem/bob','devs/bob','chests/bob','market/box/bob'];o.devRead=[];o.catRead=[];
  for(const q of five){o.devRead.push((await __dbGet(me,q)).ok);o.catRead.push((await __dbGet('cat',q)).ok)}
  const before=await snapT(),myMain=occ('main'),myGold=GLD;
  // catch the downloads
  const got=[];const _c=URL.createObjectURL;URL.createObjectURL=b=>{got.push(b);return _c.call(URL,b)};
  window.SQDEV=()=>true;SQSUITE.open();await W(900);document.querySelector('#dvs [data-tab="export"]').click();await W(500);
  o.tab=!!document.querySelector('#dvs [data-xp="all"]');document.getElementById('xp-one').value='Bob';document.querySelector('#dvs [data-xp="one"]').click();
  for(let i=0;i<150&&!(SQEXPORT.state.done||SQEXPORT.state.err);i++)await W(200);URL.createObjectURL=_c;
  o.err=SQEXPORT.state.err;o.files=got.length;const files=await Promise.all(got.map(b=>b.text().then(JSON.parse)));
  const P=files.find(f=>f.players),G=files.find(f=>f.guilds),A=files.find(f=>f.items);o.assets=!!A&&Array.isArray(A.items);
  const b=P&&P.players.find(x=>x.uid==='bob');o.n=P&&P.players.length;
  if(b){o.rec={ib:b.progress.islandBosses,ibOld:b.progress.books,name:b.name,roles:b.roles,build:(b.builds.hollow.find(e=>e[2]==='chest')||[])[3],gold:b.gold,atk:b.skills.Attack,wood:b.bag.wood,card:b.bag.dc_slime,worn:b.worn,chest:b.chests,furn:b.homes[0]&&b.homes[0].furniture.map(f=>f.k),
   cur:b.quests.cur&&b.quests.cur.n,done:b.quests.done,badges:b.badges,nameKey:b.account.nameKey,friends:b.account.friends,gifts:b.pending.gifts,market:b.pending.market.map(m=>[m.side,m.items,m.gold]),
   guild:b.guild,extra:Object.keys(b.extra),missing:b.meta.missing}}
  o.guild=G&&G.guilds[0];o.q1=QS[1].n;
  o.same=(await snapT())===before;o.mine=[occ('main')===myMain,GLD>=myGold];o.frame=!!document.querySelector('iframe[src*="sqexport"]');
  SQSUITE.close&&SQSUITE.close();o.errs=SQERR.list().filter(l=>/305|000a/.test(l));return o});
 t.eq(r.devRead,[true,true,true,true,true],'a developer can read guilds, guild membership, the dev list, shared chests and market boxes');
 t.eq(r.catRead,[false,false,false,false,false],'another player still can\'t');
 t(r.tab,'Dev Suite has an Export tab');t.eq(r.err,'','no error');t.eq(r.files,3,'three files: players, guilds and the asset library');t(r.assets,'the asset file lists its items');
 t.eq(r.n,1,'one player when asked for one');t(!!r.rec,'Bob is in the players file');if(!r.rec)return;
 t.eq([r.rec.name,r.rec.gold,r.rec.atk,r.rec.wood,r.rec.card],['BOB',777,101333,9,2],'name, gold, skills by name, the bag as it is (cards too)');
 t.eq(r.rec.worn.main,{k:'eq_sword6',up:2,dur:null},'the +2 mithril sword comes back as its item and level');
 t.eq(r.rec.worn.pick,{k:'eq_pick6',up:0,dur:734},'the worn-down pickaxe with its durability');t.eq(r.rec.worn.ring,{k:'jr_ruby',up:0,dur:null},'the ring');
 t.eq(r.rec.chest,[{house:'h9',id:'h_h9_3',items:{stone:6},src:'shared'}],'the house chest, from the newer copy shared with trusted friends');
 t.eq(r.rec.build,{wood:5},'a chest built outside a house, from its shared copy too');t(r.rec.roles.includes('dev'),'roles come from the dev list');t.eq(r.rec.furn,['chest','bed'],'furniture as item keys');
 t.eq([r.rec.cur,r.rec.done],[r.q1,[r.rec.done[0]]],'the quest they\'re on, by name, and the ones done');
 t.eq(r.rec.badges,{og:1764000000000,patron:{s:1,u:9e12,c:true},credits:'Bobby',age:'t'},'OG crown, Patron, credits name and age band');
 t.eq([r.rec.nameKey,r.rec.friends.length],['bob',1],'their name and friends');t.eq(r.rec.gifts,[{id:'g1',items:{ruby:2},gold:50,msg:'thanks'}],'an unopened gift');
 t.eq(r.rec.market,[['sell',{iron:4},0],['box',{},60]],'the 4 iron still held by their market offer, and the 60 gold in their collection box');t.eq(r.rec.extra,['oddField'],'a save field no record field uses is kept in extra');
 t.eq(r.rec.guild,{id:'g1',rank:'l',joined:5},'their guild, rank and join date');t.eq(r.rec.missing,[],'nothing missing');
 t(r.guild&&!r.guild.unreadable&&r.guild.id==='g1','the guild file has the guild');
 t.eq(r.guild&&r.guild.cape,{c:3,s:5,p:1,t:2,e:4,x:8},'and its cape design (the sails use it too)');
 t.eq([r.rec.ib,r.rec.ibOld],[['briarwood','ashfall'],['briarwood','ashfall']],'island bosses beaten, under their own name (and the old one)');
 t(r.same,'nothing in the database changed');t.eq(r.mine,[true,true],'the developer\'s own game is untouched');t(!r.frame,'the export copy of the game is gone afterwards');
 t.eq(r.errs,[],'no errors')}};
