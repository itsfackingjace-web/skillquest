// ---- 303. Deep Veins: four mines with a glowing vein at the bottom you can mine while you're away (window.SQDEEP) ----
// Dec 1 (Jace): "mining's answer to woodcutting's afk elder tree. 4 Deep Vein mines, scattered across the islands. 3 in Iron Crest
// (mithril, adamant, and gold) and one in ashfall (iron) ... they're deeper, depending on the ore tier of the mine 6/7/8/9F for
// iron/gold/mithril/adamant ... increasingly dangerous and increasingly abundant ... the last floor, where no monsters are present,
// and instead there is a 2 tile x 2 tile, glowing deep vein ... mined in the same way the elder tree is ... about 10% of the ore and
// xp per hour ... level-locked based on the mining skill level requirements of its ore."
//   Emberfield Mine (new, Ashfall's Emberfield)        iron     Mining 5   6 floors   the mildest monsters
//   Old Ironcrest Mine (093's icmine)                  gold     Mining 30  7 floors
//   Deepvein Mine (093's icmine2)                      mithril  Mining 45  8 floors
//   Silverfall Deep (new, Ironcrest's Silverfall Valley) adamant Mining 60  9 floors   the nastiest
// Every floor of a Deep Vein mine needs the ore's level (242's REQ, no more +10 every two floors). Deeper floors have more veins, more
// of them the mine's own ore (never a better one), and more, tougher monsters; each mine's monsters have more health and hit harder
// the better its ore (DV[].hp/.dmg). The last floor has no monsters, veins or chests: just the Deep Vein in the far chamber.
// Facing the vein, HIT starts mining it while you're away, like the Elder Tree (301): its own ore, at a tenth of the XP (XPF) and
// a twentieth of the ore (OREF) you'd get an hour mining that ore yourself with your level, pickaxe and perks; no gems or Prospector
// rolls; the ore lands 0.5 s after its XP so it doesn't count for dailies, the weekly event or achievements (they count what arrives
// with Mining XP); your pickaxe must be able to mine that ore; moving, another button or 0 hunger stops it (EAT doesn't); anyone can
// mine the same vein. Reaching the bottom once (save `dvr`, a bit per mine) unlocks the lift by the entrance: it goes straight down
// to the vein, and the one at the bottom back up.
(()=>{
 const XPF=.1,OREF=.05;
 const ASHMOB=[['beetle:cinder',.35],['scorp',.62],['skel:dust',.85],['bat',1]],RIMEMOB=[['wolf:snow',.3],['skel:rime',.68],['slime:frost',.86],['bat',1]];
 // the four mines (n: their bit in the save); at: where a new mine's door goes (near a landmark)
 const DV={
  dviron:{n:0,ore:'ore',lv:5,floors:6,hp:.7,dmg:.75,more:.8,col:'iron'},
  icmine:{n:1,ore:'gold',lv:30,floors:7,hp:1,dmg:1,more:1,col:'gold'},
  icmine2:{n:2,ore:'mith',lv:45,floors:8,hp:1.2,dmg:1.15,more:1,col:'mith'},
  dvadam:{n:3,ore:'adam',lv:60,floors:9,hp:1.45,dmg:1.3,more:1.15,col:'adam'}};
 const LADDER=['rock','ore','gold','mith','adam'];
 const ON={ore:'iron ore',gold:'gold ore',mith:'mithril ore',adam:'adamant ore'},ITEM={ore:'iron',gold:'goldore',mith:'mithore',adam:'adamore'};
 const PICKN={2:'a stone pickaxe',3:'an iron pickaxe'};
 const ICV=window.SQICV||{};
 ICV.dviron={name:'Emberfield Mine',floor:['#6a4c3c','#624636'],wall:'#3e2a20',trim:'#1e120c',W:52,H:38,mine:1,at:'dv',rg:'ashfall',floors:6,noboss:1,mob:ASHMOB};
 ICV.dvadam={name:'Silverfall Deep',floor:['#4c5850','#445048'],wall:'#2c3830',trim:'#141c18',W:60,H:44,mine:1,at:'dv',rg:'ironcrest',floors:9,noboss:1,mob:RIMEMOB};
 const DOOR={dviron:{rg:'ashfall',lm:'emberfield',dx:-6,dy:-9},dvadam:{rg:'ironcrest',lm:'silverfall',dx:-7,dy:2}};
 for(const k in DV){const K=ICV[k];if(!K)continue;K.floors=DV[k].floors;K.deep=1;DKIND[k]=K}
 // one Mining level for every floor
 try{const Q=window.SQMINES&&SQMINES.REQ;if(Q)for(const k in DV)Q[k]={b:DV[k].lv,s:0}}catch(e){self.SQERR&&SQERR(e,'303-1')}
 let REACHED=0;// a bit per mine (DV[].n): you've stood by its vein
 const reached=k=>!!(DV[k]&&REACHED&1<<DV[k].n);
 const save=()=>{try{saveLocal(true)}catch(e){self.SQERR&&SQERR(e,'303-2')}};
 const fmtN=v=>Math.round(v).toLocaleString('en-US');
 const here=()=>{const R=SCENE&&SCENE.room;return R&&R.dun&&DV[R.dun.kind]?R:null};
 const lastF=k=>DV[k].floors;
 // ---------- the floors ----------
 const near8=(R,i)=>{const W=R.w;for(const j of[i,i-1,i+1,i-W,i+W,i-W-1,i-W+1,i+W-1,i+W+1])if(R.dun.G[j]||R.solid.has(j))return false;return true};
 function freeCells(R){const W=R.w,used=new Set(R.items.map(it=>it.y*W+it.x)),out=[];for(let i=0;i<W*R.h;i++){const x=i%W,y=(i/W)|0;
   if(x<3||y<4||x>W-4||y>R.h-5||(Math.abs(x-R.ex)<=3&&y>=R.h-6))continue;if(!near8(R,i))continue;let ok=true;for(let b=-1;b<=1&&ok;b++)for(let a=-1;a<=1;a++)if(used.has(i+b*W+a)){ok=false;break}if(ok)out.push(i)}return out}
 const dropItem=(R,it)=>{const j=R.items.indexOf(it);if(j>=0)R.items.splice(j,1);if(it.solid)R.solid.delete(it.y*R.w+it.x)};
 // a thing by the entrance (the lift): a free cell in the entrance room, off the way in
 function byEntrance(R){const W=R.w,H=R.h,ex=R.ex;for(const[dx,dy]of[[3,-7],[-3,-7],[3,-6],[-3,-6],[4,-5],[-4,-5],[2,-8],[-2,-8],[3,-4],[-3,-4]]){const x=ex+dx,y=H+dy,i=y*W+x;
   if(x<2||x>W-3||!near8(R,i))continue;if(R.items.some(it=>it.solid&&Math.abs(it.x-x)<=1&&Math.abs(it.y-y)<=1))continue;for(const it of R.items.slice())if(it.x===x&&it.y===y)dropItem(R,it);return[x,y]}
  return null}
 function shape(R,kind,f){const M=DV[kind],W=R.w,rnd=dRng(today()*977+f*313+M.n*7919+11),last=f>=M.floors;
  // 093's veins and the monsters 093/242 made: redone below
  for(const it of R.items.filter(it=>it.dmine))dropItem(R,it);
  if(last){R.mobs.length=0;for(const it of R.items.filter(it=>it.t==='dchest'))dropItem(R,it);
   const[bx,by]=R.dun.boss||[R.ex,8];const x=bx-1,y=by-1;for(const it of R.items.slice())if(it.x>=x-1&&it.x<=x+2&&it.y>=y-1&&it.y<=y+2)dropItem(R,it);
   const v={t:'dvein',kind,x,y,w:2,h:2,solid:1,name:'The Deep Vein'};R.items.push(v);for(let b=0;b<2;b++)for(let a=0;a<2;a++)R.solid.add((y+b)*W+x+a);R.dun.vein=v}
  else{
   // ore: more every floor, more of it the mine's own ore (never a better one)
   const top=LADDER.indexOf(M.ore),own=Math.min(.8,.35+.075*(f-1)),lower=LADDER.slice(0,top).reverse(),want=10+4*f,cells=freeCells(R);let n=0;
   for(let t=0;t<900&&n<want&&cells.length;t++){const k=Math.floor(rnd()*cells.length),i=cells[k];cells.splice(k,1);if(!near8(R,i))continue;const x=i%W,y=(i/W)|0;
    if(R.items.some(it=>Math.abs(it.x-x)<=1&&Math.abs(it.y-y)<=1))continue;
    const r=rnd();let ty=M.ore;if(r>=own&&lower.length){const q=(r-own)/(1-own);ty=lower[Math.min(lower.length-1,Math.floor(Math.pow(q,1.3)*lower.length))]}
    R.items.push({t:'_obj',o:{t:ty,hp:OHP[ty]||4},x,y,solid:true,dmine:1});R.solid.add(i);n++}
   // monsters: this mine's toughness (health), and fewer or more of them
   for(const m of R.mobs){if(typeof m.hp==='number'){m.hp=Math.max(1,Math.round(m.hp*M.hp));m.mhp=Math.max(1,Math.round((m.mhp||m.hp)*M.hp))}m.dv=kind}
   if(M.more<1){const keep=Math.max(4,Math.round(R.mobs.length*M.more));while(R.mobs.length>keep)R.mobs.splice(Math.floor(rnd()*R.mobs.length),1)}
   else if(M.more>1&&R.mobs.length){const add=Math.round(R.mobs.length*(M.more-1)),cs=freeCells(R).filter(i=>Math.hypot((i%W)*16-R.ex*16,((i/W)|0)*16-R.h*16)>200),MT=DKIND[kind].mob||RIMEMOB;
    for(let k=0;k<add&&cs.length;k++){const i=cs[Math.floor(rnd()*cs.length)],r=rnd(),e=MT.find(q=>r<q[1])||MT[MT.length-1],hp=Math.round((12+5*f)*1.25*M.hp);
     const m=rgMake(e[0],e[0]==='bat'?Math.round(hp*.7):hp,(i%W)*16+8,((i/W)|0)*16+8);if(DKIND[kind].rg)m.rg=DKIND[kind].rg;m.icv=1;m.mine=1;m.dv=kind;R.mobs.push(m)}}}
  // the lift: on the first floor down to the vein, on the last back up
  if(f===1||last){const s=byEntrance(R);if(s){const it={t:'dvlift',kind,x:s[0],y:s[1],w:1,h:1,solid:1,use:'dvlift',name:'The lift',up:last?1:0};
    Object.defineProperty(it,'word',{get:()=>'RIDE',enumerable:false});R.items.push(it);R.solid.add(s[1]*W+s[0])}}
  R.dun.deep=kind}
 {const _bf=buildFloor;buildFloor=function(kind,f){const R=_bf.apply(this,arguments);try{if(R&&R.dun&&DV[kind])shape(R,kind,f)}catch(e){self.SQERR&&SQERR(e,'303-3')}return R}}
 // the deeper, the harder they hit (and each mine its own)
 {const _h=hurtP;hurtP=function(d,msg){const R=here();if(R&&typeof d==='number'&&R.dun.f<lastF(R.dun.kind)){const M=DV[R.dun.kind];d=Math.ceil(d*M.dmg*(1+.04*(R.dun.f-1))*10)/10}return _h.call(this,d,msg)}}
 // ---------- the doors of the two new mines ----------
 function doorSpot(R,d){const L=(R.lms||[]).find(l=>l.id===d.lm);if(!L)return null;const W=R.w,cx=L.x+d.dx,cy=L.y+d.dy;
  const walk=(x,y)=>x>1&&y>1&&x<W-2&&y<R.h-2&&RG_WALK[R.tiles[y*W+x]]&&(!R.reach||R.reach[y*W+x]);
  const taken=(x,y)=>(R.useItems||[]).some(u=>Math.abs(u.x-x)<=3&&Math.abs(u.y-y)<=3)||(R.items||[]).some(it=>it.t==='lm'&&x>=it.x-1&&x<=it.x+(it.w||1)&&y>=it.y-1&&y<=it.y+(it.h||1));
  for(let r=0;r<16;r++)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;const x=cx+a,y=cy+b;let ok=!taken(x,y);
   for(let q=-1;q<=2&&ok;q++)for(let p=-1;p<=1;p++)if(!walk(x+p,y+q)){ok=false;break}if(ok)return[x,y]}return null}
 function placeDoors(R){if(!R||!R.region||R._dv)return;R._dv=1;const W=R.w;
  for(const k in DOOR){const d=DOOR[k];if(d.rg!==R.region||(R.useItems||[]).some(u=>u.use==='icv'&&u.kind===k))continue;const s=doorSpot(R,d);if(!s)continue;const[x,y]=s;
   for(let q=-2;q<=2;q++)for(let p=-3;p<=3;p++){const it=rgObjAt(R,x+p,y+q);/* a wider patch than the door: big rocks and trees drawn over its frame */if(it){it.gone=true;try{rgCellDel(R,it)}catch(e){self.SQERR&&SQERR(e,'303-4')}R.solid.delete((y+q)*W+x+p)}}
   const it={t:'icvdoor',kind:k,x,y,name:ICV[k].name,use:'icv',w:1,h:1};R.items.push(it);(R.useItems=R.useItems||[]).push(it);try{rgCellAdd(R,it)}catch(e){self.SQERR&&SQERR(e,'303-5')}
   for(const[a,b]of[[-1,0],[1,0],[-1,-1],[0,-1],[1,-1]])R.solid.add((y+b)*W+x+a)}}
 SQLOADRG.wrap('303',_lr=>function(){const ok=_lr.apply(this,arguments);try{const R=SCENE&&SCENE.room;if(ok&&R&&R.region)placeDoors(R)}catch(e){self.SQERR&&SQERR(e,'303-6')}return ok});
 // going in: what this mine is
 const NUM=['','one','two','three','four','five','six','seven','eight','nine'];
 if(typeof window.icvEnter==='function'){const _ie=window.icvEnter;window.icvEnter=function(it){const id0=SCENE&&SCENE.id,r=_ie.apply(this,arguments);
   try{const M=it&&DV[it.kind];if(M&&SCENE&&SCENE.id!==id0&&SCENE.room&&SCENE.room.dun){say('You enter '+ICV[it.kind].name+': '+NUM[M.floors]+' floors down to a Deep Vein of '+ON[M.ore]+(reached(it.kind)?' (the lift by the entrance goes straight down)':'')+'. The deeper you go, the more ore and the more monsters.');msgT=6}}catch(e){self.SQERR&&SQERR(e,'303-7')}return r}}
 // reaching the vein
 SQUPD.after('303 reaching a Deep Vein',()=>{const R=here();if(!R||dead||R.dun.f<lastF(R.dun.kind))return;const k=R.dun.kind;if(reached(k))return;
  REACHED|=1<<DV[k].n;save();say('You reach the Deep Vein of '+ON[DV[k].ore]+'! Face it and press HIT to mine it while you\'re away. The lift by the entrance now brings you straight down here.');msgT=8;try{sfx('quest')}catch(e){self.SQERR&&SQERR(e,'303-8')}});
 // ---------- the lift ----------
 function ride(it){const R=here();if(!R||!it)return;const k=R.dun.kind,M=DV[k];
  if(it.up){goTo(k,1);say('The lift creaks up to the entrance of '+ICV[k].name+'.');msgT=4;return}
  if(!reached(k)){say('The lift goes down to the Deep Vein on floor '+M.floors+'. Reach it on foot once and it will take you.');msgT=5;try{sfx('swish')}catch(e){self.SQERR&&SQERR(e,'303-9')}return}
  if(window.SQMINES&&!SQMINES.ok(k,M.floors))return;goTo(k,M.floors);say('The lift rattles down, down, down... to the Deep Vein of '+ON[M.ore]+'.');msgT=4}
 function goTo(k,f){if(typeof AFK!=='undefined'&&AFK)stopAfk(false);dGo(k,f,'lift');const R=here();const l=R&&R.items.find(it=>it.t==='dvlift');
  if(l){for(const[a,b]of[[0,1],[-1,0],[1,0],[-1,1],[1,1]]){const i=(l.y+b)*R.w+l.x+a;if(!R.solid.has(i)){P.x=(l.x+a)*16+8;P.y=(l.y+b)*16+10;face=a?[-a,0]:[0,-1];break}}}try{sfx('door')}catch(e){/*quiet*/}}
 const liftNear=()=>{const R=here();if(!R)return null;let best=null,bd=24;for(const it of R.items){if(it.t!=='dvlift')continue;const d=Math.hypot(P.x-(it.x*16+8),P.y-(it.y*16+8));if(d<bd){bd=d;best=it}}return best};
 {const _nf=nearFurn;nearFurn=function(){const l=liftNear();if(l)return l;return _nf.apply(this,arguments)}}
 SQUSEFURN.wrap('303',next=>function(it){if(it&&it.use==='dvlift'){ride(it);return}return next.apply(this,arguments)});
 // ---------- mining the vein ----------
 const pickNeed=b=>b==='ore'?2:((window.SQTIER||{})[b]||{}).pick||3;
 // per hour mining this ore yourself (no walking) with your level, pickaxe and perks, and here: XPF of the XP and OREF of the ore
 function rates(kind){const M=DV[kind||(here()&&here().dun.kind)];if(!M||!window.SQMINE)return null;const SM=SQMINE,K=SM.kind({t:M.ore});if(!K)return null;
  const tier=TL.pick|0;if(tier<pickNeed(M.ore))return null;const p=SM.pow(),sec=SM.chops(K.t,p)*SM.mineTime(),MN=SM.MN,per=3*MN.qore+(1+Math.max(1,SM.limit()))/2,tph=3600/sec;
  return{ore:M.ore,item:K.item,xp:K.xp,sec,per,hand:{xp:K.xp*tph,ore:per*tph},afk:{xp:K.xp*tph*XPF,ore:per*tph*OREF}}}
 var AFK=null;const PEND=[];
 const facingVein=()=>{const R=here();const v=R&&R.dun.vein;if(!v)return null;const[fx,fy]=front(13),tx=Math.floor(fx/16),ty=Math.floor(fy/16);return tx>=v.x&&ty>=v.y&&tx<v.x+2&&ty<v.y+2?{v,tx,ty}:null};
 const busy=()=>dead||menuOpen||pnOpen||BUILD||FISH;
 function stopAfk(why){if(!AFK)return;const A=AFK;AFK=null;const mins=Math.max(1,Math.round((performance.now()-A.t0)/60000));
  if(why!==false){say((why||'You stop mining.')+(A.got?' ('+A.got+' '+ON[A.ore]+', '+fmtN(A.xp)+' Mining XP in '+mins+' min)':''));msgT=5}}
 function startAfk(F){const R=here(),k=R.dun.kind,M=DV[k],r=rates(k);
  if(!r){const need=pickNeed(M.ore);say('This Deep Vein needs '+(PICKN[need]||'a better pickaxe')+' or better.');msgT=4;try{sfx('swish')}catch(e){self.SQERR&&SQERR(e,'303-10')}return}
  if(hunger<=0){say('You\'re too hungry to mine. Eat something first.');msgT=4;try{sfx('swish')}catch(e){self.SQERR&&SQERR(e,'303-11')}return}
  AFK={k,ore:M.ore,x:P.x,y:P.y,f:[face[0],face[1]],tx:F.tx,ty:F.ty,sw:0,la:0,xa:0,t0:performance.now(),hitAt:performance.now(),got:0,xp:0};
  say('You start mining the Deep Vein: '+ON[M.ore]+', about '+fmtN(r.afk.ore)+' an hour and '+fmtN(r.afk.xp)+' Mining XP. Move or press a button to stop (EAT keeps you mining).');msgT=6}
 SQHIT.wrap('303 Deep Veins: the vein and the lift',next=>function(){
  if(AFK){const t=performance.now(),gap=t-AFK.hitAt;AFK.hitAt=t;if(gap<700||(window.SQHOLDHIT&&SQHOLDHIT.held))return;stopAfk();return}
  if(!here()||busy()||swing>0)return next.apply(this,arguments);
  const F=facingVein();if(F){swing=.25;startAfk(F);return}
  const l=liftNear();if(l&&!en.some(n=>!n.dead&&Math.hypot(n.x-P.x,n.y-P.y)<30)){const[fx,fy]=front(13);if(Math.hypot(fx-(l.x*16+8),fy-(l.y*16+8))<14){swing=.25;ride(l);return}}
  return next.apply(this,arguments)});
 SQTALK.wrap('303',_t=>function(){if(AFK)stopAfk();return _t.apply(this,arguments)});
 {const _sa=shootAim;shootAim=function(){if(AFK)stopAfk();return _sa.apply(this,arguments)}}
 {const prev=window.SQHITWORD;window.SQHITWORD=()=>{try{if(AFK)return'STOP';if(here()&&!busy()){if(facingVein())return'MINE';const l=liftNear();if(l){const[fx,fy]=front(13);if(Math.hypot(fx-(l.x*16+8),fy-(l.y*16+8))<14)return'RIDE'}}}catch(e){self.SQERR&&SQERR(e,'303-12')}return prev?prev():''}}
 SQUPD.after('303 mining a Deep Vein',dt=>{try{
   for(let i=PEND.length-1;i>=0;i--){const p=PEND[i];p.t-=dt;if(p.t>0)continue;PEND.splice(i,1);inv[p.k]=(inv[p.k]|0)+1;try{gTxt(P.x,P.y-30,'+1 '+ON[p.o],'#c8b8a8')}catch(e){self.SQERR&&SQERR(e,'303-13')}}
   if(!AFK)return;const R=here();
   if(dead||!R||R.dun.kind!==AFK.k||!R.dun.vein||BUILD||FISH)return stopAfk(false);
   if(Math.hypot(P.x-AFK.x,P.y-AFK.y)>2||face[0]!==AFK.f[0]||face[1]!==AFK.f[1])return stopAfk();
   if(hunger<=0)return stopAfk('You\'re too hungry to keep mining. Eat something!');
   const r=rates(AFK.k);if(!r)return stopAfk('Your pickaxe can\'t mine this vein any more.');
   // an ore every 3600 / (ore an hour) seconds, with its share of the hour's XP (the part below 1 XP carried to the next)
   AFK.la+=r.afk.ore*dt/3600;
   if(AFK.la>=1){AFK.la-=1;AFK.xa+=r.afk.xp/r.afk.ore;const x=Math.floor(AFK.xa+1e-6);AFK.xa=Math.max(0,AFK.xa-x);if(x>0){try{addXp(2,x)}catch(e){self.SQERR&&SQERR(e,'303-14')}AFK.xp+=x}PEND.push({t:.5,k:r.item,o:r.ore});AFK.got++}
   // the swing you see, every 1.5 s (what it pays is above)
   if((AFK.sw-=dt)<=0){AFK.sw=1.5;try{ACTN={type:'mine',t:0,dur:.6,face:[face[0],face[1]],tx:AFK.tx,ty:AFK.ty,hit:false};sfx('mine')}catch(e){self.SQERR&&SQERR(e,'303-15')}}
  }catch(e){self.SQERR&&SQERR(e,'303-16')}});
 // others see you mine: your pickaxe's tier rides on your look (gearCH `em`) while you do (061 reads presence `ak` as 0-9: see 301)
 SQGEARCH.wrap('303',_g=>function(){const c=_g.apply(this,arguments);if(AFK)c.em=TL.pick|0;else delete c.em;return c});
 (window.SQPEERFX=window.SQPEERFX||[]).push((r,tm)=>{const pk=r&&r.ch&&r.ch.em|0;if(!pk||r.sl){if(r)r._dvT=0;return}const now=performance.now()/1000;if(!r._dvT)r._dvT=now;const t=now-r._dvT,ph=t%1.5;
  const b=Math.floor(t/1.5);if(b!==r._dvB){r._dvB=b;try{if(Math.hypot((+r.x||0)-P.x,(+r.y||0)-P.y)<160)sfx('mine')}catch(e){self.SQERR&&SQERR(e,'303-17')}}
  if(ph>.6||typeof drawToolLine!=='function')return;const f=r.d===2?[r.fl?-1:1,0]:r.d===1?[0,-1]:[0,1],p=Math.min(1,ph/.3),a0=Math.atan2(f[1],f[0]),sg=f[0]<0?1:-1,st=a0+sg*1.9,e2=a0-sg*.25,e=p<.6?Math.pow(p/.6,2):1;
  drawToolLine('pick',st+(e2-st)*e,Math.round(r.x)+f[0]*3,Math.round(r.y)-6+f[1]*2,pk,f[0]<0?-1:1)});
 // ---------- how it looks ----------
 const hx=h=>{const n=parseInt(h.slice(1),16);return(0xff000000|((n&255)<<16)|(n&0xff00)|(n>>16))>>>0};
 const PL=a=>a.map(hx);
 const ORE={iron:{p:PL(['#3a1810','#64301e','#94502e','#c07650','#e4a888','#fbe6da']),g:'230,140,100'},gold:{p:PL(['#4a3006','#8a5e0c','#c89418','#f0c838','#fce888','#fffbe0']),g:'250,210,80'},
  mith:{p:PL(['#141a58','#243494','#3c58d0','#6a8cf8','#a8c0ff','#eef2ff']),g:'110,145,255'},adam:{p:PL(['#08321a','#105a32','#1e8c4c','#3cba68','#8ce8a8','#eafff0']),g:'80,220,130'}};
 const ROCK=PL(['#1c1820','#2a2530','#3a3442','#4c4656','#605a6c','#77718a']);
 const CW=48,CH=52,OX=8,BY=50;// canvas; the vein's 2 x 2 tiles start at x OX and end at y BY
 const CAN={};
 function build(col){if(CAN[col])return CAN[col];const O=ORE[col].p,w=CW,h=CH,d=new Uint32Array(w*h),id=new Uint8Array(w*h),glow=new Uint8Array(w*h);let seed=7331;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const put=(x,y,c,k)=>{x|=0;y|=0;if(x<0||y<0||x>=w||y>=h)return;d[y*w+x]=c;id[y*w+x]=k||1};
  const inTri=(x,y,A,B,C)=>{const s1=(B[0]-A[0])*(y-A[1])-(B[1]-A[1])*(x-A[0]),s2=(C[0]-B[0])*(y-B[1])-(C[1]-B[1])*(x-B[0]),s3=(A[0]-C[0])*(y-C[1])-(A[1]-C[1])*(x-C[0]);return(s1>=0&&s2>=0&&s3>=0)||(s1<=0&&s2<=0&&s3<=0)};
  // the rock: a boulder of four domes (a height field), its slopes snapped to flat facets and lit from the upper left
  const cx=OX+16,DOME=[[cx+1,BY-16,19,14,16],[cx-9,BY-10,11,9,9],[cx+11,BY-10,11,10,10],[cx+3,BY-25,10,7,8]];
  const Z=(x,y)=>{let z=-1;for(const[ex,ey,rx,ry,hz]of DOME){const q=((x-ex)/rx)**2+((y-ey)/ry)**2;if(q<1)z=Math.max(z,hz*Math.sqrt(1-q)+(BY-ey)*.25)}return z};
  for(let y=0;y<BY;y++)for(let x=0;x<w;x++){const z=Z(x+.5,y+.5);if(z<0)continue;const zx=(Z(x+1.5,y+.5)-Z(x-.5,y+.5))/2,zy=(Z(x+.5,y+1.5)-Z(x+.5,y-.5))/2;
   const az=Math.round(Math.atan2(zy,zx)/(Math.PI/4))*(Math.PI/4),sl=Math.min(2,Math.round(Math.hypot(zx,zy)*1.6))/2,gx=Math.cos(az)*sl,gy=Math.sin(az)*sl;
   const n=Math.hypot(gx,gy,1),l=(.55*gx+.65*gy+.55)/n;let sh=Math.round(.4+l*4.6);if(y>BY-4)sh--;if(rnd()<.05)sh--;put(x,y,ROCK[Math.max(0,Math.min(5,sh))],1)}
  // the lode: a band of ore across the rock from lower left to upper right, mottled, with bright nuggets
  const LODE=[[OX-3,BY-9],[OX+6,BY-12],[OX+14,BY-10],[OX+22,BY-14],[OX+31,BY-12],[OX+37,BY-15]],BR=0;
  // branches from the lode up to the crystals on top
  for(const[a,b,c2,d2]of[[OX+14,BY-10,OX+19,BY-24],[OX+31,BY-12,OX+25,BY-21],[OX+6,BY-12,OX+11,BY-19]]){const n=Math.max(Math.abs(c2-a),Math.abs(d2-b));for(let t=0;t<=n;t++){const x=Math.round(a+(c2-a)*t/n+(rnd()<.35?(rnd()<.5?1:-1):0)),y=Math.round(b+(d2-b)*t/n);if(id[y*w+x]===1){put(x,y,O[t%3?2:3],1);glow[y*w+x]=1}}}
  for(let k=0;k<LODE.length-1;k++){const[a,b]=LODE[k],[c2,d2]=LODE[k+1],n=Math.max(Math.abs(c2-a),Math.abs(d2-b))*2;for(let t=0;t<=n;t++){const x0=a+(c2-a)*t/n,y0=b+(d2-b)*t/n,wd=k>=LODE.length-1-BR?.6:1.3+Math.sin(t*.7+k)*.7;
    for(let q=-wd;q<=wd;q+=.5){const x=Math.round(x0+q*.45),y=Math.round(y0+q);if(id[y*w+x]!==1)continue;const r=rnd();put(x,y,O[r<.15?3:r<.55?2:1],1);glow[y*w+x]=1}}}
  for(let k=0;k<16;k++){const t=rnd()*(LODE.length-1),i=Math.floor(t),f=t-i,[a,b]=LODE[i],[c2,d2]=LODE[i+1],x=Math.round(a+(c2-a)*f+(rnd()-.5)*3),y=Math.round(b+(d2-b)*f+(rnd()-.5)*4);if(id[y*w+x]!==1)continue;put(x,y,O[4],1);put(x+1,y,O[3],1);glow[y*w+x]=1}
  // crystals: hexagonal prisms out of the lode, a light, a middle and a dark face, a short pointed tip and a bright edge
  const prism=(bx,by,deg,len,wd)=>{const ang=deg*Math.PI/180,dx=Math.cos(ang),dy=Math.sin(ang),px=-dy,py=dx,hw=wd/2,tipL=hw*1.5;
   for(let s=-1;s<=len;s+=.4){const tp=len-s<tipL?(len-s)/tipL:1;const hw2=hw*Math.max(0,tp);for(let q=-hw2;q<=hw2;q+=.4){const x=bx+dx*s+px*q,y=by+dy*s+py*q,side=q/hw;
     let sh=side<-.34?4:side<.34?3:2;if(len-s<tipL)sh++;if(side<-.8&&len-s>1)sh=5;put(x,y,O[Math.min(5,sh)],2);glow[(y|0)*w+(x|0)]=1}}};
  for(const c of[[OX+14,BY-22,-142,8,4],[OX+23,BY-22,-58,11,5],[OX+25,BY-20,-26,6,3],[OX+18,BY-23,-98,17,6],[OX+20,BY-22,-76,8,4],[OX+5,BY-11,-150,6,3],[OX+5,BY-11,-124,10,4],[OX+6,BY-11,-94,7,4],[OX+31,BY-13,-30,6,3],[OX+31,BY-13,-56,10,4],[OX+30,BY-13,-86,7,4],[OX+15,BY-10,-104,6,3],[OX+16,BY-10,-74,5,3]])prism(...c);
  // a 1 px dark outline (the ore's darkest colour round the crystals)
  const line={1:hx('#0c0a10'),2:O[0]},add=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(id[i])continue;let n=0;if(y<h-1&&id[i+w])n=id[i+w];else if(x>0&&id[i-1])n=id[i-1];else if(x<w-1&&id[i+1])n=id[i+1];else if(y>0&&id[i-w])n=id[i-w];if(n)add.push(i,n)}
  for(let k=0;k<add.length;k+=2){d[add[k]]=line[add[k+1]];id[add[k]]=9}
  const mk=(buf)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);new Uint32Array(im.data.buffer).set(buf);x.putImageData(im,0,0);return c};
  // the glow layer: the ore's light, added on top with a slow pulse
  const gb=new Uint32Array(w*h),gc=ORE[col].g.split(',').map(Number);for(let i=0;i<w*h;i++)if(glow[i])gb[i]=(0xff000000|((gc[2]&255)<<16)|((gc[1]&255)<<8)|(gc[0]&255))>>>0;
  return CAN[col]={rock:mk(d),glow:mk(gb),cx}}
 function drawVein(it,tm){const col=DV[it.kind].col,C=build(col),x=it.x*16-OX,y=it.y*16+32-BY,G=ORE[col].g,pz=.5+.5*Math.sin(tm*1.6+it.x);
  g.save();const gr=g.createRadialGradient(x+C.cx,y+BY-18,2,x+C.cx,y+BY-18,40);gr.addColorStop(0,'rgba('+G+','+(.32+.12*pz)+')');gr.addColorStop(1,'rgba('+G+',0)');g.fillStyle=gr;g.fillRect(x-20,y-12,CW+40,CH+24);
  try{if(typeof shd==='function')shd(x+C.cx,y+BY-1,30)}catch(e){/*quiet*/}
  g.drawImage(C.rock,x,y);g.globalCompositeOperation='lighter';g.globalAlpha=.18+.22*pz;g.drawImage(C.glow,x,y);g.globalAlpha=1;
  // sparks drifting up from the crystals
  for(let i=0;i<7;i++){const ph=(tm*.45+i/7)%1,sx=x+C.cx+Math.sin(i*12.9898)*15+Math.sin(tm*1.3+i)*2,sy=y+BY-14-ph*30-(i%3)*4,a=Math.sin(ph*Math.PI);
   g.fillStyle='rgba('+G+','+(.85*a)+')';const s=i%3===0?2:1;g.fillRect(Math.round(sx),Math.round(sy),s,s)}
  g.restore()}
 function drawLift(it,tm){const x=it.x*16,y=it.y*16,K='#181018',W0='#8a5a30',WL='#c08848',up=it.up,bob=AFK?0:Math.round(Math.sin(tm*2)*.6);
  // two posts and a beam with a wheel, a rope and the cage
  Rg(x,y-18,3,34,K);Rg(x+13,y-18,3,34,K);Rg(x+1,y-17,1,32,W0);Rg(x+14,y-17,1,32,W0);Rg(x-1,y-20,18,4,K);Rg(x,y-19,16,2,W0);Rg(x,y-19,16,1,WL);
  Rg(x+5,y-24,6,6,K);Rg(x+6,y-23,4,4,'#6a6a76');Rg(x+7,y-22,2,2,'#a8a8b4');Rg(x+8,y-18,1,6+bob,'#c8b088');
  Rg(x+2,y-12+bob,12,22,K);Rg(x+3,y-11+bob,10,20,'#2a2430');for(const a of[3,6,9,12])Rg(x+a,y-11+bob,1,20,'#7a7a8a');Rg(x+3,y-11+bob,10,2,'#9a9aaa');Rg(x+3,y+7+bob,10,2,'#6a5040');
  // an arrow: down to the vein, or up
  const c=up?'#a8e0ff':'#f8d048',y0=y-6+bob;if(up){for(let k=0;k<4;k++)Rg(x+7-k,y0+k,2+2*k,1,c);Rg(x+7,y0+4,2,5,c)}else{Rg(x+7,y0-1,2,5,c);for(let k=0;k<4;k++)Rg(x+4+k,y0+4+k,8-2*k,1,c)}}
 SQFURN.wrap('303',next=>function(it,tm){if(it&&it.t==='dvein'&&DV[it.kind])return drawVein(it,tm);if(it&&it.t==='dvlift')return drawLift(it,tm);
  const r=next.apply(this,arguments);
  // the doors of Deep Vein mines: a glowing nugget of their ore on the frame
  if(it&&it.t==='icvdoor'&&DV[it.kind]){try{const x=it.x*16,y=it.y*16,G=ORE[DV[it.kind].col],pz=.5+.5*Math.sin(tm*2);g.fillStyle='rgba('+G.g+','+(.25+.15*pz)+')';g.beginPath();g.arc(x+8,y-14,6,0,6.283);g.fill();
   Rg(x+5,y-16,6,4,'#181018');g.fillStyle='rgb('+G.g+')';g.fillRect(x+6,y-15,4,2);g.fillStyle='#ffffff';g.fillRect(x+6,y-15,1,1)}catch(e){self.SQERR&&SQERR(e,'303-18')}}
  return r});
 // ---------- saving ----------
 SQSAVE.after('303:dvr',s=>{s.dvr=REACHED|0});
 SQLOAD.after('303',L=>{REACHED=(L&&L.dvr|0)&15;AFK=null;PEND.length=0});
 SQNEWGAME.after('303',()=>{REACHED=0;AFK=null;PEND.length=0});
 // ---------- the wiki ----------
 try{if(typeof WK_SKILL!=='undefined'&&WK_SKILL.Mining)WK_SKILL.Mining+=' Deep Veins: four mines have a glowing Deep Vein on their last floor (Emberfield Mine on Ashfall: iron, Mining 5, 6 floors; the Old Ironcrest Mine: gold, Mining 30, 7 floors; Deepvein Mine: mithril, Mining 45, 8 floors; Silverfall Deep on Ironcrest: adamant, Mining 60, 9 floors). Face the vein and press HIT to mine it while you\'re away: its own ore, at a tenth of the XP and a twentieth of the ore you\'d get mining that ore yourself, until you move, press a button or get too hungry. Once you\'ve reached a vein, the lift by its mine\'s entrance takes you straight down.'}catch(e){self.SQERR&&SQERR(e,'303-19')}
 window.SQDEEP={DV,XPF,OREF,rates,reached,ride,stop:stopAfk,build,doorSpot,DOOR};
 Object.defineProperties(window.SQDEEP,{afk:{get:()=>AFK,configurable:true},reachedBits:{get:()=>REACHED,set:v=>{REACHED=v&15},configurable:true}});
})();
