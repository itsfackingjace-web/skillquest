// ---- 302. Mining rebalanced like Woodcutting (Dec 1, Jace) ----
// Before: a swing took 0.25 s (0.16 s at 99) and took the pickaxe's tier off a rock (+1 on plain rocks), so the best ore gave about 2.5M
// XP an hour (Woodcutting's best: 476k), better pickaxes often changed nothing (mithril, adamant and meteorite all needed 2 swings for
// mithril ore), gold ore out-gave mithril with a meteorite pickaxe, and every rock rolled for gems (up to 10% at 99), so plain rocks and iron
// out-earned the better ores. The sledgehammer broke any ore in one hit (5M XP an hour on adamant).
// Now, as Woodcutting (277/279): a pickaxe has a mining POWER (wooden 1 ... meteorite 3, like the axes) and a rock a TOUGHNESS (stone 3,
// iron 6, gold 9.5, mithril 14, adamant 20, like the trees). Every swing takes the same time (base 1 s, 0.05 s less a Quick Pick, 0.0025 s
// less a level; Dev Suite > Balance > Mining), and the swing that breaks a rock only takes as long as the rock had left. Each quarter of a
// rock gives 1 ore (stone for a plain rock) and a quarter of its XP (rock 25, iron 60, gold/mithril/adamant from 083's SQTIER: 100/160/250);
// breaking it gives 1 up to your extra ore limit (1, +2 a Rich Vein perk, +1/+2/+3 for a +1/+2/+3 pickaxe). Plain rocks give stone only.
// Gems: only from ore veins, when one breaks: iron 2%, gold 3%, mithril 4%, adamant 5%, up to double by Mining 99; which gem leans rarer on
// better ores (sapphire > emerald > ruby > diamond, the jewelry ladder; 035 reprices them). Prospector perks (a third choice at 20/40/60/80)
// add 3% for their gem on every vein.
// Boulders (096, the sledgehammer): four rocks of their ore in one (4x toughness, XP and ore, four gem rolls), the sledgehammer's power 3.
// Ground Slam (113): every rock in reach takes four sledgehammer swings' worth. Meteor strikes (215) keep their own quick swings (their XP
// was already about the new top rate), so a strike lasts as long as before.
// Perks: every 10 levels Quick Pick or Rich Vein (+ the Prospector at 20/40/60/80), replacing the old tree; saves from before (no s.mnv)
// get their Mining perks back to choose again, free.
// How: the mining sites (004 rocks, 014 iron veins, 050 island rocks/veins, 083 tier ores and dungeon veins, 096 boulders) ask SQMINE.dmg(o)
// what a swing takes off (it notes the rock and its hit points: SQMINE.last). This HIT step runs around them: what they gave (ore, stone, the
// Mining XP held back below) is put back, and the quarters the swing crossed are paid instead (like 279). 038's mining extras (gBoost) stand
// aside while busy. Sits before 280 in the build so 280 sends the swing's real time to others.
(()=>{
 const LV=[10,20,30,40,50,60,70,80,90],MINPART=.25;
 const POW0={1:1,2:1.25,3:1.5,4:1.75,5:2,6:2.25,7:2.5,8:2.75,9:3},POW={...POW0};
 const TDEF={rock:3,ore:6,gold:9.5,mith:14,adam:20},XDEF={rock:25,ore:60},GDEF={ore:2,gold:3,mith:4,adam:5};
 const DEF={base:1,step:.05,lvl:.0025,qore:1,start:1,rv:2,sledge:3,slam:4,boul:4,pros:3};
 let MN={...DEF},TG={...TDEF},XR={...XDEF},GM={...GDEF};
 const BORE={boulder:'rock',obi:'ore',obg:'gold',obm:'mith',oba:'adam'};// a boulder = four rocks of this
 const GEMK=['sapphire','emerald','ruby','diamond'],GEMW={ore:[60,30,10,0],gold:[45,30,20,5],mith:[35,30,25,10],adam:[25,30,30,15]};
 const PROS={20:['mn_psap','Sapphire Prospector','sapphire'],40:['mn_pemer','Emerald Prospector','emerald'],60:['mn_pruby','Ruby Prospector','ruby'],80:['mn_pdiam','Diamond Prospector','diamond']};
 const num=(v,lo,hi,d)=>{if(v===''||v==null)return d;v=+v;return isFinite(v)&&v>=lo&&v<=hi?v:d};
 const fmt=v=>String(Math.round(v*100)/100),fmt4=v=>String(+(+v).toFixed(4));
 const TIER=()=>window.SQTIER||{};
 // ---------- settings: library balance.mn = {base, step, lvl, qore, start, rv, sledge, t:{rock..adam}, x:{rock,ore}, g:{ore..adam}} ----------
 function calc(src){src=src||{};const w={};for(const k in DEF)w[k]=num(src[k],0,k==='base'?5:k==='lvl'?.01:k==='step'?.5:99,DEF[k]);w.base=Math.max(.2,w.base);w.qore=Math.round(w.qore);w.start=Math.max(1,Math.round(w.start));w.rv=Math.round(w.rv);w.boul=Math.max(1,Math.round(w.boul));w.slam=Math.max(1,w.slam);w.sledge=Math.max(.25,w.sledge);
  const T={},X={},G={};for(const k in TDEF)T[k]=num((src.t||{})[k],.25,999,TDEF[k]);for(const k in XDEF)X[k]=Math.round(num((src.x||{})[k],0,99999,XDEF[k]));for(const k in GDEF)G[k]=num((src.g||{})[k],0,50,GDEF[k]);return{w,T,X,G}}
 const qd=()=>'Every swing takes '+fmt(MN.step)+' s less ('+fmt(MN.base)+' s to start).';
 const rvd=()=>'+'+MN.rv+' extra ore limit: a rock you break can give '+MN.rv+' more ore.';
 function apply(src){const c=calc(src);MN=c.w;TG=c.T;XR=c.X;GM=c.G;try{for(const l of LV){const C=TREES[2]&&TREES[2].choices[l];if(C&&C[0]&&C[0].id==='mn_quick2')C[0].d=qd();if(C&&C[1]&&C[1].id==='mn_rich')C[1].d=rvd();const p=PROS[l];if(p&&C&&C[2]&&C[2].id===p[0])C[2].d=prd(p)}}catch(e){self.SQERR&&SQERR(e,'302-1')}
  try{const B=window.SQBOUL||{};for(const b in BORE)if(B[b]){const K=kind({t:b});if(K)B[b].xp=K.xp}}catch(e){self.SQERR&&SQERR(e,'302-20')}// boulders' XP as shown elsewhere
  try{if(window.SQMINE&&SQMINE.fixDescs)SQMINE.fixDescs()}catch(e){self.SQERR&&SQERR(e,'302-2')}}
 // a pickaxe's power: Dev Suite > Gear can set it (gear.<eq_pickN>.pow) for its tier, like 277 does for axes
 const applyPow=()=>{for(const t in POW)if(!(t in POW0))delete POW[t];Object.assign(POW,POW0);const R=window.SQGEAR&&SQGEAR.rules||{};
  for(const k in R){const e=typeof EQ!=='undefined'&&EQ[k];if(e&&e.slot==='pick'&&R[k].pow>0&&e.tier>0)POW[e.tier]=R[k].pow}};
 try{if(window.SQA&&SQA.onApply){SQA.onApply(applyPow);SQA.onApply(lib=>apply(lib&&lib.balance&&lib.balance.mn))}}catch(e){self.SQERR&&SQERR(e,'302-3')}
 const powOf=t=>{t=t|0;return t<=0?0:POW[t]||(t>9?3+.25*(t-9):1)};
 const pow=()=>powOf(TL.pick);
 // ---------- the player's numbers ----------
 const picks=()=>{const P2=(typeof PERKS!=='undefined'&&PERKS[2])||{},l=lvOf(2);let s=0,y=0;const g=new Set();for(const v of LV){if(l<v)continue;const c=P2[v];if(c==='a')s++;else if(c==='b')y++;else if(c==='c'&&PROS[v])g.add(PROS[v][2])}return{s,y,g}};
 const pickUp=()=>{try{return window.SQUPGRADE&&SQUPGRADE.lv?SQUPGRADE.lv('pick')|0:0}catch(e){return 0}};
 const mineTime=(s,L)=>Math.max(.1,MN.base-MN.step*(s==null?picks().s:s)-MN.lvl*(L==null?lvOf(2):L));
 const limit=(y)=>MN.start+MN.rv*(y==null?picks().y:y)+pickUp();
 function limTxt(){const y=picks().y,u=pickUp(),L=Math.max(1,limit()),why=[];if(y)why.push('+'+(MN.rv*y)+' from Rich Vein');if(u)why.push('+'+u+' from your +'+u+' pickaxe');
  return(L>1?'1-'+L:'1')+(why.length?': '+why.join(', '):'')}
 const chops=(t,p)=>{const n=t/(p||1),f=Math.floor(n+1e-9),part=n-f;return f+(part>1e-9?Math.max(MINPART,part):0)};
 // what a rock is: its base kind (rock/ore/gold/mith/adam), toughness, XP, item, how many rocks it counts as, and whether it's a vein
 function kind(o){if(!o)return null;const t=o.t,T=TIER()[t],b=BORE[t];
  if(b){const k=kind({t:b==='rock'?'rock':b==='ore'?'ore':b});return k&&{...k,t:k.t*MN.boul,xp:k.xp*MN.boul,mult:MN.boul,boulder:1}}
  if(t==='rock')return{base:'rock',t:TG.rock,xp:XR.rock,item:'stone',mult:1,vein:false};
  if(t==='ore')return{base:'ore',t:TG.ore,xp:XR.ore,item:'iron',mult:1,vein:true};
  if(TG[t]!=null&&T)return{base:t,t:TG[t],xp:T.xp|0,item:T.item,mult:1,vein:true};
  if(T&&T.sk===2&&T.item)return{base:t,t:(T.hp||OHP[t]||4)*.6,xp:T.xp|0,item:T.item,mult:1,vein:false};// Dev Suite rocks (176)
  return null}
 const tough=o=>{const k=kind(o);return k?k.t:null};
 // what one swing takes off this rock's hit points; notes the rock and its hit points before the swing
 function dmg(o){const k=kind(o);if(!k||!(k.t>0))return Math.max(1,pow());const slam=!!window.SQMINESLAM,p=slam?MN.sledge*MN.slam:k.boulder?MN.sledge:pow();
  const hp=(typeof OHP!=='undefined'&&OHP[o.t])||4,hp0=o.hp==null?hp:+o.hp,d=Math.max(.0001,p)*hp/k.t*(1+1e-9);M.last={o,hp0,max:hp,d,k};return d}
 // ---------- the Mining XP the sites give is held back while a swing runs (paid by quarters below) ----------
 let busy=false,hold=false,held=0,slowA=null;
 SQADDXP.wrap('302 mining XP comes every quarter of a rock',next=>function(i,x){if(hold&&+i===2){held+=+x||0;return}return next.apply(this,arguments)});
 // 038's mining extras (extra/double ore, the old gem roll) stand aside: gems are rolled in pay()
 try{const _gb=gBoost;gBoost=function(sk){if(sk===2&&busy)return;return _gb.apply(this,arguments)}}catch(e){self.SQERR&&SQERR(e,'302-4')}
 // the walk is only slowed for the first 0.25 s of a long swing, as with chops (279)
 {const prev=window.SQWALKFREE;window.SQWALKFREE=()=>{try{if(prev&&prev())return true}catch(e){self.SQERR&&SQERR(e,'302-5')}const a=typeof ACTN!=='undefined'&&ACTN;return!!a&&a===slowA&&a.t>=.25&&Math.abs(swing-(a.dur-a.t))<.03}}
 const ITEMS=()=>{const s=new Set(['stone','iron','goldore','mithore','adamore']);for(const k in TIER()){const T=TIER()[k];if(T&&T.sk===2&&T.item)s.add(T.item)}return s};
 const lname=(k,n)=>{if(k==='stone')return'stone';const s=String((typeof INAME!=='undefined'&&INAME[k])||k).toLowerCase();return s};
 function gemFor(base){const w=GEMW[base]||GEMW.ore,tot=w.reduce((a,b)=>a+b,0);let r=Math.random()*tot;for(let i=0;i<4;i++){r-=w[i];if(r<0)return GEMK[i]}return GEMK[0]}
 const gemChance=base=>(GM[base]||0)/100*(1+Math.min(99,lvOf(2))/99);
 function pay(L,snap){const o=L.o,K=L.k||kind(o),max=L.max||4,f=h=>Math.min(1,Math.max(0,1-Math.max(0,+h||0)/max));
  for(const k of ITEMS())if((inv[k]|0)!==(snap[k]|0))inv[k]=snap[k]|0;// what the old code gave goes back
  const fell=!(o.hp>0),part=fell&&L.d>0?Math.max(MINPART,Math.min(1,(+L.hp0||0)/L.d)):1;
  if(!window.SQMINESLAM){swing=mineTime()*part;try{if(typeof ACTN!=='undefined'&&ACTN&&ACTN.type==='mine'&&ACTN.t<.05){ACTN.sd=Math.min(.5,swing*.8);ACTN.dur=swing;slowA=ACTN}}catch(e){self.SQERR&&SQERR(e,'302-6')}}
  const q0=Math.min(4,Math.floor(f(L.hp0)*4+1e-6)),q1=fell?4:Math.min(3,Math.floor(f(o.hp)*4+1e-6));
  const qx=j=>j<4?Math.floor(K.xp/4):K.xp-3*Math.floor(K.xp/4);let ore=0,xp=0,broke=0;
  for(let j=q0+1;j<=q1;j++){xp+=qx(j);if(j<4)ore+=MN.qore*K.mult;else{broke=1+Math.floor(Math.random()*Math.max(1,limit()));ore+=broke*K.mult}}
  if(ore>0)inv[K.item]=(inv[K.item]|0)+ore;
  // gems: only when a vein breaks (a boulder rolls for each rock in it); Prospectors roll for their own gem too
  const gems=[];if(fell&&K.vein){const P=picks();for(let r=0;r<K.mult;r++){if(Math.random()<gemChance(K.base))gems.push(gemFor(K.base));for(const g of P.g)if(Math.random()<MN.pros/100)gems.push(g)}}
  for(const g of gems)inv[g]=(inv[g]|0)+1;
  if(xp>0){if(!fell)window.SQNOWEAR=1;try{addXp(2,xp)}finally{window.SQNOWEAR=0}}// the pickaxe wears once a rock, when it breaks (275)
  if(ore>0||gems.length){const[fx,fy]=front(13);try{gTxt(fx,fy-22,'+'+ore+' '+lname(K.item,ore),'#c8b8a8')}catch(e){self.SQERR&&SQERR(e,'302-7')}
   if(gems.length){try{gTxt(fx,fy-32,'RARE: '+gems.map(g=>INAME[g]).join(', '),'#58a8ff');sfx('quest')}catch(e){self.SQERR&&SQERR(e,'302-8')}}
   say('+'+ore+' '+lname(K.item,ore)+(fell?' (broke: '+broke*K.mult+(K.mult>1?' ('+K.mult+' rocks)':'')+' of '+limTxt()+')':'')+(gems.length?'. Rare find: '+gems.map(g=>INAME[g]).join(', ')+'!':''))}}
 const M={};
 SQHIT.wrap('302 mining: every swing takes the same time; ore and XP every quarter of a rock',next=>function(){
  M.last=null;busy=true;hold=true;held=0;const snap={};for(const k of ITEMS())snap[k]=inv[k]|0;let out;
  const said=[],_say=say;say=function(){said.push(arguments)};
  try{out=next.apply(this,arguments)}finally{busy=false;hold=false;say=_say}
  const L=M.last;M.last=null;
  // the sites' own "+2 stone" / "+1 iron ore" / "The boulder cracks apart!" messages: pay() says what you really got
  for(const a of said){const m=String(a[0]);if(L&&(/^\+\d+ [^.!]*\b(stone|ore|ores)\b/i.test(m)||/cracks apart/.test(m)))continue;try{say.apply(null,a)}catch(e){self.SQERR&&SQERR(e,'302-9')}}
  if(!L){try{if(held>0)addXp(2,held)}catch(e){self.SQERR&&SQERR(e,'302-10')}held=0;return out}
  held=0;try{pay(L,snap)}catch(e){self.SQERR&&SQERR(e,'302-11')}return out});
 // ---------- the Mining tree: Quick Pick or Rich Vein every 10 levels, a Prospector at 20/40/60/80 ----------
 const prd=p=>'+'+fmt(MN.pros)+'% chance to find a '+p[2]+' on every ore vein you break.';
 try{TREES[2].choices=Object.fromEntries(LV.map(l=>[l,[{id:'mn_quick2',n:'Quick Pick',d:qd()},{id:'mn_rich',n:'Rich Vein',d:rvd()},...(PROS[l]?[{id:PROS[l][0],n:PROS[l][1],d:prd(PROS[l])}]:[])]]));
  const T=TREES[2],_st=T.step;T.step=function(l){let a=_st.apply(this,arguments);a=a.filter(x=>!/mining speed|extra-ore chance|gem chance|Rocks can also give iron/.test(String(x)));
   if(l===1)a.push('Every swing takes '+fmt(MN.base)+' s, '+fmt4(MN.lvl)+' s less for every level. Each quarter of a rock gives '+(MN.qore===1?'1 ore':MN.qore+' ores')+' and a quarter of its XP; breaking it gives 1 ore up to your extra ore limit ('+MN.start+' to start). Gems only come from ore veins, a little more often every level (twice as often at 99)');
   else if(MN.lvl>0)a.push('Swings '+fmt4(MN.lvl)+' s quicker ('+fmt4(mineTime(0,l))+' s before Quick Pick)');
   return a}}catch(e){self.SQERR&&SQERR(e,'302-12')}
 // saves from before: Mining perks to choose again, free
 const MNV=1;
 SQSAVE.after('302:mnv',s=>{s.mnv=MNV});try{KNOWN49.add('mnv')}catch(e){self.SQERR&&SQERR(e,'302-13')}
 SQLOAD.after('302',S=>{try{if(!(+(S&&S.mnv)>=MNV)&&typeof PERKS!=='undefined'&&PERKS[2]&&Object.keys(PERKS[2]).length){PERKS[2]={};
   setTimeout(()=>{try{if(!dead){say('Mining has changed! Pick your Mining perks again in Skills (free): Quick Pick or Rich Vein every 10 levels, and a Prospector at 20, 40, 60 and 80.');msgT=8}}catch(e){self.SQERR&&SQERR(e,'302-14')}},5000)}}catch(e){self.SQERR&&SQERR(e,'302-15')}});
 // ---------- the wiki ----------
 try{if(typeof WK_SKILL!=='undefined')WK_SKILL.Mining='Mine rocks and ore veins with a pickaxe: face one and press HIT. Every swing takes 1 second at level 1 and 0.0025 s less for every level (0.75 s at 99), and a better pickaxe takes more off the rock, so it breaks in fewer swings; the swing that breaks a rock only takes as long as the rock had left. '+
  'Each quarter of a rock gives 1 ore (stone from plain rocks) and a quarter of its XP; when it breaks you get 1 ore up to your extra ore limit. Your limit starts at 1: each Rich Vein perk adds 2, and a +1, +2 or +3 pickaxe adds 1, 2 or 3. '+
  'Every 10 levels pick Quick Pick (each swing 0.05 s quicker) or Rich Vein; at 20, 40, 60 and 80 a Prospector (sapphire, emerald, ruby, diamond) is a third choice. Iron veins need Mining 5 and a stone pickaxe, gold 30, mithril 45 and adamant 60 (iron pickaxe or better). '+
  'Gems only come from ore veins: iron 2%, gold 3%, mithril 4%, adamant 5% when one breaks, up to double by Mining 99, and better ores give rarer gems. Boulders need the Stone Sledgehammer: each is four rocks of its ore in one.'}catch(e){self.SQERR&&SQERR(e,'302-16')}
 // ---------- Dev Suite > Balance > Mining (163 calls view() with its draft balance.mn) ----------
 const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
 const TN={rock:'Rock (stone)',ore:'Iron ore',gold:'Gold ore',mith:'Mithril ore',adam:'Adamant ore'},TL0={rock:1,ore:5,gold:30,mith:45,adam:60};
 const PN={1:'wooden',2:'stone',3:'iron',4:'steel',6:'mithril',7:'adamant',9:'meteorite'};
 const LAB={base:'Base swing time (s)',step:'Quick Pick: seconds off each',lvl:'Seconds off per Mining level',qore:'Ore for each quarter',start:'Extra ore limit to start',rv:'Rich Vein: limit added each',pros:'Prospector: gem chance added (%)',sledge:'Sledgehammer power (boulders)',boul:'Rocks in a boulder',slam:'Ground Slam: sledgehammer swings to each rock'};
 function view(Mx){Mx=Mx||{};const c=calc(Mx),W2=c.w,TT=c.T,XX=c.X,GG=c.G,ct=(s,L)=>Math.max(.1,W2.base-W2.step*s-W2.lvl*L);
  const inp=(path,v,d,step)=>'<input type="number" min="0" step="'+(step||'any')+'" data-bx="mn.'+path+'" value="'+v+'" style="width:80px'+(v!==d?';background:#fff2b0':'')+'">'+(v!==d?' <small class="dv-mut">was '+d+'</small>':'');
  let h='<div class="dv-card"><b>Mining</b><p class="dv-mut">Like Woodcutting: every swing takes the base swing time, less the Quick Pick time for each Quick Pick perk and the seconds per level × the Mining level. '+
   'A rock breaks after toughness ÷ the pickaxe\'s mining power swings (Gear tab: a pickaxe\'s power); the swing that breaks it only takes as long as the rock had left (at least a quarter of a swing). Each quarter of a rock gives the quarter ore and a quarter of its XP; breaking it gives 1 up to the extra ore limit '+
   '(the starting limit, + the Rich Vein amount for each Rich Vein, +1/+2/+3 for a +1/+2/+3 pickaxe). Gold, mithril and adamant ore XP is in XP per action. With Preview on, Save to draft tries it in your own game.</p><table>'+
   Object.keys(LAB).map(k=>'<tr><td style="padding-right:10px">'+LAB[k]+'</td><td>'+inp(k,W2[k],DEF[k],k==='lvl'?'0.0005':k==='step'?'0.01':k==='base'?'0.05':'1')+'</td></tr>').join('')+'</table>'+
   '<p style="margin:10px 0 4px"><b>Rocks</b></p><table><tr><th style="text-align:left">Rock</th><th>Toughness</th><th>XP</th><th>Gem chance % (doubles by 99)</th></tr>'+Object.keys(TDEF).map(k=>'<tr><td style="padding-right:10px">'+TN[k]+' <small class="dv-mut">'+TL0[k]+'</small></td><td>'+inp('t.'+k,TT[k],TDEF[k],'0.25')+'</td><td>'+(XDEF[k]!=null?inp('x.'+k,XX[k],XDEF[k],'1'):'<small class="dv-mut">'+((TIER()[k]||{}).xp|0)+' (XP per action)</small>')+'</td><td>'+(GDEF[k]!=null?inp('g.'+k,GG[k],GDEF[k],'0.5'):'<small class="dv-mut">none</small>')+'</td></tr>').join('')+'</table></div>';
  const AX=[1,2,3,4,6,7,9];
  h+='<div class="dv-card" style="margin-top:8px"><b>Swings and seconds per rock</b><p class="dv-mut">Swings, then seconds at Mining 1 with no Quick Pick perks ('+fmt4(ct(0,1))+' s a swing) / at 99 with all 9 ('+fmt4(ct(9,99))+' s a swing). Walking between rocks not counted.</p><table><tr><th style="text-align:left">Rock</th>'+
   AX.map(a=>'<th>'+PN[a]+'</th>').join('')+'</tr>'+Object.keys(TDEF).map(k=>'<tr><td style="padding:2px 10px 2px 0">'+TN[k]+'</td>'+AX.map(a=>{const T0=TIER()[k],need=k==='rock'?1:k==='ore'?2:(T0&&T0.pick)||1;if(a<need)return'<td class="dv-mut" style="text-align:center">–</td>';
    const n=chops(TT[k],powOf(a));return'<td style="text-align:center;padding:2px 6px">'+fmt(Math.round(n*10)/10)+' <small class="dv-mut">'+fmt(n*ct(0,1))+' / '+fmt(n*ct(9,99))+' s</small></td>'}).join('')+'</tr>').join('')+'</table></div>';
  return h}
 function setV(Mx,rest,val){const[a,b]=rest;if(a==='t'||a==='x'||a==='g'){const D0=a==='t'?TDEF:a==='x'?XDEF:GDEF,o={...(Mx[a]||{})};if(val===''||+val===D0[b])delete o[b];else o[b]=+val;if(Object.keys(o).length)Mx[a]=o;else delete Mx[a];return}
  if(val===''||+val===DEF[a])delete Mx[a];else Mx[a]=+val}
 function changes(x,y){x=x||{};y=y||{};const out=[];for(const k in DEF)if(x[k]!==y[k])out.push('Mining '+LAB[k].toLowerCase()+': '+(y[k]==null?'back to '+DEF[k]:y[k]));
  for(const[g,D0,lab]of[['t',TDEF,'toughness'],['x',XDEF,'XP'],['g',GDEF,'gem chance']]){const a=x[g]||{},b=y[g]||{};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(a[k]!==b[k])out.push(TN[k]+' '+lab+': '+(b[k]==null?'back to '+D0[k]:b[k]))}return out}
 // ---------- the pickaxes' descriptions (Bag, shops, wiki); as 278's setDesc, keeping 274's upgrade levels at the end ----------
 const setDesc=(k,v)=>{try{Object.defineProperty(IDESC,k,{configurable:true,enumerable:true,writable:true,value:v});if(window.SQUPGRADE&&SQUPGRADE.rewrap)SQUPGRADE.rewrap(k)}catch(e){self.SQERR&&SQERR(e,'302-19')}};
 function fixDescs(){try{if(typeof EQ==='undefined'||typeof IDESC==='undefined')return;
   for(const k in EQ){const e=EQ[k];if(!e||e.slot!=='pick'||!(e.tier>0)||/^u[123]_|^w\d/.test(k))continue;const p=powOf(e.tier),T=TIER(),best=['adam','mith','gold','ore','rock'].find(r=>{const t0=T[r],need=r==='rock'?1:r==='ore'?2:(t0&&t0.pick)||1;return e.tier>=need});
    const n=chops(TG[best],p);setDesc(k,'A pickaxe with mining power '+fmt(p)+': '+(best==='rock'?'mines rocks for stone':'mines '+TN[best].toLowerCase()+' and everything below it')+' ('+fmt(Math.round(n*10)/10)+' swing'+(n===1?'':'s')+' a rock of '+TN[best].toLowerCase()+'). A tool for your tool belt: equip it from your Bag or the equipment screen.')}}catch(e){self.SQERR&&SQERR(e,'302-17')}}
 fixDescs();
 Object.assign(M,{POW,POW0,TDEF,XDEF,GDEF,DEF,LV,PROS,GEMW,GEMK,BORE,MINPART,pow,powOf,tough,kind,dmg,mineTime,limit,limTxt,picks,chops,gemChance,calc,apply,view,setV,changes,fixDescs,
  last:null});
 Object.defineProperties(M,{MN:{get:()=>MN},T:{get:()=>TG},X:{get:()=>XR},G:{get:()=>GM},busy:{get:()=>busy}});// (Object.assign would copy these once)
 window.SQMINE=M;
 // a pickaxe's mining power for anything that still asks the old question (111a2 keeps a Gear tab rule first)
 try{applyPow();apply(null)}catch(e){self.SQERR&&SQERR(e,'302-18')}
})();
