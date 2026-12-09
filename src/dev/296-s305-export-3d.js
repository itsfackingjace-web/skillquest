// ---- 305. Export for SkillQuest 3D (Dev Suite > Export; window.SQEXPORT, and SQEXPORTER inside the export copy) ----
// Dec 3 (Jace: "build the read-only export to the import format doc"). Writes, as downloads, the three files SkillQuest 3D imports
// (claude/skillquest-3d-import-format.md in the SkillquestMMO project; skillquest-2d/player-data-migration.md says where everything is):
//   skillquest-players-<date>.json  {v, at, players: [one record per player]}
//   skillquest-guilds-<date>.json   {v, at, guilds: [one record per guild]}
//   skillquest-assets-<date>.json   {v, at, live: the published asset library, items: [every item it defines: key, name, description,
//                                    sell value, icon as a data URL]}
// READ-ONLY: it only ever reads (Firebase `get`) and downloads files; nothing in the database, the developer's game or their saves
// changes. Each save is loaded by the game's own loader (applySave) in a second copy of the game in a hidden frame (305a: that copy
// can't write anywhere), and what the loaders turn into tiers and flags is turned back into items there by taking each worn piece
// off with the game's own unequipSlot and seeing what lands in the bag (so +1..+3 copies and worn-down copies come out exactly).
// A record also lists in `meta.missing` anything the database didn't let it read. Since Dec 3 the rules let developers read guilds,
// guild membership, the dev list, chests shared with trusted friends and market collection boxes, so normally nothing is missing.
// Save fields no record field uses go in `extra`, so nothing a save holds is lost.
(()=>{
 const V=1,SKILLS=()=>(typeof SKN!=='undefined'?SKN:[]);
 const num=x=>Math.max(0,+x||0),obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:null,arr=x=>Array.isArray(x)?x:[];
 const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
 // ---------- inside the export copy: load a save with the game's own code and read back what the loaders made of it ----------
 if(window.SQEXPORTMODE){
  const parseKey=key=>{let k=String(key),dur=null,up=0;const w=/^w(\d+)_(.+)$/.exec(k);if(w){dur=+w[1];k=w[2]}const u=/^u([1-3])_(.+)$/.exec(k);if(u){up=+u[1];k=u[2]}return{k,up,dur}};
  function convert(S0){const S=clone(S0)||{},out={worn:{},cur:null,notes:[]};
   try{newGame()}catch(e){out.notes.push('newGame: '+e.message)}
   applySave(S);
   // the main quest they're on (Q.i indexes the current chain; finished = past its end)
   try{const q=Q.i<QS.length?QS[Q.i]:null;out.cur=q?{n:q.n,on:!!Q.on,k:Q.k|0}:null}catch(e){out.notes.push('quest: '+e.message)}
   // worn gear: take each slot off and see what comes into the bag
   for(const[sl]of(typeof SLOTS!=='undefined'?SLOTS:[])){let k0=null;try{k0=occ(sl)}catch(e){/*quiet*/}if(!k0)continue;
    const before={};for(const k in inv)before[k]=inv[k]|0;try{unequipSlot(sl)}catch(e){out.notes.push(sl+': '+e.message)}
    const got=[];for(const k in inv)if((inv[k]|0)>(before[k]|0))for(let n=(inv[k]|0)-(before[k]|0);n>0;n--)got.push(k);
    if(got.length>1)out.notes.push(sl+': took off '+got.join(', '));out.worn[sl]=parseKey(got.length===1?got[0]:k0);if(!got.length)out.notes.push(sl+': stayed on ('+k0+')')}
   try{const J=window.SQJW;if(J&&J.ring)out.worn.ring={k:J.ring,up:0,dur:null};if(J&&J.neck)out.worn.neck={k:J.neck,up:0,dur:null}}catch(e){out.notes.push('jewelry: '+e.message)}
   return out}
  window.SQEXPORTER={get ready(){return!!RDY},convert,parseKey,record:(...a)=>record(...a)};let RDY=false;
  window.addEventListener('load',()=>setTimeout(()=>{RDY=true;try{if(window.SQEXPORTPARENT&&window.SQEXPORTPARENT!==location.origin)parent.postMessage({t:'sq3d-ready'},window.SQEXPORTPARENT)}catch(e){/*quiet*/}},300));
  /* 9 Dec: SkillQuest 3D sends a player's own save (and what the database holds for them); this copy answers with the record it imports */
  window.addEventListener('message',ev=>{const d=ev.data;if(!d||d.t!=='sq3d-convert'||ev.origin!==window.SQEXPORTPARENT||ev.origin===location.origin)return;
   let out;try{const C=convert(d.save);out={t:'sq3d-converted',id:d.id,rec:record(d.uid,d.save,C,d.R||{})}}catch(e){out={t:'sq3d-converted',id:d.id,err:String(e&&e.message||e)}}
   try{ev.source.postMessage(JSON.parse(JSON.stringify(out)),ev.origin)}catch(e){/*quiet*/}});
 }
 // ---------- building a record (pure: a save, what the export copy made of it, what the database said) ----------
 const OWN=new Set(['name','gold','xp','inv','tl','arm','cls','wand','wt','jw','dag','cus','rare','fcr','sld','ohat','tta','mta','upe','dur','durv',
  'houses','rh','home','bsp','str','rb','htax','chb','qdone','q','qhold','qv','sideQuests','ibk','elt','jobs','dvr','gmd','unlockedRegions','travelUnlocks',
  'worldState','sail','kills','ign','ch','perks','wcv','mnv','cos','hh','fcw','gcw','gsw','ach','pvpk','wbk','wbc','chess','chr','dcp','dcs','dcd','dcf','dcw','ptg',
  'eatp','firep','dpin','ultp','mute',
  // 2D-only bookkeeping (migration doc, section 3): left out on purpose
  'v','sv','p','region','hunger','time','dl','fires','rm','dun','xdun','cave','tomb','wreck','phx','thd','emd','clk','bw','tfx','hsc','petItems','mp','offh','bf',
  'dly','wev','stk','mtp','gd','sf','farm','rfarm','plant','savedAt','wid','dev']);
 const HW=()=>typeof N!=='undefined'?N:220;
 function record(uid,S,C,R){R=R||{};C=C||{worn:{},cur:null,notes:[]};const missing=[...(R.missing||[])];
  const skills={};SKILLS().forEach((n,i)=>{skills[n]=Math.floor(num(arr(S.xp)[i]))});
  // homes, their chests and other furniture
  const homes=[],chests=[],hs=[...arr(S.houses).map(h=>[h,'hollow']),...arr(S.rh).map(h=>[h,h.rg||'?'])];
  const tax=obj(S.htax);
  for(const[h,isl]of hs){const furniture=[];
   for(const f of arr(h.f)){if(!Array.isArray(f))continue;const[cell,k,items,nm]=f;
    if(k==='chest'){const id='h_'+h.id+'_'+cell,sh=R.chests&&R.chests[id];chests.push({house:h.id,id,items:sh?{...(sh.i||{})}:{...(items||{})},src:sh?'shared':'save'})}
    const e={cell,k,name:nm||null};if(k!=='chest'&&items&&Object.keys(items).length)e.items={...items};furniture.push(e)}
   homes.push({id:h.id,island:isl,x:h.x,y:h.y,w:h.w||5,castle:!!h.c,home:S.home===h.id,furniture,yard:{f:h.yf||null,p:h.yp||null,w:h.yw||null},tax:tax&&(tax.h===h.id||(!tax.h&&S.home===h.id))?{...tax}:null})}
  // a chest built outside a house keeps its things in its build entry; the shared copy (072's ids s_<tile> / r_<island>_<x>_<y>) is newer
  const shc=(id,items)=>{const sh=R.chests&&R.chests[id];return sh?{...(sh.i||{})}:(items||null)};
  const builds={hollow:arr(S.str).filter(Array.isArray).map(e=>[e[0]%HW(),Math.floor(e[0]/HW()),e[1],e[1]==='chest'?shc('s_'+e[0],e[2]):(e[2]||null)]),bed:S.bsp==null?-1:S.bsp};
  for(const isl in obj(S.rb)||{})builds[isl]=arr(S.rb[isl]).filter(Array.isArray).map(e=>[e[0],e[1],e[2],e[2]==='chest'?shc('r_'+isl+'_'+e[0]+'_'+e[1],e[3]):(e[3]||null)]);
  const side={};for(const t in obj(S.sideQuests)||{}){const v=S.sideQuests[t]||{};side[t]={i:v.index|0,on:!!v.on,k:v.k|0,done:!!v.completed}}
  const tu=obj(S.travelUnlocks)||{},ws=obj(S.worldState)||{};
  const worn={};for(const sl in C.worn||{}){const w=C.worn[sl];worn[sl]={k:w.k,up:w.up|0,dur:w.dur==null?null:w.dur}}
  // what's theirs but not in the save: market offers not yet filled, gifts not yet opened
  const market=[];for(const id in R.offers||{}){const o=R.offers[id];if(!o||o.u!==uid)continue;const left=Math.max(0,(o.q|0)-(o.f|0));if(!left)continue;
   market.push(o.s==='s'?{id,side:'sell',items:{[o.k]:left},gold:0,price:o.p|0}:{id,side:'buy',items:{},gold:left*(o.p|0),wants:o.k,price:o.p|0})}
  const gifts=[];for(const id in R.gifts||{}){const g=R.gifts[id]||{};gifts.push({id,items:g.k?{[g.k]:g.n|0||1}:{},gold:g.g|0,msg:g.m||''})}
  if(R.box)for(const id in R.box){const b=R.box[id]||{};market.push({id,side:'box',items:b.k&&b.k!=='gold'?{[b.k]:b.n|0}:{},gold:b.k==='gold'?b.n|0:0})}
  const perks={};for(const i in obj(S.perks)||{}){const n=SKILLS()[+i]||('skill'+i);perks[n]={...S.perks[i]}}
  const extra={};for(const k in S)if(!OWN.has(k))extra[k]=S[k];
  if(C.notes&&C.notes.length)missing.push(...C.notes.map(n=>'worn gear: '+n));
  return{v:V,uid,name:String(S.name||''),gold:Math.floor(num(S.gold)),skills,bag:{...(obj(S.inv)||{})},worn,chests,homes,builds,
   quests:{done:arr(S.qdone).slice(),cur:C.cur,qp:S.q?num(S.q.qp):0,hold:S.qhold||null},side,
   progress:{islandBosses:arr(S.ibk).slice(),books:arr(S.ibk).slice()/* the same list under its first (wrong) name, kept so 3D's reader doesn't break */,woodcutter:S.elt||null,jobs:obj(S.jobs)||{},deepVeins:S.dvr|0,gmd:S.gmd==null?null:S.gmd},
   travel:{boat:!!(S.tl&&+S.tl.boat),islands:arr(S.unlockedRegions).filter(x=>x!=='hollow'),upgrades:Object.keys(tu).filter(k=>tu[k]),voyages:(obj(ws.hollow)&&obj(ws.hollow.voy))||{}},
   kills:num(S.kills),
   account:{nameKey:R.nameKey||null,friends:Object.keys(R.friends||{}).filter(k=>R.friends[k]),trusted:Object.keys(R.trust||{}).filter(k=>R.trust[k]),ignored:arr(S.ign).slice()},
   guild:R.guild||null,
   badges:{og:R.og||null,patron:R.patron||null,credits:R.pcred&&R.pcred.n||null,age:R.age||null},
   roles:(R.roles||[]).slice(),pending:{market,gifts},
   look:{...(obj(S.ch)||{})},perks:{bySkill:perks,wcv:S.wcv==null?null:S.wcv,mnv:S.mnv==null?null:S.mnv},
   cosmetics:{...(obj(S.cos)||{}),hh:S.hh|0,fcw:S.fcw|0,gcw:S.gcw|0,gsw:S.gsw|0},ach:obj(S.ach)||{},
   records:{pvpk:num(S.pvpk),wbk:num(S.wbk),wbc:arr(S.wbc).slice(),chess:S.chess||null,chr:S.chr||null},
   cards:{dcp:S.dcp|0,dcs:S.dcs||null,dcd:S.dcd||null,dcf:S.dcf||null,dcw:S.dcw||null,ptg:arr(S.ptg).slice()},
   settings:{eatp:S.eatp||'',firep:S.firep||'',dpin:S.dpin||'',ultp:S.ultp||null,mute:!!S.mute},
   extra,meta:{savedAt:+S.savedAt||R.savedAt||0,from:R.from||'saves',missing}}}
 function guildRecord(id,G,nameKey){G=G||{};const info=G.info||{},rest={};for(const k in G)if(!['info','m','bank','q'].includes(k))rest[k]=G[k];
  const cp=info.cp&&typeof info.cp==='object'?info.cp:null;/* 201's cape design (the sails use it too): numbers into 201's palette, patterns and emblems */
  return{v:V,id,name:info.n||'',tag:info.tag||'',col:info.col||'',lead:info.lead||'',created:info.t||0,cape:cp?{c:cp.c|0,s:cp.s|0,p:cp.p|0,t:cp.t|0,e:cp.e|0,x:cp.x|0}:null,members:clone(G.m||{}),bank:{...((G.bank&&G.bank.i)||{})},quest:clone(G.q||{}),island:clone(rest),nameKey:nameKey||null}}
 if(window.SQEXPORTMODE)return;/* the export copy only needs convert and record */
 // ---------- the export copy of the game ----------
 let FR=null;
 function frame(){if(FR&&FR.contentWindow&&FR.contentWindow.SQEXPORTER)return Promise.resolve(FR.contentWindow.SQEXPORTER);
  return new Promise((res,rej)=>{if(FR)try{FR.remove()}catch(e){/*quiet*/}FR=document.createElement('iframe');FR.setAttribute('aria-hidden','true');FR.tabIndex=-1;
   FR.style.cssText='position:fixed;left:-10000px;top:0;width:480px;height:320px;border:0;visibility:hidden;pointer-events:none';FR.src=location.pathname+'?sqexport=1';
   document.body.appendChild(FR);const t0=Date.now(),poll=()=>{let X=null;try{X=FR.contentWindow&&FR.contentWindow.SQEXPORTER}catch(e){/*quiet*/}
    if(X&&X.ready)return res(X);if(Date.now()-t0>60000)return rej(new Error('the export copy of the game didn\'t start'));setTimeout(poll,200)};poll()})}
 function closeFrame(){if(FR)try{FR.remove()}catch(e){/*quiet*/}FR=null}
 // ---------- reading the database (only `get`) ----------
 const FBx=()=>window.SQFB;
 async function read(p,missing){const F=FBx();try{return(await F.db.get(F.db.ref(F.D,p))).val()}catch(e){if(missing)missing.push(p.replace(/\/[^/]{12,}$/,'/<uid>')+': '+(/permission/i.test(String(e&&e.message))?'not readable by developers':String(e&&e.message||e)));return undefined}}
 const today=()=>new Date().toISOString().slice(0,10);
 function download(name,data){const b=new Blob([JSON.stringify(data)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
 // every item the asset library adds: Content items, new gear, new pets, cards
 function assets(){const L=(window.SQA&&SQA.live)||{},keys=new Set();
  for(const k of Object.keys((L.content&&L.content.items)||{}))keys.add(k);for(const k of Object.keys(L.newgear||{}))keys.add(k);
  for(const k of Object.keys(L.newpets||{})){keys.add(k);keys.add('pet_'+k)}for(const k of Object.keys(L.cards||{}))keys.add(k);
  const items=[];for(const k of keys){if(typeof INAME==='undefined'||!INAME[k])continue;let icon=null;try{icon=iconURL(k)}catch(e){/*quiet*/}
   items.push({k,name:INAME[k],desc:(typeof IDESC!=='undefined'&&IDESC[k])||'',value:(typeof SELLP!=='undefined'&&SELLP[k])||0,icon})}
  return{v:V,at:Date.now(),live:clone(L),items}}
 const ST={busy:false,msg:'',done:null,err:''};
 // everyone (or one player: a uid or a name), from the database
 async function run(only){if(ST.busy)return;ST.busy=true;ST.done=null;ST.err='';const say2=m=>{ST.msg=m;try{redraw()}catch(e){/*quiet*/}};
  try{const F=FBx();if(!F||!window.SQMP||!SQMP.user)throw new Error('Sign in first.');const shared=[];say2('Reading the database…');
   const[lb,profiles,og,patron,pcred,names,trust,mods,testers,offers,gname,firsts]=await Promise.all(['lb','profiles','og','patron','pcred','names','trust','mods','testers','market/offers','gname','stats/f'].map(p=>read(p,shared)));
   const byName={};for(const k in names||{})byName[names[k]]=k;
   let ids=[...new Set([...Object.keys(lb||{}),...Object.keys(profiles||{}),...Object.keys(og||{}),...Object.values(names||{}),...Object.keys(firsts||{})])];
   if(only){const q=String(only).trim(),ql=q.toLowerCase();ids=ids.filter(u=>u===q||byName[u]===ql||((profiles||{})[u]&&String(profiles[u].n||'').toLowerCase()===ql)||((lb||{})[u]&&String(lb[u].n||'').toLowerCase()===ql));
    if(!ids.length)throw new Error('No player called '+q+'.')}
   const X=await frame(),players=[],noSave=[],failed=[],gids=new Set(),me=SQMP.user.uid;
   for(let i=0;i<ids.length;i++){const uid=ids[i];say2('Player '+(i+1)+' of '+ids.length+'…');const missing=[...shared];
    const sv=await read('saves/'+uid,missing);if(!sv||!sv.json){noSave.push(uid);continue}
    let S=null;try{S=JSON.parse(sv.json)}catch(e){failed.push([uid,'save is not JSON']);continue}
    const[age,friends,gifts,chests,gmem,box,dev]=await Promise.all(['age/'+uid,'friends/'+uid,'gifts/'+uid,'chests/'+uid,'gmem/'+uid,'market/box/'+uid,'devs/'+uid].map(p=>read(p,missing)));
    let gid=typeof gmem==='string'?gmem:(lb&&lb[uid]&&lb[uid].gid)||null;if(gid)gids.add(gid);
    const roles=[];if(dev===true||uid===me)roles.push('dev');if(mods&&mods[uid])roles.push('mod');if(testers&&testers[uid])roles.push('tester');
    let C=null;try{C=X.convert(S)}catch(e){failed.push([uid,'loading the save: '+e.message]);continue}
    players.push(record(uid,S,C,{og:og&&og[uid]||null,patron:patron&&patron[uid]||null,pcred:pcred&&pcred[uid]||null,age:age&&age.b||null,nameKey:byName[uid]||null,
     friends,trust:trust&&trust[uid],gifts,chests,box,offers,roles,guild:gid?{id:gid,rank:null,joined:null}:null,missing,savedAt:sv.savedAt,from:'saves'}))}
   // guilds: once each
   const guilds=[];const gnameOf={};for(const n in gname||{})gnameOf[gname[n]]=n;
   for(const gid of gids){const miss=[];const G=await read('guilds/'+gid,miss);if(G){guilds.push(guildRecord(gid,G,gnameOf[gid]));for(const p of players)if(p.guild&&p.guild.id===gid&&G.m&&G.m[p.uid]){p.guild.rank=G.m[p.uid].r||null;p.guild.joined=G.m[p.uid].j||null}}
    else{guilds.push({v:V,id:gid,unreadable:true,nameKey:gnameOf[gid]||null,missing:miss});for(const p of players)if(p.guild&&p.guild.id===gid)p.meta.missing.push(...miss.map(m=>m+' (so no rank or join date)'))}}
   const d=today(),at=Date.now();
   download('skillquest-players-'+d+'.json',{v:V,at,players});download('skillquest-guilds-'+d+'.json',{v:V,at,guilds});download('skillquest-assets-'+d+'.json',assets());
   ST.done={players:players.length,noSave:noSave.length,failed,guilds:guilds.length,gold:players.reduce((a,p)=>a+p.gold,0),items:players.reduce((a,p)=>a+Object.values(p.bag).reduce((b,n)=>b+(+n||0),0),0),missing:[...new Set(players.flatMap(p=>p.meta.missing))]}}
  catch(e){ST.err=String(e&&e.message||e)}finally{ST.busy=false;ST.msg='';closeFrame();try{redraw()}catch(e){/*quiet*/}}}
 // save files from this device (backups, copies of saves): for dry runs, no database needed
 async function runFiles(files){if(ST.busy)return;ST.busy=true;ST.done=null;ST.err='';
  try{const X=await frame(),players=[],failed=[];let i=0;
   for(const f of files){i++;ST.msg='File '+i+' of '+files.length+'…';redraw();let S=null;
    try{let v=JSON.parse(await f.text());if(v&&typeof v.json==='string')v=JSON.parse(v.json);S=v}catch(e){failed.push([f.name,'not a save']);continue}
    try{players.push(record('file:'+f.name,S,X.convert(S),{from:'file',missing:['everything outside the save (badges, friends, guild, market, gifts): read from a file']}))}catch(e){failed.push([f.name,e.message])}}
   download('skillquest-players-'+today()+'-files.json',{v:V,at:Date.now(),players});ST.done={players:players.length,noSave:0,failed,guilds:0,gold:players.reduce((a,p)=>a+p.gold,0),items:0,missing:[]}}
  catch(e){ST.err=String(e&&e.message||e)}finally{ST.busy=false;ST.msg='';closeFrame();try{redraw()}catch(e){/*quiet*/}}}
 window.SQEXPORT={record,guildRecord,assets,frame,closeFrame,run,runFiles,get state(){return ST}};
 // ---------- Dev Suite > Export ----------
 let redraw=()=>{};
 if(!window.SQSUITE||!SQSUITE.addTab)return;const API=SQSUITE.api,{S,E}=API;redraw=()=>{if(S.tab==='export')API.draw()};
 function render(){let h='<div class="dv-card"><b>Export players for SkillQuest 3D</b><p class="dv-mut">Read-only: reads every account save and what goes with it '+
   '(badges, friends, guild, market offers, gifts) and downloads three files in the format SkillQuest 3D imports: players, guilds and the asset library. '+
   'Nothing in the database or anyone\'s game changes. Each save is loaded by the game\'s own loader in a hidden copy of the game that can\'t save or go online.</p>'+
   '<div class="dv-row" style="gap:8px;flex-wrap:wrap"><button class="dv-b" data-xp="all"'+(ST.busy?' disabled':'')+'>Export everyone</button>'+
   '<input class="dv-in" id="xp-one" placeholder="name or uid" style="width:150px"><button class="dv-b" data-xp="one"'+(ST.busy?' disabled':'')+'>Export one player</button>'+
   '<label class="dv-b" style="cursor:pointer">Convert save files…<input type="file" id="xp-files" multiple accept=".json,application/json" style="display:none"></label></div>';
  if(ST.busy)h+='<p>'+E(ST.msg||'Working…')+'</p>';
  if(ST.err)h+='<p style="color:#f88">'+E(ST.err)+'</p>';
  const D=ST.done;if(D){h+='<p><b>Done.</b> '+D.players+' players'+(D.noSave?' ('+D.noSave+' accounts had no save)':'')+', '+D.guilds+' guilds, '+D.gold.toLocaleString('en-US')+' gold in all'+
    (D.items?', '+D.items.toLocaleString('en-US')+' items in bags':'')+'. Check your downloads.</p>';
   if(D.failed.length)h+='<p style="color:#fc8">Couldn\'t export: '+D.failed.map(([u,m])=>E(u)+' ('+E(m)+')').join(', ')+'</p>';
   if(D.missing.length)h+='<p class="dv-mut">Not in the files (the database rules don\'t let developers read these yet):</p><ul class="dv-mut" style="margin:2px 0 0 18px">'+D.missing.map(m=>'<li>'+E(m)+'</li>').join('')+'</ul>'}
  return h+'</div>'}
 document.addEventListener('click',e=>{if(S.tab!=='export')return;const t=e.target.closest('[data-xp]');if(!t)return;e.preventDefault();
  if(t.dataset.xp==='all')run(null);else if(t.dataset.xp==='one'){const v=(document.getElementById('xp-one')||{}).value;if(v&&v.trim())run(v.trim())}},true);
 document.addEventListener('change',e=>{if(S.tab!=='export'||!e.target||e.target.id!=='xp-files')return;const fs=[...(e.target.files||[])];if(fs.length)runFiles(fs)},true);
 SQSUITE.addTab('export','Export',{render})})();
