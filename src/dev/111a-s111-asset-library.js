// ---- 111. Asset library: sprites and stats the developer edits in the Dev Suite, published from the database ----
// Published edits live at assets/live in the database (anyone can read them; only the developer's account can write).
// At startup the game applies the copy this device last downloaded (so edits show from the first frame), then fetches
// the latest copy and keeps it for the next load. Anything not in the library is drawn and set by the game's own code.
// Format: {v, at, icons:{itemKey:sprite}, worn:{itemKey:{h, f,b,s:sprite}},
//          stats:{items:{k:{n,pl,d,v}}, ib:{k:{n,hp}}, wb:{k:{n,hp,dmg,g0,g1}}}}
//   sprite: w x h pixels drawn at s x scale; p = palette "#rrggbb,..." ; d = one char per pixel ('.' = clear,
//   otherwise an index into p using PXC), or r = the same run-length packed ("A*12;" = 12 x "A").
//   pets: {petKind:{w,h,s,ox,oy,a,c,b,d}}: how a pet looks following you: two standing frames (a, c) it idles between and two
//   walking frames (b, d; older looks have only a and b, and walk a/b), drawn
//   facing right (mirrored when it walks left); its pixels are drawn at s/2 world px each, top-left at (ox,oy) from the pet.
//   islands: {id:{n name, b description, lv, dir, w, h, t tiles (one hex digit per tile, packed), o objects (PXC index into
//   ISL_OBJ per tile, packed), lm [{k,x,y,v,n,tx,loot}] buildings/props/signs/loot chests (ISL_LM), pier n|e|s|w, mob (monsters like an existing island, or none), max, mx, my (world map),
//   npc [{x,y,n,lk:{sk,hs,hc,sh,pn,ht,hcol,so},s:[lines]}] people, cv [{x,y,n,st,f,m:[monster keys]}] dungeon entrances,
//   zn [{x,y,w,h,n,m:[monster keys],hp}] monster zones, ct [{n,p:png data url 32x32}] custom ground tiles painted as c (packed, '.' or index)}}.
//   A custom island is a normal sailing region whose generator returns the painted map (with open water around it).
//   gear: {itemKey:{dmg,rng,blk,mp,rq,fx}} how a weapon or armour piece works; newgear: {eq_cu_name:{n,b,v,d,sm}} new gear items (see 111a2-s114-gear-rules.js).
//   worn: how a helmet / body / legs / weapon / shield looks on the character, one 96 x 112 layer per facing
//   (f front, b back, s side; left is side mirrored), drawn over the character. h = hide the game's own look for that slot;
//   dy = the colours that take the wearer's dye for that slot (dyeMap keeps their shading).
var SQA=(()=>{
 const DBURL='https://skillquest-913e2-default-rtdb.firebaseio.com',LS='sq_assets_live',PXC='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+-';
 const IB=window.SQIB||{},WB=window.SQWBT||{};
 // the game's icon without library sprites: the whole SQICON list with this file's step stepping aside
 let RAWICO=0;const origIcon=(k,col)=>{RAWICO++;try{return iconURL(k,col)}finally{RAWICO--}};
 // the game's own values, captured before anything is applied, so edits can be undone and compared
 const ORIG={items:{},ib:{},wb:{}};
 // Nov 29: not 274's upgraded copies (u1_/u2_/u3_<item>, drawn from their item's sprite with a level badge) or 275's used copies
 // (w<durability>_<item>): 171 of the 578 sprites and 141 of the 204 Gear entries were these, and editing one changed nothing.
 const itemKeys=()=>[...new Set(INVK)].filter(k=>INAME[k]&&!/^xpb_/.test(k)&&!/^u[123]_/.test(k)&&!/^w\d{1,7}_/.test(k));
 const origItem=k=>ORIG.items[k]||(ORIG.items[k]={n:INAME[k],pl:SN[k],d:IDESC[k],v:SELLP[k]|0});
 for(const k of itemKeys())origItem(k);
 for(const k in IB)ORIG.ib[k]={n:IB[k].n,hp:IB[k].hp};
 for(const k in WB)ORIG.wb[k]={n:WB[k].n,hp:WB[k].hp,dmg:WB[k].dmg,g0:WB[k].gold[0],g1:WB[k].gold[1]};
 const TABLES={
  items:{name:'Items',fields:[['n','Name','text'],['pl','Plural','text'],['d','Description','long'],['v','Sell price','num']],keys:()=>itemKeys(),label:k=>origItem(k).n,orig:k=>origItem(k),
   set(k,o){INAME[k]=o.n;SN[k]=o.pl;IDESC[k]=o.d;SELLP[k]=o.v;SHORT[k]=String(o.n).toLowerCase();if(EQ[k]){EQ[k].n=o.n;EQ[k].v=o.v}}},
  ib:{name:'Island bosses',fields:[['n','Name','text'],['hp','HP','num']],keys:()=>Object.keys(IB),label:k=>ORIG.ib[k].n,orig:k=>ORIG.ib[k],set(k,o){IB[k].n=o.n;IB[k].hp=o.hp}},
  wb:{name:'World bosses',fields:[['n','Name','text'],['hp','HP','num'],['dmg','Damage per hit','num'],['g0','Gold (min)','num'],['g1','Gold (max)','num']],keys:()=>Object.keys(WB),label:k=>ORIG.wb[k].n,orig:k=>ORIG.wb[k],
   set(k,o){const T=WB[k];T.n=o.n;T.hp=o.hp;T.dmg=o.dmg;T.gold=[o.g0,Math.max(o.g0,o.g1)]}}};
 // a stat override only holds the fields that differ; fill the rest from the original, and keep types safe
 const merged=(t,k,o)=>{const base=TABLES[t].orig(k),r={...base};for(const[f,,ty,op]of TABLES[t].fields)if(o&&o[f]!=null){
   if(ty==='sel'){const L=typeof op==='function'?op():op||[];r[f]=L.some(x=>String(x[0])===String(o[f]))?String(o[f]):base[f];continue}
   if(ty==='num'){const n=Number(o[f]);if(isFinite(n))r[f]=Math.max(0,Math.round(n))}else if(ty==='bool')r[f]=o[f]&&o[f]!=='0'?1:0;else r[f]=String(o[f]).slice(0,ty==='long'?600:40)}return r};
 // ---- sprites ----
 const ICO={},cache={};let ver=0;
 // run-length packing for big, mostly empty layers
 const pack=d=>{let o='';for(let i=0;i<d.length;){let j=i;while(j<d.length&&d[j]===d[i])j++;const n=j-i;o+=n>3?d[i]+'*'+n+';':d[i].repeat(n);i=j}return o};
 const unpack=r=>{let o='';const re=/(.)(?:\*(\d+);)?/g;let m;while((m=re.exec(r))&&m[0])o+=m[2]?m[1].repeat(Math.min(+m[2],40000)):m[1];return o};
 const PIX=new WeakMap(),pix=sp=>{if(typeof sp.d==='string')return sp.d;if(typeof sp.r!=='string')return'';let d=PIX.get(sp);if(d==null){d=unpack(sp.r);PIX.set(sp,d)}return d};
 function render(sp){const c=document.createElement('canvas');c.width=sp.w*sp.s;c.height=sp.h*sp.s;const x=c.getContext('2d'),P=String(sp.p||'').split(','),d=pix(sp);
  for(let i=0;i<sp.w*sp.h;i++){const ch=d[i];if(!ch||ch==='.')continue;const col=P[PXC.indexOf(ch)];if(!col)continue;x.fillStyle=col;x.fillRect((i%sp.w)*sp.s,Math.floor(i/sp.w)*sp.s,sp.s,sp.s)}return c}
 const valid=sp=>sp&&sp.w>0&&sp.h>0&&sp.w<=160&&sp.h<=160&&sp.s>=1&&sp.s<=8&&pix(sp).length===sp.w*sp.h;
 // library sprites win over the game's own icons: a step on SQICON (later sections' steps still run around it)
 SQICON.wrap('111a',_ic=>function(k,col){const sp=!RAWICO&&ICO[k];if(!sp)return _ic(k,col);const key=k+'@'+ver;return cache[key]||(cache[key]=render(sp).toDataURL())});
 if(typeof eqIcon==='function'){const _ei=eqIcon;eqIcon=function(k){return ICO[k]?iconURL(k):_ei(k)}}
 // ---- worn looks: gear drawn on the character (you and other players) ----
 const WSLOTS=['legs','body','helm','off','main'],WDIR=['f','b','s'],WW=96,WH=112,WORN={},wcache=new Map();
 const wornKeys=()=>itemKeys().filter(k=>EQ[k]&&WSLOTS.includes(EQ[k].slot));
 // the Dev Suite's Gear tab: everything worn plus axes and pickaxes (Nov 29, Jace: they're equipped too; icon and how they work)
 const gearTabKeys=()=>itemKeys().filter(k=>EQ[k]&&(WSLOTS.includes(EQ[k].slot)||EQ[k].slot==='axe'||EQ[k].slot==='pick'));
 const validWorn=w=>w&&typeof w==='object'&&WDIR.some(d=>w[d]&&w[d].w===WW&&w[d].h===WH&&w[d].s===1&&valid(w[d]));
 // dyes: the colours a look marks as dyeable (w.dy) take the wearer's dye for that slot, keeping the drawn light and dark shades
 // see-through colours (Nov 22, Jace: "I want to be able to make ghosts"): a palette colour is #rrggbb (solid) or #rrggbbaa (aa = how
 // solid, 00-ff). Canvas fillStyle takes both, so render() and everything drawn from it needs nothing more; these helpers are for
 // editors and anything that does sums on a colour. A colour at full strength is always written as #rrggbb.
 const HEX8=/^#[0-9a-f]{6}([0-9a-f]{2})?$/i,alpha={
  ok:c=>HEX8.test(String(c||'')),a:c=>{const m=/^#[0-9a-f]{6}([0-9a-f]{2})$/i.exec(String(c||''));return m?parseInt(m[1],16):255},rgb:c=>String(c||'').slice(0,7),
  set:(c,a)=>{a=Math.max(0,Math.min(255,Math.round(a)));const r=String(c||'#000000').slice(0,7).toLowerCase();return a>=255?r:r+a.toString(16).padStart(2,'0')},
  bg:c=>{c=String(c||'');return/^#[0-9a-f]{8}$/i.test(c)?'linear-gradient('+c+','+c+'),repeating-conic-gradient(#a8a8a8 0 25%,#e8e8e8 0 50%) 0 0/8px 8px':c}};
 const DYK={helm:'dyh',body:'dyb',legs:'dyl'},lum=h=>{const n=parseInt(String(h).slice(1,7),16);return .299*(n>>16)+.587*(n>>8&255)+.114*(n&255)};
 function dyeMap(dy,col){const out={};if(Array.isArray(dy))dy=dy.filter(h=>HEX8.test(h)).slice(0,64);if(!Array.isArray(dy)||!dy.length||!/^#[0-9a-f]{6}$/i.test(col))return out;const L=dy.map(lum),avg=L.reduce((a,b)=>a+b,0)/L.length||1,d=parseInt(col.slice(1),16),D=[d>>16,d>>8&255,d&255];
  dy.forEach((h,i)=>{const f=L[i]/avg;out[String(h).toLowerCase()]=alpha.set('#'+D.map(v=>Math.round(Math.max(0,Math.min(255,f<=1?v*f:v+(255-v)*Math.min(1,f-1))))).map(v=>v.toString(16).padStart(2,'0')).join(''),alpha.a(h))});return out}
 const dyeOf=(ch,k)=>{const sl=EQ[k]&&EQ[k].slot,f=DYK[sl],i=ch&&f?ch[f]|0:0,D=window.LUX&&LUX.EMP&&LUX.EMP.DYES;return i&&D&&D[i-1]?D[i-1].c:null};
 const recol=(sp,M)=>({...sp,p:String(sp.p).split(',').map(c=>M[c.toLowerCase()]||c).join(',')});
 // walking: st 1/2 (the character's two steps) use the look's own step frames (w.f1 b1 s1 f2 b2 s2, drawn over the stepping
 // character) or frames made from the standing one (autoStep). The game's character only moves its legs when walking (no bob, no
 // arm swing), so only leg pieces change: from the front/back the lifted leg's lower part moves up a pixel (st 1 right, st 2 left);
 // from the side legs stay as drawn (draw own step frames for that). Everything else keeps its standing look.
 function autoStep(d,sl,dir,st){if(sl!=='legs'||dir===2)return d;const W=WW,H=WH,at=(x,y)=>y>=0&&y<H?d[y*W+x]||'.':'.',o=d.split('');const L=st===2;
  for(let x=0;x<W;x++){if((x<48)!==L)continue;for(let y=94;y<H;y++)o[y*W+x]=at(x,y+2)}return o.join('')}
 const frameOf=(w,k,dir,st)=>{const b=w[WDIR[dir]];if(!st)return b&&valid(b)?b:null;const own=w[WDIR[dir]+st];if(own&&valid(own))return own;if(!b||!valid(b))return null;
  const sl=EQ[k]&&EQ[k].slot||'body';return{w:b.w,h:b.h,s:b.s,p:b.p,d:autoStep(pix(b),sl,dir,st)}};
 function wornCanvas(w,k,dir,fl,dc,st){st=st|0;const M=dc&&w.dy?dyeMap(w.dy,dc):null,key=k+'@'+ver+dir+(fl?1:0)+st+(M?dc:'');let c=wcache.get(key);if(c!==undefined)return c;let sp=frameOf(w,k,dir,st);c=null;
  if(sp){if(M)sp=recol(sp,M);const r=render(sp);if(fl){c=document.createElement('canvas');c.width=WW;c.height=WH;const x=c.getContext('2d');x.translate(WW,0);x.scale(-1,1);x.drawImage(r,0,0)}else c=r}
  if(wcache.size>400)wcache.clear();wcache.set(key,c);return c}
 // draw a character's worn layers at the character sprite's placement; walking frames come from frameOf
 function drawWorn(C,keys,dir,st,ox,oy,fl,lib,ch){if(!keys||!keys.length)return;const src=lib||WORN;
  for(const sl of WSLOTS)for(const k of keys){if(!EQ[k]||EQ[k].slot!==sl||!src[k])continue;const dc=dyeOf(ch,k),c=lib?wornCanvasFrom(src[k],dir,fl,dc,k,st):wornCanvas(src[k],k,dir,fl,dc,st);if(!c)continue;
   C.drawImage(c,Math.round(ox)-24,Math.round(oy)-44,48,56)}}
 const wornCanvasFrom=(w,dir,fl,dc,k,st)=>{let sp=frameOf(w,k,dir,st|0);if(!sp)return null;if(dc&&w.dy)sp=recol(sp,dyeMap(w.dy,dc));const r=render(sp);if(!fl)return r;const c=document.createElement('canvas');c.width=WW;c.height=WH;const x=c.getContext('2d');x.translate(WW,0);x.scale(-1,1);x.drawImage(r,0,0);return c};
 // what you have on travels with your look (ch.wr) so other players' games draw it too
 SQGEARCH.wrap('111a',_gch=>function(){const c=_gch();const wr=[];
  for(const sl of WSLOTS){let k=null;try{k=occ(sl)}catch(e){self.SQERR&&SQERR(e,'111a-1')}if(!k||!WORN[k])continue;wr.push(k)}
  // your own hat, shirt and trousers, so a game that has a look marked "hide" can take the game's piece off you
  if(wr.length){c.wr=wr;c.wht=CH.ht|0;c.whc=CH.hcol|0;c.wsh=CH.sh|0;c.wpn=CH.pn|0}return c});
 // "hide" is decided by the game drawing you (it needs the look in its library), not by the game you play on
 const hideFor=ch=>{let o=null;if(!ch||!Array.isArray(ch.wr)||ch.wsh==null)return ch;for(const k of ch.wr){const w=WORN[k],sl=EQ[k]&&EQ[k].slot;if(!w||!w.h)continue;o=o||{...ch};
   if(sl==='helm'){o.ht=ch.wht;o.hcol=ch.whc;delete o.mh;delete o.fc;delete o.oh}else if(sl==='body'){o.sh=ch.wsh;delete o.mr}else if(sl==='legs')o.pn=ch.wpn}return o||ch};
 const _cPw=cP;
 // the character as other code sees it (game kit + worn looks) drawn into any canvas: 201 measures capes against it
 window.SQCHDRAW=function(C,ch,dir,st,ox,oy,fl){const sv=GC;GC=C;try{_cPw(hideFor(ch),dir,st,ox,oy,fl);if(ch&&Array.isArray(ch.wr))drawWorn(C,ch.wr.slice(0,6),dir|0,st|0,ox,oy,!!fl,null,ch)}finally{GC=sv}};
 cP=function(ch,dir,st,ox,oy,fl){try{if(window.SQCAPEUNDER)SQCAPEUNDER(GC||g,ch,dir|0,st|0,ox,oy,!!fl)}catch(e){self.SQERR&&SQERR(e,'111a-2')}_cPw(hideFor(ch),dir,st,ox,oy,fl);if(!ch)return;const C=GC;
  // capes over the shoulders/back (201), also on characters without worn looks
  if(!ch.wr||!(C===g||C&&C.canvas&&C.canvas.hd2)){try{if(window.SQCAPETOP)SQCAPETOP(C||g,ch,dir|0,st|0,ox,oy,!!fl)}catch(e){self.SQERR&&SQERR(e,'111a-3')}return}
  try{drawWorn(C,Array.isArray(ch.wr)?ch.wr.slice(0,6):[],dir|0,st|0,ox,oy,!!fl,null,ch)}catch(e){self.SQERR&&SQERR(e,'111a-4')}
  // a cape seen from behind goes over worn looks (201)
  try{if(window.SQCAPETOP)SQCAPETOP(C,ch,dir|0,st|0,ox,oy,!!fl)}catch(e){self.SQERR&&SQERR(e,'111a-5')}};
 // ---- pet looks: replace how a pet is drawn following its owner (yours and other players') ----
 const PETL={},pcache=new Map();
 const validPet=L=>L&&L.w>0&&L.h>0&&L.w<=96&&L.h<=96&&L.s>=1&&L.s<=8&&isFinite(L.ox)&&isFinite(L.oy)&&['a','b','c','d'].some(f=>L[f]&&L[f].w===L.w&&L[f].h===L.h&&valid(L[f]));
 const petKinds=()=>[...new Set(INVK)].filter(k=>EQ[k]&&EQ[k].slot==='pet'&&EQ[k].pet);
 function petCan(k,f){const L=PETL[k];if(!L)return null;const sp=L[f]&&valid(L[f])?L[f]:L.a&&valid(L.a)?L.a:L.b;const key=k+'@'+ver+f;let c=pcache.get(key);if(!c){c=render(sp);pcache.set(key,c)}return c}
 function drawPetLook(k,s,lib){const L=lib||PETL[k];if(!L||!s)return false;const ok=f=>L[f]&&valid(L[f]),mv=s.mv>0,f=mv?(Math.floor(s.t)%2?(ok('d')?'d':'a'):'b'):(Math.floor(performance.now()/500)%2&&ok('c')?'c':'a');const c=lib?render(L[f]&&valid(L[f])?L[f]:L.a):petCan(k,f);if(!c)return false;
  const x=Math.round(s.x),y=Math.round(s.y),w=c.width/2,h=c.height/2,gh=!!L.gh,hv=gh?Math.round(Math.sin(performance.now()/380+(x+y)*.07)*1.2)-2:0;
  // Nov 22 (Davy, a ghost pirate): a look with gh:1 floats: a faint small shadow, a gentle hover, and a soft glow outdoors at night
  try{if(gh){g.save();g.globalAlpha=.35;shd(x,y+6,Math.max(6,Math.min(14,w*.5)));g.restore()}else shd(x,y+6,Math.max(8,Math.min(18,w*.7)))}catch(e){self.SQERR&&SQERR(e,'111a-6')}
  // the glow is drawn after the night tint (like 018's lit windows), so it's remembered for the HUD step below
  if(gh)try{const dk=SCENE?0:dark();if(dk>.2){if(GHQ.length>12)GHQ.length=0;GHQ.push({c,x:x+L.ox,y:y+L.oy+hv,w,h,fl:!!s.fl,mx:x,dk,t:performance.now()})}}catch(e){self.SQERR&&SQERR(e,'111a-21')}
  g.save();g.imageSmoothingEnabled=false;
  if(s.fl){g.translate(x*2,0);g.scale(-1,1)}g.drawImage(c,x+L.ox,y+L.oy+hv,w,h);g.restore();return true}
 const GHQ=[];
 SQHUD.before('111a ghost pets glow at night',()=>{if(!GHQ.length)return;const now=performance.now(),L=GHQ.filter(q=>now-q.t<80);GHQ.length=0;if(!L.length||SCENE)return;
  try{g.save();g.setTransform(Z,0,0,Z,-camX()*Z,-camY()*Z);g.globalCompositeOperation='lighter';g.imageSmoothingEnabled=false;
   for(const q of L){const cx=q.x+q.w/2,cy=q.y+q.h*.45,r=Math.max(q.w,q.h)*.85,G=g.createRadialGradient(cx,cy,1,cx,cy,r);G.addColorStop(0,'rgba(140,255,220,'+(.26*q.dk).toFixed(3)+')');G.addColorStop(1,'rgba(140,255,220,0)');
    g.globalAlpha=1;g.fillStyle=G;g.fillRect(cx-r,cy-r,r*2,r*2);g.globalAlpha=.4*q.dk;g.save();if(q.fl){g.translate(q.mx*2,0);g.scale(-1,1)}g.drawImage(q.c,q.x,q.y,q.w,q.h);g.restore()}
   g.restore()}catch(e){try{g.restore()}catch(x){/*quiet*/}self.SQERR&&SQERR(e,'111a-22')}});
 window.SQPETLOOK=(k,s)=>k!=='imp'&&!!PETL[k]&&drawPetLook(k,s);   // 214: pets placed at home
 {SQPP.wrap('111a',_pPL=>function(tm){const C=window.LUX&&LUX.COS,k=C&&C.pet;if(!k||k==='imp'||!PETL[k])return _pPL(tm);
   if(!dead&&!(typeof SAILING!=='undefined'&&SAILING)&&!(window.SQRSAIL&&SQRSAIL.on)&&typeof petFollow==='function')drawPetLook(k,petFollow('me',P.x,P.y,face));
   C.pet=null;try{return _pPL(tm)}finally{C.pet=k}})}
 if(window.LUX){const _dpp=LUX.drawPeerPet;LUX.drawPeerPet=(r,tm)=>{if(r&&r.pet!=='imp'&&PETL[r.pet]&&typeof petFollow==='function'){if(r.sl)return;drawPetLook(r.pet,petFollow(r.uid||'?',r.x,r.y,r.d===2?[r.fl?-1:1,0]:[0,r.d===1?-1:1]));return}return _dpp&&_dpp(r,tm)}}
 // the game's own look of a pet (for the editor to start from): drawn by the game onto its hidden screen canvas at 2x
 // the Imp (it fights, so it isn't a follower): 085 asks window.SQIMPSP(frame, 'n'|'s'|'e'|'w', attacking) for a 24 x 27
 // picture (feet at 12,22) and keeps each one for good, so the canvases handed out here are kept and repainted in place
 // whenever the library changes (back to the game's own picture when there is no look). Walking frames b/d, the attack
 // pose: its Attack frames k/l if drawn (else d, else b); drawn facing right, mirrored when it goes west.
 const IMPK=new Map(),_isp=window.SQIMPSP;
 function impPaint(c,fr,d,a){const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.imageSmoothingEnabled=false;const L=PETL.imp;
  if(!L){const o=_isp&&_isp(fr,d,a);if(o){c.width=o.width;c.height=o.height;x.drawImage(o,0,0)}return}
  const ok=f=>L[f]&&valid(L[f]),f=a&&ok('k')?(fr%2&&ok('l')?'l':'k'):a?(ok('d')?'d':'b'):fr%2?(ok('d')?'d':ok('b')?'b':'a'):(ok('b')?'b':'a'),sp=ok(f)?L[f]:L.a;if(!sp)return;const im=render(sp);
  c.width=24;c.height=27;x.imageSmoothingEnabled=false;if(d==='w'){x.translate(24,0);x.scale(-1,1)}x.drawImage(im,12+L.ox,22+L.oy,im.width/2,im.height/2)}
 function impRepaint(){for(const[k,c]of IMPK){const[fr,d,a]=k.split('|');impPaint(c,+fr,d,a==='1')}}
 if(_isp)window.SQIMPSP=(fr,d,a)=>{if(!PETL.imp)return _isp(fr,d,a);const k=fr+'|'+d+'|'+(a?1:0);let c=IMPK.get(k);if(!c){c=document.createElement('canvas');IMPK.set(k,c)}impPaint(c,fr,d,a);return c};
 function capturePet(k){const cvs=g.canvas,OX=200,OY=Math.min(300,cvs.height-60),keep=PETL[k],id='__cap_'+k;delete PETL[k];
  try{if(!window.LUX||typeof petFollow!=='function')return null;const s=petFollow(id,0,0,[1,0]);s.fl=false;s.mv=0;
   g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cvs.width,cvs.height);g.setTransform(2,0,0,2,OX,OY);if(k==='imp'&&_isp){const o=_isp(0,'e',false);if(o){g.imageSmoothingEnabled=false;g.drawImage(o,-12,-22)}}else LUX.drawPeerPet({pet:k,x:0,y:0,d:2,fl:false,uid:id},0);g.restore();
   const W=Math.min(cvs.width,OX+140),H=Math.min(cvs.height,OY+100),d=g.getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1;
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>=128){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
   if(x1<x0)return null;x0-=x0%2?1:0;y0-=y0%2?1:0;const c=document.createElement('canvas');c.width=x1-x0+1+((x1-x0+1)%2);c.height=y1-y0+1+((y1-y0+1)%2);c.getContext('2d').drawImage(cvs,x0,y0,c.width,c.height,0,0,c.width,c.height);
   return{url:c.toDataURL(),ox:(x0-OX)/2-s.x,oy:(y0-OY)/2-s.y}}
  catch(e){console.warn(e);return null}finally{if(keep)PETL[k]=keep}}
 // ---- custom islands: painted in the Dev Suite, sailed to like any other island ----
 const ISL_TILES=[0,1,2,3,4,5,7,8,9,10,11,12,13,14,15],HEX='0123456789abcdef',ISL_PAD=8;
 const ISL_OBJ=['tree','tree:dark','tree:dead','pine','oak','willow','maple','yew','bush','nutbush','shroom','rock','rock:moss','ore','ore:crystal','cactus'];
 // buildings and props the game already draws (kind: [name, w, h, variant])
 const ISL_LM={sign:['Sign',1,1],chest:['Loot chest',1,1],tent:['Tent',2,1],firepit:['Campfire ring',1,1],crates:['Crates',1,1],cart:['Ore cart',1,1],bones:['Bones',2,1],
  ruinwall:['Ruined wall',1,1],'ruinwall:1':['Tall ruined wall',1,1,1],pillar:['Dark pillar',1,1],'pillar:moss':['Mossy pillar',1,1,'moss'],shrine:['Shrine',1,1],bwall:['Black wall',1,1],
  nmgrave:['Grave',1,1],nmshack:['Shack',4,2],'nmshack:1':['Shack (boarded)',4,2,1],nmsaloon:['Saloon',6,3],nmwater:['Water tower',2,2],nmmine:['Mine entrance',3,2],
  wtower:['Watchtower',2,2],btower:['Black tower',2,2],lighthouse:['Lighthouse',2,2],spire:['Crystal spire',2,2],vault:['Vault',3,2],observatory:['Observatory',4,3],temple:['Temple',7,4]};
 const ISL_DIR={n:'north',ne:'north-east',e:'east',se:'south-east',s:'south',sw:'south-west',w:'west',nw:'north-west'};
 const ISL_POS={n:[180,22],ne:[318,52],e:[338,180],se:[318,318],s:[180,342],sw:[44,330],w:[22,180],nw:[44,48]};
 const clean=(v,n)=>String(v==null?'':v).replace(/[<>&"]/g,'').slice(0,n);
 const islandValid=I=>I&&typeof I==='object'&&I.w>=20&&I.h>=20&&I.w<=220&&I.h<=220&&typeof I.t==='string'&&unpack(I.t).length===I.w*I.h&&(!I.o||unpack(I.o).length===I.w*I.h);
 const ISLC=new WeakMap(),islandGrid=I=>{let g=ISLC.get(I);if(!g){g={t:unpack(I.t),o:I.o?unpack(I.o):''};ISLC.set(I,g)}return g};
 function islandGen(I){return function*(D){const C=rgCtx(D),{W,T}=C,P=ISL_PAD,g=islandGrid(I);
   for(let y=0;y<I.h;y++)for(let x=0;x<I.w;x++){const v=HEX.indexOf(g.t[y*I.w+x]);T[(y+P)*W+x+P]=v>0&&v!==6?v:0}
   yield;rgDock(C,['n','e','s','w'].includes(I.pier)?I.pier:'e',1);yield;
   if(g.o)for(let y=0;y<I.h;y++)for(let x=0;x<I.w;x++){const ch=g.o[y*I.w+x];if(!ch||ch==='.')continue;const k=ISL_OBJ[PXC.indexOf(ch)];if(!k)continue;
    const i=(y+P)*W+x+P;if(C.keep[i]||!RG_WALK[T[i]])continue;const[t,v]=k.split(':');C.O[i]={t,hp:OHP[t]||3,v:v||undefined}}
   // buildings, props, signs and loot chests (they clear what's under them; blocked ground under them becomes paving)
   (Array.isArray(I.lm)?I.lm:Object.values(I.lm||{})).forEach((L,ci)=>{if(!L||!ISL_LM[L.k])return;const[,w,h,v]=ISL_LM[L.k],x=(L.x|0)+P,y=(L.y|0)+P;if(L.x<0||L.y<0||L.x+w>I.w||L.y+h>I.h)return;
    if(C.pier.concat([C.spawn,C.shore||C.spawn]).some(([px,py])=>px>=x-1&&px<=x+w&&py>=y-1&&py<=y+h))return;// never on (or right beside) the pier
    const ex={};if(v!==undefined)ex.v=v;if(L.k==='chest'){ex.use='loot';ex.ci=ci;ex.loot=L.loot||{};ex.name=clean(L.n,40)||'Chest'}else if(L.k==='sign'||L.tx){ex.use='look';ex.name=clean(L.n,40)||ISL_LM[L.k][0];ex.text=clean(L.tx,300)||ex.name}
    rgLm(C,L.k.split(':')[0],x,y,w,h,ex)});
   const clear1=(x,y)=>{const i=y*W+x;C.keep[i]=1;C.O[i]=null;if(!RG_WALK[T[i]])T[i]=11};
   const nearPier=(x,y,r)=>C.pier.concat([C.spawn,C.shore||C.spawn]).some(([px,py])=>Math.abs(px-x)<=r&&Math.abs(py-y)<=r);
   // people: stand on their tile and talk when you come close
   (Array.isArray(I.npc)?I.npc:[]).slice(0,40).forEach((Q,k)=>{if(!Q)return;const x=(Q.x|0)+P,y=(Q.y|0)+P;if(Q.x<0||Q.y<0||Q.x>=I.w||Q.y>=I.h||nearPier(x,y,1))return;
    rgLm(C,'npc',x,y,1,1,{use:'npc',ni:k,name:clean(Q.n,24)||'Islander',look:npcLook(Q.lk),lines:(Array.isArray(Q.s)?Q.s:[]).map(l=>clean(l,160)).filter(Boolean).slice(0,8),ro:clean(Q.ro,120)})});
   // dungeon entrances: a rock face with a dark opening; walk up into it to go down
   (Array.isArray(I.cv)?I.cv:[]).slice(0,6).forEach((V,k)=>{if(!V)return;const x=(V.x|0)+P,y=(V.y|0)+P;if(V.x<1||V.y<1||V.x>=I.w-1||V.y>=I.h-1||nearPier(x,y,2))return;
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)clear1(x+a,y+b);for(const[a,b]of[[-1,0],[1,0],[-1,-1],[0,-1],[1,-1]])C.lmSolid[(y+b)*W+x+a]=1;
    const kind=caveKind(D.id,k),name=clean(V.n,40)||'Hidden Cave';C.items.push({t:'icvdoor',kind,x,y,name,use:'icv',w:1,h:1});rgMark(C,'cv'+k,name,x,y)});
   return rgFinish(C)}}
 // how a person looks (the character creator's options); anything missing or out of range falls back to the first option
 const NLIM={sk:5,hs:4,hc:8,sh:8,pn:6,ht:3,hcol:6,so:5};
 function npcLook(L){const o={};for(const k in NLIM){const v=L&&L[k]|0;o[k]=v>=0&&v<NLIM[k]?v:0}return o}
 // dungeons under custom islands: one dungeon kind per entrance, built like the island caves of Ironcrest and Briarwood
 const caveKind=(id,k)=>'cv_'+String(id||'').slice(3,30)+'_'+k;
 const CAVE_ST={mine:{name:'Mine',floor:['#6e5c48','#665440'],wall:'#4e4034',trim:'#2e2620',W:56,H:40,mine:1,at:'dungeon0'},
  ice:{name:'Ice cave',floor:['#7c8ea0','#748698'],wall:'#506478',trim:'#2c3848',W:60,H:44,cavey:1,at:'dungeon0'},
  root:{name:'Root hollow',floor:['#4e5e3a','#465632'],wall:'#2e3a24',trim:'#18200f',W:60,H:44,cavey:1,at:'dungeon0',vines:1},
  rock:{name:'Rock cave',floor:['#6a6058','#625850'],wall:'#4a423c',trim:'#2e2824',W:60,H:44,cavey:1,at:'dungeon0'},
  sand:{name:'Sandstone dig',floor:['#c8a870','#c0a068'],wall:'#a08050','trim':'#5a4028',W:60,H:44,cavey:1,at:'dungeon0'}};
 const CAVES={};// kind -> island id, for unregistering
 function regCaves(id,I){const IC=window.SQICV;if(!IC||typeof DKIND==='undefined')return;for(const k in CAVES)if(CAVES[k]===id){delete IC[k];delete DKIND[k];delete CAVES[k]}
  (Array.isArray(I&&I.cv)?I.cv:[]).slice(0,6).forEach((V,k)=>{if(!V)return;const st=CAVE_ST[V.st]||CAVE_ST.rock,kind=caveKind(id,k),keys=(Array.isArray(V.m)?V.m:[]).filter(m=>typeof m==='string'&&/^[a-z]+(:[a-z]+)?$/.test(m)).slice(0,6);
   const mob=keys.length?keys.map((m,j)=>[m,(j+1)/keys.length]):[['bat',.5],['slime',1]];
   IC[kind]=DKIND[kind]=Object.assign({},st,{name:clean(V.n,40)||'Hidden Cave',rg:id,floors:Math.max(1,Math.min(6,V.f|0||3)),noboss:1,mob,ore:V.st==='mine'?null:4});if(typeof V.dg==='string'&&/^dg_[a-z0-9_]{1,30}$/.test(V.dg))IC[kind].dgw=V.dg;// a drawn layout (189)
   if(V.st!=='mine')delete IC[kind].mine;CAVES[kind]=id})}
 const hashId=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
 const ISL={};// id -> the island data currently registered
 const here=()=>{try{return curRegion()}catch(e){return null}};
 function regIsland(id,I){if(here()===id)return;// never swap the island you are standing on
  const dir=ISL_DIR[I.dir]?I.dir:'e',mob=I.mob&&I.mob!==id&&typeof RG_MOBS!=='undefined'&&RG_MOBS[I.mob]?I.mob:null;
  WORLD_REGIONS[id]={id,name:clean(I.n,40)||'Unnamed Isle',width:I.w+ISL_PAD*2,height:I.h+ISL_PAD*2,seed:100.5+hashId(id)%9000,generationVersion:1,
   biome:clean(I.b,120)||'A newly charted island',lv:clean(I.lv,12)||'any',dir:ISL_DIR[dir],custom:true};
  if(!ROUTE_ORDER.includes(id))ROUTE_ORDER.push(id);
  REGION_SPAWNS[id]={maxEnemies:mob?Math.max(0,Math.min(30,I.max==null?20:I.max|0)):0};if(typeof RG_MOBS!=='undefined'){if(mob)RG_MOBS[id]=RG_MOBS[mob];else delete RG_MOBS[id]}
  RG_LMCOUNT[id]=0;const pos=ISL_POS[dir];WM_POS[id]=[isFinite(I.mx)?Math.max(10,Math.min(350,+I.mx)):pos[0],isFinite(I.my)?Math.max(10,Math.min(350,+I.my)):pos[1]];
  WM_ROUTE[id]={from:'Tidewatch',post:'tidewatch'};RG_GENS[id]=islandGen(I);try{regCaves(id,I)}catch(e){console.warn(e)}RG_GEN[id]=D=>rgRunSync(RG_GENS[id](D));
  try{delete RG_CACHE[id];delete RG_PRE[id];delete RG_THUMB[id];if(ROOMS['reg_'+id])delete ROOMS['reg_'+id];const j=RG_ORDER.indexOf(id);if(j>=0)RG_ORDER.splice(j,1)}catch(e){self.SQERR&&SQERR(e,'111a-7')}
  ISL[id]=I}
 function unregIsland(id){if(here()===id)return;try{regCaves(id,null)}catch(e){self.SQERR&&SQERR(e,'111a-8')}const j=ROUTE_ORDER.indexOf(id);if(j>=0)ROUTE_ORDER.splice(j,1);delete RG_GEN[id];delete RG_GENS[id];
  try{delete RG_CACHE[id];delete RG_THUMB[id];if(ROOMS['reg_'+id])delete ROOMS['reg_'+id]}catch(e){self.SQERR&&SQERR(e,'111a-9')}delete ISL[id]}// the name stays known, so old references still read well
 function applyIslands(L){const want={};for(const id of Object.keys(L||{}).sort())if(/^cu_[a-z0-9_]{1,30}$/.test(id)&&islandValid(L[id]))want[id]=L[id];
  for(const id in ISL)if(!want[id])unregIsland(id);for(const id in want)if(JSON.stringify(ISL[id])!==JSON.stringify(want[id]))regIsland(id,want[id])}
 // painted islands keep exactly what was placed (generated islands thin out trees and upgrade tiers at random)
 const _rpI=rgPrepare;rgPrepare=function(id){const R=_rpI(id);if(R&&WORLD_REGIONS[id]&&WORLD_REGIONS[id].custom)R._t64=1;return R};
 // loot chests: drawn with the game's chest; each player can take what's inside once (remembered in their save)
 SQFURN.wrap('111a',_dfI=>function(it,tm){if(it&&it.t==='lm'&&it.k==='chest'){try{shd(it.x*16+8,it.y*16+15,14);hdPut(hdChestS(),it.x*16,it.y*16)}catch(e){self.SQERR&&SQERR(e,'111a-10')}return}return _dfI(it,tm)});
 SQUSEFURN.wrap('111a',_ufI=>function(it){if(it&&it.use==='loot'){const id=here(),W=WORLD_STATE[id]=WORLD_STATE[id]||{},got=W.loot=W.loot||[];
   if(got.includes(it.ci)){say('The chest is empty. You already took what was inside.');msgT=4;sfx('swish');return}
   const parts=[],G={};for(const k in it.loot||{}){const n=Math.max(0,Math.min(100000,it.loot[k]|0));if(!n)continue;if(/^lt_/.test(k)){if(window.SQCONTENT)for(let i=0;i<Math.min(n,20);i++){const r=SQCONTENT.roll(k);for(const q in r)G[q]=(G[q]|0)+r[q]}}else G[k]=(G[k]|0)+n}for(const k in G){const n=G[k];if(k==='gold'){GLD+=n;parts.push(n+' gold')}else if(INAME[k]){inv[k]=(inv[k]|0)+n;parts.push(n+' '+(n>1?(SN[k]||INAME[k]):INAME[k]).toLowerCase())}}
   got.push(it.ci);say(parts.length?'You open the '+(it.name||'chest').toLowerCase()+': '+parts.join(', ')+'!':'The chest is empty.');msgT=6;try{sfx(parts.length?'coin':'swish');saveNow();svg()}catch(e){self.SQERR&&SQERR(e,'111a-11')}return}
  return _ufI(it)});
 // custom islands are open as soon as they're published (no voyage needed)
 const _ro=routeOpen;routeOpen=function(id){const D=WORLD_REGIONS[id];if(D&&D.custom)return!!RG_GEN[id];return _ro(id)};
 // a save on an island that no longer exists comes back to Hollow Island
 SQLOAD.before('111a',(S)=>{try{if(S&&S.region&&S.region.id&&S.region.id!=='hollow'&&!(WORLD_REGIONS[S.region.id]&&RG_GEN[S.region.id])&&/^cu_/.test(S.region.id)){
   S.region={id:'hollow'};setTimeout(()=>{try{say('The island you were on has gone from the charts. You are safe back on Hollow Island.');msgT=8}catch(e){self.SQERR&&SQERR(e,'111a-12')}},600)}}catch(e){self.SQERR&&SQERR(e,'111a-13')}});
 // ---- apply a whole library (undoing whatever was applied before) ----
 let applied={stats:{}};const HOOKS=[];// other sections (gear rules) apply their part of the library here
 function apply(lib){lib=lib||{};
  for(const t in applied.stats)for(const k in applied.stats[t])if(TABLES[t]&&TABLES[t].keys().includes(k))TABLES[t].set(k,TABLES[t].orig(k));
  for(const k in ICO)delete ICO[k];for(const k in WORN)delete WORN[k];ver++;wcache.clear();
  const icons=lib.icons||{};for(const k in icons)if(valid(icons[k]))ICO[k]=icons[k];
  try{applyIslands(lib.islands)}catch(e){console.warn('islands:',e)}
  for(const k in PETL)delete PETL[k];pcache.clear();const pets=lib.pets||{};for(const k in pets)if(validPet(pets[k]))PETL[k]=pets[k];try{impRepaint()}catch(e){self.SQERR&&SQERR(e,'111a-14')}
  // no EQ check here: new gear items (newgear, 111a2) are registered by an onApply hook that runs after this, so a look for one
  // would be dropped on every normal load (only the Dev Suite's re-apply kept it). drawWorn/hideFor check the slot when drawing.
  const worn=lib.worn||{};for(const k in worn)if(/^eq_[a-z0-9_]{1,40}$/.test(k)&&validWorn(worn[k]))WORN[k]=worn[k];
  const st=lib.stats||{};for(const t in st){if(!TABLES[t])continue;for(const k in st[t]){if(!TABLES[t].keys().includes(k))continue;try{TABLES[t].set(k,merged(t,k,st[t][k]))}catch(e){self.SQERR&&SQERR(e,'111a-15')}}}
  applied={stats:JSON.parse(JSON.stringify(st))};// a copy: the draft's own object changes under us (a row taken out of it must still be put back next time)
  for(const f of HOOKS)try{f(lib)}catch(e){console.warn(e)}
  try{if(pnOpen)rPn()}catch(e){self.SQERR&&SQERR(e,'111a-16')}}
 let live=null,preview=null;
 try{live=JSON.parse(localStorage.getItem(LS)||'null')}catch(e){self.SQERR&&SQERR(e,'111a-17')}
 if(live)try{apply(live)}catch(e){console.error(e)}
 // latest published copy (no sign-in needed); used now and kept for the next load
 // (the library is ~265 KB: ask for its version number first and skip the download when this device already has that version)
 async function refresh(force){try{if(!force&&live&&live.v){const q=await fetch(DBURL+'/assets/live/v.json?t='+Date.now(),{cache:'no-store'});if(q.ok){const v=await q.json();if(v===live.v)return}}
   const r=await fetch(DBURL+'/assets/live.json',{cache:'no-store'});if(!r.ok)return;const L=await r.json();
   if(JSON.stringify(L)===JSON.stringify(live))return;live=L;try{if(L)localStorage.setItem(LS,JSON.stringify(L));else localStorage.removeItem(LS)}catch(e){self.SQERR&&SQERR(e,'111a-18')}
   if(!preview)apply(live)}catch(e){self.SQERR&&SQERR(e,'111a-19')}}
 setTimeout(refresh,400);
 return{PXC,TABLES,ORIG,origIcon,render,valid,merged,itemKeys,refresh,pack,unpack,pix,WSLOTS,WDIR,WW,WH,wornKeys,gearTabKeys,validWorn,drawWorn,dyeMap,autoStep,frameOf,
  ISL_TILES,ISL_OBJ,ISL_LM,ISL_DIR,ISL_POS,CAVE_ST,caveKind,npcLook,petKinds,validPet,drawPetLook,capturePet,ISL_PAD,islandValid,islandGen,get islands(){return ISL},
  get live(){return live},get cur(){return preview||live||{}},get ver(){return ver},hasIcon:k=>!!ICO[k],hideFor,alpha,petLook:k=>PETL[k]||null,
  // a section that reads its own part of the library: called now with the current library and after every change
  onApply(f){HOOKS.push(f);try{f(preview||live||{})}catch(e){console.warn(e)}},
  // the Dev Suite can show unpublished edits in the developer's own game
  preview(lib){preview=lib||null;apply(preview||live)},get previewing(){return!!preview},
  setLive(L){live=L;try{if(L)localStorage.setItem(LS,JSON.stringify(L));else localStorage.removeItem(LS)}catch(e){self.SQERR&&SQERR(e,'111a-20')}if(!preview)apply(live)}}})();
window.SQA=SQA;
