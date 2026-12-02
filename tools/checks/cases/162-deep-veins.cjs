// Dec 1 (Jace): Deep Veins (303). Four mines (iron 6 floors on Ashfall, gold 7, mithril 8, adamant 9 on Ironcrest), every floor locked at the
// ore's Mining level, more veins and tougher monsters deeper (and the better the ore), a last floor with no monsters and a 2 x 2 Deep Vein
// you mine while you're away (its ore only, a tenth of the XP and a twentieth of the ore you'd get yourself; the ore lands after its XP so
// dailies don't count it; your pickaxe must be able to mine it; moving, another button or 0 hunger stops it), and a lift by the entrance
// that goes straight down once you've reached the vein.
module.exports={name:'Deep Veins: four deep mines, a vein to mine while you\'re away and a lift',async run(p,t){
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));
  const until=async(f,ms)=>{const e=Date.now()+ms;while(Date.now()<e){if(f())return true;await W(150)}return false};
  for(let k=0;k<30;k++){try{if(pnOpen)closePanel()}catch(e){/*quiet*/}if(!pnOpen&&!menuOpen)break;await W(100)}
  const o={},D=SQDEEP,setLv=l=>{XPS[2]=l<=1?0:XT[l-1]};
  o.floors=['dviron','icmine','icmine2','dvadam'].map(k=>DKIND[k].floors);o.req=['dviron','icmine','icmine2','dvadam'].map(k=>[SQMINES.req(k,1),SQMINES.req(k,DKIND[k].floors)].join('/'));
  // the floors: veins of the mine's ore and below, more deeper; monsters tougher the better the ore; the last floor only the vein
  const veins=(k,f)=>dFloor(k,f).items.filter(i=>i.dmine).map(i=>i.o.t);const hp=(k,f)=>{const m=dFloor(k,f).mobs;return m.reduce((a,b)=>a+b.hp,0)/Math.max(1,m.length)};
  o.goldOnly=[1,3,6].every(f=>veins('icmine',f).every(t=>['rock','ore','gold'].includes(t)));o.more=veins('dvadam',8).length>veins('dvadam',2).length;
  o.own=[veins('dvadam',2).filter(t=>t==='adam').length,veins('dvadam',8).filter(t=>t==='adam').length];o.hp=[hp('dviron',3),hp('icmine',3),hp('dvadam',3)].map(Math.round);
  const L=dFloor('dvadam',9);o.last={mobs:L.mobs.length,veins:L.items.filter(i=>i.dmine).length,chests:L.items.filter(i=>i.t==='dchest').length,vein:!!L.dun.vein,lift:!!L.items.find(i=>i.t==='dvlift'&&i.up)};
  o.lift1=!!dFloor('dvadam',1).items.find(i=>i.t==='dvlift'&&!i.up);
  // the door on Ironcrest, locked at Mining 60
  routeOpen=()=>true;routeGo('ironcrest');if(!await until(()=>curRegion()==='ironcrest'&&!TRAVEL49,30000))return{fail:'never reached Ironcrest'};await W(400);
  const door=SCENE.room.useItems.find(u=>u.kind==='dvadam');o.door=!!door;if(!door)return o;
  setLv(59);useFurn(door);await W(300);o.low=!!(SCENE.room&&SCENE.room.dun);setLv(99);TL.pick=9;hunger=100;useFurn(door);await until(()=>SCENE&&SCENE.room&&SCENE.room.dun,3000);o.inside=SCENE.id;
  // the lift before you've reached the vein
  const lift=()=>SCENE.room.items.find(i=>i.t==='dvlift'),stand=l=>{P.x=l.x*16+8;P.y=(l.y+1)*16+8;face=[0,-1];en=[]};
  stand(lift());await W(200);o.word=SQWORDS.useWord();talk();await W(300);o.locked=SCENE.id;
  // walk down (stairs by dGo) to the bottom: reached
  dGo('dvadam',9,'above');await W(500);o.bottom=SCENE.id;o.reached=D.reached('dvadam');o.saved=snap().dvr;
  // mining the vein: rates at Mining 99 with a meteorite pickaxe and no perks
  PERKS[2]={};const v=SCENE.room.dun.vein;P.x=v.x*16+16;P.y=(v.y+2)*16+7;face=[0,-1];en=[];await W(200);o.hw=SQWORDS.hitWord();const R1=D.rates();
  o.rates=[R1.item,Math.round(R1.hand.xp),Math.round(R1.afk.xp),Math.round(R1.hand.ore*10)/10,Math.round(R1.afk.ore*100)/100];
  SQDAILY.state={d:SQDAILY.today(),q:[{t:'mine',n:100,p:0,c:0}],s:0,l:''};
  attack();await W(150);o.afk=!!D.afk;o.stopWord=SQWORDS.hitWord();if(!D.afk)return o;
  const a0=inv.adamore|0,x0=XPS[2];D.afk.la=.9999;await W(120);o.xpFirst=XPS[2]-x0;o.oreFirst=(inv.adamore|0)-a0;await W(700);o.oreLater=(inv.adamore|0)-a0;
  for(let i=0;i<2;i++){D.afk.la=.9999;await W(800)}o.ore=(inv.adamore|0)-a0;o.xp=XPS[2]-x0;o.daily=SQDAILY.state.q[0].p;
  eat();await W(200);o.afterEat=!!D.afk;attack();await W(200);o.afterHit=!!D.afk;attack();await W(300);o.again=!!D.afk;P.x+=5;await W(200);o.afterMove=!!D.afk;P.x-=5;
  attack();await W(300);hunger=0;await W(300);o.afterHunger=!!D.afk;hunger=100;
  TL.pick=2;attack();await W(300);o.weak=!D.afk&&[msg,...SQQL.map(q=>q.tx)].some(x=>/needs an iron pickaxe/.test(x));/* a short message floats (131) */TL.pick=9;
  // the harder hits down here (adamant: 1.3x, +4% a floor)
  dGo('dvadam',2,'above');await W(300);hurt=0;ROLLT=0;let p0=PEND43;hurtP(2,'test');o.hit2=Math.round((PEND43-p0)*10)/10;
  // the lifts: up from the bottom, down from the top
  dGo('dvadam',9,'above');await W(300);stand(lift());await W(200);talk();await W(500);o.up=SCENE.id;stand(lift());await W(200);talk();await W(500);o.down=SCENE.id;
  // kept in the save
  const S=snap();D.reachedBits=0;applySave(S);o.kept=D.reached('dvadam');
  o.err=SQERR.list().filter(l=>/303-|242-|093-/.test(l));return o});
 if(r.fail){t(false,r.fail);return}
 t.eq(r.floors,[6,7,8,9],'iron, gold, mithril and adamant mines: 6, 7, 8 and 9 floors');t.eq(r.req,['5/5','30/30','45/45','60/60'],'every floor needs the ore\'s Mining level');
 t(r.goldOnly,'the gold mine never has a better ore than gold');t(r.more,'more veins deeper down');t(r.own[1]>r.own[0],'more of the mine\'s own ore deeper ('+r.own+')');
 t(r.hp[0]<r.hp[1]&&r.hp[1]<r.hp[2],'monsters tougher the better the ore ('+r.hp+')');
 t.eq(r.last,{mobs:0,veins:0,chests:0,vein:true,lift:true},'the last floor: no monsters, veins or chests, the Deep Vein and a lift up');t(r.lift1,'a lift down on the first floor');
 t(r.door,'Silverfall Deep\'s door on Ironcrest');t(!r.low,'locked at Mining 59');t.eq(r.inside,'dun_dvadam_1','open at Mining 60');
 t.eq(r.word,'RIDE','the lift says RIDE');t.eq(r.locked,'dun_dvadam_1','it won\'t go down before you\'ve reached the vein');
 t.eq(r.bottom,'dun_dvadam_9','walked down to floor 9');t(r.reached,'reached');t.eq(r.saved,8,'saved (the adamant mine\'s bit)');
 t.eq(r.hw,'MINE','HIT says MINE at the vein');t.eq(r.rates,['adamore',179402,17940,2870.4,143.52],'a tenth of the XP and a twentieth of the ore an hour');
 t(r.afk,'HIT starts mining it');t.eq(r.stopWord,'STOP','then HIT says STOP');t.eq([r.xpFirst,r.oreFirst,r.oreLater],[125,0,1],'its XP first, the ore half a second later');
 t.eq([r.ore,r.xp],[3,375],'three ores, 125 XP each');t.eq(r.daily,0,'the ore doesn\'t count for a daily challenge');
 t(r.afterEat,'EAT keeps you mining');t(!r.afterHit,'HIT again stops it');t(r.again,'and starts it again');t(!r.afterMove,'moving stops it');t(!r.afterHunger,'0 hunger stops it');
 t(r.weak,'a stone pickaxe can\'t mine an adamant vein');t.eq(r.hit2,2.8,'monsters hit harder down here (2 becomes 2.8 on floor 2 of the adamant mine)');
 t.eq(r.up,'dun_dvadam_1','the lift at the bottom goes up');t.eq(r.down,'dun_dvadam_9','and the one at the top straight down');t(r.kept,'reached stays reached after a reload');
 t.eq(r.err,[],'no errors')}};
