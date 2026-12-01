// Dec 1 (Jace): Mining rebalanced like Woodcutting (302). Toughness / pickaxe power, every swing the same time (the breaking swing only as
// long as the rock had left), ore and XP every quarter of a rock, the break gives 1 up to the extra ore limit (+2 a Rich Vein), Quick Pick /
// Rich Vein every 10 levels and a Prospector at 20/40/60/80, gems only from ore veins (repriced along the jewelry ladder), plain rocks give
// stone only, boulders are four rocks in one (the sledgehammer, power 3), the sledgehammer no longer breaks ore in one hit, Ground Slam
// is four sledgehammer swings, and old Mining perks are given back to pick again.
module.exports={name:'Mining: toughness and pickaxe power, quarters, Rich Vein, Prospectors, gems from veins, boulders and the slam',async run(p,t){
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));await W(400);
  for(let k=0;k<30;k++){try{if(pnOpen)closePanel()}catch(e){/*quiet*/}if(!pnOpen&&!menuOpen)break;await W(100)}
  const away=()=>{for(const n of NPCS)if(!n.scene&&Math.hypot(n.x-P.x,n.y-P.y)<400)n.x+=1200};away();en=[];const o={},M=SQMINE;
  const tile=()=>{face=[0,-1];const[fx,fy]=front(13);return Math.floor(fy/16)*N+Math.floor(fx/16)};
  // mine one rock to the end: swings, seconds, XP, what you got
  const mine=(typ)=>{away();en=[];const i=tile();obj[i]={t:typ,hp:OHP[typ]};const x0=XPS[2],i0={...inv};let sw=0,tm=0,g=0,last=0;
   while(obj[i]&&obj[i].t===typ&&g<80){swing=0;const h=obj[i].hp;attack();g++;if(obj[i]&&obj[i].hp===h)return{blocked:msg};sw++;tm+=swing;last=swing}
   const got={};for(const k in inv){const d=(inv[k]|0)-(i0[k]|0);if(d>0)got[k]=d}obj[i]=null;return{sw,tm:Math.round(tm*1000)/1000,last:Math.round(last*1000)/1000,xp:XPS[2]-x0,got}};
  XPS[2]=XT[98];PERKS[2]={};TL.pick=3;// Mining 99, iron pickaxe (power 1.5), no perks
  o.powIron=M.pow();o.adamIron=mine('adam');TL.pick=9;o.adamMet=mine('adam');o.rock=mine('rock');
  // the swing time: 1 - 0.0025 x 99
  o.swingT=Math.round(M.mineTime()*10000)/10000;
  // Rich Vein: +2 a perk; the break gives 1 up to the limit
  for(const l of M.LV)PERKS[2][l]='b';o.lim=M.limit();const R0=Math.random;Math.random=()=>.999;o.richMax=mine('adam');Math.random=R0;PERKS[2]={};
  // gems: a vein can give one (a forced roll), a plain rock never; Prospectors add their own
  Math.random=()=>0;o.gemVein=mine('mith');o.gemRock=mine('rock');PERKS[2]={20:'c',80:'c'};o.pros=[...M.picks().g].sort().join(',');o.gemPros=mine('gold');Math.random=R0;PERKS[2]={};
  o.prices=['sapphire','emerald','ruby','diamond'].map(k=>SELLP[k]);o.goldore=SELLP.goldore;
  // perks: two choices every 10 levels, a third (a Prospector) at 20/40/60/80
  o.ch=M.LV.map(l=>TREES[2].choices[l].map(c=>c.id).join('/'));
  // the sledgehammer: no more one hit on ore; boulders are four rocks; Ground Slam is four swings
  inv.eq_sledge=1;equipItem('eq_sledge');o.sledge=!!SQSLEDGE();o.adamSledge=mine('adam');Math.random=()=>0;o.boulder=mine('oba');Math.random=R0;
  const i=tile();obj[i]={t:'mith',hp:OHP.mith};window.SQMINESLAM=1;swing=0;attack();window.SQMINESLAM=0;o.slamMith=obj[i]?Math.round(obj[i].hp*100)/100:'gone';
  obj[i]={t:'gold',hp:OHP.gold};window.SQMINESLAM=1;swing=0;attack();window.SQMINESLAM=0;o.slamGold=obj[i]?obj[i].hp:'gone';obj[i]=null;unequipSlot('main');
  // an old save with Mining perks gets them back to choose again
  const S=snap();delete S.mnv;S.pk=S.pk||{};const old=JSON.parse(JSON.stringify(PERKS));PERKS[2]={10:'a',20:'b'};const S2=snap();delete S2.mnv;applySave(S2);o.reset=JSON.stringify(PERKS[2]);
  PERKS[2]={10:'a'};const S3=snap();applySave(S3);o.kept=JSON.stringify(PERKS[2]);void old;void S;
  o.view=/Swings and seconds per rock/.test(M.view({}));o.err=SQERR.list().filter(l=>/302-|113-|096-/.test(l));return o});
 t.eq(r.powIron,1.5,'an iron pickaxe has mining power 1.5');
 t.eq([r.adamIron.sw,r.adamIron.xp,r.adamIron.got.adamore],[14,250,4],'adamant ore with an iron pickaxe: 14 swings, 250 XP, 4 ore');
 t.eq([r.adamMet.sw,r.adamMet.tm],[7,5.017],'with a meteorite pickaxe: 7 swings, 5.02 s (the last swing only two thirds)');
 t.eq(r.swingT,.7525,'a swing at Mining 99 with no Quick Pick: 0.7525 s');
 t.eq([r.rock.xp,JSON.stringify(r.rock.got)],[25,'{"stone":4}'],'a plain rock: 25 XP and 4 stone, nothing else');
 t.eq(r.lim,19,'nine Rich Veins: extra ore limit 19');t.eq(r.richMax.got.adamore,3+19,'a lucky break with nine Rich Veins: 22 ore');
 t(Object.keys(r.gemVein.got).some(k=>['sapphire','emerald','ruby','diamond'].includes(k)),'an ore vein can give a gem ('+JSON.stringify(r.gemVein.got)+')');
 t(!Object.keys(r.gemRock.got).some(k=>['sapphire','emerald','ruby','diamond'].includes(k)),'a plain rock never does');
 t.eq(r.pros,'diamond,sapphire','Prospectors picked at 20 and 80: sapphire and diamond');t((r.gemPros.got.diamond|0)>=1&&(r.gemPros.got.sapphire|0)>=1,'they add their gems ('+JSON.stringify(r.gemPros.got)+')');
 t.eq(r.prices,[120,150,200,450],'gems sell along the jewelry ladder');t.eq(r.goldore,21,'gold ore sells for 21 (with Rich Veins it earns more than iron)');
 t.eq(r.ch,['mn_quick2/mn_rich','mn_quick2/mn_rich/mn_psap','mn_quick2/mn_rich','mn_quick2/mn_rich/mn_pemer','mn_quick2/mn_rich','mn_quick2/mn_rich/mn_pruby','mn_quick2/mn_rich','mn_quick2/mn_rich/mn_pdiam','mn_quick2/mn_rich'],'Quick Pick or Rich Vein every 10 levels, a Prospector at 20/40/60/80');
 t(r.sledge,'the sledgehammer is in hand');t.eq(r.adamSledge.sw,7,'it no longer breaks adamant ore in one hit (the pickaxe mines it)');
 t.eq([r.boulder.xp,r.boulder.got.adamore,r.boulder.sw],[1000,16,27],'an adamant ore boulder: four rocks (1,000 XP, 16 ore, 27 sledgehammer swings)');
 t(r.slamMith>0&&r.slamMith<OHPM,'Ground Slam chips mithril ore ('+r.slamMith+' of 10 left)');t.eq(r.slamGold,'gone','and breaks gold ore');
 t.eq(r.reset,'{}','an old save\'s Mining perks are given back to pick again');t.eq(r.kept,'{"10":"a"}','a new save keeps them');
 t(r.view,'Dev Suite > Balance > Mining shows its table');t.eq(r.err,[],'no errors')}};
const OHPM=10;
