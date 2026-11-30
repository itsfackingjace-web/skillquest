// ---- 301. A Woodcutter's Tale: the Elder Tree's quest, and chopping the Elder Tree while you're away ----
// Nov 29 (Jace): "Add an AFK-able tree where players can train woodcutting afk. the xp and rewards would be LOW in comparison to
// hands-on woodcutting ... the ability to AFK at the elder grove would be unlocked upon completing a quest that the Elder tree itself
// gives out. This quest would only be available to be started upon finishing all of the main-line quests in the game."
// The quest (save `elt` {st 0 not started / 1 on it / 2 done, lg logs given, wr roots watered, br blighted roots beaten}, bit masks):
//  - bring the Elder Tree one of each log: wood, oak, willow, maple, yew and void logs;
//  - water its three sick roots (any watering can, in hand or in the bag): Briarwood, the Ashfall Coast, the Ironcrest Highlands;
//  - cut out three blighted roots by the Silent Spires on the Shattered Expanse (stationary mini-bosses, only you see yours).
//  Reward: chopping the Elder Tree any time, and a leaf next to your name (gearCH `el`, drawn over heads like 210's patron flame).
//  The tree (292) is pale and sickly until then, healed after (SQELDER.healed).
// Chopping it (face the tree, HIT says CHOP): you keep chopping until you move or press another button; EAT keeps you chopping. It
// gives the best log your Woodcutting level and axe allow (the same gates as real trees), at a tenth of the XP an hour and a twentieth
// of the logs an hour you'd get chopping that tree yourself with that axe, level, Quick Chop and Bigger Haul (no walking counted).
// Nothing else: no Heartwood, treeling or Drop Card rolls, and the logs don't count for daily challenges, the weekly event,
// achievements, pet powers or guild quests (those count items arriving in a frame where the skill got XP: the XP is paid, then
// the log 0.5 s later). The axe wears once a log (275 wears it on Woodcutting XP). Hunger drains as usual and the chopping stops at 0.
// Only while the game runs (a background tab keeps it going, 244); nothing is paid for time away. Monsters keep away from the grove.
// Others see you chop (gearCH `ea` = your axe's tier while you chop, drawn here).
(()=>{if(!window.SQELDER||!window.SQWC||!window.SQCHOP)return;
 const C=SQCHOP,WCX=SQWC,ELTAB=55,QN='A Woodcutter\'s Tale',XPF=.1,LOGF=.05;
 const LOGS=['wood','oaklog','willowlog','maplelog','yewlog','voidlog'];
 // sick roots and blighted roots: next to a landmark of each island (the nearest open ground to it, found once per island)
 const SICK=[{rg:'briarwood',lm:'camp0',dx:4,dy:3,n:'Briarwood'},{rg:'ashfall',lm:'emberwatch',dx:-7,dy:6,n:'the Ashfall Coast'},{rg:'ironcrest',lm:'silverfall',dx:4,dy:-4,n:'the Ironcrest Highlands'}];
 const BLIGHT=[{rg:'shattered',lm:'spire0',dx:3,dy:4},{rg:'shattered',lm:'spire3',dx:-3,dy:4},{rg:'shattered',lm:'spire2',dx:4,dy:3}];
 const BHP=400;// 110 doubles a big monster's health: 800 to beat
 let S={st:0,lg:0,wr:0,br:0};
 const bits=v=>{let n=0;for(;v;v>>=1)n+=v&1;return n};
 const isl=a=>(WORLD_REGIONS[a]&&WORLD_REGIONS[a].name)||a;
 const mainDone=()=>typeof QS!=='undefined'&&QS.length>0&&typeof QDONE!=='undefined'&&QS.every(q=>QDONE.has(q.n));
 const healed=()=>S.st===2;SQELDER.healed=healed;
 const save=()=>{try{saveLocal(true)}catch(e){self.SQERR&&SQERR(e,'301-1')}};
 const lname=(k,n)=>{const s=String(INAME[k]||k).toLowerCase();return k==='wood'?'wood':n===1?s.replace(/logs$/,'log'):s};
 // ---------- what you'd chop, and how fast ----------
 // the best tree your level and axe allow: void (C.VOID), then 083's tier trees (SQTIER: level, axe), then a plain tree
 function best(L,ax){L=L==null?lvOf(1):L;ax=ax==null?(TL.axe|0):ax;if(!(ax>0))return null;const T=window.SQTIER||{},list=[['void','voidlog',C.VOID.lv,C.VOID.axe,C.VOID.t,C.VOID.xp]];
  for(const k of['yew','maple','willow','oak'])if(T[k])list.push([k,T[k].item,T[k].lv|0,T[k].axe|0,C.TOUGH[k],T[k].xp|0]);
  list.push(['tree','wood',1,1,C.TOUGH.tree,25]);
  for(const e of list)if(L>=e[2]&&ax>=e[3])return{k:e[0],log:e[1],t:e[4],xp:e[5]};return null}
 // per hour, hands-on (no walking) and here: XPF of the XP and LOGF of the logs
 function rates(L,ax,s){const b=best(L,ax);if(!b)return null;ax=ax==null?(TL.axe|0):ax;const p=C.POW[ax]||(ax===(TL.axe|0)?C.pow():1);
  const sec=WCX.chops(b.t,p)*WCX.chopTime(s,L),W=WCX.WC,per=3*W.qlog+(1+Math.max(1,WCX.limit()))/2,tph=3600/sec;
  return Object.assign(b,{sec,per,hand:{xp:b.xp*tph,logs:per*tph},afk:{xp:b.xp*tph*XPF,logs:per*tph*LOGF}})}
 // ---------- the places ----------
 const elderOf=R=>R&&R.region==='briarwood'?(R.items||[]).find(it=>it.t==='lm'&&it.k==='elder'):null;
 const SPOT={};
 const open=(R,x,y)=>{if(x<3||y<3||x>=R.w-3||y>=R.h-3)return false;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const i=(y+b)*R.w+x+a;if(R.reach&&!R.reach[i])return false;if(R.solid.has(i))return false;try{if(rgObjAt(R,x+a,y+b))return false}catch(e){/*quiet*/}}return true};
 function spotFor(R,d){const key=d.rg+':'+d.lm;if(SPOT[key])return SPOT[key];if(!R||R.region!==d.rg)return null;const L=(R.lms||[]).find(l=>l.id===d.lm);if(!L)return null;const x0=L.x+d.dx,y0=L.y+d.dy;
  for(let r=0;r<14;r++)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;if(open(R,x0+a,y0+b))return SPOT[key]={x:x0+a,y:y0+b}}return null}
 const here=()=>SCENE&&SCENE.room&&SCENE.room.region?SCENE.room:null;
 const at=(rg,x,y)=>{const R=here();return R&&R.region===rg&&x!=null?{area:rg,x,y}:{area:rg}};
 const treeAt=()=>{const R=here(),it=elderOf(R);return it?{area:'briarwood',x:it.x*16+24,y:(it.y+it.h)*16+6}:{area:'briarwood'}};
 const rootAt=i=>{const d=SICK[i],R=here(),s=R&&R.region===d.rg?spotFor(R,d):null;return s?at(d.rg,s.x*16+8,s.y*16+10):{area:d.rg}};
 const blightAt=i=>{const d=BLIGHT[i],R=here(),s=R&&R.region===d.rg?spotFor(R,d):null;return s?at(d.rg,s.x*16+8,s.y*16+10):{area:d.rg}};
 // ---------- sick roots: things in the island's room you can USE (water) ----------
 const ROOTW=it=>S.st===1&&!(S.wr&1<<it.k)?'WATER':'LOOK';
 function addRoots(R){if(!R||!R.region)return;for(let i=0;i<SICK.length;i++){const d=SICK[i];if(d.rg!==R.region)continue;const has=R.items.find(it=>it.t==='eroot'&&it.k===i);
   if(S.st===0){if(has){try{rgCellDel(R,has)}catch(e){self.SQERR&&SQERR(e,'301-2')}R.items.splice(R.items.indexOf(has),1);const u=(R.useItems||[]).indexOf(has);if(u>=0)R.useItems.splice(u,1)}continue}
   if(has)continue;const s=spotFor(R,d);if(!s)continue;const it={t:'eroot',k:i,x:s.x,y:s.y,w:1,h:1,use:'eroot',name:'A sick root'};Object.defineProperty(it,'word',{get:()=>ROOTW(it),enumerable:false});
   R.items.push(it);(R.useItems=R.useItems||[]).push(it);try{rgCellAdd(R,it)}catch(e){self.SQERR&&SQERR(e,'301-3')}}}
 SQLOADRG.wrap('301',_lr=>function(){const ok=_lr.apply(this,arguments);try{const R=here();if(ok&&R){addRoots(R);const e=elderOf(R);if(e){e.word='TALK';e.name='The Elder Tree'}}}catch(e){self.SQERR&&SQERR(e,'301-4')}return ok});
 // a root arching out of the ground: grey and cracked while it's sick, brown with a green shoot once watered
 const CV={};
 function rootCanvas(well){const k=well?'w':'s';if(CV[k])return CV[k];const c=document.createElement('canvas');c.width=34;c.height=18;const x=c.getContext('2d');
  const B=well?['#2a1a0c','#4a2c16','#6a4220','#8a5a2e','#a8784a']:['#2a2622','#4a443c','#6a6258','#8a8274','#a8a090'];const own=new Uint8Array(34*18);
  const px=(a,b,col)=>{if(a<0||b<0||a>=34||b>=18)return;x.fillStyle=col;x.fillRect(a,b,1,1);own[b*34+a]=1};
  for(let a=2;a<32;a++){const t=(a-2)/29,mid=14-Math.sin(t*Math.PI)*8,w=3.2+Math.abs(t-.5)*3;for(let b=Math.round(mid-w/2);b<=Math.round(mid+w/2);b++){const u=(b-(mid-w/2))/w;px(a,b,B[u<.25?4:u<.5?3:u<.8?2:1])}}
  // cracks, and the soil it comes out of
  for(const[a,b]of[[9,9],[10,8],[17,6],[18,6],[24,8],[25,9]])px(a,b,B[0]);
  for(const s of[2,29])for(let a=s-2;a<s+5;a++){px(a,16,'#3a2a1a');if(a>s-2&&a<s+4)px(a,15,'#4a3622')}
  if(well){for(const[a,b,col]of[[17,4,'#3e8a3a'],[17,3,'#3e8a3a'],[16,2,'#68b84a'],[18,2,'#68b84a'],[15,1,'#94d468'],[19,1,'#94d468']])px(a,b,col)}
  else for(const[a,b,col]of[[22,5,'#8a8a5a'],[23,6,'#a8a46a'],[23,7,'#6a6a42']])px(a,b,col);// a wilted leaf
  // outline
  const d=x.getImageData(0,0,34,18);for(let b=0;b<18;b++)for(let a=0;a<34;a++){if(own[b*34+a])continue;if((a>0&&own[b*34+a-1])||(a<33&&own[b*34+a+1])||(b>0&&own[(b-1)*34+a])||(b<17&&own[(b+1)*34+a])){const i=(b*34+a)*4;d.data[i]=24;d.data[i+1]=18;d.data[i+2]=12;d.data[i+3]=255}}
  x.putImageData(d,0,0);return CV[k]=c}
 SQFURN.wrap('301 sick roots',next=>function(it,tm){if(it&&it.t==='eroot'){try{const well=!!(S.wr&1<<it.k);g.save();g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(it.x*16+8,it.y*16+15,15,3,0,0,6.283);g.fill();g.restore();
    g.drawImage(rootCanvas(well),it.x*16-9,it.y*16-2);if(well&&Math.sin((tm||0)*2+it.x)>.92){g.fillStyle='rgba(200,255,170,.8)';g.fillRect(it.x*16+8,it.y*16-1,1,1)}}catch(e){self.SQERR&&SQERR(e,'301-5')}return}return next.apply(this,arguments)});
 function water(it){const i=it.k;if(S.st!==1){say('A pale, sickly root pokes out of the ground.');msgT=4;sfx('talk');return}
  if(S.wr&1<<i){say('The root is drinking deep. It looks much better already.');msgT=4;sfx('talk');return}
  if(!(TL.can||(inv.eq_can|0)>0)){say('This root of the Elder Tree is parched and grey. Water it with a watering can (the general store sells them).');msgT=6;sfx('swish');return}
  const dx=it.x*16+8-P.x,dy=it.y*16+8-P.y;face=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1];
  try{ACTN={type:'water',t:0,dur:.6,face:[face[0],face[1]],tx:it.x,ty:it.y,hit:false};swing=Math.max(swing,.45)}catch(e){self.SQERR&&SQERR(e,'301-6')}
  S.wr|=1<<i;const n=bits(S.wr);try{sfx('splash')}catch(e){self.SQERR&&SQERR(e,'301-7')}
  say('You water the sick root. It drinks deep, and a green shoot pushes up. ('+n+'/3 roots watered)'+(n>=3?' The Elder Tree will want to hear.':''));msgT=5;save()}
 // ---------- blighted roots: stationary mini-bosses (built on 053's monster maker, held in place, our own attacks) ----------
 const SH=[],TG=[];
 const canHurt=()=>!dead&&hurt<=0&&!(typeof ROLLT!=='undefined'&&ROLLT>0);
 const hit=d=>{if(!canHurt())return;P.hp-=d;hurt=1;try{sfx('hurt')}catch(e){self.SQERR&&SQERR(e,'301-8')}};
 function spawnBlight(R){if(S.st!==1||!R||R.region!=='shattered')return;for(let i=0;i<BLIGHT.length;i++){if(S.br&1<<i)continue;if(en.some(n=>n&&n.broot&&n.bi===i&&!n.dead))continue;
   const s=spotFor(R,BLIGHT[i]);if(!s)continue;const x=s.x*16+8,y=s.y*16+10;if(Math.hypot(x-P.x,y-P.y)>230)continue;
   let n;try{n=rgMake('slime',BHP,x,y)}catch(e){n={x,y,hp:BHP,kx:0,ky:0}}
   Object.assign(n,{type:'broot',rk:'broot',hp:BHP,mhp:BHP,broot:1,bi:i,ax:x,ay:y,big:1,_cbs:1,_solo:1,bcd:2+Math.random(),kx:0,ky:0});delete n.night;delete n.rv;
   try{RG_OWN.add(n)}catch(e){self.SQERR&&SQERR(e,'301-9')}en.push(n)}}
 function blightAct(n,dt){const dx=P.x-n.x,dy=(P.y-2)-(n.y-10),dist=Math.hypot(dx,dy);n.lash=Math.max(0,(n.lash||0)-dt);
  n.bcd-=dt;if(n.bcd>0||dist>170)return;n.bcd=2.6+Math.random()*1.2;n.lash=.5;
  if(Math.random()<.5){const k=9,o=Math.random()*6.28;for(let j=0;j<k;j++){const a=o+j/k*6.283;SH.push({x:n.x,y:n.y-16,vx:Math.cos(a)*90,vy:Math.sin(a)*90,t:2.2,d:1,_n:n})}try{sfx('swish')}catch(e){self.SQERR&&SQERR(e,'301-10')}}
  else{TG.push({x:P.x,y:P.y,r:24,t:1.1,d:2});try{sfx('talk')}catch(e){self.SQERR&&SQERR(e,'301-11')}}}
 function beaten(n){if(!n||n._bdone)return;n._bdone=1;const i=n.bi;if(S.st!==1||S.br&1<<i)return;S.br|=1<<i;const c=bits(S.br);
  try{for(let k=0;k<14;k++)part(n.x+(Math.random()-.5)*14,n.y-10,(Math.random()-.5)*120,-40-Math.random()*90,.7,k%2?'#6a3a9a':'#c8a0ff',260,2)}catch(e){self.SQERR&&SQERR(e,'301-12')}
  setTimeout(()=>{try{say('The blighted root shrivels away into the ground. ('+c+'/3)'+(c>=3?' The blight is gone. Go back to the Elder Tree.':''));msgT=5;sfx('quest')}catch(e){self.SQERR&&SQERR(e,'301-13')}},250);save()}
 SQDROP.after('301',n=>{try{if(n&&n.broot&&!n._rp)beaten(n)}catch(e){self.SQERR&&SQERR(e,'301-14')}});
 SQUPD.wrap('301 blighted roots',_u=>function(dt){const L=[];try{for(const n of en)if(n&&n.broot&&!n.dead)L.push(n)}catch(e){self.SQERR&&SQERR(e,'301-15')}
  const out=_u.apply(this,arguments);
  try{for(const n of L){if(n.dead||n.hp<=0){beaten(n);continue}n.x=n.ax;n.y=n.ay;n.kx=0;n.ky=0;if(!menuOpen&&!pnOpen&&!dead)blightAct(n,dt)}
   if(!menuOpen&&!pnOpen){for(let i=SH.length-1;i>=0;i--){const s=SH[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.t-=dt;if(s.t<=0||solid(s.x,s.y)||!s._n||s._n.dead){SH.splice(i,1);continue}if(Math.hypot(s.x-P.x,s.y-(P.y-4))<8){hit(s.d);SH.splice(i,1)}}
    for(let i=TG.length-1;i>=0;i--){const q=TG[i];q.t-=dt;if(q.t<=0){if(Math.hypot(q.x-P.x,(q.y-P.y)*1.6)<q.r)hit(q.d);TG.splice(i,1)}}}
   if(dead||!en.some(n=>n&&n.broot&&!n.dead)){SH.length=0;TG.length=0}
   const R=here();if(R&&!dead)spawnBlight(R)}catch(e){self.SQERR&&SQERR(e,'301-16')}return out});
 // a thick root rising from a void puddle, swaying, thorns and a violet eye at the tip; it rears back when it strikes
 function drawBlight(n,tm){const x=Math.round(n.x),y=Math.round(n.y),sw=Math.sin(tm*1.7+n.bi)*1.6,rear=(n.lash||0)>0?Math.sin((.5-n.lash)/.5*Math.PI)*5:0;
  g.save();g.fillStyle='rgba(30,10,50,.75)';g.beginPath();g.ellipse(x,y+2,15,5,0,0,6.283);g.fill();g.strokeStyle='rgba(190,140,255,'+(.35+.2*Math.sin(tm*3))+')';g.lineWidth=1;g.beginPath();g.ellipse(x,y+2,15,5,0,0,6.283);g.stroke();g.restore();
  const segs=[];for(let i=0;i<11;i++){const t=i/10;segs.push([x+sw*t*t*6-rear*t*t*2+Math.sin(t*3+n.bi)*3,y-i*3.1+rear*t*1.5,Math.max(2,7-i*.5)])}
  for(const[a,b,w]of segs)Rg(a-w/2-1,b-3,w+2,5,'#120818');
  segs.forEach(([a,b,w],i)=>{Rg(a-w/2,b-2,w,3,'#3a2448');Rg(a-w/2,b-2,Math.max(1,w/3),3,'#5a3a6a');if(i%3===1){Rg(a+w/2,b-1,2,1,'#120818');Rg(a-w/2-2,b,2,1,'#120818')}if(i%2===0&&i>0)Rg(a,b-1,1,1,'rgba(200,150,255,'+(.5+.4*Math.sin(tm*4+i))+')')});
  const[tx,ty]=segs[10];Rg(tx-4,ty-7,9,8,'#120818');Rg(tx-3,ty-6,7,6,'#6a3a9a');Rg(tx-1,ty-5,3,3,'#e8d0ff');Rg(tx,ty-4,1,1,'#1a0a28');
  // its health and name
  const f=Math.max(0,n.hp/(n.mhp||BHP));Rg(x-15,y-50,30,4,'#120818');Rg(x-14,y-49,Math.round(28*f),2,'#b070f0');
  g.save();g.font='700 6px '+PF;g.textAlign='center';g.lineWidth=2;g.strokeStyle='#120818';g.strokeText('Blighted root',x,y-53);g.fillStyle='#e8d0ff';g.fillText('Blighted root',x,y-53);g.restore()}
 SQPS.wrap('301',_ps=>function(n,tm){if(n&&n.broot){try{drawBlight(n,tm||performance.now()/1000)}catch(e){self.SQERR&&SQERR(e,'301-17')}return}return _ps.apply(this,arguments)});
 // its thorns and the marked ground where a root will burst out
 SQPP.after('301 blight attacks',()=>{if(!SH.length&&!TG.length)return;try{const tm=performance.now()/1000;
   for(const q of TG){const k=1-q.t/1.1;g.save();g.strokeStyle='rgba(176,112,240,'+(.4+.5*k)+')';g.lineWidth=1;g.beginPath();g.ellipse(q.x,q.y,q.r,q.r/1.6,0,0,6.283);g.stroke();g.fillStyle='rgba(90,40,140,'+(.15+.25*k)+')';g.fill();g.restore()}
   // Nov 29 (Jace: "Blighted roots' projectiles are hard to see"): a glowing violet thorn with a trail, not a 3 px speck
   for(const s of SH){const a=Math.atan2(s.vy,s.vx),cx=Math.cos(a),cy=Math.sin(a),x=Math.round(s.x),y=Math.round(s.y);
    g.save();g.globalAlpha=.3+.15*Math.sin(tm*18+s.x*.3);g.fillStyle='#c070ff';g.beginPath();g.arc(x,y,6,0,6.283);g.fill();g.restore();
    for(let k=3;k>=1;k--)Rg(x-cx*k*3-1,y-cy*k*3-1,2,2,'rgba(210,160,255,'+(.6-k*.15)+')');
    Rg(x-3,y-3,7,7,'#120818');Rg(x+cx*4-1,y+cy*4-1,3,3,'#120818');Rg(x-2,y-2,5,5,'#8a40d8');Rg(x+cx*3,y+cy*3,1,1,'#c8a0ff');Rg(x-1,y-1,2,2,'#f4e8ff')}}catch(e){self.SQERR&&SQERR(e,'301-18')}});
 // ---------- the grove keeps monsters away (you can stand there and chop for hours) ----------
 SQUPD.after('301 the grove is quiet',dt=>{try{const it=elderOf(here());if(!it)return;const cx=it.x*16+24,cy=it.y*16+16;
   for(const n of en){if(!n||n.dead||n._rp||n.summon)continue;const d=Math.hypot(n.x-cx,n.y-cy);if(d<110){const l=d||1;stepTo(n,(n.x-cx)/l*50*dt,(n.y-cy)/l*50*dt)}}}catch(e){self.SQERR&&SQERR(e,'301-19')}});
 // ---------- chopping the Elder Tree ----------
 let AFK=null;const PEND=[];// logs on their way (paid 0.5 s after their XP)
 const facingTree=()=>{const R=here(),it=elderOf(R);if(!it)return null;const[fx,fy]=front(13),tx=Math.floor(fx/16),ty=Math.floor(fy/16);
  return tx>=it.x&&ty>=it.y&&tx<it.x+(it.w||3)&&ty<it.y+(it.h||2)?{it,tx,ty}:null};
 const busy=()=>dead||menuOpen||pnOpen||BUILD||FISH;
 const mobAhead=()=>{const[fx,fy]=front(13);return en.some(n=>!n.dead&&Math.hypot(n.x-fx,n.y-fy)<(n.big?24:16))};
 const myNm=()=>{try{const m=window.SQMP;return String((typeof PNAME!=='undefined'&&PNAME)||((m&&m.user&&m.user.displayName)||'').split(' ')[0]||'Adventurer').replace(/[<>]/g,'').slice(0,12)}catch(e){return'Adventurer'}};/* as 210 */
 const fmtN=v=>Math.round(v).toLocaleString('en-US');
 function stopAfk(why){if(!AFK)return;const A=AFK;AFK=null;const mins=Math.max(1,Math.round((performance.now()-A.t0)/60000));
  if(why!==false)say((why||'You stop chopping.')+(A.got?' ('+A.got+' '+lname(A.log,A.got)+', '+fmtN(A.xp)+' Woodcutting XP in '+mins+' min)':''));msgT=5}
 function startAfk(F){const r=rates();if(!r){say('You need an axe to chop the Elder Tree.');msgT=4;sfx('swish');return}
  if(hunger<=0){say('You\'re too hungry to chop. Eat something first.');msgT=4;sfx('swish');return}
  AFK={x:P.x,y:P.y,f:[face[0],face[1]],tx:F.tx,ty:F.ty,sw:0,la:0,xa:0,t0:performance.now(),hitAt:performance.now(),got:0,xp:0,log:r.log};
  say('You start chopping at the Elder Tree: '+lname(r.log,2)+', about '+fmtN(r.afk.logs)+' an hour. Move or press a button to stop (EAT keeps you chopping).');msgT=6}
 SQHIT.wrap('301 chop the Elder Tree',next=>function(){
  if(AFK){const t=performance.now(),gap=t-AFK.hitAt;AFK.hitAt=t;if(gap<700||(window.SQHOLDHIT&&SQHOLDHIT.held))return;stopAfk();return}
  const F=!busy()&&swing<=0&&facingTree();if(!F||mobAhead()||(typeof facingNpc==='function'&&facingNpc()))return next.apply(this,arguments);
  swing=.25;
  if(!mainDone()){say('The old tree stirs in its sleep. "Not my bark, little woodcutter. Come back when Elder Rowan has nothing left to teach you."');msgT=6;sfx('talk');return}
  if(S.st!==2){say('The Elder Tree groans. "Not yet. Help me first, and then you may chop."');msgT=5;sfx('talk');showScreen('elder');return}
  startAfk(F)});
 // TALK or a bow/wand shot is another button: it stops the chopping (EAT doesn't)
 SQTALK.wrap('301',_t=>function(){if(AFK)stopAfk();return _t.apply(this,arguments)});
 {const _sa=shootAim;shootAim=function(){if(AFK)stopAfk();return _sa.apply(this,arguments)}}
 {const prev=window.SQHITWORD;window.SQHITWORD=()=>{try{if(AFK)return'STOP';if(!busy()&&facingTree()&&!mobAhead())return'CHOP'}catch(e){self.SQERR&&SQERR(e,'301-20')}return prev?prev():''}}
 SQUPD.after('301 chopping the Elder Tree',dt=>{try{
   for(let i=PEND.length-1;i>=0;i--){const p=PEND[i];p.t-=dt;if(p.t>0)continue;PEND.splice(i,1);inv[p.k]=(inv[p.k]|0)+1;try{gTxt(P.x,P.y-30,'+1 '+lname(p.k,1),'#7cd060')}catch(e){self.SQERR&&SQERR(e,'301-21')}}
   if(!AFK)return;const R=here();
   if(dead||!R||R.region!=='briarwood'||!elderOf(R)||BUILD||FISH)return stopAfk(false);
   if(Math.hypot(P.x-AFK.x,P.y-AFK.y)>2||face[0]!==AFK.f[0]||face[1]!==AFK.f[1])return stopAfk();
   if(hunger<=0)return stopAfk('You\'re too hungry to keep chopping. Eat something!');
   const r=rates();if(!r)return stopAfk('You need an axe to chop the Elder Tree.');AFK.log=r.log;
   // a log every 3600 / (logs an hour) seconds, with its share of the hour's XP (the part below 1 XP carried to the next)
   AFK.la+=r.afk.logs*dt/3600;
   if(AFK.la>=1){AFK.la-=1;AFK.xa+=r.afk.xp/r.afk.logs;const x=Math.floor(AFK.xa+1e-6);AFK.xa=Math.max(0,AFK.xa-x);if(x>0){try{addXp(1,x)}catch(e){self.SQERR&&SQERR(e,'301-22')}AFK.xp+=x}PEND.push({t:.5,k:r.log});AFK.got++}
   // the swing, every 1.6 s (the chopping you see; what it pays is above)
   if((AFK.sw-=dt)<=0){AFK.sw=1.6;try{ACTN={type:'chop',t:0,dur:.7,sd:.32,face:[face[0],face[1]],tx:AFK.tx,ty:AFK.ty,hit:false,tree:'oak'};sfx('chop')}catch(e){self.SQERR&&SQERR(e,'301-23')}}
  }catch(e){self.SQERR&&SQERR(e,'301-24')}});
 // others see you chop: your axe's tier rides on your look (gearCH `ea`) while you do. Nov 29: it used to be presence `ak` 10, but 061
 // reads `ak` as 0-9 (r.ak = min(9, ...)), so others saw 9: the crafting animation (Jace: "other players show the crafting animation")
 SQGEARCH.wrap('301',_g=>function(){const c=_g.apply(this,arguments);if(healed())c.el=1;else delete c.el;if(AFK)c.ea=TL.axe|0;else delete c.ea;return c});
 (window.SQPEERFX=window.SQPEERFX||[]).push((r,tm)=>{const ax=r&&r.ch&&r.ch.ea|0;if(!ax||r.sl){if(r)r._elT=0;return}const now=performance.now()/1000;if(!r._elT)r._elT=now;const t=now-r._elT,ph=t%1.6;
  const b=Math.floor(t/1.6);if(b!==r._elB){r._elB=b;try{if(Math.hypot((+r.x||0)-P.x,(+r.y||0)-P.y)<160)sfx('chop')}catch(e){self.SQERR&&SQERR(e,'301-25')}}
  if(ph>.7||typeof drawToolLine!=='function')return;const f=r.d===2?[r.fl?-1:1,0]:r.d===1?[0,-1]:[0,1],p=Math.min(1,ph/.32),a0=Math.atan2(f[1],f[0]),sg=f[0]<0?1:-1,st=a0+sg*1.9,e2=a0-sg*.25,e=p<.6?Math.pow(p/.6,2):1;
  drawToolLine('axe',st+(e2-st)*e,Math.round(r.x)+f[0]*3,Math.round(r.y)-6+f[1]*2,ax,f[0]<0?-1:1)});
 // ---------- the leaf over the heads of those who helped the Elder Tree (left of the name, the OG crown and the patron flame) ----------
 SQHUD.wrap('301',_dh=>function(){const out=_dh.apply(this,arguments);try{const m=window.SQMP;if(!m||!m.on||!m.T||performance.now()-m.Tat>120||pnOpen||menuOpen||typeof mpVis!=='function')return out;
   const u=Math.max(2,Math.round(Math.min(W,H)/160)),sz=Math.round(5*u),cs=Math.max(1,Math.round(u*.7)),fc=Math.max(1,Math.round(cs*.85)),T=m.T,L=SQELDER.LEAFI;
   g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.font='700 '+sz+'px '+PF;
   const one=(x,y,name,uidx,lv,ch)=>{if(!name||!ch||!ch.el)return;const p=T.transformPoint({x,y:y-27});const tw=window.mpTagW?mpTagW(name,lv,sz).tw:g.measureText(name).width;
    const og=!!(m.og&&m.og[uidx]),pf=!!(window.SQPATRON&&SQPATRON.active&&SQPATRON.active(uidx));const w=L.width*fc,h=L.height*fc;
    const left=p.x-tw/2-u-(og?9*cs+u:0)-(pf?9*fc+u:0)-w;g.drawImage(L,Math.round(left),Math.round(p.y-sz*.75-(h-7*cs)),w,h)};
   for(const r of mpVis())one(r.x,r.y,r.n,r.uid,r.tl,r.ch);
   if(m.selfName&&!dead&&m.user&&healed())one(P.x,P.y,myNm(),m.user.uid,typeof lvTot==='function'?lvTot():0,{el:1});
   g.restore()}catch(e){self.SQERR&&SQERR(e,'301-26')}return out});
 // ---------- the quest ----------
 const missing=()=>LOGS.filter((k,i)=>!(S.lg&1<<i));
 const partsDone=()=>bits(S.lg)>=LOGS.length&&bits(S.wr)>=SICK.length&&bits(S.br)>=BLIGHT.length;
 function giveLogs(){let n=0;LOGS.forEach((k,i)=>{if(S.lg&1<<i||(inv[k]|0)<1)return;inv[k]--;S.lg|=1<<i;n++});
  if(!n){say('"I would remember the forests: one log of every wood. You still need '+missing().map(k=>lname(k,1)).join(', ')+'."');msgT=6;sfx('talk');return}
  sfx('pickup');say(bits(S.lg)>=LOGS.length?'"Wood, oak, willow, maple, yew... and void. I remember them all now. Thank you."':'"Ah, '+n+' more. I still need '+missing().map(k=>lname(k,1)).join(', ')+'."');msgT=6;save()}
 function finish(){if(S.st!==1||!partsDone())return;S.st=2;stopAfk(false);
  try{const R=here(),it=elderOf(R);if(it)for(let k=0;k<30;k++)part(it.x*16+24+(Math.random()-.5)*80,it.y*16-60+(Math.random()-.5)*50,(Math.random()-.5)*40,-10-Math.random()*30,1.6,k%3?'#f8dc68':'#86c464',40,2)}catch(e){self.SQERR&&SQERR(e,'301-27')}
  try{sfx('quest')}catch(e){self.SQERR&&SQERR(e,'301-28')}say('Quest complete: '+QN+'! The Elder Tree is well again. You can chop it any time, and a leaf now grows by your name.');msgT=7;save();try{saveCloud()}catch(e){/*quiet*/}}
 const REW='Chop the Elder Tree any time, even while you\'re away · a leaf next to your name';
 const DESC='The Elder Tree on Briarwood is sick: bring it one log of every wood, water its sick roots on three islands and cut out the blighted roots on the Shattered Expanse.';
 function checklist(){const li=(ok,t)=>'<li class="'+(ok?'elt-ok':'')+'">'+(ok?'✓ ':'')+t+'</li>';
  return'<ul class="elt-l">'+li(bits(S.lg)>=LOGS.length,'One log of every wood ('+bits(S.lg)+'/6)'+(bits(S.lg)<6?': '+missing().map(k=>lname(k,1)).join(', '):''))+
   SICK.map((d,i)=>li(S.wr&1<<i,'Water the sick root on '+d.n)).join('')+li(bits(S.br)>=3,'Cut out the blighted roots on the Shattered Expanse ('+bits(S.br)+'/3)')+'</ul>'}
 function rateHTML(){const r=rates();if(!r)return'<p>Equip an axe to chop the Elder Tree.</p>';
  return'<div class="elt-r"><b>With your axe at Woodcutting '+lvOf(1)+':</b> '+INAME[r.log]+'<br>About <b>'+fmtN(r.afk.logs)+'</b> logs and <b>'+fmtN(r.afk.xp)+'</b> XP an hour<br><small>Chopping '+(r.k==='tree'?'trees':r.k==='void'?'void trees':r.k+' trees')+' yourself: about '+fmtN(r.hand.logs)+' logs and '+fmtN(r.hand.xp)+' XP an hour (not counting walking).</small></div>'}
 function html(){let h='<div class="tl">The Elder Tree</div>';
  if(!mainDone()&&S.st===0)return h+'<div class="qc"><p>"Hmm? A little one, chattering at my roots. I am old, and tired, and my roots ache. Come back when Elder Rowan has nothing left to teach you."</p><p style="opacity:.75">Finish all of Elder Rowan\'s quests first.</p></div>';
  if(S.st===0)return h+'<div class="qc"><b>! '+QN+'</b><p>"You have grown, woodcutter. Elder Rowan speaks of you; the wind carries his words to me. I am the Elder Tree, and my roots run under the sea to every isle. They are sick. Will you help an old tree?"</p><p>'+DESC+'</p><p class="qr">Reward: '+REW+'</p><button class="qb" data-elt="acc">Accept quest</button></div>';
  if(S.st===1){const all=partsDone();return h+'<div class="qc"><b>▶ '+QN+'</b><p>"'+(all?'I can feel it: the roots are drinking, and the blight is gone. Come, let me thank you.':'Bring me one log of every wood that grows, so I may remember the forests. Water my sick roots on Briarwood, the Ashfall Coast and the Ironcrest Highlands. And the void blight has crept along my roots to the Silent Spires on the Shattered Expanse: cut it out.')+'"</p>'+checklist()+
   (bits(S.lg)<6?'<button class="qb" data-elt="logs">Give logs</button>':'')+(all?'<button class="qb" data-elt="done">Complete quest</button>':'')+'<p class="qr">Reward: '+REW+'</p></div>'}
  return h+'<div class="qc"><b>✓ '+QN+'</b><p>"Chop at my bark whenever you like, woodcutter. I will give you a little wood, and a little wisdom, for as long as you keep at it."</p><p>Face the Elder Tree and press CHOP. You keep chopping until you move or press another button; EAT keeps you chopping. You stop when you get too hungry, and nothing is chopped while the game is closed.</p>'+rateHTML()+'</div>'}
 {const st=document.createElement('style');st.textContent='#pn .elt-l{list-style:none;padding:0;margin:8px 0;font-size:14px}#pn .elt-l li{margin:4px 0}#pn .elt-l li.elt-ok{color:#2f8a3a}#pn .elt-r{margin-top:8px;padding:8px 10px;border-radius:8px;background:#eef6e8;font-size:14px;line-height:1.5}';document.head.appendChild(st)}
 SQRPN.wrap('301',_r=>function(){if(ptab===ELTAB&&pnOpen){try{panelChrome('')}catch(e){self.SQERR&&SQERR(e,'301-29')}pbd.innerHTML=html();return}return _r.apply(this,arguments)});
 SQSHOWSCR.wrap('301',_ss=>function(id){if(id!=='elder')return _ss.apply(this,arguments);pnOpen=true;ptab=ELTAB;jx=jy=0;pn.style.display='block';rPn();try{sfx('talk')}catch(e){self.SQERR&&SQERR(e,'301-30')}});
 pbd.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-elt]');if(!b||ptab!==ELTAB)return;e.stopPropagation();e.preventDefault();const a=b.dataset.elt;
  if(a==='acc'&&S.st===0&&mainDone()){S.st=1;say('Quest started: '+QN);msgT=4;sfx('talk');try{addRoots(here())}catch(er){self.SQERR&&SQERR(er,'301-31')}save()}
  else if(a==='logs'&&S.st===1)giveLogs();else if(a==='done')finish();rPn()},true);
 SQUSEFURN.wrap('301',_uf=>function(it){if(it&&it.t==='lm'&&it.k==='elder'){showScreen('elder');return}if(it&&it.use==='eroot'){water(it);return}return _uf.apply(this,arguments)});
 // the quest log and tracker (102)
 (window.SQQEXTRA=window.SQQEXTRA||[]).push(()=>{const id='e:elder';if(S.st===0&&!mainDone())return[];
  if(S.st===2)return[{id,cat:'Elder Tree',area:'briarwood',name:QN,st:'done',rew:REW}];
  if(S.st===0)return[{id,cat:'Elder Tree',area:'briarwood',name:QN,desc:DESC,st:'avail',step:'Talk to the Elder Tree on Briarwood Isle',rew:REW,at:treeAt()}];
  const e={id,cat:'Elder Tree',area:'briarwood',name:QN,desc:DESC,st:'active',rew:REW};
  const haveLogs=missing().every(k=>(inv[k]|0)>0),wi=SICK.findIndex((d,i)=>!(S.wr&1<<i)),cur=here()&&here().region;
  if(partsDone())Object.assign(e,{step:'Return to the Elder Tree',ready:true,at:treeAt()});
  else if(bits(S.lg)<6&&haveLogs)Object.assign(e,{step:'Give the Elder Tree your logs',prog:bits(S.lg)+'/6',at:treeAt()});
  else if(wi>=0){const near=SICK.findIndex((d,i)=>!(S.wr&1<<i)&&d.rg===cur),i=near>=0?near:wi;Object.assign(e,{step:'Water the sick root on '+SICK[i].n,prog:bits(S.wr)+'/3',at:rootAt(i)})}
  else if(bits(S.br)<3){let i=-1,bd=1e9;BLIGHT.forEach((d,j)=>{if(S.br&1<<j)return;const a=blightAt(j),dd=a.x!=null?Math.hypot(a.x-P.x,a.y-P.y):1e8+j;if(dd<bd){bd=dd;i=j}});Object.assign(e,{step:'Cut out the blighted roots on the Shattered Expanse',prog:bits(S.br)+'/3',at:blightAt(i)})}
  else Object.assign(e,{step:'Bring the Elder Tree one of each log: '+missing().map(k=>lname(k,1)).join(', '),prog:bits(S.lg)+'/6',at:null});
  return[e]});
 // ---------- saves ----------
 SQSAVE.after('301:elt',s=>{s.elt={st:S.st,lg:S.lg,wr:S.wr,br:S.br}});
 SQLOAD.after('301',L=>{const v=L&&L.elt,n=(x,m)=>Math.max(0,Math.min(m,x|0));S={st:n(v&&v.st,2),lg:n(v&&v.lg,63),wr:n(v&&v.wr,7),br:n(v&&v.br,7)};AFK=null;PEND.length=0;try{addRoots(here())}catch(e){self.SQERR&&SQERR(e,'301-32')}});
 SQNEWGAME.after('301',()=>{S={st:0,lg:0,wr:0,br:0};AFK=null;PEND.length=0});
 // ---------- the wiki ----------
 try{if(typeof WK_SKILL!=='undefined'&&WK_SKILL.Woodcutting)WK_SKILL.Woodcutting+=' Once you have finished all of Elder Rowan\'s quests, the Elder Tree on Briarwood has a quest for you (A Woodcutter\'s Tale). Finish it and you can chop the Elder Tree while you\'re away: it gives the best log your level and axe allow, slowly (a tenth of the XP and a twentieth of the logs you\'d get chopping yourself), until you move, press a button or get too hungry.'}catch(e){self.SQERR&&SQERR(e,'301-33')}
 Object.assign(window.SQELDER,{healed,best,rates,SICK,BLIGHT,spotFor,mainDone,stop:stopAfk,LOGS,XPF,LOGF,ELTAB});
 Object.defineProperties(window.SQELDER,{afk:{get:()=>AFK,configurable:true},state:{get:()=>S,set:v=>{S=Object.assign({st:0,lg:0,wr:0,br:0},v||{});try{addRoots(here())}catch(e){self.SQERR&&SQERR(e,'301-34')}},configurable:true}});
})();
