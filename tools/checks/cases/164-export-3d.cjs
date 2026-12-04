// Dec 3 (Jace: "build the read-only export to the import format doc"): Dev Suite > Export turns account saves into the records
// SkillQuest 3D imports (305). Each save is loaded by the game's own loader in a hidden copy of the game that can't write anywhere
// (305a), worn gear comes back as item keys with its upgrade level and durability, and what lives outside the save (badges, name,
// friends, gifts, market offers, guild) is read from the database; what the rules don't let a developer read is listed, not guessed.
// Nothing in the database or the developer's own game changes.
module.exports={name:'Dev Suite > Export: read-only records for SkillQuest 3D',async run(p,t){
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));await W(400);
  for(let k=0;k<30;k++){try{if(pnOpen)closePanel()}catch(e){/*quiet*/}if(!pnOpen&&!menuOpen)break;await W(100)}
  const o={},me=SQMP.user.uid,D=window.__db;
  // another player, Bob: a +2 mithril sword in hand, a worn-down mithril pickaxe, a ruby ring, a house with a chest
  const S=snap();S.name='BOB';S.gold=777;S.xp=S.xp.map(()=>0);S.xp[0]=XT[49];S.tl={...S.tl,sword:6,pick:6};S.upe={main:['eq_sword6',2]};S.dur={pick:['eq_pick6',734]};
  S.jw={ring:'jr_ruby',neck:null};S.inv={...S.inv,wood:9,dc_slime:2};S.houses=[{id:'h9',x:30,y:30,w:5,f:[[3,'chest',{stone:4},null],[5,'bed',null,null]]}];S.home='h9';S.rh=[];
  S.qdone=[QS[0].n];S.q={i:1,on:true,k:2,qp:3};S.oddField={x:1};
  await D.set('devs/'+me,true);await D.set('saves/bob',{json:JSON.stringify(S),savedAt:1700000000000});
  await D.set('lb/bob',{n:'BOB',t:1,gid:'g1'});await D.set('og/bob',1764000000000);await D.set('patron/bob',{s:1,u:9e12,c:true});await D.set('pcred/bob',{n:'Bobby',t:1});
  await D.set('age/bob',{b:'t',t:1});await D.set('names/bob','bob');await D.set('friends/bob/'+me,true);await D.set('gifts/bob/g1',{t:1,k:'ruby',n:2,g:50,m:'thanks'});
  // guild and market paths live in the checks' rules database (only reachable through the rules, or forced like this)
  await __dbForce({'market/offers/x1':{u:'bob',n:'BOB',k:'iron',s:'s',p:12,q:5,f:1,t:Date.now()},'guilds/g1':{info:{n:'Rockers',tag:'RK',col:'#fff',lead:'bob',t:1},m:{bob:{r:'l',n:'BOB',j:5}},bank:{i:{wood:3}}}});
  const watch=['saves/bob','gifts/bob','og/bob','patron/bob','pcred/bob','age/bob','names/bob','friends/bob','lb/bob'];/* Bob's records (the developer's own game keeps writing its own) */
  const snapT=async()=>JSON.stringify([watch.map(k=>k.split('/').reduce((a,b)=>a&&a[b],D.T)),(await __dbGet('bob','guilds/g1')).v,(await __dbGet(me,'market/offers')).v]);
  const before=await snapT(),myMain=occ('main'),myGold=GLD;
  // catch the downloads
  const got=[];const _c=URL.createObjectURL;URL.createObjectURL=b=>{got.push(b);return _c.call(URL,b)};
  window.SQDEV=()=>true;SQSUITE.open();await W(900);document.querySelector('#dvs [data-tab="export"]').click();await W(500);
  o.tab=!!document.querySelector('#dvs [data-xp="all"]');document.getElementById('xp-one').value='Bob';document.querySelector('#dvs [data-xp="one"]').click();
  for(let i=0;i<150&&!(SQEXPORT.state.done||SQEXPORT.state.err);i++)await W(200);URL.createObjectURL=_c;
  o.err=SQEXPORT.state.err;o.files=got.length;const files=await Promise.all(got.map(b=>b.text().then(JSON.parse)));
  const P=files.find(f=>f.players),G=files.find(f=>f.guilds),A=files.find(f=>f.items);o.assets=!!A&&Array.isArray(A.items);
  const b=P&&P.players.find(x=>x.uid==='bob');o.n=P&&P.players.length;
  if(b){o.rec={name:b.name,gold:b.gold,atk:b.skills.Attack,wood:b.bag.wood,card:b.bag.dc_slime,worn:b.worn,chest:b.chests,furn:b.homes[0]&&b.homes[0].furniture.map(f=>f.k),
   cur:b.quests.cur&&b.quests.cur.n,done:b.quests.done,badges:b.badges,nameKey:b.account.nameKey,friends:b.account.friends,gifts:b.pending.gifts,market:b.pending.market.map(m=>m.items),
   guild:b.guild,extra:Object.keys(b.extra),missing:b.meta.missing}}
  o.guild=G&&G.guilds[0];o.q1=QS[1].n;
  o.same=(await snapT())===before;o.mine=[occ('main')===myMain,GLD>=myGold];o.frame=!!document.querySelector('iframe[src*="sqexport"]');
  SQSUITE.close&&SQSUITE.close();o.errs=SQERR.list().filter(l=>/305|000a/.test(l));return o});
 t(r.tab,'Dev Suite has an Export tab');t.eq(r.err,'','no error');t.eq(r.files,3,'three files: players, guilds and the asset library');t(r.assets,'the asset file lists its items');
 t.eq(r.n,1,'one player when asked for one');t(!!r.rec,'Bob is in the players file');if(!r.rec)return;
 t.eq([r.rec.name,r.rec.gold,r.rec.atk,r.rec.wood,r.rec.card],['BOB',777,101333,9,2],'name, gold, skills by name, the bag as it is (cards too)');
 t.eq(r.rec.worn.main,{k:'eq_sword6',up:2,dur:null},'the +2 mithril sword comes back as its item and level');
 t.eq(r.rec.worn.pick,{k:'eq_pick6',up:0,dur:734},'the worn-down pickaxe with its durability');t.eq(r.rec.worn.ring,{k:'jr_ruby',up:0,dur:null},'the ring');
 t.eq(r.rec.chest,[{house:'h9',id:'h_h9_3',items:{stone:4},src:'save'}],'the house chest and what\'s in it');t.eq(r.rec.furn,['chest','bed'],'furniture as item keys');
 t.eq([r.rec.cur,r.rec.done],[r.q1,[r.rec.done[0]]],'the quest they\'re on, by name, and the ones done');
 t.eq(r.rec.badges,{og:1764000000000,patron:{s:1,u:9e12,c:true},credits:'Bobby',age:'t'},'OG crown, Patron, credits name and age band');
 t.eq([r.rec.nameKey,r.rec.friends.length],['bob',1],'their name and friends');t.eq(r.rec.gifts,[{id:'g1',items:{ruby:2},gold:50,msg:'thanks'}],'an unopened gift');
 t.eq(r.rec.market,[{iron:4}],'the 4 iron still held by their market offer');t.eq(r.rec.extra,['oddField'],'a save field no record field uses is kept in extra');
 t.eq(r.rec.guild,{id:'g1',rank:null,joined:null},'their guild from the leaderboard');t(r.rec.missing.some(m=>/^guilds\//.test(m)),'and that the guild itself wasn\'t readable');
 t(r.guild&&r.guild.unreadable,'the guild file says so too');
 t(r.same,'nothing in the database changed');t.eq(r.mine,[true,true],'the developer\'s own game is untouched');t(!r.frame,'the export copy of the game is gone afterwards');
 t.eq(r.errs,[],'no errors')}};
